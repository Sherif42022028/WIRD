import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import {
  darkTheme,
  getQuranLineHeight,
  lightTheme,
  palette,
} from '@wird/design-tokens';
import { SQLITE_MIGRATIONS } from '../src/database/migrations';

describe('WIRD Mobile — Phase 01 Foundation', () => {
  it('enforces exact WIRD design system color tokens', () => {
    expect(palette.primaryBackground).toBe('#0B211B');
    expect(palette.secondaryEmerald).toBe('#153B30');
    expect(palette.deepEmerald).toBe('#102A22');
    expect(palette.mutedGold).toBe('#C7A45B');
    expect(palette.softGold).toBe('#D8BE83');
    expect(palette.ivory).toBe('#F5F0E5');
    expect(palette.primaryTextDark).toBe('#F7F4EB');
    expect(palette.secondaryTextDark).toBe('#B9C5BD');
    expect(palette.lightBackground).toBe('#F5F0E5');
    expect(palette.lightSurface).toBe('#FFFFFF');
    expect(palette.darkSurface).toBe('#142F27');

    expect(darkTheme.colors.background).toBe('#0B211B');
    expect(lightTheme.colors.background).toBe('#F5F0E5');
    expect(getQuranLineHeight(26)).toBe(52);
  });

  it('executes SQLite migrations cleanly and enforces schema constraints', () => {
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

    const tables = db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name;",
      )
      .all() as Array<{ name: string }>;

    const tableNames = tables.map((t) => t.name);
    expect(tableNames).toEqual(
      expect.arrayContaining([
        'bookmarks',
        'downloaded_content',
        'khatmah_plans',
        'khatmah_progress',
        'local_settings',
        'notification_settings',
        'prayer_preferences',
        'reading_goals',
        'reading_sessions',
        'schema_migrations',
        'sync_metadata',
        'sync_queue',
        'tasbeeh_sessions',
      ]),
    );

    // Verify unique bookmark constraint prevents duplicates (Part 16 requirement)
    const now = new Date().toISOString();
    db.prepare(
      'INSERT INTO bookmarks (id, surah_id, ayah_id, page_number, created_at) VALUES (?, ?, ?, ?, ?);',
    ).run('bm-1', 1, 1, 1, now);

    expect(() =>
      db
        .prepare(
          'INSERT INTO bookmarks (id, surah_id, ayah_id, page_number, created_at) VALUES (?, ?, ?, ?, ?);',
        )
        .run('bm-2', 1, 1, 1, now),
    ).toThrow();

    // Verify local_settings persistence and singleton check
    db.prepare(
      `INSERT INTO local_settings (id, language, theme, font_size, quran_font_size, onboarding_completed, updated_at)
       VALUES (1, 'ar', 'dark', 16, 26, 0, ?);`,
    ).run(now);
    const settingsRow = db
      .prepare('SELECT language, theme FROM local_settings WHERE id = 1;')
      .get() as { language: string; theme: string };
    expect(settingsRow).toEqual({ language: 'ar', theme: 'dark' });

    db.close();
  });
});
