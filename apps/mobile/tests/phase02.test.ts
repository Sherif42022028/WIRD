import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { darkTheme, getTheme, lightTheme } from '@wird/design-tokens';
import { SQLITE_MIGRATIONS } from '../src/database/migrations';
import { getDictionary, interpolate, translations } from '../src/i18n/translations';
import {
  formatGregorianDate,
  formatReliableHijriDate,
  getTimeOfDayPeriod,
} from '../src/utils/date';

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectKeys(v as Record<string, unknown>, path));
    } else {
      keys.push(path);
    }
  }
  return keys.sort();
}

function createMigratedTestDb(): DatabaseSync {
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

describe('WIRD Mobile — Phase 02 Design System, Onboarding, Home & Settings', () => {
  it('provides complete dark and light themes with restrained gold and hero tokens', () => {
    expect(getTheme('dark')).toBe(darkTheme);
    expect(getTheme('light')).toBe(lightTheme);

    expect(darkTheme.colors.background).toBe('#0B211B');
    expect(darkTheme.colors.accent).toBe('#C7A45B');
    expect(darkTheme.colors.goldBorder).toBeTruthy();
    expect(darkTheme.colors.heroGradient).toEqual(['#153B30', '#102A22']);

    expect(lightTheme.colors.background).toBe('#F5F0E5');
    expect(lightTheme.colors.surface).toBe('#FFFFFF');
    expect(lightTheme.colors.goldBorder).toBeTruthy();
    expect(lightTheme.elevation.card.elevation).toBeGreaterThan(0);
  });

  it('maintains 100% translation key parity between Arabic (RTL) and English (LTR)', () => {
    const arKeys = collectKeys(translations.ar as unknown as Record<string, unknown>);
    const enKeys = collectKeys(translations.en as unknown as Record<string, unknown>);

    expect(arKeys).toEqual(enKeys);
    expect(arKeys.length).toBeGreaterThan(100);
    expect(getDictionary('ar').brand.name).toBe('وِرد');
    expect(getDictionary('en').brand.name).toBe('WIRD');
    expect(interpolate(translations.en.onboarding.stepOf, { current: 2, total: 5 })).toBe(
      'Step 2 of 5',
    );
  });

  it('applies SQLite migration v1 and v2 cleanly and persists onboarding, settings, goals, and notifications', () => {
    const db = createMigratedTestDb();
    const now = new Date().toISOString();

    // Verify migration versions 1 and 2 are recorded (forward-compatible with later phases)
    const versions = db
      .prepare('SELECT version FROM schema_migrations ORDER BY version ASC;')
      .all() as Array<{ version: number }>;
    expect(versions.map((v) => v.version)).toEqual(expect.arrayContaining([1, 2]));

    // Seed singleton rows as sqlite.ts does
    db.prepare(
      `INSERT OR IGNORE INTO local_settings
        (id, language, theme, font_size, quran_font_size, onboarding_completed, updated_at)
       VALUES (1, 'ar', 'dark', 16, 26, 0, ?);`,
    ).run(now);
    db.prepare(
      `INSERT OR IGNORE INTO prayer_preferences
        (id, calculation_method, madhab, manual_adjustments_json, updated_at)
       VALUES (1, 'MWL', 'shafi', '{}', ?);`,
    ).run(now);

    // 1. Verify empty home state produces zero real counts and no bookmark
    const sessions = db.prepare('SELECT COUNT(*) as count FROM reading_sessions;').get() as {
      count: number;
    };
    const bookmarks = db.prepare('SELECT COUNT(*) as count FROM bookmarks;').get() as {
      count: number;
    };
    const tasbeeh = db.prepare('SELECT SUM(count) as total FROM tasbeeh_sessions;').get() as {
      total: number | null;
    };
    expect(sessions.count).toBe(0);
    expect(bookmarks.count).toBe(0);
    expect(tasbeeh.total).toBeNull();

    // 2. Verify onboarding completion, theme, language, display name & daily goal persist
    db.prepare(
      `UPDATE local_settings
       SET language = ?, theme = ?, onboarding_completed = 1,
           display_name = ?, daily_goal_pages = ?, daily_goal_ayahs = ?, updated_at = ?
       WHERE id = 1;`,
    ).run('en', 'light', 'Abdullah', 4, 40, now);

    const updatedSettings = db
      .prepare(
        `SELECT language, theme, onboarding_completed, display_name, daily_goal_pages, daily_goal_ayahs
         FROM local_settings WHERE id = 1;`,
      )
      .get() as {
      language: string;
      theme: string;
      onboarding_completed: number;
      display_name: string;
      daily_goal_pages: number;
      daily_goal_ayahs: number;
    };

    expect(updatedSettings).toEqual({
      language: 'en',
      theme: 'light',
      onboarding_completed: 1,
      display_name: 'Abdullah',
      daily_goal_pages: 4,
      daily_goal_ayahs: 40,
    });

    // 3. Verify notification category upsert persistence
    db.prepare(
      `INSERT INTO notification_settings (id, notification_type, enabled, scheduled_time, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(notification_type) DO UPDATE SET enabled = excluded.enabled, updated_at = excluded.updated_at;`,
    ).run('notif_morning_azkar', 'morning_azkar', 1, '06:00', now);

    const notifRow = db
      .prepare('SELECT enabled FROM notification_settings WHERE notification_type = ?;')
      .get('morning_azkar') as { enabled: number };
    expect(notifRow.enabled).toBe(1);

    // 4. Verify prayer preferences persistence
    db.prepare(
      `UPDATE prayer_preferences
       SET calculation_method = ?, madhab = ?, city_name = ?, updated_at = ?
       WHERE id = 1;`,
    ).run('EGYPTIAN', 'hanafi', 'Cairo', now);

    const prayerRow = db
      .prepare('SELECT calculation_method, madhab, city_name FROM prayer_preferences WHERE id = 1;')
      .get() as { calculation_method: string; madhab: string; city_name: string };
    expect(prayerRow).toEqual({
      calculation_method: 'EGYPTIAN',
      madhab: 'hanafi',
      city_name: 'Cairo',
    });

    db.close();
  });

  it('computes greetings and reliable Hijri/Gregorian dates without hardcoded values', () => {
    expect(getTimeOfDayPeriod(new Date(2026, 11, 15, 7, 30))).toBe('morning');
    expect(getTimeOfDayPeriod(new Date(2026, 11, 15, 14, 0))).toBe('afternoon');
    expect(getTimeOfDayPeriod(new Date(2026, 11, 15, 21, 0))).toBe('evening');

    const sampleDate = new Date(2026, 11, 15, 10, 0);
    expect(formatGregorianDate(sampleDate, 'ar').length).toBeGreaterThan(4);
    expect(formatGregorianDate(sampleDate, 'en').length).toBeGreaterThan(4);

    const hijriAr = formatReliableHijriDate(sampleDate, 'ar');
    if (hijriAr !== null) {
      expect(hijriAr.length).toBeGreaterThan(4);
    }
  });
});
