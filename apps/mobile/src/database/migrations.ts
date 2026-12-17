export interface SqliteMigration {
  readonly version: number;
  readonly name: string;
  readonly statements: readonly string[];
}

/**
 * Mirrors database/local-schema/001_initial_sqlite.sql for Expo SQLite runtime execution.
 */
export const SQLITE_MIGRATIONS: readonly SqliteMigration[] = [
  {
    version: 1,
    name: '001_initial_sqlite',
    statements: [
      `CREATE TABLE IF NOT EXISTS local_settings (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        language TEXT NOT NULL DEFAULT 'ar',
        theme TEXT NOT NULL DEFAULT 'dark',
        font_size INTEGER NOT NULL DEFAULT 16,
        quran_font_size INTEGER NOT NULL DEFAULT 26,
        onboarding_completed INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS prayer_preferences (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        calculation_method TEXT NOT NULL DEFAULT 'MWL',
        madhab TEXT NOT NULL DEFAULT 'shafi',
        manual_adjustments_json TEXT NOT NULL DEFAULT '{}',
        city_name TEXT,
        latitude REAL,
        longitude REAL,
        updated_at TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS bookmarks (
        id TEXT PRIMARY KEY,
        surah_id INTEGER NOT NULL,
        ayah_id INTEGER NOT NULL,
        page_number INTEGER NOT NULL,
        note TEXT,
        created_at TEXT NOT NULL,
        UNIQUE(surah_id, ayah_id)
      );`,
      `CREATE INDEX IF NOT EXISTS idx_bookmarks_surah ON bookmarks (surah_id);`,
      `CREATE TABLE IF NOT EXISTS reading_sessions (
        id TEXT PRIMARY KEY,
        start_ayah INTEGER NOT NULL,
        end_ayah INTEGER NOT NULL,
        duration INTEGER NOT NULL,
        created_at TEXT NOT NULL
      );`,
      `CREATE INDEX IF NOT EXISTS idx_reading_sessions_created ON reading_sessions (created_at);`,
      `CREATE TABLE IF NOT EXISTS reading_goals (
        id TEXT PRIMARY KEY,
        target_pages INTEGER NOT NULL,
        target_ayahs INTEGER NOT NULL,
        created_at TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS khatmah_plans (
        id TEXT PRIMARY KEY,
        start_date TEXT NOT NULL,
        target_date TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'ACTIVE',
        created_at TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS khatmah_progress (
        id TEXT PRIMARY KEY,
        plan_id TEXT NOT NULL,
        completed_pages INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (plan_id) REFERENCES khatmah_plans(id) ON DELETE CASCADE
      );`,
      `CREATE INDEX IF NOT EXISTS idx_khatmah_progress_plan ON khatmah_progress (plan_id);`,
      `CREATE TABLE IF NOT EXISTS tasbeeh_sessions (
        id TEXT PRIMARY KEY,
        dhikr_id TEXT NOT NULL,
        count INTEGER NOT NULL DEFAULT 0,
        target INTEGER NOT NULL DEFAULT 33,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );`,
      `CREATE INDEX IF NOT EXISTS idx_tasbeeh_sessions_dhikr ON tasbeeh_sessions (dhikr_id);`,
      `CREATE TABLE IF NOT EXISTS notification_settings (
        id TEXT PRIMARY KEY,
        notification_type TEXT NOT NULL UNIQUE,
        enabled INTEGER NOT NULL DEFAULT 0,
        scheduled_time TEXT,
        updated_at TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS downloaded_content (
        id TEXT PRIMARY KEY,
        content_type TEXT NOT NULL,
        content_id TEXT NOT NULL,
        version TEXT NOT NULL,
        downloaded_at TEXT NOT NULL,
        local_path TEXT NOT NULL,
        UNIQUE(content_type, content_id)
      );`,
      `CREATE TABLE IF NOT EXISTS sync_queue (
        id TEXT PRIMARY KEY,
        entity TEXT NOT NULL,
        entity_id TEXT NOT NULL,
        operation TEXT NOT NULL,
        payload_json TEXT,
        created_at TEXT NOT NULL,
        sync_status TEXT NOT NULL DEFAULT 'PENDING'
      );`,
      `CREATE INDEX IF NOT EXISTS idx_sync_queue_status ON sync_queue (sync_status, created_at);`,
      `CREATE TABLE IF NOT EXISTS sync_metadata (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        last_sync_at TEXT,
        server_version TEXT
      );`,
    ],
  },
  {
    version: 2,
    name: '002_phase02_profile_and_preferences',
    statements: [
      `ALTER TABLE local_settings ADD COLUMN display_name TEXT;`,
      `ALTER TABLE local_settings ADD COLUMN daily_goal_pages INTEGER;`,
      `ALTER TABLE local_settings ADD COLUMN daily_goal_ayahs INTEGER;`,
    ],
  },
  {
    version: 3,
    name: '003_phase03_quran_foundation',
    statements: [
      `CREATE TABLE IF NOT EXISTS quran_surahs (
        id INTEGER PRIMARY KEY,
        name_ar TEXT NOT NULL,
        name_simple TEXT NOT NULL,
        name_en TEXT NOT NULL,
        name_en_translation TEXT,
        transliteration TEXT NOT NULL,
        revelation_type TEXT NOT NULL,
        revelation_order INTEGER,
        ayah_count INTEGER NOT NULL,
        page_start INTEGER,
        page_end INTEGER,
        juz_start INTEGER,
        bismillah_pre INTEGER NOT NULL DEFAULT 1,
        source_id TEXT NOT NULL,
        source_name TEXT NOT NULL,
        content_version TEXT,
        edition_script TEXT,
        verification_status TEXT NOT NULL DEFAULT 'VERIFIED',
        license_info TEXT NOT NULL,
        attribution TEXT NOT NULL,
        imported_at TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS quran_ayahs (
        id INTEGER PRIMARY KEY,
        verse_key TEXT NOT NULL UNIQUE,
        surah_id INTEGER NOT NULL,
        ayah_number INTEGER NOT NULL,
        text_uthmani TEXT NOT NULL,
        page_number INTEGER,
        juz_number INTEGER,
        hizb_number INTEGER,
        rub_number INTEGER,
        source_id TEXT NOT NULL,
        source_name TEXT NOT NULL,
        content_version TEXT,
        edition_script TEXT NOT NULL DEFAULT 'uthmani',
        verification_status TEXT NOT NULL DEFAULT 'VERIFIED',
        license_info TEXT NOT NULL,
        attribution TEXT NOT NULL,
        imported_at TEXT NOT NULL,
        UNIQUE(surah_id, ayah_number)
      );`,
      `CREATE INDEX IF NOT EXISTS idx_quran_ayahs_surah ON quran_ayahs (surah_id, ayah_number);`,
      `CREATE INDEX IF NOT EXISTS idx_quran_ayahs_page ON quran_ayahs (page_number);`,
      `CREATE INDEX IF NOT EXISTS idx_quran_ayahs_juz ON quran_ayahs (juz_number);`,
      `CREATE TABLE IF NOT EXISTS quran_juz (
        juz_number INTEGER PRIMARY KEY,
        first_verse_key TEXT,
        last_verse_key TEXT,
        verses_count INTEGER NOT NULL,
        verse_mapping_json TEXT NOT NULL,
        source_name TEXT NOT NULL,
        imported_at TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS quran_translations_meta (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        author_name TEXT NOT NULL,
        slug TEXT,
        language_name TEXT NOT NULL,
        language_code TEXT,
        source_name TEXT NOT NULL,
        attribution TEXT NOT NULL,
        imported_at TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS quran_ayah_translations (
        verse_key TEXT NOT NULL,
        translation_id INTEGER NOT NULL,
        resource_name TEXT NOT NULL,
        translated_text TEXT NOT NULL,
        footnotes_json TEXT,
        source_name TEXT NOT NULL,
        imported_at TEXT NOT NULL,
        PRIMARY KEY (verse_key, translation_id)
      );`,
      `CREATE INDEX IF NOT EXISTS idx_quran_ayah_translations_tid ON quran_ayah_translations (translation_id);`,
      `CREATE TABLE IF NOT EXISTS quran_tafsirs_meta (
        id INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        author_name TEXT NOT NULL,
        slug TEXT,
        language_name TEXT NOT NULL,
        language_code TEXT,
        source_name TEXT NOT NULL,
        attribution TEXT NOT NULL,
        imported_at TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS quran_ayah_tafsirs (
        verse_key TEXT NOT NULL,
        tafsir_id INTEGER NOT NULL,
        tafsir_name TEXT NOT NULL,
        tafsir_text TEXT NOT NULL,
        source_name TEXT NOT NULL,
        attribution TEXT NOT NULL,
        imported_at TEXT NOT NULL,
        PRIMARY KEY (verse_key, tafsir_id)
      );`,
      `CREATE TABLE IF NOT EXISTS quran_reading_state (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        last_surah_id INTEGER,
        last_surah_name_ar TEXT,
        last_surah_name_en TEXT,
        last_ayah_number INTEGER,
        last_verse_key TEXT,
        last_page_number INTEGER,
        last_juz_number INTEGER,
        selected_translation_id INTEGER,
        selected_tafsir_id INTEGER,
        updated_at TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS quran_sync_state (
        entity TEXT PRIMARY KEY,
        source_id TEXT NOT NULL,
        source_name TEXT NOT NULL,
        environment TEXT NOT NULL,
        content_version TEXT,
        last_synced_at TEXT NOT NULL,
        status TEXT NOT NULL,
        license_attribution TEXT NOT NULL,
        record_count INTEGER NOT NULL DEFAULT 0
      );`,
      `ALTER TABLE bookmarks ADD COLUMN verse_key TEXT;`,
      `ALTER TABLE bookmarks ADD COLUMN surah_name_ar TEXT;`,
    ],
  },
  {
    version: 4,
    name: '004_phase04_azkar_tasbeeh',
    statements: [
      `CREATE TABLE IF NOT EXISTS azkar_categories (
        id INTEGER PRIMARY KEY,
        slug TEXT NOT NULL UNIQUE,
        title_ar TEXT NOT NULL,
        title_en TEXT NOT NULL,
        icon TEXT NOT NULL,
        sort_order INTEGER NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS azkar_items (
        id INTEGER PRIMARY KEY,
        category_id INTEGER NOT NULL,
        category_slug TEXT NOT NULL,
        text_ar TEXT NOT NULL,
        translation_en TEXT,
        repetitions INTEGER NOT NULL DEFAULT 1,
        reference TEXT NOT NULL,
        source_book TEXT NOT NULL,
        grading TEXT,
        content_version TEXT NOT NULL DEFAULT '1.0.0',
        review_status TEXT NOT NULL DEFAULT 'APPROVED',
        sort_order INTEGER NOT NULL DEFAULT 0,
        FOREIGN KEY (category_id) REFERENCES azkar_categories(id) ON DELETE CASCADE
      );`,
      `CREATE INDEX IF NOT EXISTS idx_azkar_items_category ON azkar_items (category_id, sort_order);`,
      `CREATE TABLE IF NOT EXISTS azkar_daily_progress (
        date_key TEXT NOT NULL,
        azkar_id INTEGER NOT NULL,
        completed_count INTEGER NOT NULL DEFAULT 0,
        target_count INTEGER NOT NULL DEFAULT 1,
        is_completed INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL,
        PRIMARY KEY (date_key, azkar_id)
      );`,
      `CREATE INDEX IF NOT EXISTS idx_azkar_daily_progress_date ON azkar_daily_progress (date_key);`,
      `CREATE TABLE IF NOT EXISTS azkar_favorites (
        azkar_id INTEGER PRIMARY KEY,
        created_at TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS tasbeeh_presets (
        id TEXT PRIMARY KEY,
        text_ar TEXT NOT NULL,
        transliteration TEXT,
        translation_en TEXT,
        default_target INTEGER NOT NULL DEFAULT 33,
        reference TEXT NOT NULL,
        source_book TEXT NOT NULL,
        sort_order INTEGER NOT NULL DEFAULT 0,
        is_custom INTEGER NOT NULL DEFAULT 0
      );`,
      `CREATE TABLE IF NOT EXISTS tasbeeh_active_state (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        active_dhikr_id TEXT NOT NULL,
        current_count INTEGER NOT NULL DEFAULT 0,
        target_count INTEGER NOT NULL DEFAULT 33,
        haptics_enabled INTEGER NOT NULL DEFAULT 1,
        sound_enabled INTEGER NOT NULL DEFAULT 0,
        updated_at TEXT NOT NULL
      );`,
    ],
  },
  {
    version: 5,
    name: '005_phase05_audio_downloads',
    statements: [
      `CREATE TABLE IF NOT EXISTS audio_playback_state (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        active_reciter_id TEXT NOT NULL DEFAULT 'alafasy',
        last_surah_id INTEGER NOT NULL DEFAULT 1,
        last_ayah_number INTEGER,
        last_position_seconds REAL NOT NULL DEFAULT 0,
        playback_rate REAL NOT NULL DEFAULT 1.0,
        repeat_mode TEXT NOT NULL DEFAULT 'off',
        updated_at TEXT NOT NULL
      );`,
      `CREATE TABLE IF NOT EXISTS audio_downloads (
        id TEXT PRIMARY KEY,
        reciter_id TEXT NOT NULL,
        reciter_name_ar TEXT NOT NULL,
        reciter_name_en TEXT NOT NULL,
        surah_id INTEGER NOT NULL,
        surah_name_ar TEXT NOT NULL,
        surah_name_en TEXT NOT NULL,
        local_path TEXT NOT NULL,
        size_bytes INTEGER NOT NULL DEFAULT 0,
        downloaded_at TEXT NOT NULL,
        version TEXT NOT NULL DEFAULT '1.0.0',
        UNIQUE(reciter_id, surah_id)
      );`,
      `CREATE INDEX IF NOT EXISTS idx_audio_downloads_reciter ON audio_downloads (reciter_id, surah_id);`,
    ],
  },
  {
    version: 6,
    name: '006_phase06_khatmah_worship',
    statements: [
      `ALTER TABLE khatmah_plans ADD COLUMN title TEXT;`,
      `ALTER TABLE khatmah_plans ADD COLUMN current_page INTEGER NOT NULL DEFAULT 1;`,
      `ALTER TABLE khatmah_plans ADD COLUMN daily_target_pages INTEGER NOT NULL DEFAULT 20;`,
      `ALTER TABLE khatmah_plans ADD COLUMN reminder_enabled INTEGER NOT NULL DEFAULT 0;`,
      `ALTER TABLE khatmah_plans ADD COLUMN reminder_time TEXT;`,
      `ALTER TABLE khatmah_plans ADD COLUMN completed_at TEXT;`,
      `ALTER TABLE khatmah_plans ADD COLUMN updated_at TEXT;`,
    ],
  },
];
