import { create } from 'zustand';
import type { BookmarkDTO } from '@wird/shared-types';
import {
  deleteBookmark,
  deleteBookmarkByAyah,
  listBookmarks,
  updateBookmarkNote,
  upsertBookmark,
} from '../database/bookmarksRepository';
import {
  getCachedQuranCounts,
  getSyncStates,
  type SyncStateRecord,
} from '../database/quranRepository';
import {
  getQuranReadingState,
  getRecentReadingSessions,
  recordReadingSession,
  saveLastReadingPosition,
  saveSelectedTafsir,
  saveSelectedTranslation,
  type QuranReadingState,
  type ReadingHistoryEntry,
} from '../database/readingProgressRepository';
import { useAppStore } from './useAppStore';

interface QuranState {
  hydrated: boolean;
  readingState: QuranReadingState;
  bookmarks: BookmarkDTO[];
  readingHistory: ReadingHistoryEntry[];
  syncStates: SyncStateRecord[];
  cachedSurahsCount: number;
  cachedAyahsCount: number;

  hydrate: () => Promise<void>;
  refreshLocalMeta: () => Promise<void>;
  isBookmarked: (surahId: number, ayahId: number) => boolean;
  toggleBookmark: (input: {
    surahId: number;
    ayahId: number;
    verseKey: string;
    surahNameAr?: string | null;
    pageNumber?: number;
    note?: string | null;
  }) => Promise<boolean>;
  saveBookmarkNote: (bookmarkId: string, note: string | null) => Promise<void>;
  removeBookmark: (bookmarkId: string) => Promise<void>;
  updateLastPosition: (input: {
    surahId: number;
    surahNameAr?: string | null;
    surahNameEn?: string | null;
    ayahNumber: number;
    verseKey: string;
    pageNumber?: number | null;
    juzNumber?: number | null;
  }) => Promise<void>;
  selectTranslation: (translationId: number | null) => Promise<void>;
  selectTafsir: (tafsirId: number | null) => Promise<void>;
  logSession: (startAyah: number, endAyah: number, durationSeconds: number) => Promise<void>;
}

const INITIAL_READING_STATE: QuranReadingState = {
  lastSurahId: null,
  lastSurahNameAr: null,
  lastSurahNameEn: null,
  lastAyahNumber: null,
  lastVerseKey: null,
  lastPageNumber: null,
  lastJuzNumber: null,
  selectedTranslationId: null,
  selectedTafsirId: null,
  updatedAt: null,
};

export const useQuranStore = create<QuranState>((set, get) => ({
  hydrated: false,
  readingState: INITIAL_READING_STATE,
  bookmarks: [],
  readingHistory: [],
  syncStates: [],
  cachedSurahsCount: 0,
  cachedAyahsCount: 0,

  hydrate: async () => {
    const [readingState, bookmarks, readingHistory, syncStates, counts] = await Promise.all([
      getQuranReadingState(),
      listBookmarks(),
      getRecentReadingSessions(20),
      getSyncStates(),
      getCachedQuranCounts(),
    ]);

    set({
      hydrated: true,
      readingState,
      bookmarks,
      readingHistory,
      syncStates,
      cachedSurahsCount: counts.surahsCount,
      cachedAyahsCount: counts.ayahsCount,
    });
  },

  refreshLocalMeta: async () => {
    const [syncStates, counts] = await Promise.all([getSyncStates(), getCachedQuranCounts()]);
    set({
      syncStates,
      cachedSurahsCount: counts.surahsCount,
      cachedAyahsCount: counts.ayahsCount,
    });
  },

  isBookmarked: (surahId, ayahId) => {
    return get().bookmarks.some((b) => b.surahId === surahId && b.ayahId === ayahId);
  },

  toggleBookmark: async (input) => {
    const exists = get().isBookmarked(input.surahId, input.ayahId);
    if (exists) {
      await deleteBookmarkByAyah(input.surahId, input.ayahId);
    } else {
      await upsertBookmark(input);
    }
    const bookmarks = await listBookmarks();
    set({ bookmarks });
    await useAppStore.getState().refreshHomeSummary();
    return !exists;
  },

  saveBookmarkNote: async (bookmarkId, note) => {
    await updateBookmarkNote(bookmarkId, note);
    const bookmarks = await listBookmarks();
    set({ bookmarks });
  },

  removeBookmark: async (bookmarkId) => {
    await deleteBookmark(bookmarkId);
    const bookmarks = await listBookmarks();
    set({ bookmarks });
    await useAppStore.getState().refreshHomeSummary();
  },

  updateLastPosition: async (input) => {
    const readingState = await saveLastReadingPosition(input);
    set({ readingState });
    await useAppStore.getState().refreshHomeSummary();
  },

  selectTranslation: async (translationId) => {
    await saveSelectedTranslation(translationId);
    set((state) => ({
      readingState: {
        ...state.readingState,
        selectedTranslationId: translationId,
      },
    }));
  },

  selectTafsir: async (tafsirId) => {
    await saveSelectedTafsir(tafsirId);
    set((state) => ({
      readingState: {
        ...state.readingState,
        selectedTafsirId: tafsirId,
      },
    }));
  },

  logSession: async (startAyah, endAyah, durationSeconds) => {
    await recordReadingSession({ startAyah, endAyah, durationSeconds });
    const readingHistory = await getRecentReadingSessions(20);
    set({ readingHistory });
    await useAppStore.getState().refreshHomeSummary();
  },
}));
