import { create } from 'zustand';
import type { AppLanguage, ThemePreference } from '@wird/shared-types';
import {
  getHomeLocalSummary,
  type HomeLocalSummary,
} from '../database/homeSummaryRepository';
import {
  getNotificationPreferences,
  setNotificationPreference,
  type NotificationCategoryKey,
  type NotificationPreferenceRecord,
} from '../database/notificationsRepository';
import {
  getPrayerPreferences,
  updatePrayerPreferences,
  type LocalPrayerPreferences,
} from '../database/prayerPreferencesRepository';
import {
  getLocalSettings,
  updateLocalSettings,
} from '../database/settingsRepository';
import {
  getDatabaseDiagnostics,
  initializeDatabase,
  type SqliteDiagnostics,
} from '../database/sqlite';
import { syncScheduledNotifications } from '../services/notificationScheduler';
import { configureRtl } from '../utils/rtl';

interface AppState {
  initialized: boolean;
  initializing: boolean;
  initError: string | null;
  language: AppLanguage;
  themePreference: ThemePreference;
  fontSize: number;
  quranFontSize: number;
  onboardingCompleted: boolean;
  displayName: string | null;
  dailyGoalPages: number | null;
  dailyGoalAyahs: number | null;
  rtlRestartRecommended: boolean;
  dbDiagnostics: SqliteDiagnostics | null;
  notificationPreferences: Record<NotificationCategoryKey, NotificationPreferenceRecord> | null;
  prayerPreferences: LocalPrayerPreferences | null;
  homeSummary: HomeLocalSummary;

  bootstrap: () => Promise<void>;
  refreshHomeSummary: () => Promise<void>;
  setThemePreference: (theme: ThemePreference) => Promise<void>;
  setLanguage: (language: AppLanguage) => Promise<void>;
  setFontSize: (fontSize: number) => Promise<void>;
  setQuranFontSize: (quranFontSize: number) => Promise<void>;
  setDisplayName: (displayName: string | null) => Promise<void>;
  setDailyGoal: (pages: number | null, ayahs: number | null) => Promise<void>;
  completeOnboarding: () => Promise<void>;
  resetOnboarding: () => Promise<void>;
  toggleNotificationCategory: (
    type: NotificationCategoryKey,
    enabled: boolean,
    scheduledTime?: string | null,
  ) => Promise<void>;
  savePrayerPreferences: (
    patch: Partial<Omit<LocalPrayerPreferences, 'updatedAt'>>,
  ) => Promise<void>;
}

const EMPTY_HOME_SUMMARY: HomeLocalSummary = {
  todayReadingSessions: 0,
  totalBookmarks: 0,
  todayTasbeehCount: 0,
  morningAzkarCompleted: 0,
  morningAzkarTotal: 0,
  eveningAzkarCompleted: 0,
  eveningAzkarTotal: 0,
  lastReadingPosition: null,
  lastSavedBookmark: null,
};

export const useAppStore = create<AppState>((set, get) => ({
  initialized: false,
  initializing: false,
  initError: null,
  language: 'ar',
  themePreference: 'dark',
  fontSize: 16,
  quranFontSize: 26,
  onboardingCompleted: false,
  displayName: null,
  dailyGoalPages: null,
  dailyGoalAyahs: null,
  rtlRestartRecommended: false,
  dbDiagnostics: null,
  notificationPreferences: null,
  prayerPreferences: null,
  homeSummary: EMPTY_HOME_SUMMARY,

  bootstrap: async () => {
    if (get().initialized || get().initializing) {
      return;
    }

    set({ initializing: true, initError: null });

    try {
      await initializeDatabase();
      const [settings, diagnostics, notifPrefs, prayerPrefs, homeSummary] = await Promise.all([
        getLocalSettings(),
        getDatabaseDiagnostics(),
        getNotificationPreferences(),
        getPrayerPreferences(),
        getHomeLocalSummary(),
      ]);

      const rtlChanged = configureRtl(settings.language);

      set({
        initialized: true,
        initializing: false,
        language: settings.language,
        themePreference: settings.theme,
        fontSize: settings.fontSize,
        quranFontSize: settings.quranFontSize,
        onboardingCompleted: settings.onboardingCompleted,
        displayName: settings.displayName,
        dailyGoalPages: settings.dailyGoalPages,
        dailyGoalAyahs: settings.dailyGoalAyahs,
        rtlRestartRecommended: rtlChanged,
        dbDiagnostics: diagnostics,
        notificationPreferences: notifPrefs,
        prayerPreferences: prayerPrefs,
        homeSummary,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to initialize local database';
      set({
        initializing: false,
        initError: message,
      });
    }
  },

  refreshHomeSummary: async () => {
    const homeSummary = await getHomeLocalSummary();
    set({ homeSummary });
  },

  setThemePreference: async (theme) => {
    set({ themePreference: theme });
    await updateLocalSettings({ theme });
  },

  setLanguage: async (language) => {
    const rtlChanged = configureRtl(language);
    set({ language, rtlRestartRecommended: rtlChanged });
    await updateLocalSettings({ language });
  },

  setFontSize: async (fontSize) => {
    const clamped = Math.max(13, Math.min(21, fontSize));
    set({ fontSize: clamped });
    await updateLocalSettings({ fontSize: clamped });
  },

  setQuranFontSize: async (quranFontSize) => {
    const clamped = Math.max(18, Math.min(42, quranFontSize));
    set({ quranFontSize: clamped });
    await updateLocalSettings({ quranFontSize: clamped });
  },

  setDisplayName: async (displayName) => {
    const normalized = displayName && displayName.trim().length > 0 ? displayName.trim() : null;
    set({ displayName: normalized });
    await updateLocalSettings({ displayName: normalized });
  },

  setDailyGoal: async (dailyGoalPages, dailyGoalAyahs) => {
    set({ dailyGoalPages, dailyGoalAyahs });
    await updateLocalSettings({ dailyGoalPages, dailyGoalAyahs });
  },

  completeOnboarding: async () => {
    set({ onboardingCompleted: true });
    await updateLocalSettings({ onboardingCompleted: true });
  },

  resetOnboarding: async () => {
    set({ onboardingCompleted: false });
    await updateLocalSettings({ onboardingCompleted: false });
  },

  toggleNotificationCategory: async (type, enabled, scheduledTime = null) => {
    const updated = await setNotificationPreference(type, enabled, scheduledTime);
    const current = get().notificationPreferences;
    if (current) {
      const nextPrefs = {
        ...current,
        [type]: updated,
      };
      set({ notificationPreferences: nextPrefs });
      await syncScheduledNotifications({
        preferences: nextPrefs,
        prayerPreferences: get().prayerPreferences,
        language: get().language,
      });
    }
  },

  savePrayerPreferences: async (patch) => {
    const updated = await updatePrayerPreferences(patch);
    set({ prayerPreferences: updated });
    const notifPrefs = get().notificationPreferences;
    if (notifPrefs) {
      await syncScheduledNotifications({
        preferences: notifPrefs,
        prayerPreferences: updated,
        language: get().language,
      });
    }
  },
}));
