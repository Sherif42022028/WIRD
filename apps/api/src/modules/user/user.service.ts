import crypto from 'node:crypto';
import type {
  BookmarkDTO,
  CloudSyncPayloadDTO,
  CloudSyncResultDTO,
  CloudSyncSettingsPayload,
  UserProgressDTO,
} from '@wird/shared-types';
import { getServerDb } from '../../database/serverStore';

interface RawBookmarkRow {
  id: string;
  surah_id: number;
  ayah_id: number;
  verse_key: string | null;
  surah_name_ar: string | null;
  page_number: number;
  note: string | null;
  created_at: string;
}

interface RawSettingsRow {
  language: string;
  theme: string;
  font_size: number;
  quran_font_size: number;
  updated_at: string;
}

interface RawProgressRow {
  last_surah_id: number | null;
  last_ayah_number: number | null;
  last_page_number: number | null;
  today_tasbeeh_count: number;
  active_khatmah_completed_pages: number;
  updated_at: string;
}

function mapBookmark(row: RawBookmarkRow): BookmarkDTO {
  return {
    id: row.id,
    surahId: row.surah_id,
    ayahId: row.ayah_id,
    verseKey: row.verse_key ?? undefined,
    surahNameAr: row.surah_name_ar,
    pageNumber: row.page_number,
    note: row.note,
    createdAt: row.created_at,
  };
}

export function listUserBookmarks(userId: string): BookmarkDTO[] {
  const db = getServerDb();
  const rows = db
    .prepare('SELECT * FROM user_bookmarks WHERE user_id = ? ORDER BY created_at DESC;')
    .all(userId) as unknown as RawBookmarkRow[];
  return rows.map(mapBookmark);
}

export function upsertUserBookmark(
  userId: string,
  input: {
    id?: string;
    surahId: number;
    ayahId: number;
    verseKey?: string;
    surahNameAr?: string | null;
    pageNumber: number;
    note?: string | null;
    createdAt?: string;
  },
): BookmarkDTO {
  const db = getServerDb();
  const now = new Date().toISOString();
  const id = input.id?.trim() || `bm_${crypto.randomUUID()}`;
  const createdAt = input.createdAt ?? now;

  db.prepare(`
    INSERT INTO user_bookmarks (
      id, user_id, surah_id, ayah_id, verse_key, surah_name_ar,
      page_number, note, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id, surah_id, ayah_id) DO UPDATE SET
      verse_key = COALESCE(excluded.verse_key, user_bookmarks.verse_key),
      surah_name_ar = COALESCE(excluded.surah_name_ar, user_bookmarks.surah_name_ar),
      page_number = excluded.page_number,
      note = excluded.note,
      updated_at = excluded.updated_at;
  `).run(
    id,
    userId,
    input.surahId,
    input.ayahId,
    input.verseKey ?? null,
    input.surahNameAr ?? null,
    input.pageNumber,
    input.note ?? null,
    createdAt,
    now,
  );

  const row = db
    .prepare('SELECT * FROM user_bookmarks WHERE user_id = ? AND surah_id = ? AND ayah_id = ?;')
    .get(userId, input.surahId, input.ayahId) as unknown as RawBookmarkRow;

  return mapBookmark(row);
}

export function removeUserBookmark(userId: string, bookmarkId: string): { deleted: boolean } {
  const db = getServerDb();
  const result = db
    .prepare('DELETE FROM user_bookmarks WHERE user_id = ? AND id = ?;')
    .run(userId, bookmarkId);
  return { deleted: Number(result.changes) > 0 };
}

export function getUserSettings(userId: string): CloudSyncSettingsPayload {
  const db = getServerDb();
  const row = db
    .prepare('SELECT * FROM user_settings WHERE user_id = ?;')
    .get(userId) as unknown as RawSettingsRow | undefined;

  if (!row) {
    const now = new Date().toISOString();
    return {
      language: 'ar',
      theme: 'dark',
      fontSize: 16,
      quranFontSize: 26,
      updatedAt: now,
    };
  }

  return {
    language: row.language === 'en' ? 'en' : 'ar',
    theme: row.theme === 'light' || row.theme === 'system' ? row.theme : 'dark',
    fontSize: row.font_size,
    quranFontSize: row.quran_font_size,
    updatedAt: row.updated_at,
  };
}

export function saveUserSettings(
  userId: string,
  settings: CloudSyncSettingsPayload,
): CloudSyncSettingsPayload {
  const db = getServerDb();
  const updatedAt = settings.updatedAt || new Date().toISOString();
  db.prepare(`
    INSERT INTO user_settings (user_id, language, theme, font_size, quran_font_size, updated_at)
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      language = excluded.language,
      theme = excluded.theme,
      font_size = excluded.font_size,
      quran_font_size = excluded.quran_font_size,
      updated_at = excluded.updated_at;
  `).run(
    userId,
    settings.language,
    settings.theme,
    settings.fontSize,
    settings.quranFontSize,
    updatedAt,
  );
  return getUserSettings(userId);
}

export function getUserProgress(userId: string): UserProgressDTO {
  const db = getServerDb();
  const row = db
    .prepare('SELECT * FROM user_progress WHERE user_id = ?;')
    .get(userId) as unknown as RawProgressRow | undefined;
  const bmCount = db
    .prepare('SELECT COUNT(*) AS count FROM user_bookmarks WHERE user_id = ?;')
    .get(userId) as { count: number };

  if (!row) {
    return {
      lastSurahId: null,
      lastAyahNumber: null,
      lastPageNumber: null,
      totalBookmarks: bmCount.count,
      todayTasbeehCount: 0,
      activeKhatmahCompletedPages: 0,
      updatedAt: new Date(0).toISOString(),
    };
  }

  return {
    lastSurahId: row.last_surah_id,
    lastAyahNumber: row.last_ayah_number,
    lastPageNumber: row.last_page_number,
    totalBookmarks: bmCount.count,
    todayTasbeehCount: row.today_tasbeeh_count,
    activeKhatmahCompletedPages: row.active_khatmah_completed_pages,
    updatedAt: row.updated_at,
  };
}

/**
 * Deterministic timestamp-based conflict resolution (Part 10):
 * Newer client timestamps win over older server records; newer server records are preserved.
 * Never overwrites newer local progress with stale server state.
 */
export function syncUserCloudData(
  userId: string,
  payload: CloudSyncPayloadDTO,
): CloudSyncResultDTO {
  const db = getServerDb();
  let conflictsResolved = 0;

  // 1. Settings sync (last-write-wins by ISO timestamp)
  const serverSettings = getUserSettings(userId);
  let finalSettings = serverSettings;
  if (payload.settings) {
    const clientMs = new Date(payload.settings.updatedAt).getTime();
    const serverMs = new Date(serverSettings.updatedAt).getTime();
    if (!Number.isFinite(serverMs) || clientMs >= serverMs) {
      finalSettings = saveUserSettings(userId, payload.settings);
    } else {
      conflictsResolved += 1;
    }
  }

  // 2. Bookmarks sync (idempotent union + explicit deletions)
  if (payload.deletedBookmarkIds && payload.deletedBookmarkIds.length > 0) {
    for (const delId of payload.deletedBookmarkIds) {
      removeUserBookmark(userId, delId);
    }
  }
  if (payload.bookmarks && payload.bookmarks.length > 0) {
    for (const bm of payload.bookmarks) {
      upsertUserBookmark(userId, bm);
    }
  }
  const mergedBookmarks = listUserBookmarks(userId);

  // 3. Reading / worship progress sync (newer timestamp wins; monotonic max for counts when equal)
  const serverProgress = getUserProgress(userId);
  if (payload.progress) {
    const clientMs = new Date(payload.progress.updatedAt).getTime();
    const serverMs = new Date(serverProgress.updatedAt).getTime();

    if (!Number.isFinite(serverMs) || clientMs >= serverMs) {
      db.prepare(`
        INSERT INTO user_progress (
          user_id, last_surah_id, last_ayah_number, last_page_number,
          today_tasbeeh_count, active_khatmah_completed_pages, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id) DO UPDATE SET
          last_surah_id = COALESCE(excluded.last_surah_id, user_progress.last_surah_id),
          last_ayah_number = COALESCE(excluded.last_ayah_number, user_progress.last_ayah_number),
          last_page_number = COALESCE(excluded.last_page_number, user_progress.last_page_number),
          today_tasbeeh_count = MAX(excluded.today_tasbeeh_count, user_progress.today_tasbeeh_count),
          active_khatmah_completed_pages = MAX(excluded.active_khatmah_completed_pages, user_progress.active_khatmah_completed_pages),
          updated_at = excluded.updated_at;
      `).run(
        userId,
        payload.progress.lastSurahId ?? serverProgress.lastSurahId,
        payload.progress.lastAyahNumber ?? serverProgress.lastAyahNumber,
        payload.progress.lastPageNumber ?? serverProgress.lastPageNumber,
        payload.progress.todayTasbeehCount ?? serverProgress.todayTasbeehCount,
        payload.progress.activeKhatmahCompletedPages ??
          serverProgress.activeKhatmahCompletedPages,
        payload.progress.updatedAt,
      );
    } else {
      conflictsResolved += 1;
    }
  }

  const finalProgress = getUserProgress(userId);
  const nowIso = new Date().toISOString();

  return {
    serverVersion: '0.7.0',
    lastSyncAt: nowIso,
    settings: finalSettings,
    bookmarks: mergedBookmarks,
    progress: finalProgress,
    conflictsResolved,
  };
}
