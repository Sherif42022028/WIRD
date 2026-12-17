import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { SQLITE_MIGRATIONS } from '../src/database/migrations';

function createMigratedV3Db(): DatabaseSync {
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

describe('WIRD Mobile — Phase 03 Quran SQLite, Offline Cache, Bookmarks & Progress', () => {
  it('runs migrations v1, v2, and v3 without breaking existing bookmarks or settings', () => {
    const db = new DatabaseSync(':memory:');
    db.exec('PRAGMA foreign_keys = ON;');
    db.exec(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        applied_at TEXT NOT NULL
      );
    `);

    // Apply v1 & v2 first and insert an existing user bookmark
    for (const migration of SQLITE_MIGRATIONS.slice(0, 2)) {
      for (const stmt of migration.statements) {
        db.exec(stmt);
      }
      db.prepare(
        'INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?);',
      ).run(migration.version, migration.name, new Date().toISOString());
    }

    const now = new Date().toISOString();
    db.prepare(
      'INSERT INTO bookmarks (id, surah_id, ayah_id, page_number, note, created_at) VALUES (?, ?, ?, ?, ?, ?);',
    ).run('bm_existing', 2, 255, 42, 'Saved before v3', now);

    // Apply v3 migration
    const v3 = SQLITE_MIGRATIONS[2]!;
    for (const stmt of v3.statements) {
      db.exec(stmt);
    }
    db.prepare(
      'INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?);',
    ).run(v3.version, v3.name, now);

    // Existing bookmark must remain intact after migration v3
    const existing = db
      .prepare('SELECT id, surah_id, ayah_id, note FROM bookmarks WHERE id = ?;')
      .get('bm_existing') as { id: string; surah_id: number; ayah_id: number; note: string };
    expect(existing).toEqual({
      id: 'bm_existing',
      surah_id: 2,
      ayah_id: 255,
      note: 'Saved before v3',
    });

    const versions = db
      .prepare('SELECT version FROM schema_migrations ORDER BY version ASC;')
      .all() as Array<{ version: number }>;
    expect(versions.map((v) => v.version)).toEqual([1, 2, 3]);

    db.close();
  });

  it('persists cached Surahs, verbatim Ayahs, translations, tafsirs, bookmarks, and reading state without duplicates', () => {
    const db = createMigratedV3Db();
    const now = new Date().toISOString();

    // Fixture string purely for SQLite persistence & search testing (never displayed as Quranic verse)
    const testArabicPayload = 'نص اختباري للتحقق من التخزين المحلي دون تعديل';

    const insertSurah = db.prepare(`
      INSERT INTO quran_surahs (
        id, name_ar, name_simple, name_en, name_en_translation, transliteration,
        revelation_type, ayah_count, page_start, page_end, bismillah_pre,
        source_id, source_name, content_version, edition_script,
        verification_status, license_info, attribution, imported_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET imported_at = excluded.imported_at;
    `);

    // Upsert twice to verify idempotency (zero duplicate imports)
    for (let i = 0; i < 2; i++) {
      insertSurah.run(
        1,
        'الفاتحة',
        'Al-Fatihah',
        'The Opener',
        'The Opener',
        'Al-Fatihah',
        'meccan',
        7,
        1,
        1,
        0,
        'quran-foundation:prelive:v4',
        'Quran Foundation Content API v4',
        'v4',
        'uthmani',
        'VERIFIED',
        'Quran Foundation Terms',
        'Quran Foundation',
        now,
      );
    }

    const surahCount = db.prepare('SELECT COUNT(*) as c FROM quran_surahs;').get() as {
      c: number;
    };
    expect(surahCount.c).toBe(1);

    // Upsert cached Ayah & translation
    db.prepare(`
      INSERT INTO quran_ayahs (
        id, verse_key, surah_id, ayah_number, text_uthmani, page_number, juz_number,
        hizb_number, rub_number, source_id, source_name, content_version,
        edition_script, verification_status, license_info, attribution, imported_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
    `).run(
      1,
      '1:1',
      1,
      1,
      testArabicPayload,
      1,
      1,
      1,
      1,
      'quran-foundation:prelive:v4',
      'Quran Foundation Content API v4',
      'v4',
      'uthmani',
      'VERIFIED',
      'Quran Foundation Terms',
      'Quran Foundation',
      now,
    );

    db.prepare(`
      INSERT INTO quran_ayah_translations (
        verse_key, translation_id, resource_name, translated_text, footnotes_json, source_name, imported_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?);
    `).run(
      '1:1',
      131,
      'Clear Quran',
      'Test translation lookup text',
      JSON.stringify([{ id: '1', number: '1', text: 'Note' }]),
      'Quran Foundation Content API v4',
      now,
    );

    // Local offline search over cached Arabic & translation
    const arMatches = db
      .prepare('SELECT verse_key, text_uthmani FROM quran_ayahs WHERE text_uthmani LIKE ?;')
      .all('%التخزين المحلي%') as Array<{ verse_key: string; text_uthmani: string }>;
    expect(arMatches).toHaveLength(1);
    expect(arMatches[0]?.text_uthmani).toBe(testArabicPayload);

    const trMatches = db
      .prepare('SELECT verse_key FROM quran_ayah_translations WHERE translated_text LIKE ?;')
      .all('%lookup%') as Array<{ verse_key: string }>;
    expect(trMatches).toHaveLength(1);
    expect(trMatches[0]?.verse_key).toBe('1:1');

    // Reading state + selected translation/tafsir persistence
    db.prepare(`
      INSERT INTO quran_reading_state (
        id, last_surah_id, last_surah_name_ar, last_surah_name_en,
        last_ayah_number, last_verse_key, last_page_number, last_juz_number,
        selected_translation_id, selected_tafsir_id, updated_at
      ) VALUES (1, 1, 'الفاتحة', 'Al-Fatihah', 4, '1:4', 1, 1, 131, 169, ?);
    `).run(now);

    const state = db
      .prepare(
        'SELECT last_surah_id, last_ayah_number, selected_translation_id, selected_tafsir_id FROM quran_reading_state WHERE id = 1;',
      )
      .get() as {
      last_surah_id: number;
      last_ayah_number: number;
      selected_translation_id: number;
      selected_tafsir_id: number;
    };

    expect(state).toEqual({
      last_surah_id: 1,
      last_ayah_number: 4,
      selected_translation_id: 131,
      selected_tafsir_id: 169,
    });

    // Bookmark creation & deletion
    db.prepare(
      'INSERT INTO bookmarks (id, surah_id, ayah_id, verse_key, surah_name_ar, page_number, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?);',
    ).run('bm_1_1', 1, 1, '1:1', 'الفاتحة', 1, 'Reflection note', now);

    db.prepare('DELETE FROM bookmarks WHERE id = ?;').run('bm_1_1');
    const bmCount = db.prepare('SELECT COUNT(*) as c FROM bookmarks;').get() as { c: number };
    expect(bmCount.c).toBe(0);

    db.close();
  });
});
