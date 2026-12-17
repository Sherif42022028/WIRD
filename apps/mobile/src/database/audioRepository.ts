import type { AudioRepeatMode, DownloadedAudioRecordDTO } from '@wird/shared-types';
import { initializeDatabase } from './sqlite';

export interface AudioPlaybackStateRecord {
  activeReciterId: string;
  lastSurahId: number;
  lastAyahNumber: number | null;
  lastPositionSeconds: number;
  playbackRate: number;
  repeatMode: AudioRepeatMode;
  updatedAt: string;
}

const DEFAULT_PLAYBACK_STATE: AudioPlaybackStateRecord = {
  activeReciterId: 'alafasy',
  lastSurahId: 1,
  lastAyahNumber: null,
  lastPositionSeconds: 0,
  playbackRate: 1.0,
  repeatMode: 'off',
  updatedAt: new Date().toISOString(),
};

export async function getAudioPlaybackState(): Promise<AudioPlaybackStateRecord> {
  const db = await initializeDatabase();
  const row = await db.getFirstAsync<{
    active_reciter_id: string;
    last_surah_id: number;
    last_ayah_number: number | null;
    last_position_seconds: number;
    playback_rate: number;
    repeat_mode: string;
    updated_at: string;
  }>('SELECT * FROM audio_playback_state WHERE id = 1;');

  if (!row) {
    return { ...DEFAULT_PLAYBACK_STATE };
  }

  const repeatMode: AudioRepeatMode =
    row.repeat_mode === 'surah' || row.repeat_mode === 'ayah' ? row.repeat_mode : 'off';

  return {
    activeReciterId: row.active_reciter_id,
    lastSurahId: row.last_surah_id,
    lastAyahNumber: row.last_ayah_number,
    lastPositionSeconds: row.last_position_seconds,
    playbackRate: row.playback_rate,
    repeatMode,
    updatedAt: row.updated_at,
  };
}

export async function saveAudioPlaybackState(
  patch: Partial<Omit<AudioPlaybackStateRecord, 'updatedAt'>>,
): Promise<AudioPlaybackStateRecord> {
  const db = await initializeDatabase();
  const current = await getAudioPlaybackState();
  const now = new Date().toISOString();

  const next: AudioPlaybackStateRecord = {
    activeReciterId: patch.activeReciterId ?? current.activeReciterId,
    lastSurahId: patch.lastSurahId ?? current.lastSurahId,
    lastAyahNumber:
      patch.lastAyahNumber !== undefined ? patch.lastAyahNumber : current.lastAyahNumber,
    lastPositionSeconds:
      patch.lastPositionSeconds !== undefined
        ? patch.lastPositionSeconds
        : current.lastPositionSeconds,
    playbackRate: patch.playbackRate ?? current.playbackRate,
    repeatMode: patch.repeatMode ?? current.repeatMode,
    updatedAt: now,
  };

  await db.runAsync(
    `INSERT INTO audio_playback_state (
       id, active_reciter_id, last_surah_id, last_ayah_number,
       last_position_seconds, playback_rate, repeat_mode, updated_at
     ) VALUES (1, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       active_reciter_id = excluded.active_reciter_id,
       last_surah_id = excluded.last_surah_id,
       last_ayah_number = excluded.last_ayah_number,
       last_position_seconds = excluded.last_position_seconds,
       playback_rate = excluded.playback_rate,
       repeat_mode = excluded.repeat_mode,
       updated_at = excluded.updated_at;`,
    next.activeReciterId,
    next.lastSurahId,
    next.lastAyahNumber,
    next.lastPositionSeconds,
    next.playbackRate,
    next.repeatMode,
    next.updatedAt,
  );

  return next;
}

export async function listDownloadedAudio(): Promise<DownloadedAudioRecordDTO[]> {
  const db = await initializeDatabase();
  const rows = await db.getAllAsync<{
    id: string;
    reciter_id: string;
    reciter_name_ar: string;
    reciter_name_en: string;
    surah_id: number;
    surah_name_ar: string;
    surah_name_en: string;
    local_path: string;
    size_bytes: number;
    downloaded_at: string;
    version: string;
  }>('SELECT * FROM audio_downloads ORDER BY downloaded_at DESC;');

  return rows.map((r) => ({
    id: r.id,
    reciterId: r.reciter_id,
    reciterNameAr: r.reciter_name_ar,
    reciterNameEn: r.reciter_name_en,
    surahId: r.surah_id,
    surahNameAr: r.surah_name_ar,
    surahNameEn: r.surah_name_en,
    localPath: r.local_path,
    sizeBytes: r.size_bytes,
    downloadedAt: r.downloaded_at,
    version: r.version,
  }));
}

export async function getDownloadedAudio(
  reciterId: string,
  surahId: number,
): Promise<DownloadedAudioRecordDTO | null> {
  const db = await initializeDatabase();
  const row = await db.getFirstAsync<{
    id: string;
    reciter_id: string;
    reciter_name_ar: string;
    reciter_name_en: string;
    surah_id: number;
    surah_name_ar: string;
    surah_name_en: string;
    local_path: string;
    size_bytes: number;
    downloaded_at: string;
    version: string;
  }>(
    'SELECT * FROM audio_downloads WHERE reciter_id = ? AND surah_id = ?;',
    reciterId,
    surahId,
  );

  if (!row) return null;
  return {
    id: row.id,
    reciterId: row.reciter_id,
    reciterNameAr: row.reciter_name_ar,
    reciterNameEn: row.reciter_name_en,
    surahId: row.surah_id,
    surahNameAr: row.surah_name_ar,
    surahNameEn: row.surah_name_en,
    localPath: row.local_path,
    sizeBytes: row.size_bytes,
    downloadedAt: row.downloaded_at,
    version: row.version,
  };
}

export async function upsertDownloadedAudio(
  record: DownloadedAudioRecordDTO,
): Promise<void> {
  const db = await initializeDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO audio_downloads (
         id, reciter_id, reciter_name_ar, reciter_name_en,
         surah_id, surah_name_ar, surah_name_en,
         local_path, size_bytes, downloaded_at, version
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(reciter_id, surah_id) DO UPDATE SET
         local_path = excluded.local_path,
         size_bytes = excluded.size_bytes,
         downloaded_at = excluded.downloaded_at,
         version = excluded.version;`,
      record.id,
      record.reciterId,
      record.reciterNameAr,
      record.reciterNameEn,
      record.surahId,
      record.surahNameAr,
      record.surahNameEn,
      record.localPath,
      record.sizeBytes,
      record.downloadedAt,
      record.version,
    );

    await db.runAsync(
      `INSERT INTO downloaded_content (
         id, content_type, content_id, version, downloaded_at, local_path
       ) VALUES (?, 'AUDIO_SURAH', ?, ?, ?, ?)
       ON CONFLICT(content_type, content_id) DO UPDATE SET
         version = excluded.version,
         downloaded_at = excluded.downloaded_at,
         local_path = excluded.local_path;`,
      `dl_${record.id}`,
      record.id,
      record.version,
      record.downloadedAt,
      record.localPath,
    );
  });
}

export async function deleteDownloadedAudioRecord(id: string): Promise<void> {
  const db = await initializeDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM audio_downloads WHERE id = ?;', id);
    await db.runAsync(
      `DELETE FROM downloaded_content WHERE content_type = 'AUDIO_SURAH' AND content_id = ?;`,
      id,
    );
  });
}

export async function getTotalDownloadedAudioBytes(): Promise<number> {
  const db = await initializeDatabase();
  const row = await db.getFirstAsync<{ total: number | null }>(
    'SELECT SUM(size_bytes) AS total FROM audio_downloads;',
  );
  return row?.total ?? 0;
}
