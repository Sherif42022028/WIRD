import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { VERIFIED_AZKAR_DATASET } from '../src/data/azkarDataset';
import { SQLITE_MIGRATIONS } from '../src/database/migrations';

function createMigratedV4Db(): DatabaseSync {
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

describe('WIRD Mobile — Phase 04 Azkar & Digital Tasbeeh Persistence', () => {
  it('verifies the Hisn al-Muslim dataset covers all 10 categories with APPROVED sourced items only', () => {
    expect(VERIFIED_AZKAR_DATASET.categories).toHaveLength(10);
    expect(VERIFIED_AZKAR_DATASET.items.length).toBeGreaterThanOrEqual(25);
    expect(VERIFIED_AZKAR_DATASET.tasbeehPresets.length).toBeGreaterThanOrEqual(6);

    const categoryIds = new Set(VERIFIED_AZKAR_DATASET.categories.map((c) => c.id));
    for (const item of VERIFIED_AZKAR_DATASET.items) {
      expect(item.reviewStatus).toBe('APPROVED');
      expect(categoryIds.has(item.categoryId)).toBe(true);
      expect(item.textAr.trim().length).toBeGreaterThan(3);
      expect(item.repetitions).toBeGreaterThanOrEqual(1);
      expect(item.reference.trim().length).toBeGreaterThan(3);
      expect(item.sourceBook.trim().length).toBeGreaterThan(3);
    }
  });

  it('applies SQLite v4 migration and persists Azkar progress, favorites, and Tasbeeh counter accurately', () => {
    const db = createMigratedV4Db();
    const now = new Date().toISOString();
    const dateKey = now.slice(0, 10);

    // Seed verified categories and items
    const insertCat = db.prepare(
      'INSERT INTO azkar_categories (id, slug, title_ar, title_en, icon, sort_order) VALUES (?, ?, ?, ?, ?, ?);',
    );
    for (const cat of VERIFIED_AZKAR_DATASET.categories) {
      insertCat.run(cat.id, cat.slug, cat.titleAr, cat.titleEn, cat.icon, cat.sortOrder);
    }

    const insertItem = db.prepare(
      `INSERT INTO azkar_items (
         id, category_id, category_slug, text_ar, translation_en,
         repetitions, reference, source_book, grading, content_version,
         review_status, sort_order
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    );
    for (const item of VERIFIED_AZKAR_DATASET.items) {
      insertItem.run(
        item.id,
        item.categoryId,
        item.categorySlug,
        item.textAr,
        item.translationEn ?? null,
        item.repetitions,
        item.reference,
        item.sourceBook,
        item.grading ?? null,
        item.contentVersion,
        item.reviewStatus,
        item.sortOrder,
      );
    }

    // 1. Azkar daily repetition tracking persists
    db.prepare(
      `INSERT INTO azkar_daily_progress (date_key, azkar_id, completed_count, target_count, is_completed, updated_at)
       VALUES (?, 104, 3, 3, 1, ?);`,
    ).run(dateKey, now);

    const prog = db
      .prepare('SELECT completed_count, is_completed FROM azkar_daily_progress WHERE date_key = ? AND azkar_id = 104;')
      .get(dateKey) as { completed_count: number; is_completed: number };
    expect(prog).toEqual({ completed_count: 3, is_completed: 1 });

    // 2. Azkar favorite persists
    db.prepare('INSERT INTO azkar_favorites (azkar_id, created_at) VALUES (103, ?);').run(now);
    const favCount = db.prepare('SELECT COUNT(*) as c FROM azkar_favorites;').get() as { c: number };
    expect(favCount.c).toBe(1);

    // 3. Tasbeeh counter persists accurately (increment, undo, reset with session logging)
    db.prepare(
      `INSERT INTO tasbeeh_active_state (id, active_dhikr_id, current_count, target_count, haptics_enabled, sound_enabled, updated_at)
       VALUES (1, 'subhanallah', 0, 33, 1, 0, ?);`,
    ).run(now);

    // Simulate 33 taps then 1 undo -> 32
    db.prepare('UPDATE tasbeeh_active_state SET current_count = 33 WHERE id = 1;').run();
    db.prepare('UPDATE tasbeeh_active_state SET current_count = current_count - 1 WHERE id = 1;').run();

    const activeAfterUndo = db
      .prepare('SELECT current_count, target_count FROM tasbeeh_active_state WHERE id = 1;')
      .get() as { current_count: number; target_count: number };
    expect(activeAfterUndo).toEqual({ current_count: 32, target_count: 33 });

    // Save session & reset active count
    db.prepare(
      'INSERT INTO tasbeeh_sessions (id, dhikr_id, count, target, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?);',
    ).run('ts_1', 'subhanallah', 32, 33, now, now);
    db.prepare('UPDATE tasbeeh_active_state SET current_count = 0 WHERE id = 1;').run();

    const todaySum = db
      .prepare('SELECT SUM(count) as total FROM tasbeeh_sessions WHERE created_at LIKE ?;')
      .get(`${dateKey}%`) as { total: number };
    expect(todaySum.total).toBe(32);

    db.close();
  });
});
