import { createAudioPlayer, setAudioModeAsync, type AudioPlayer, type AudioStatus } from 'expo-audio';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { create } from 'zustand';
import type {
  AudioRepeatMode,
  DownloadedAudioRecordDTO,
  ReciterDTO,
} from '@wird/shared-types';
import {
  buildSurahAudioUrl,
  getReciterById,
  getVerifiedReciters,
} from '../data/recitersDataset';
import {
  getAudioPlaybackState,
  listDownloadedAudio,
  saveAudioPlaybackState,
} from '../database/audioRepository';
import {
  cancelAllActiveAudioDownloads,
  cancelSurahAudioDownload,
  DownloadCancelledError,
  downloadSurahAudioFile,
  getSurahIdsForJuz,
  makeDownloadId,
  reconcileDownloadedAudioRecords,
  removeAllDownloadedSurahAudio,
  removeDownloadedSurahAudio,
  removeDownloadsForReciter,
  resolveLocalSurahAudioUri,
  resolveOrCacheAyahAudioUri,
  type DownloadProgressInfo,
} from '../services/audioDownloadService';

export type PlaybackSpeed = 0.75 | 1 | 1.25 | 1.5;

const MAX_CONCURRENT_DOWNLOADS = 2;
const KEEP_AWAKE_TAG = 'wird-audio-downloads';

interface AudioStoreState {
  hydrated: boolean;
  reciters: ReciterDTO[];
  activeReciterId: string;
  activeSurahId: number;
  activeAyahNumber: number | null;
  activeSourceMode: 'surah' | 'ayah';
  playingFromOfflineFile: boolean;
  isPlaying: boolean;
  isBuffering: boolean;
  isLoaded: boolean;
  currentTime: number;
  duration: number;
  playbackRate: PlaybackSpeed;
  repeatMode: AudioRepeatMode;
  errorMessage: string | null;
  downloads: DownloadedAudioRecordDTO[];
  downloadProgress: Record<string, number>;
  downloadDetails: Record<string, DownloadProgressInfo>;
  downloadQueue: string[];
  activeDownloadKeys: string[];
  failedDownloads: Record<string, string>;
  batchTotal: number;
  batchCompleted: number;

  hydrate: () => Promise<void>;
  refreshDownloads: () => Promise<void>;
  selectReciter: (reciterId: string) => Promise<void>;
  playSurah: (
    surahId: number,
    options?: { reciterId?: string; startPositionSeconds?: number },
  ) => Promise<void>;
  playAyah: (
    surahId: number,
    ayahNumber: number,
    options?: { reciterId?: string; repeat?: boolean },
  ) => Promise<void>;
  togglePlayPause: () => Promise<void>;
  pause: () => void;
  stop: () => void;
  seekTo: (seconds: number) => Promise<void>;
  nextSurah: () => Promise<void>;
  previousSurah: () => Promise<void>;
  setPlaybackRate: (rate: PlaybackSpeed) => Promise<void>;
  cycleRepeatMode: () => Promise<void>;
  downloadSurah: (surahId: number, reciterId?: string) => Promise<void>;
  downloadSurahsBatch: (surahIds: number[], reciterId?: string) => Promise<void>;
  downloadFullQuran: (reciterId?: string) => Promise<void>;
  downloadJuz: (juzNumber: number, reciterId?: string) => Promise<void>;
  cancelDownload: (surahId: number, reciterId?: string) => Promise<void>;
  cancelAllDownloads: () => Promise<void>;
  retryFailedDownloads: () => Promise<void>;
  clearFailedDownloads: () => void;
  removeDownload: (record: DownloadedAudioRecordDTO) => Promise<void>;
  clearReciterDownloads: (reciterId: string) => Promise<void>;
  clearAllDownloads: () => Promise<void>;
}

let singletonPlayer: AudioPlayer | null = null;
let audioModeConfigured = false;
let lastPersistedSec = 0;
let keepAwakeActive = false;
let isPumpingQueue = false;

async function syncKeepAwake(shouldKeepAwake: boolean): Promise<void> {
  if (shouldKeepAwake && !keepAwakeActive) {
    keepAwakeActive = true;
    try {
      await activateKeepAwakeAsync(KEEP_AWAKE_TAG);
    } catch {
      keepAwakeActive = false;
    }
  } else if (!shouldKeepAwake && keepAwakeActive) {
    keepAwakeActive = false;
    try {
      await deactivateKeepAwake(KEEP_AWAKE_TAG);
    } catch {
      // ignore on non-native environments
    }
  }
}

async function ensureAudioModeConfigured(): Promise<void> {
  if (audioModeConfigured) return;
  try {
    await setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: true,
      interruptionMode: 'doNotMix',
      interruptionModeAndroid: 'doNotMix',
      allowsRecording: false,
      shouldRouteThroughEarpiece: false,
    });
    audioModeConfigured = true;
  } catch {
    // Some simulator/Expo Go environments may warn on optional flags
  }
}

function getOrCreatePlayer(onStatus: (status: AudioStatus) => void): AudioPlayer {
  if (!singletonPlayer) {
    singletonPlayer = createAudioPlayer(null, 250);
    singletonPlayer.addListener('playbackStatusUpdate', onStatus);
  }
  return singletonPlayer;
}

function parseDownloadKey(key: string): { reciterId: string; surahId: number } | null {
  const idx = key.lastIndexOf(':');
  if (idx <= 0) return null;
  const reciterId = key.slice(0, idx);
  const surahId = Number(key.slice(idx + 1));
  if (!reciterId || !Number.isInteger(surahId) || surahId < 1 || surahId > 114) {
    return null;
  }
  return { reciterId, surahId };
}

export const useAudioStore = create<AudioStoreState>((set, get) => {
  const pumpDownloadQueue = (): void => {
    if (isPumpingQueue) return;
    isPumpingQueue = true;

    try {
      while (true) {
        const state = get();
        if (
          state.activeDownloadKeys.length >= MAX_CONCURRENT_DOWNLOADS ||
          state.downloadQueue.length === 0
        ) {
          break;
        }

        const nextKey = state.downloadQueue[0]!;
        const remainingQueue = state.downloadQueue.slice(1);
        const parsed = parseDownloadKey(nextKey);
        if (!parsed) {
          set({ downloadQueue: remainingQueue });
          continue;
        }

        // Skip if already downloaded
        if (state.downloads.some((d) => d.id === nextKey)) {
          set({
            downloadQueue: remainingQueue,
            batchCompleted:
              state.batchTotal > 0 ? Math.min(state.batchTotal, state.batchCompleted + 1) : 0,
          });
          continue;
        }

        set((prev) => ({
          downloadQueue: remainingQueue,
          activeDownloadKeys: [...prev.activeDownloadKeys, nextKey],
          downloadProgress: { ...prev.downloadProgress, [nextKey]: 0.01 },
          downloadDetails: {
            ...prev.downloadDetails,
            [nextKey]: { ratio: 0.01, bytesWritten: 0, totalBytes: 0 },
          },
        }));

        void syncKeepAwake(true);

        const reciter = getReciterById(parsed.reciterId);
        void downloadSurahAudioFile(reciter, parsed.surahId, (info) => {
          set((prev) => {
            if (!prev.activeDownloadKeys.includes(nextKey)) return prev;
            return {
              downloadProgress: { ...prev.downloadProgress, [nextKey]: info.ratio },
              downloadDetails: { ...prev.downloadDetails, [nextKey]: info },
            };
          });
        })
          .then(async (savedRecord) => {
            set((prev) => {
              const nextProg = { ...prev.downloadProgress };
              delete nextProg[nextKey];
              const nextDetails = { ...prev.downloadDetails };
              delete nextDetails[nextKey];
              const nextFailed = { ...prev.failedDownloads };
              delete nextFailed[nextKey];

              const filteredDownloads = prev.downloads.filter((d) => d.id !== savedRecord.id);
              const nextDownloads = [savedRecord, ...filteredDownloads];
              const nextActive = prev.activeDownloadKeys.filter((k) => k !== nextKey);
              const stillBusy = nextActive.length > 0 || prev.downloadQueue.length > 0;

              return {
                downloads: nextDownloads,
                activeDownloadKeys: nextActive,
                downloadProgress: nextProg,
                downloadDetails: nextDetails,
                failedDownloads: nextFailed,
                batchCompleted: stillBusy
                  ? Math.min(prev.batchTotal, prev.batchCompleted + 1)
                  : 0,
                batchTotal: stillBusy ? prev.batchTotal : 0,
              };
            });

            const after = get();
            if (after.activeDownloadKeys.length === 0 && after.downloadQueue.length === 0) {
              await syncKeepAwake(false);
            } else {
              pumpDownloadQueue();
            }
          })
          .catch(async (err: unknown) => {
            const cancelled = err instanceof DownloadCancelledError;
            const msg = err instanceof Error ? err.message : 'Download failed.';

            set((prev) => {
              const nextProg = { ...prev.downloadProgress };
              delete nextProg[nextKey];
              const nextDetails = { ...prev.downloadDetails };
              delete nextDetails[nextKey];
              const nextActive = prev.activeDownloadKeys.filter((k) => k !== nextKey);
              const nextFailed = cancelled
                ? prev.failedDownloads
                : { ...prev.failedDownloads, [nextKey]: msg };
              const stillBusy = nextActive.length > 0 || prev.downloadQueue.length > 0;

              return {
                activeDownloadKeys: nextActive,
                downloadProgress: nextProg,
                downloadDetails: nextDetails,
                failedDownloads: nextFailed,
                errorMessage: cancelled ? prev.errorMessage : msg,
                batchCompleted: stillBusy ? prev.batchCompleted : 0,
                batchTotal: stillBusy ? prev.batchTotal : 0,
              };
            });

            const after = get();
            if (after.activeDownloadKeys.length === 0 && after.downloadQueue.length === 0) {
              await syncKeepAwake(false);
            } else {
              pumpDownloadQueue();
            }
          });
      }
    } finally {
      isPumpingQueue = false;
    }
  };

  const handleStatusUpdate = (status: AudioStatus): void => {
    const state = get();
    set({
      isPlaying: status.playing,
      isBuffering: status.isBuffering,
      isLoaded: status.isLoaded,
      currentTime: Number.isFinite(status.currentTime) ? status.currentTime : 0,
      duration: Number.isFinite(status.duration) ? status.duration : 0,
    });

    // Persist playback position every ~5 seconds for reliable Resume Playback
    if (
      status.playing &&
      state.activeSourceMode === 'surah' &&
      Math.abs(status.currentTime - lastPersistedSec) >= 5
    ) {
      lastPersistedSec = status.currentTime;
      void saveAudioPlaybackState({
        activeReciterId: state.activeReciterId,
        lastSurahId: state.activeSurahId,
        lastAyahNumber: null,
        lastPositionSeconds: status.currentTime,
      });
    }

    if (status.didJustFinish) {
      if (state.repeatMode === 'surah' && state.activeSourceMode === 'surah') {
        void get().seekTo(0).then(() => singletonPlayer?.play());
      } else if (state.repeatMode === 'ayah' && state.activeSourceMode === 'ayah') {
        void get().seekTo(0).then(() => singletonPlayer?.play());
      } else if (state.activeSourceMode === 'surah' && state.activeSurahId < 114) {
        void get().nextSurah();
      } else {
        set({ isPlaying: false });
      }
    }
  };

  return {
    hydrated: false,
    reciters: getVerifiedReciters(),
    activeReciterId: 'alafasy',
    activeSurahId: 1,
    activeAyahNumber: null,
    activeSourceMode: 'surah',
    playingFromOfflineFile: false,
    isPlaying: false,
    isBuffering: false,
    isLoaded: false,
    currentTime: 0,
    duration: 0,
    playbackRate: 1,
    repeatMode: 'off',
    errorMessage: null,
    downloads: [],
    downloadProgress: {},
    downloadDetails: {},
    downloadQueue: [],
    activeDownloadKeys: [],
    failedDownloads: {},
    batchTotal: 0,
    batchCompleted: 0,

    hydrate: async () => {
      if (get().hydrated) return;
      const [saved, downloads] = await Promise.all([
        getAudioPlaybackState(),
        reconcileDownloadedAudioRecords(),
      ]);

      const validRate: PlaybackSpeed =
        saved.playbackRate === 0.75 ||
        saved.playbackRate === 1.25 ||
        saved.playbackRate === 1.5
          ? saved.playbackRate
          : 1;

      set({
        hydrated: true,
        reciters: getVerifiedReciters(),
        activeReciterId: saved.activeReciterId,
        activeSurahId: saved.lastSurahId,
        activeAyahNumber: saved.lastAyahNumber,
        currentTime: saved.lastPositionSeconds,
        playbackRate: validRate,
        repeatMode: saved.repeatMode,
        downloads,
      });
    },

    refreshDownloads: async () => {
      const downloads = await reconcileDownloadedAudioRecords();
      set({ downloads });
    },

    selectReciter: async (reciterId) => {
      const reciter = getReciterById(reciterId);
      const wasPlaying = get().isPlaying;
      const currentSurah = get().activeSurahId;
      set({ activeReciterId: reciter.id, errorMessage: null });
      await saveAudioPlaybackState({ activeReciterId: reciter.id });
      if (wasPlaying) {
        await get().playSurah(currentSurah, { reciterId: reciter.id, startPositionSeconds: 0 });
      }
    },

    playSurah: async (surahId, options) => {
      const reciterId = options?.reciterId ?? get().activeReciterId;
      const reciter = getReciterById(reciterId);
      set({
        activeReciterId: reciter.id,
        activeSurahId: surahId,
        activeAyahNumber: null,
        activeSourceMode: 'surah',
        isBuffering: true,
        errorMessage: null,
      });

      try {
        await ensureAudioModeConfigured();
        const localUri = await resolveLocalSurahAudioUri(reciter.id, surahId);
        const sourceUri = localUri ?? buildSurahAudioUrl(reciter, surahId);

        const player = getOrCreatePlayer(handleStatusUpdate);
        player.loop = get().repeatMode === 'surah';
        player.replace({ uri: sourceUri });
        player.setPlaybackRate(get().playbackRate, 'high');
        if (options?.startPositionSeconds && options.startPositionSeconds > 1) {
          await player.seekTo(options.startPositionSeconds);
        }
        player.play();

        lastPersistedSec = options?.startPositionSeconds ?? 0;
        set({
          playingFromOfflineFile: Boolean(localUri),
          isPlaying: true,
          isBuffering: false,
        });

        await saveAudioPlaybackState({
          activeReciterId: reciter.id,
          lastSurahId: surahId,
          lastAyahNumber: null,
          lastPositionSeconds: options?.startPositionSeconds ?? 0,
        });
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Unable to start audio playback.';
        set({ isPlaying: false, isBuffering: false, errorMessage: msg });
      }
    },

    playAyah: async (surahId, ayahNumber, options) => {
      const reciterId = options?.reciterId ?? get().activeReciterId;
      const reciter = getReciterById(reciterId);
      const nextRepeat: AudioRepeatMode = options?.repeat ? 'ayah' : get().repeatMode;

      set({
        activeReciterId: reciter.id,
        activeSurahId: surahId,
        activeAyahNumber: ayahNumber,
        activeSourceMode: 'ayah',
        repeatMode: nextRepeat,
        playingFromOfflineFile: false,
        isBuffering: true,
        errorMessage: null,
      });

      try {
        const resolved = await resolveOrCacheAyahAudioUri(reciter, surahId, ayahNumber);
        if (!resolved) {
          set({
            isPlaying: false,
            isBuffering: false,
            errorMessage: 'Ayah audio is unavailable for this reciter.',
          });
          return;
        }

        await ensureAudioModeConfigured();
        const player = getOrCreatePlayer(handleStatusUpdate);
        player.loop = nextRepeat === 'ayah';
        player.replace({ uri: resolved.uri });
        player.setPlaybackRate(get().playbackRate, 'high');
        player.play();

        set({
          playingFromOfflineFile: resolved.isLocal,
          isPlaying: true,
          isBuffering: false,
        });
        await saveAudioPlaybackState({
          activeReciterId: reciter.id,
          lastSurahId: surahId,
          lastAyahNumber: ayahNumber,
          repeatMode: nextRepeat,
        });
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Unable to play Ayah recitation.';
        set({ isPlaying: false, isBuffering: false, errorMessage: msg });
      }
    },

    togglePlayPause: async () => {
      const state = get();
      if (!singletonPlayer || !state.isLoaded) {
        await state.playSurah(state.activeSurahId, {
          reciterId: state.activeReciterId,
          startPositionSeconds: state.currentTime > 1 ? state.currentTime : 0,
        });
        return;
      }

      if (state.isPlaying) {
        singletonPlayer.pause();
        set({ isPlaying: false });
        await saveAudioPlaybackState({ lastPositionSeconds: state.currentTime });
      } else {
        await ensureAudioModeConfigured();
        singletonPlayer.play();
        set({ isPlaying: true });
      }
    },

    pause: () => {
      if (singletonPlayer) {
        singletonPlayer.pause();
      }
      set({ isPlaying: false });
      void saveAudioPlaybackState({ lastPositionSeconds: get().currentTime });
    },

    stop: () => {
      if (singletonPlayer) {
        singletonPlayer.pause();
        void singletonPlayer.seekTo(0);
      }
      set({ isPlaying: false, currentTime: 0, activeAyahNumber: null });
    },

    seekTo: async (seconds) => {
      const clamped = Math.max(0, Math.min(seconds, get().duration || seconds));
      if (singletonPlayer) {
        await singletonPlayer.seekTo(clamped);
      }
      set({ currentTime: clamped });
      await saveAudioPlaybackState({ lastPositionSeconds: clamped });
    },

    nextSurah: async () => {
      const next = Math.min(114, get().activeSurahId + 1);
      await get().playSurah(next, { startPositionSeconds: 0 });
    },

    previousSurah: async () => {
      const prev = Math.max(1, get().activeSurahId - 1);
      await get().playSurah(prev, { startPositionSeconds: 0 });
    },

    setPlaybackRate: async (rate) => {
      set({ playbackRate: rate });
      if (singletonPlayer) {
        singletonPlayer.setPlaybackRate(rate, 'high');
      }
      await saveAudioPlaybackState({ playbackRate: rate });
    },

    cycleRepeatMode: async () => {
      const order: AudioRepeatMode[] = ['off', 'surah', 'ayah'];
      const currentIdx = order.indexOf(get().repeatMode);
      const nextMode = order[(currentIdx + 1) % order.length]!;
      set({ repeatMode: nextMode });
      if (singletonPlayer) {
        singletonPlayer.loop =
          (nextMode === 'surah' && get().activeSourceMode === 'surah') ||
          (nextMode === 'ayah' && get().activeSourceMode === 'ayah');
      }
      await saveAudioPlaybackState({ repeatMode: nextMode });
    },

    downloadSurah: async (surahId, reciterId) => {
      await get().downloadSurahsBatch([surahId], reciterId);
    },

    downloadSurahsBatch: async (surahIds, reciterId) => {
      const reciter = getReciterById(reciterId ?? get().activeReciterId);
      const state = get();
      const existingIds = new Set(state.downloads.map((d) => d.id));
      const queuedOrActive = new Set([...state.downloadQueue, ...state.activeDownloadKeys]);

      const toAdd: string[] = [];
      for (const surahId of surahIds) {
        if (!Number.isInteger(surahId) || surahId < 1 || surahId > 114) continue;
        const key = makeDownloadId(reciter.id, surahId);
        if (existingIds.has(key) || queuedOrActive.has(key)) continue;
        queuedOrActive.add(key);
        toAdd.push(key);
      }

      if (toAdd.length === 0) return;

      set((prev) => {
        const nextFailed = { ...prev.failedDownloads };
        for (const key of toAdd) {
          delete nextFailed[key];
        }
        return {
          errorMessage: null,
          failedDownloads: nextFailed,
          downloadQueue: [...prev.downloadQueue, ...toAdd],
          batchTotal: prev.batchTotal + toAdd.length,
        };
      });

      pumpDownloadQueue();
    },

    downloadFullQuran: async (reciterId) => {
      const all114 = Array.from({ length: 114 }, (_, idx) => idx + 1);
      await get().downloadSurahsBatch(all114, reciterId);
    },

    downloadJuz: async (juzNumber, reciterId) => {
      const surahIds = getSurahIdsForJuz(juzNumber);
      await get().downloadSurahsBatch(surahIds, reciterId);
    },

    cancelDownload: async (surahId, reciterId) => {
      const reciter = getReciterById(reciterId ?? get().activeReciterId);
      const key = makeDownloadId(reciter.id, surahId);

      set((prev) => {
        const nextQueue = prev.downloadQueue.filter((k) => k !== key);
        const nextActive = prev.activeDownloadKeys.filter((k) => k !== key);
        const nextProg = { ...prev.downloadProgress };
        delete nextProg[key];
        const nextDetails = { ...prev.downloadDetails };
        delete nextDetails[key];
        const stillBusy = nextActive.length > 0 || nextQueue.length > 0;
        return {
          downloadQueue: nextQueue,
          activeDownloadKeys: nextActive,
          downloadProgress: nextProg,
          downloadDetails: nextDetails,
          batchTotal: stillBusy ? Math.max(0, prev.batchTotal - 1) : 0,
          batchCompleted: stillBusy ? prev.batchCompleted : 0,
        };
      });

      await cancelSurahAudioDownload(reciter.id, surahId);

      const after = get();
      if (after.activeDownloadKeys.length === 0 && after.downloadQueue.length === 0) {
        await syncKeepAwake(false);
      } else {
        pumpDownloadQueue();
      }
    },

    cancelAllDownloads: async () => {
      set({
        downloadQueue: [],
        activeDownloadKeys: [],
        downloadProgress: {},
        downloadDetails: {},
        batchTotal: 0,
        batchCompleted: 0,
      });
      await cancelAllActiveAudioDownloads();
      await syncKeepAwake(false);
    },

    retryFailedDownloads: async () => {
      const failedKeys = Object.keys(get().failedDownloads);
      if (failedKeys.length === 0) return;

      const byReciter = new Map<string, number[]>();
      for (const key of failedKeys) {
        const parsed = parseDownloadKey(key);
        if (!parsed) continue;
        const list = byReciter.get(parsed.reciterId) ?? [];
        list.push(parsed.surahId);
        byReciter.set(parsed.reciterId, list);
      }

      set({ failedDownloads: {}, errorMessage: null });
      for (const [reciterId, surahIds] of byReciter.entries()) {
        await get().downloadSurahsBatch(surahIds, reciterId);
      }
    },

    clearFailedDownloads: () => {
      set({ failedDownloads: {}, errorMessage: null });
    },

    removeDownload: async (record) => {
      await removeDownloadedSurahAudio(record);
      const downloads = await listDownloadedAudio();
      set({ downloads });
    },

    clearReciterDownloads: async (reciterId) => {
      await removeDownloadsForReciter(reciterId);
      const downloads = await listDownloadedAudio();
      set({ downloads });
    },

    clearAllDownloads: async () => {
      await get().cancelAllDownloads();
      await removeAllDownloadedSurahAudio();
      set({ downloads: [] });
    },
  };
});
