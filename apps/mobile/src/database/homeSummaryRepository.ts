import { getLocalDateKey } from './azkarRepository';
import { getQuranReadingState } from './readingProgressRepository';
import { initializeDatabase } from './sqlite';
import { getTasbeehDailyStats } from './tasbeehRepository';

export interface LastReadingSummary {
  surahId: number;
  surahNameAr: string | null;
  surahNameEn: string | null;
  ayahNumber: number;
  verseKey: string;
  pageNumber: number | null;
  juzNumber: number | null;
}

export interface HomeLocalSummary {
  todayReadingSessions: number;
  totalBookmarks: number;
  todayTasbeehCount: number;
  morningAzkarCompleted: number;
  morningAzkarTotal: number;
  eveningAzkarCompleted: number;
  eveningAzkarTotal: number;
  lastReadingPosition: LastReadingSummary | null;
  lastSavedBookmark: {
    surahId: number;
    ayahId: number;
    surahNameAr: string | null;
    pageNumber: number;
  } | null;
}

/**
 * Reads genuine local worship, Azkar, Tasbeeh, and Quran metrics from SQLite.
 * Returns zero counts and null pointers when no local activity exists—never fabricates data.
 */
export async function getHomeLocalSummary(): Promise<HomeLocalSummary> {
  const db = await initializeDatabase();
  const dateKey = getLocalDateKey();

  const [sessionsRow, bookmarksRow, tasbeehStats, lastBookmarkRow, readingState, azkarRows] =
    await Promise.all([
      db.getFirstAsync<{ count: number }>(
        `SELECT COUNT(*) as count FROM reading_sessions WHERE created_at LIKE ?;`,
        `${dateKey}%`,
      ),
      db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM bookmarks;'),
      getTasbeehDailyStats(dateKey),
      db.getFirstAsync<{
        surah_id: number;
        ayah_id: number;
        surah_name_ar: string | null;
        page_number: number;
      }>(
        `SELECT surah_id, ayah_id, surah_name_ar, page_number
         FROM bookmarks ORDER BY created_at DESC LIMIT 1;`,
      ),
      getQuranReadingState(),
      db.getAllAsync<{
        category_slug: string;
        total: number;
        done: number;
      }>(
        `SELECT
           i.category_slug,
           COUNT(i.id) as total,
           SUM(CASE WHEN COALESCE(p.is_completed, 0) = 1 THEN 1 ELSE 0 END) as done
         FROM azkar_items i
         LEFT JOIN azkar_daily_progress p
           ON p.azkar_id = i.id AND p.date_key = ?
         WHERE i.review_status = 'APPROVED'
           AND i.category_slug IN ('morning', 'evening')
         GROUP BY i.category_slug;`,
        dateKey,
      ),
    ]);

  const morningRow = azkarRows.find((r) => r.category_slug === 'morning');
  const eveningRow = azkarRows.find((r) => r.category_slug === 'evening');

  const lastReadingPosition: LastReadingSummary | null =
    readingState.lastSurahId && readingState.lastAyahNumber
      ? {
          surahId: readingState.lastSurahId,
          surahNameAr: readingState.lastSurahNameAr,
          surahNameEn: readingState.lastSurahNameEn,
          ayahNumber: readingState.lastAyahNumber,
          verseKey:
            readingState.lastVerseKey ??
            `${readingState.lastSurahId}:${readingState.lastAyahNumber}`,
          pageNumber: readingState.lastPageNumber,
          juzNumber: readingState.lastJuzNumber,
        }
      : null;

  return {
    todayReadingSessions: sessionsRow?.count ?? 0,
    totalBookmarks: bookmarksRow?.count ?? 0,
    todayTasbeehCount: tasbeehStats.todayTotal,
    morningAzkarCompleted: morningRow?.done ?? 0,
    morningAzkarTotal: morningRow?.total ?? 0,
    eveningAzkarCompleted: eveningRow?.done ?? 0,
    eveningAzkarTotal: eveningRow?.total ?? 0,
    lastReadingPosition,
    lastSavedBookmark: lastBookmarkRow
      ? {
          surahId: lastBookmarkRow.surah_id,
          ayahId: lastBookmarkRow.ayah_id,
          surahNameAr: lastBookmarkRow.surah_name_ar,
          pageNumber: lastBookmarkRow.page_number,
        }
      : null,
  };
}
