import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { computeKhatmahMetrics } from '../src/database/khatmahMath';
import { SQLITE_MIGRATIONS } from '../src/database/migrations';
import {
  MAJOR_CITIES,
  calculateDayPrayers,
  calculateMonthlyTimetable,
  calculateQiblaInfo,
  formatHHMM12Hour,
  formatPrayerClock,
  getNextPrayer,
} from '../src/services/prayerEngine';
import {
  computeQiblaGuidance,
  computeTiltCompensatedHeading,
  smoothHeading,
} from '../src/services/qiblaCompassMath';

function createMigratedV6Db(): DatabaseSync {
  const db = new DatabaseSync(':memory:');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

  for (const migration of SQLITE_MIGRATIONS) {
    for (const stmt of migration.statements) {
      db.exec(stmt);
    }
    db.prepare(
      'INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?);',
    ).run(migration.version, migration.name, new Date().toISOString());
  }

  return db;
}

describe('WIRD Mobile — Phase 06 Prayer Engine, Qibla, Khatmah & SQLite v6', () => {
  it('calculates chronological offline prayer times, madhab differences, manual adjustments, and monthly timetables', () => {
    const cairo = MAJOR_CITIES.find((c) => c.id === 'cairo')!;
    const date = new Date(2026, 5, 15, 12, 0, 0);

    const shafi = calculateDayPrayers(date, cairo, 'EGYPTIAN', 'shafi');
    const hanafi = calculateDayPrayers(date, cairo, 'EGYPTIAN', 'hanafi');
    const adjusted = calculateDayPrayers(date, cairo, 'EGYPTIAN', 'shafi', { fajr: 5 });

    expect(shafi.fajr.getTime()).toBeLessThan(shafi.sunrise.getTime());
    expect(shafi.sunrise.getTime()).toBeLessThan(shafi.dhuhr.getTime());
    expect(shafi.dhuhr.getTime()).toBeLessThan(shafi.asr.getTime());
    expect(shafi.asr.getTime()).toBeLessThan(shafi.maghrib.getTime());
    expect(shafi.maghrib.getTime()).toBeLessThan(shafi.isha.getTime());

    // Hanafi Asr is later than Shafi Asr
    expect(hanafi.asr.getTime()).toBeGreaterThan(shafi.asr.getTime());

    // Manual +5 minute adjustment on Fajr shifts by exactly 5 minutes
    expect(Math.round((adjusted.fajr.getTime() - shafi.fajr.getTime()) / 60_000)).toBe(5);

    // Monthly timetable for June 2026 has 30 days
    const june = calculateMonthlyTimetable(2026, 5, cairo, 'EGYPTIAN', 'shafi');
    expect(june).toHaveLength(30);

    // Late night rollover after Isha targets tomorrow's Fajr
    const lateNight = new Date(shafi.isha.getTime() + 60 * 60_000);
    const next = getNextPrayer(lateNight, cairo, 'EGYPTIAN', 'shafi');
    expect(next.name).toBe('fajr');
    expect(next.isTomorrow).toBe(true);
    expect(next.remainingSeconds).toBeGreaterThan(0);
  });

  it('computes verified Qibla bearing and Kaaba distance for Cairo and New York', () => {
    const cairoQibla = calculateQiblaInfo(30.0444, 31.2357);
    expect(cairoQibla.bearingDegrees).toBeGreaterThan(130);
    expect(cairoQibla.bearingDegrees).toBeLessThan(142);
    expect(cairoQibla.cardinalDirection).toBe('SE');
    expect(cairoQibla.distanceToKaabaKm).toBeGreaterThan(1200);

    const nyQibla = calculateQiblaInfo(40.7128, -74.006);
    expect(nyQibla.bearingDegrees).toBeGreaterThan(50);
    expect(nyQibla.bearingDegrees).toBeLessThan(65);
    expect(nyQibla.cardinalDirection).toBe('NE');
  });

  it('calculates dynamic Khatmah daily target from remaining pages and remaining days', () => {
    const now = new Date(2026, 0, 1);
    const fresh30 = computeKhatmahMetrics({
      completedPages: 0,
      targetDate: '2026-01-31',
      now,
    });
    expect(fresh30.remainingPages).toBe(604);
    expect(fresh30.daysRemaining).toBe(30);
    expect(fresh30.dailyTargetPages).toBe(21);
    expect(fresh30.currentPage).toBe(1);

    const midway = computeKhatmahMetrics({
      completedPages: 304,
      targetDate: '2026-01-11',
      now,
    });
    expect(midway.remainingPages).toBe(300);
    expect(midway.daysRemaining).toBe(10);
    expect(midway.dailyTargetPages).toBe(30);
    expect(midway.completedJuz).toBe(15);

    const finished = computeKhatmahMetrics({
      completedPages: 604,
      targetDate: '2026-01-31',
      now,
    });
    expect(finished.remainingPages).toBe(0);
    expect(finished.dailyTargetPages).toBe(0);
    expect(finished.completedJuz).toBe(30);
  });

  it('applies SQLite migrations v1 through v6 and persists Khatmah plans and progress', () => {
    const db = createMigratedV6Db();
    const now = new Date().toISOString();

    const versions = db
      .prepare('SELECT version FROM schema_migrations ORDER BY version ASC;')
      .all() as Array<{ version: number }>;
    expect(versions.map((v) => v.version)).toEqual([1, 2, 3, 4, 5, 6]);

    db.prepare(`
      INSERT INTO khatmah_plans (
        id, title, start_date, target_date, status, current_page,
        daily_target_pages, reminder_enabled, reminder_time, created_at, updated_at
      ) VALUES ('k1', 'ختمة رمضان', '2026-03-01', '2026-03-31', 'ACTIVE', 21, 20, 1, '21:00', ?, ?);
    `).run(now, now);

    db.prepare(`
      INSERT INTO khatmah_progress (id, plan_id, completed_pages, updated_at)
      VALUES ('kp1', 'k1', 20, ?);
    `).run(now);

    const row = db
      .prepare(
        `SELECT p.title, p.current_page, pr.completed_pages
         FROM khatmah_plans p
         INNER JOIN khatmah_progress pr ON pr.plan_id = p.id
         WHERE p.id = 'k1';`,
      )
      .get() as { title: string; current_page: number; completed_pages: number };

    expect(row).toEqual({
      title: 'ختمة رمضان',
      current_page: 21,
      completed_pages: 20,
    });

    db.close();
  });

  it('computes accurate non-mirrored 3D tilt-compensated Qibla compass headings and turn directions', () => {
    const flatAccel = { x: 0, y: 0, z: 1 };

    // Facing North (+Y points North): magnetic vector along +Y
    expect(Math.round(computeTiltCompensatedHeading({ x: 0, y: 30, z: -20 }, flatAccel))).toBe(0);
    // Facing East (+Y points East => North is to the left along -X)
    expect(Math.round(computeTiltCompensatedHeading({ x: -30, y: 0, z: -20 }, flatAccel))).toBe(90);
    // Facing South (+Y points South => North is behind along -Y)
    expect(Math.round(computeTiltCompensatedHeading({ x: 0, y: -30, z: -20 }, flatAccel))).toBe(180);
    // Facing West (+Y points West => North is to the right along +X)
    expect(Math.round(computeTiltCompensatedHeading({ x: 30, y: 0, z: -20 }, flatAccel))).toBe(270);

    // Tilted 45° up in user's hand while facing East (gravity splits between +Y and +Z)
    const tiltedAccel = { x: 0, y: Math.SQRT1_2, z: Math.SQRT1_2 };
    const tiltedMagEast = { x: -30, y: -20 * Math.SQRT1_2, z: -20 * Math.SQRT1_2 };
    expect(Math.round(computeTiltCompensatedHeading(tiltedMagEast, tiltedAccel))).toBe(90);

    // Cairo Qibla ~136°: facing North (0°) -> turn RIGHT 136°; facing South (180°) -> turn LEFT 44°
    const fromNorth = computeQiblaGuidance(0, 136);
    expect(fromNorth.direction).toBe('right');
    expect(fromNorth.absTurnDeg).toBe(136);
    expect(fromNorth.needleRotationDeg).toBe(136);

    const fromSouth = computeQiblaGuidance(180, 136);
    expect(fromSouth.direction).toBe('left');
    expect(fromSouth.absTurnDeg).toBe(44);

    const aligned = computeQiblaGuidance(134, 136);
    expect(aligned.direction).toBe('aligned');

    // Wrap-safe smoothing across 358° -> 2° (must cross 0°, not swing backward through 180°)
    const wrapped = smoothHeading(358, 2, 0.5);
    expect(Math.round(wrapped) % 360).toBe(0);
  });

  it('formats prayer and reminder clocks deterministically in 12-hour AM/PM (ص/م) format', () => {
    expect(formatPrayerClock(new Date(2026, 0, 1, 0, 5), 'ar')).toBe('12:05 ص');
    expect(formatPrayerClock(new Date(2026, 0, 1, 5, 14), 'ar')).toBe('5:14 ص');
    expect(formatPrayerClock(new Date(2026, 0, 1, 12, 5), 'ar')).toBe('12:05 م');
    expect(formatPrayerClock(new Date(2026, 0, 1, 17, 4), 'ar')).toBe('5:04 م');
    expect(formatPrayerClock(new Date(2026, 0, 1, 17, 4), 'en')).toBe('5:04 PM');
    expect(formatHHMM12Hour('16:30', 'ar')).toBe('4:30 م');
    expect(formatHHMM12Hour('06:30', 'en')).toBe('6:30 AM');
    expect(formatHHMM12Hour('22:00', 'ar')).toBe('10:00 م');
  });
});
