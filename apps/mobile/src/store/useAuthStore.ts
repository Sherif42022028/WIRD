import { WirdApiError } from '@wird/api-client';
import { create } from 'zustand';
import type { AuthUserDTO } from '@wird/shared-types';
import { listBookmarks, upsertBookmark } from '../database/bookmarksRepository';
import { getLocalSettings, updateLocalSettings } from '../database/settingsRepository';
import { initializeDatabase } from '../database/sqlite';
import { apiClient } from '../services/api';
import {
  clearSecureAuthSession,
  loadSecureAuthSession,
  saveSecureAuthSession,
} from '../services/secureTokenStorage';
import { useAppStore } from './useAppStore';
import { useQuranStore } from './useQuranStore';
import { useWorshipStore } from './useWorshipStore';

interface AuthStoreState {
  hydrated: boolean;
  user: AuthUserDTO | null;
  refreshToken: string | null;
  syncing: boolean;
  lastSyncAt: string | null;
  authError: string | null;
  syncMessage: string | null;

  hydrate: () => Promise<void>;
  login: (email: string, password: string) => Promise<boolean>;
  register: (name: string, email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  syncNow: () => Promise<boolean>;
  clearMessages: () => void;
}

async function readLastSyncAt(): Promise<string | null> {
  const db = await initializeDatabase();
  const row = await db.getFirstAsync<{ last_sync_at: string | null }>(
    'SELECT last_sync_at FROM sync_metadata WHERE id = 1;',
  );
  return row?.last_sync_at ?? null;
}

async function persistSyncMetadata(lastSyncAt: string, serverVersion: string): Promise<void> {
  const db = await initializeDatabase();
  await db.runAsync(
    `INSERT INTO sync_metadata (id, last_sync_at, server_version)
     VALUES (1, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       last_sync_at = excluded.last_sync_at,
       server_version = excluded.server_version;`,
    lastSyncAt,
    serverVersion,
  );
}

export const useAuthStore = create<AuthStoreState>((set, get) => ({
  hydrated: false,
  user: null,
  refreshToken: null,
  syncing: false,
  lastSyncAt: null,
  authError: null,
  syncMessage: null,

  clearMessages: () => set({ authError: null, syncMessage: null }),

  hydrate: async () => {
    if (get().hydrated) return;
    const [session, lastSyncAt] = await Promise.all([
      loadSecureAuthSession(),
      readLastSyncAt(),
    ]);
    set({
      hydrated: true,
      user: session.user,
      refreshToken: session.refreshToken,
      lastSyncAt,
    });
  },

  login: async (email, password) => {
    set({ authError: null });
    try {
      const res = await apiClient.login({ email: email.trim(), password });
      await saveSecureAuthSession({
        accessToken: res.tokens.accessToken,
        refreshToken: res.tokens.refreshToken,
        user: res.user,
      });
      set({ user: res.user, refreshToken: res.tokens.refreshToken, authError: null });
      return true;
    } catch (err) {
      set({
        authError: err instanceof Error ? err.message : 'Unable to sign in right now.',
      });
      return false;
    }
  },

  register: async (name, email, password) => {
    set({ authError: null });
    try {
      const res = await apiClient.register({
        name: name.trim(),
        email: email.trim(),
        password,
      });
      await saveSecureAuthSession({
        accessToken: res.tokens.accessToken,
        refreshToken: res.tokens.refreshToken,
        user: res.user,
      });
      set({ user: res.user, refreshToken: res.tokens.refreshToken, authError: null });
      return true;
    } catch (err) {
      set({
        authError: err instanceof Error ? err.message : 'Unable to create account right now.',
      });
      return false;
    }
  },

  logout: async () => {
    const rt = get().refreshToken;
    if (rt) {
      try {
        await apiClient.logout(rt);
      } catch {
        // Always clear local secure session even when offline
      }
    }
    await clearSecureAuthSession();
    set({ user: null, refreshToken: null, authError: null, syncMessage: null });
  },

  syncNow: async () => {
    const state = get();
    if (!state.user) return false;

    set({ syncing: true, syncMessage: null, authError: null });

    const runSyncRequest = async () => {
      const [localSettings, localBookmarks] = await Promise.all([
        getLocalSettings(),
        listBookmarks(),
      ]);
      const quranState = useQuranStore.getState().readingState;
      const appSummary = useAppStore.getState().homeSummary;
      const activeKhatmah = useWorshipStore.getState().activeKhatmah;

      return apiClient.syncUserData({
        clientTimestamp: new Date().toISOString(),
        settings: {
          language: localSettings.language,
          theme: localSettings.theme,
          fontSize: localSettings.fontSize,
          quranFontSize: localSettings.quranFontSize,
          updatedAt: localSettings.updatedAt,
        },
        bookmarks: localBookmarks,
        progress: {
          lastSurahId: quranState.lastSurahId,
          lastAyahNumber: quranState.lastAyahNumber,
          lastPageNumber: quranState.lastPageNumber,
          todayTasbeehCount: appSummary.todayTasbeehCount,
          activeKhatmahCompletedPages: activeKhatmah?.completedPages ?? 0,
          updatedAt: quranState.updatedAt ?? new Date().toISOString(),
        },
      });
    };

    try {
      let result;
      try {
        result = await runSyncRequest();
      } catch (err) {
        // Automatic single refresh-token rotation retry on 401
        if (err instanceof WirdApiError && err.statusCode === 401 && state.refreshToken) {
          const refreshed = await apiClient.refreshSession(state.refreshToken);
          await saveSecureAuthSession({
            accessToken: refreshed.tokens.accessToken,
            refreshToken: refreshed.tokens.refreshToken,
            user: refreshed.user,
          });
          set({ user: refreshed.user, refreshToken: refreshed.tokens.refreshToken });
          result = await runSyncRequest();
        } else {
          throw err;
        }
      }

      // Apply merged server bookmarks & settings into SQLite without wiping local data
      for (const bm of result.bookmarks) {
        await upsertBookmark({
          surahId: bm.surahId,
          ayahId: bm.ayahId,
          verseKey: bm.verseKey ?? `${bm.surahId}:${bm.ayahId}`,
          surahNameAr: bm.surahNameAr ?? null,
          pageNumber: bm.pageNumber,
          note: bm.note ?? null,
        });
      }

      if (result.settings) {
        await updateLocalSettings({
          language: result.settings.language,
          theme: result.settings.theme,
          fontSize: result.settings.fontSize,
          quranFontSize: result.settings.quranFontSize,
        });
      }

      await persistSyncMetadata(result.lastSyncAt, result.serverVersion);
      await useQuranStore.getState().hydrate();
      await useAppStore.getState().refreshHomeSummary();

      set({
        syncing: false,
        lastSyncAt: result.lastSyncAt,
        syncMessage: 'OK',
      });
      return true;
    } catch (err) {
      set({
        syncing: false,
        authError: err instanceof Error ? err.message : 'Cloud sync failed.',
      });
      return false;
    }
  },
}));
