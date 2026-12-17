import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import {
  buildAyahAudioUrl,
  buildSurahAudioUrl,
  getReciterById,
  getVerifiedReciters,
} from '../src/data/recitersDataset';
import { getTanzilJuzAyahs, getTanzilPagesIndex } from '../src/data/tanzilDataset';
import { SQLITE_MIGRATIONS } from '../src/database/migrations';

function createMigratedV5Db(): DatabaseSync {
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

describe('WIRD Mobile — Phase 05 Audio, Downloads, Reciters & 604-Page Mushaf Index', () => {
  it('provides verified approved reciters with canonical Surah & Ayah MP3 URLs', () => {
    const reciters = getVerifiedReciters();
    expect(reciters.length).toBeGreaterThanOrEqual(8);
    expect(reciters.every((r) => r.reviewStatus === 'APPROVED')).toBe(true);

    const alafasy = getReciterById('alafasy');
    expect(buildSurahAudioUrl(alafasy, 1)).toBe(
      'https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/001.mp3',
    );
    expect(buildSurahAudioUrl(alafasy, 114)).toBe(
      'https://download.quranicaudio.com/quran/mishaari_raashid_al_3afaasee/114.mp3',
    );
    expect(buildAyahAudioUrl(alafasy, 2, 255)).toBe(
      'https://everyayah.com/data/Alafasy_128kbps/002255.mp3',
    );
  });

  it('builds complete canonical 604-page Madani Mushaf index in ascending order', () => {
    const pages = getTanzilPagesIndex();
    expect(pages).toHaveLength(604);
    expect(pages[0]?.pageNumber).toBe(1);
    expect(pages[0]?.surahIds).toEqual([1]);
    expect(pages[603]?.pageNumber).toBe(604);
    expect(pages[603]?.surahIds).toEqual([112, 113, 114]);
  });

  it('runs SQLite migration v5 and persists playback state and offline downloads', () => {
    const db = createMigratedV5Db();
    const now = new Date().toISOString();

    const versions = db
      .prepare('SELECT version FROM schema_migrations ORDER BY version ASC;')
      .all() as Array<{ version: number }>;
    expect(versions.map((v) => v.version)).toEqual(expect.arrayContaining([1, 2, 3, 4, 5]));

    // Persist playback position, reciter, speed, repeat mode
    db.prepare(`
      INSERT INTO audio_playback_state (
        id, active_reciter_id, last_surah_id, last_ayah_number,
        last_position_seconds, playback_rate, repeat_mode, updated_at
      ) VALUES (1, 'husary', 18, NULL, 124.5, 1.25, 'surah', ?);
    `).run(now);

    const savedState = db
      .prepare('SELECT active_reciter_id, last_surah_id, last_position_seconds, playback_rate, repeat_mode FROM audio_playback_state WHERE id = 1;')
      .get() as {
      active_reciter_id: string;
      last_surah_id: number;
      last_position_seconds: number;
      playback_rate: number;
      repeat_mode: string;
    };

    expect(savedState).toEqual({
      active_reciter_id: 'husary',
      last_surah_id: 18,
      last_position_seconds: 124.5,
      playback_rate: 1.25,
      repeat_mode: 'surah',
    });

    // Persist offline audio download record without duplicates
    db.prepare(`
      INSERT INTO audio_downloads (
        id, reciter_id, reciter_name_ar, reciter_name_en,
        surah_id, surah_name_ar, surah_name_en,
        local_path, size_bytes, downloaded_at, version
      ) VALUES ('husary:1', 'husary', 'الحصري', 'Al-Husary', 1, 'الفاتحة', 'Al-Faatiha', '/docs/wird-audio/husary/001.mp3', 919680, ?, '1.0.0');
    `).run(now);

    const total = db
      .prepare('SELECT SUM(size_bytes) AS bytes FROM audio_downloads;')
      .get() as { bytes: number };
    expect(total.bytes).toBe(919680);

    db.close();
  });

  it('maps Juz 30 (Juz Amma) to all 37 canonical Surahs (78..114) for offline batch downloads', () => {
    const juz30Ayahs = getTanzilJuzAyahs(30);
    const surahIds = Array.from(new Set(juz30Ayahs.map((a) => a.surahId))).sort(
      (a, b) => a - b,
    );
    expect(surahIds).toHaveLength(37);
    expect(surahIds[0]).toBe(78);
    expect(surahIds[surahIds.length - 1]).toBe(114);
  });
});
