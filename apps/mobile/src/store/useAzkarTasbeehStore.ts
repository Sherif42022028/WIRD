import { create } from 'zustand';
import type {
  TasbeehDailyStatsDTO,
  TasbeehPresetDTO,
  TasbeehSessionDTO,
} from '@wird/shared-types';
import {
  getAzkarCategoriesWithProgress,
  getFavoriteAzkarItems,
  incrementAzkarRepetition,
  resetAzkarCategoryProgress,
  seedVerifiedAzkarIfNeeded,
  toggleAzkarFavorite,
  type AzkarCategoryWithProgress,
  type AzkarItemWithState,
} from '../database/azkarRepository';
import {
  addCustomTasbeehPreset,
  getActiveTasbeehState,
  getRecentTasbeehSessions,
  getTasbeehDailyStats,
  getTasbeehPresets,
  recordTasbeehSession,
  saveActiveTasbeehState,
  type ActiveTasbeehState,
} from '../database/tasbeehRepository';
import { useAppStore } from './useAppStore';

interface AzkarTasbeehState {
  hydrated: boolean;
  categories: AzkarCategoryWithProgress[];
  favorites: AzkarItemWithState[];

  // Digital Tasbeeh state
  presets: TasbeehPresetDTO[];
  activeTasbeeh: ActiveTasbeehState;
  tasbeehStats: TasbeehDailyStatsDTO;
  tasbeehSessions: TasbeehSessionDTO[];

  hydrate: () => Promise<void>;
  refreshAzkarSummary: () => Promise<void>;
  recordAzkarTap: (azkarId: number, targetCount: number) => Promise<{
    completedCount: number;
    isCompleted: boolean;
  }>;
  resetCategoryToday: (categoryId: number) => Promise<void>;
  toggleFavorite: (azkarId: number) => Promise<boolean>;

  // Tasbeeh actions (persisted immediately to SQLite)
  incrementTasbeeh: () => Promise<{ reachedTarget: boolean; count: number }>;
  undoTasbeeh: () => Promise<void>;
  resetTasbeeh: () => Promise<void>;
  selectTasbeehPreset: (presetId: string) => Promise<void>;
  setTasbeehTarget: (targetCount: number) => Promise<void>;
  setTasbeehHaptics: (enabled: boolean) => Promise<void>;
  setTasbeehSound: (enabled: boolean) => Promise<void>;
  createCustomPreset: (textAr: string, defaultTarget: number) => Promise<void>;
}

const DEFAULT_ACTIVE_TASBEEH: ActiveTasbeehState = {
  activeDhikrId: 'subhanallah',
  currentCount: 0,
  targetCount: 33,
  hapticsEnabled: true,
  soundEnabled: false,
  updatedAt: new Date().toISOString(),
};

const DEFAULT_STATS: TasbeehDailyStatsDTO = {
  todayTotal: 0,
  allTimeTotal: 0,
  todaySessionsCount: 0,
};

export const useAzkarTasbeehStore = create<AzkarTasbeehState>((set, get) => ({
  hydrated: false,
  categories: [],
  favorites: [],
  presets: [],
  activeTasbeeh: DEFAULT_ACTIVE_TASBEEH,
  tasbeehStats: DEFAULT_STATS,
  tasbeehSessions: [],

  hydrate: async () => {
    await seedVerifiedAzkarIfNeeded();
    const [categories, favorites, presets, activeTasbeeh, tasbeehStats, tasbeehSessions] =
      await Promise.all([
        getAzkarCategoriesWithProgress(),
        getFavoriteAzkarItems(),
        getTasbeehPresets(),
        getActiveTasbeehState(),
        getTasbeehDailyStats(),
        getRecentTasbeehSessions(20),
      ]);

    set({
      hydrated: true,
      categories,
      favorites,
      presets,
      activeTasbeeh,
      tasbeehStats,
      tasbeehSessions,
    });
  },

  refreshAzkarSummary: async () => {
    const [categories, favorites] = await Promise.all([
      getAzkarCategoriesWithProgress(),
      getFavoriteAzkarItems(),
    ]);
    set({ categories, favorites });
    await useAppStore.getState().refreshHomeSummary();
  },

  recordAzkarTap: async (azkarId, targetCount) => {
    const result = await incrementAzkarRepetition(azkarId, targetCount);
    await get().refreshAzkarSummary();
    return result;
  },

  resetCategoryToday: async (categoryId) => {
    await resetAzkarCategoryProgress(categoryId);
    await get().refreshAzkarSummary();
  },

  toggleFavorite: async (azkarId) => {
    const isNowFavorite = await toggleAzkarFavorite(azkarId);
    const favorites = await getFavoriteAzkarItems();
    set({ favorites });
    return isNowFavorite;
  },

  incrementTasbeeh: async () => {
    const current = get().activeTasbeeh;
    const nextCount = current.currentCount + 1;
    const reachedTarget = nextCount === current.targetCount;

    const updated = await saveActiveTasbeehState({ currentCount: nextCount });
    const stats = await getTasbeehDailyStats();
    set({ activeTasbeeh: updated, tasbeehStats: stats });
    await useAppStore.getState().refreshHomeSummary();

    return { reachedTarget, count: nextCount };
  },

  undoTasbeeh: async () => {
    const current = get().activeTasbeeh;
    if (current.currentCount <= 0) return;

    const updated = await saveActiveTasbeehState({
      currentCount: current.currentCount - 1,
    });
    const stats = await getTasbeehDailyStats();
    set({ activeTasbeeh: updated, tasbeehStats: stats });
    await useAppStore.getState().refreshHomeSummary();
  },

  resetTasbeeh: async () => {
    const current = get().activeTasbeeh;
    if (current.currentCount > 0) {
      await recordTasbeehSession({
        dhikrId: current.activeDhikrId,
        count: current.currentCount,
        target: current.targetCount,
      });
    }

    const updated = await saveActiveTasbeehState({ currentCount: 0 });
    const [stats, sessions] = await Promise.all([
      getTasbeehDailyStats(),
      getRecentTasbeehSessions(20),
    ]);
    set({ activeTasbeeh: updated, tasbeehStats: stats, tasbeehSessions: sessions });
    await useAppStore.getState().refreshHomeSummary();
  },

  selectTasbeehPreset: async (presetId) => {
    const current = get().activeTasbeeh;
    if (current.activeDhikrId === presetId) return;

    // Persist current progress as a session before switching Dhikr so nothing is lost
    if (current.currentCount > 0) {
      await recordTasbeehSession({
        dhikrId: current.activeDhikrId,
        count: current.currentCount,
        target: current.targetCount,
      });
    }

    const preset = get().presets.find((p) => p.id === presetId);
    const updated = await saveActiveTasbeehState({
      activeDhikrId: presetId,
      currentCount: 0,
      targetCount: preset?.defaultTarget ?? 33,
    });
    const [stats, sessions] = await Promise.all([
      getTasbeehDailyStats(),
      getRecentTasbeehSessions(20),
    ]);
    set({ activeTasbeeh: updated, tasbeehStats: stats, tasbeehSessions: sessions });
    await useAppStore.getState().refreshHomeSummary();
  },

  setTasbeehTarget: async (targetCount) => {
    const updated = await saveActiveTasbeehState({ targetCount });
    set({ activeTasbeeh: updated });
  },

  setTasbeehHaptics: async (hapticsEnabled) => {
    const updated = await saveActiveTasbeehState({ hapticsEnabled });
    set({ activeTasbeeh: updated });
  },

  setTasbeehSound: async (soundEnabled) => {
    const updated = await saveActiveTasbeehState({ soundEnabled });
    set({ activeTasbeeh: updated });
  },

  createCustomPreset: async (textAr, defaultTarget) => {
    const created = await addCustomTasbeehPreset({ textAr, defaultTarget });
    const presets = await getTasbeehPresets();
    set({ presets });
    await get().selectTasbeehPreset(created.id);
  },
}));
