import * as FileSystem from 'expo-file-system';
import type { DownloadedAudioRecordDTO, ReciterDTO } from '@wird/shared-types';
import {
  buildAyahAudioUrl,
  buildSurahAudioUrl,
  pad3,
  RECITERS_METADATA,
} from '../data/recitersDataset';
import { getTanzilJuzAyahs, getTanzilSurahById } from '../data/tanzilDataset';
import {
  deleteDownloadedAudioRecord,
  getDownloadedAudio,
  listDownloadedAudio,
  upsertDownloadedAudio,
} from '../database/audioRepository';

const AUDIO_ROOT_DIR = `${FileSystem.documentDirectory ?? ''}wird-audio/`;
const AYAH_CACHE_DIR = `${FileSystem.cacheDirectory ?? FileSystem.documentDirectory ?? ''}wird-ayahs/`;
const MIN_VALID_MP3_BYTES = 2048;
const MAX_DOWNLOAD_RETRIES = 3;
const PROGRESS_THROTTLE_MS = 220;

export interface DownloadProgressInfo {
  ratio: number;
  bytesWritten: number;
  totalBytes: number;
}

export class DownloadCancelledError extends Error {
  constructor() {
    super('DOWNLOAD_CANCELLED');
    this.name = 'DownloadCancelledError';
  }
}

const activeDownloads = new Map<string, FileSystem.DownloadResumable>();
const cancelledKeys = new Set<string>();

export function makeDownloadId(reciterId: string, surahId: number): string {
  return `${reciterId}:${surahId}`;
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

/**
 * Returns the exact ordered Surah IDs present in a given Juz (1..30)
 * using the verified Tanzil dataset metadata.
 */
export function getSurahIdsForJuz(juzNumber: number): number[] {
  const ayahs = getTanzilJuzAyahs(juzNumber);
  const unique = new Set<number>();
  for (const a of ayahs) {
    unique.add(a.surahId);
  }
  return Array.from(unique).sort((a, b) => a - b);
}

/**
 * Resolves a verified local offline MP3 URI if the Surah has been downloaded
 * for this reciter and still exists intact on device storage.
 */
export async function resolveLocalSurahAudioUri(
  reciterId: string,
  surahId: number,
): Promise<string | null> {
  const record = await getDownloadedAudio(reciterId, surahId);
  if (!record) return null;

  try {
    const info = await FileSystem.getInfoAsync(record.localPath);
    if (info.exists && !info.isDirectory && (info.size ?? 0) >= MIN_VALID_MP3_BYTES) {
      return record.localPath;
    }
    // File was externally removed or corrupted — clean up stale metadata row
    await deleteDownloadedAudioRecord(record.id);
    return null;
  } catch {
    return null;
  }
}

/**
 * Reconciles SQLite download metadata against real files on device storage.
 * Drops stale entries whose files no longer exist so offline badges remain 100% accurate.
 */
export async function reconcileDownloadedAudioRecords(): Promise<DownloadedAudioRecordDTO[]> {
  const records = await listDownloadedAudio();
  if (!FileSystem.documentDirectory) {
    return records;
  }

  const valid: DownloadedAudioRecordDTO[] = [];
  for (const record of records) {
    try {
      const info = await FileSystem.getInfoAsync(record.localPath);
      if (info.exists && !info.isDirectory && (info.size ?? 0) >= MIN_VALID_MP3_BYTES) {
        valid.push(record);
      } else {
        await deleteDownloadedAudioRecord(record.id);
      }
    } catch {
      // Keep record if filesystem check itself is unsupported (e.g. unit test mock)
      valid.push(record);
    }
  }
  return valid;
}

/**
 * Cancels an in-flight Surah download immediately and cleans up its temporary file.
 */
export async function cancelSurahAudioDownload(
  reciterId: string,
  surahId: number,
): Promise<void> {
  const key = makeDownloadId(reciterId, surahId);
  cancelledKeys.add(key);

  const handle = activeDownloads.get(key);
  if (handle) {
    try {
      await handle.cancelAsync();
    } catch {
      try {
        await handle.pauseAsync();
      } catch {
        // ignore
      }
    }
    activeDownloads.delete(key);
  }

  if (FileSystem.documentDirectory) {
    const partPath = `${AUDIO_ROOT_DIR}${reciterId}/${pad3(surahId)}.mp3.part`;
    try {
      await FileSystem.deleteAsync(partPath, { idempotent: true });
    } catch {
      // ignore
    }
  }
}

export async function cancelAllActiveAudioDownloads(): Promise<void> {
  const keys = Array.from(activeDownloads.keys());
  for (const key of keys) {
    const [reciterId, surahStr] = key.split(':');
    if (reciterId && surahStr) {
      await cancelSurahAudioDownload(reciterId, Number(surahStr));
    }
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Downloads a verified Surah MP3 atomically (`.part` -> `.mp3`) with:
 * - Automatic retries with exponential backoff (up to 3 attempts)
 * - Throttled progress updates (bytesWritten, totalBytes, ratio)
 * - True user cancellation support
 * - Size validation so truncated/corrupted files never enter offline storage
 */
export async function downloadSurahAudioFile(
  reciter: ReciterDTO,
  surahId: number,
  onProgress?: (progress: DownloadProgressInfo) => void,
): Promise<DownloadedAudioRecordDTO> {
  if (!FileSystem.documentDirectory) {
    throw new Error('Device document storage directory is unavailable.');
  }

  const key = makeDownloadId(reciter.id, surahId);
  cancelledKeys.delete(key);

  const reciterDir = `${AUDIO_ROOT_DIR}${reciter.id}/`;
  await FileSystem.makeDirectoryAsync(reciterDir, { intermediates: true });

  const finalPath = `${reciterDir}${pad3(surahId)}.mp3`;
  const partPath = `${finalPath}.part`;
  const remoteUrl = buildSurahAudioUrl(reciter, surahId);

  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= MAX_DOWNLOAD_RETRIES; attempt += 1) {
    if (cancelledKeys.has(key)) {
      throw new DownloadCancelledError();
    }

    try {
      // Clean any stale partial file from an earlier failed attempt
      await FileSystem.deleteAsync(partPath, { idempotent: true }).catch(() => undefined);

      let lastEmitMs = 0;
      let lastRatio = 0;

      const downloadResumable = FileSystem.createDownloadResumable(
        remoteUrl,
        partPath,
        {},
        (progressEvent) => {
          if (!onProgress || cancelledKeys.has(key)) return;
          const now = Date.now();
          const total = Math.max(0, progressEvent.totalBytesExpectedToWrite);
          const written = Math.max(0, progressEvent.totalBytesWritten);
          const ratio =
            total > 0 ? Math.min(0.99, Math.max(0.01, written / total)) : 0.05;

          if (now - lastEmitMs >= PROGRESS_THROTTLE_MS || ratio - lastRatio >= 0.03) {
            lastEmitMs = now;
            lastRatio = ratio;
            onProgress({ ratio, bytesWritten: written, totalBytes: total });
          }
        },
      );

      activeDownloads.set(key, downloadResumable);
      const result = await downloadResumable.downloadAsync();
      activeDownloads.delete(key);

      if (cancelledKeys.has(key)) {
        await FileSystem.deleteAsync(partPath, { idempotent: true }).catch(() => undefined);
        throw new DownloadCancelledError();
      }

      if (!result || (result.status !== 200 && result.status !== 206)) {
        await FileSystem.deleteAsync(partPath, { idempotent: true }).catch(() => undefined);
        throw new Error(`HTTP ${result?.status ?? 'network error'}`);
      }

      const info = await FileSystem.getInfoAsync(partPath);
      const sizeBytes = info.exists && !info.isDirectory ? (info.size ?? 0) : 0;
      if (sizeBytes < MIN_VALID_MP3_BYTES) {
        await FileSystem.deleteAsync(partPath, { idempotent: true }).catch(() => undefined);
        throw new Error('Downloaded audio file is incomplete or corrupted.');
      }

      // Atomic swap: remove old final file if any, then move verified .part -> .mp3
      await FileSystem.deleteAsync(finalPath, { idempotent: true }).catch(() => undefined);
      await FileSystem.moveAsync({ from: partPath, to: finalPath });

      const surah = getTanzilSurahById(surahId);
      const record: DownloadedAudioRecordDTO = {
        id: key,
        reciterId: reciter.id,
        reciterNameAr: reciter.nameAr,
        reciterNameEn: reciter.nameEn,
        surahId,
        surahNameAr: surah?.nameAr ?? `سورة ${surahId}`,
        surahNameEn: surah?.nameSimple ?? `Surah ${surahId}`,
        localPath: finalPath,
        sizeBytes,
        downloadedAt: new Date().toISOString(),
        version: RECITERS_METADATA.contentVersion,
      };

      await upsertDownloadedAudio(record);
      onProgress?.({ ratio: 1, bytesWritten: sizeBytes, totalBytes: sizeBytes });
      return record;
    } catch (err) {
      activeDownloads.delete(key);
      if (err instanceof DownloadCancelledError || cancelledKeys.has(key)) {
        await FileSystem.deleteAsync(partPath, { idempotent: true }).catch(() => undefined);
        throw new DownloadCancelledError();
      }
      lastError = err instanceof Error ? err : new Error('Download failed.');
      if (attempt < MAX_DOWNLOAD_RETRIES) {
        await sleep(1200 * attempt);
      }
    }
  }

  throw lastError ?? new Error('Audio download failed after retries.');
}

/**
 * Resolves a cached local Ayah MP3 if already listened to, or caches it in
 * app cache directory in the background for smooth repeat & offline replay.
 */
export async function resolveOrCacheAyahAudioUri(
  reciter: ReciterDTO,
  surahId: number,
  ayahNumber: number,
): Promise<{ uri: string; isLocal: boolean } | null> {
  const remoteUrl = buildAyahAudioUrl(reciter, surahId, ayahNumber);
  if (!remoteUrl) return null;

  if (!FileSystem.cacheDirectory && !FileSystem.documentDirectory) {
    return { uri: remoteUrl, isLocal: false };
  }

  const dir = `${AYAH_CACHE_DIR}${reciter.id}/`;
  const localPath = `${dir}${pad3(surahId)}${pad3(ayahNumber)}.mp3`;

  try {
    const existing = await FileSystem.getInfoAsync(localPath);
    if (existing.exists && !existing.isDirectory && (existing.size ?? 0) >= 1024) {
      return { uri: localPath, isLocal: true };
    }
    await FileSystem.makeDirectoryAsync(dir, { intermediates: true });
    const res = await FileSystem.downloadAsync(remoteUrl, localPath);
    if (res.status === 200) {
      const check = await FileSystem.getInfoAsync(localPath);
      if (check.exists && (check.size ?? 0) >= 1024) {
        return { uri: localPath, isLocal: true };
      }
    }
  } catch {
    // Fall back to direct streaming if caching fails
  }

  return { uri: remoteUrl, isLocal: false };
}

export async function removeDownloadedSurahAudio(
  record: DownloadedAudioRecordDTO,
): Promise<void> {
  try {
    await FileSystem.deleteAsync(record.localPath, { idempotent: true });
  } catch {
    // Still delete SQLite row if file already missing
  }
  await deleteDownloadedAudioRecord(record.id);
}

export async function removeDownloadsForReciter(reciterId: string): Promise<void> {
  const all = await listDownloadedAudio();
  for (const item of all) {
    if (item.reciterId === reciterId) {
      await removeDownloadedSurahAudio(item);
    }
  }
}

export async function removeAllDownloadedSurahAudio(): Promise<void> {
  const all = await listDownloadedAudio();
  for (const item of all) {
    await removeDownloadedSurahAudio(item);
  }
}
