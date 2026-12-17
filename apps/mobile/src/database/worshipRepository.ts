import type { DailyWorshipDayDTO, DailyWorshipStatsDTO } from '@wird/shared-types';
import { getLocalDateKey } from './azkarRepository';
import { initializeDatabase } from './sqlite';

function dateKeyOffset(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return getLocalDateKey(d);
}

/**
 * Computes honest Daily, Weekly (7 days), Monthly (30 days), and Streak statistics
 * strictly from real persisted SQLite records (reading_sessions, azkar_daily_progress, tasbeeh_sessions).
 * Never invents or fabricates completion metrics.
 */
export async function getDailyWorshipStats(): Promise<DailyWorshipStatsDTO> {
  const db = await initializeDatabase();
  const oldest30Key = dateKeyOffset(29);

  const [readingRows, azkarRows, tasbeehRows] = await Promise.all([
    db.getAllAsync<{ day: string; sessions: number }>(
      `SELECT substr(created_at, 1, 10) AS day, COUNT(*) AS sessions
       FROM reading_sessions
       WHERE substr(created_at, 1, 10) >= ?
       GROUP BY day;`,
      oldest30Key,
    ),
    db.getAllAsync<{
      date_key: string;
      category_slug: string;
      done_count: number;
    }>(
      `SELECT p.date_key, i.category_slug, COUNT(*) AS done_count
       FROM azkar_daily_progress p
       INNER JOIN azkar_items i ON i.id = p.azkar_id
       WHERE p.is_completed = 1 AND p.date_key >= ?
       GROUP BY p.date_key, i.category_slug;`,
      oldest30Key,
    ),
    db.getAllAsync<{ day: string; total_count: number }>(
      `SELECT substr(created_at, 1, 10) AS day, SUM(count) AS total_count
       FROM tasbeeh_sessions
       WHERE substr(created_at, 1, 10) >= ?
       GROUP BY day;`,
      oldest30Key,
    ),
  ]);

  const readingByDay = new Map(readingRows.map((r) => [r.day, r.sessions]));
  const tasbeehByDay = new Map(tasbeehRows.map((r) => [r.day, r.total_count ?? 0]));
  const morningDays = new Set<string>();
  const eveningDays = new Set<string>();

  for (const r of azkarRows) {
    if (r.category_slug === 'morning' && r.done_count > 0) {
      morningDays.add(r.date_key);
    }
    if (r.category_slug === 'evening' && r.done_count > 0) {
      eveningDays.add(r.date_key);
    }
  }

  const buildDay = (key: string): DailyWorshipDayDTO => {
    const quranRead = (readingByDay.get(key) ?? 0) > 0;
    const morningAzkarDone = morningDays.has(key);
    const eveningAzkarDone = eveningDays.has(key);
    const tasbeehCount = tasbeehByDay.get(key) ?? 0;
    const tasbeehDone = tasbeehCount > 0;

    const completedTasks =
      (quranRead ? 1 : 0) +
      (morningAzkarDone ? 1 : 0) +
      (eveningAzkarDone ? 1 : 0) +
      (tasbeehDone ? 1 : 0);

    return {
      dateKey: key,
      quranRead,
      morningAzkarDone,
      eveningAzkarDone,
      tasbeehDone,
      tasbeehCount,
      completedTasks,
      totalTasks: 4,
    };
  };

  // Build 30-day window (most recent first for streak calculation)
  const last30Days: DailyWorshipDayDTO[] = [];
  for (let i = 0; i < 30; i++) {
    last30Days.push(buildDay(dateKeyOffset(i)));
  }

  const today = last30Days[0]!;
  const weeklyDays = last30Days.slice(0, 7).reverse(); // oldest -> today

  // Compute current active streak (if today has activity, start from today; else check consecutive days up to yesterday)
  let currentStreakDays = 0;
  const startIndex = today.completedTasks > 0 ? 0 : 1;
  for (let i = startIndex; i < last30Days.length; i++) {
    if (last30Days[i]!.completedTasks > 0) {
      currentStreakDays += 1;
    } else {
      break;
    }
  }

  const monthlyActiveDays = last30Days.filter((d) => d.completedTasks > 0).length;
  const monthlyTotalSessions = readingRows.reduce((sum, r) => sum + r.sessions, 0);

  return {
    today,
    currentStreakDays,
    weeklyDays,
    monthlyActiveDays,
    monthlyTotalSessions,
  };
}
