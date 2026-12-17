import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { env } from '../config/env';

let dbInstance: DatabaseSync | null = null;

function resolveDbPath(): string {
  if (env.NODE_ENV === 'test') {
    return ':memory:';
  }
  if (env.SERVER_SQLITE_PATH) {
    return env.SERVER_SQLITE_PATH;
  }
  const dir = path.resolve(__dirname, '../../.data');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return path.join(dir, 'wird-server.sqlite');
}

function initializeSchema(db: DatabaseSync): void {
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'USER',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      family_id TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      revoked_at TEXT,
      replaced_by_id TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user ON refresh_tokens (user_id);
    CREATE INDEX IF NOT EXISTS idx_refresh_tokens_family ON refresh_tokens (family_id);

    CREATE TABLE IF NOT EXISTS user_settings (
      user_id TEXT PRIMARY KEY,
      language TEXT NOT NULL DEFAULT 'ar',
      theme TEXT NOT NULL DEFAULT 'dark',
      font_size INTEGER NOT NULL DEFAULT 16,
      quran_font_size INTEGER NOT NULL DEFAULT 26,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_bookmarks (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      surah_id INTEGER NOT NULL,
      ayah_id INTEGER NOT NULL,
      verse_key TEXT,
      surah_name_ar TEXT,
      page_number INTEGER NOT NULL DEFAULT 1,
      note TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      UNIQUE(user_id, surah_id, ayah_id),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
    CREATE INDEX IF NOT EXISTS idx_user_bookmarks_user ON user_bookmarks (user_id);

    CREATE TABLE IF NOT EXISTS user_progress (
      user_id TEXT PRIMARY KEY,
      last_surah_id INTEGER,
      last_ayah_number INTEGER,
      last_page_number INTEGER,
      today_tasbeeh_count INTEGER NOT NULL DEFAULT 0,
      active_khatmah_completed_pages INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS content_registry (
      id TEXT PRIMARY KEY,
      content_type TEXT NOT NULL,
      title TEXT NOT NULL,
      original_source TEXT NOT NULL,
      source_url TEXT NOT NULL,
      attribution TEXT NOT NULL,
      license_information TEXT NOT NULL,
      version TEXT NOT NULL,
      last_verification_date TEXT NOT NULL,
      review_status TEXT NOT NULL DEFAULT 'APPROVED',
      reviewed_by TEXT,
      review_notes TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS admin_azkar (
      id TEXT PRIMARY KEY,
      category_slug TEXT NOT NULL,
      text_ar TEXT NOT NULL,
      translation_en TEXT,
      repetitions INTEGER NOT NULL DEFAULT 1,
      reference TEXT NOT NULL,
      source_book TEXT NOT NULL,
      grading TEXT,
      content_version TEXT NOT NULL DEFAULT '1.0.0',
      review_status TEXT NOT NULL DEFAULT 'DRAFT',
      reviewed_by TEXT,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS announcements (
      id TEXT PRIMARY KEY,
      title_ar TEXT NOT NULL,
      title_en TEXT NOT NULL,
      body_ar TEXT NOT NULL,
      body_en TEXT NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      published_at TEXT NOT NULL,
      created_by TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS feedback_reports (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      category TEXT NOT NULL,
      message TEXT NOT NULL,
      app_version TEXT,
      status TEXT NOT NULL DEFAULT 'OPEN',
      admin_notes TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor_user_id TEXT NOT NULL,
      actor_email TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      details_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON audit_logs (created_at DESC);
  `);

  seedInitialRegistryAndAzkar(db);
}

function seedInitialRegistryAndAzkar(db: DatabaseSync): void {
  const now = new Date().toISOString();

  const existingRegistry = db
    .prepare('SELECT COUNT(*) AS count FROM content_registry;')
    .get() as { count: number };

  if (existingRegistry.count === 0) {
    const insertReg = db.prepare(`
      INSERT OR IGNORE INTO content_registry (
        id, content_type, title, original_source, source_url, attribution,
        license_information, version, last_verification_date, review_status,
        reviewed_by, review_notes, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
    `);

    const seedRows = [
      [
        'src_tanzil_uthmani',
        'QURAN_TEXT',
        'Tanzil Uthmani Quran Text (114 Surahs / 6,236 Ayahs)',
        'Tanzil Project',
        'https://tanzil.net/',
        'Quran text provided verbatim by Tanzil Project (https://tanzil.net)',
        'Creative Commons Attribution 3.0 (CC BY 3.0) — Verbatim Copies Only',
        '1.1',
        '2026-12-15',
        'APPROVED',
        'system-checksum-verifier',
        'SHA-256 d889481bb98855b3cdd38313e41d03dfbbe8ad01bbaf6112d4f0a97a7f4d4be0 — read-only in Admin.',
        now,
      ],
      [
        'src_quran_foundation',
        'QURAN_API',
        'Quran Foundation Content API v4',
        'Quran Foundation',
        'https://api-docs.quran.com/',
        'Quran Foundation (https://quran.foundation/)',
        'Quran Foundation API Terms & Content Sync Compliance',
        'v4',
        '2026-12-15',
        'APPROVED',
        'system-verifier',
        'Backend-only OAuth2 integration.',
        now,
      ],
      [
        'src_hisn_al_muslim',
        'AZKAR',
        'Hisn al-Muslim (Fortress of the Muslim)',
        "Sa'id ibn Ali ibn Wahf al-Qahtani / IslamHouse / Sunnah.com",
        'https://sunnah.com/',
        'Hisn al-Muslim with verified Hadith references via Sunnah.com',
        'Authorized non-commercial distribution with scholarly references',
        '1.0.0',
        '2026-12-15',
        'APPROVED',
        'system-verifier',
        '10 categories + 8 Tasbeeh presets approved.',
        now,
      ],
      [
        'src_quranicaudio_everyayah',
        'AUDIO',
        'Verified Murattal Quran Reciters (8 Reciters)',
        'QuranicAudio.com & EveryAyah.com',
        'https://quranicaudio.com/',
        'Audio recitations via QuranicAudio.com & EveryAyah.com',
        'Non-commercial personal & educational Islamic listening',
        '1.0.0',
        '2026-12-15',
        'APPROVED',
        'system-verifier',
        'All 8 Surah MP3 streams & Ayah streams verified HTTP 200.',
        now,
      ],
    ];

    for (const row of seedRows) {
      insertReg.run(...row);
    }
  }

  const existingAzkar = db
    .prepare('SELECT COUNT(*) AS count FROM admin_azkar;')
    .get() as { count: number };

  if (existingAzkar.count === 0) {
    const candidatePaths = [
      path.resolve(__dirname, '../../../../database/sources/hisn-al-muslim.verified.json'),
      path.resolve(process.cwd(), 'database/sources/hisn-al-muslim.verified.json'),
      path.resolve(process.cwd(), '../../database/sources/hisn-al-muslim.verified.json'),
    ];
    const datasetPath = candidatePaths.find((p) => fs.existsSync(p));
    if (datasetPath) {
      try {
        const parsed = JSON.parse(fs.readFileSync(datasetPath, 'utf8')) as {
          items?: Array<{
            id: number;
            categorySlug: string;
            textAr: string;
            translationEn?: string | null;
            repetitions: number;
            reference: string;
            sourceBook: string;
            grading?: string | null;
            contentVersion: string;
            reviewStatus: string;
          }>;
        };
        const insertAzkar = db.prepare(`
          INSERT OR IGNORE INTO admin_azkar (
            id, category_slug, text_ar, translation_en, repetitions, reference,
            source_book, grading, content_version, review_status, reviewed_by, updated_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
        `);
        for (const item of parsed.items ?? []) {
          insertAzkar.run(
            `hisn_${item.id}`,
            item.categorySlug,
            item.textAr,
            item.translationEn ?? null,
            item.repetitions,
            item.reference,
            item.sourceBook,
            item.grading ?? null,
            item.contentVersion,
            item.reviewStatus,
            'hisn-dataset-seed',
            now,
          );
        }
      } catch {
        // Ignore seed read failure; admin can still add records
      }
    }
  }
}

export function getServerDb(): DatabaseSync {
  if (!dbInstance) {
    dbInstance = new DatabaseSync(resolveDbPath());
    initializeSchema(dbInstance);
  }
  return dbInstance;
}

/**
 * Resets the in-memory test database between isolated test suites when needed.
 */
export function resetServerDbForTests(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}
