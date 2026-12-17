-- =============================================================================
-- WIRD | وِرد — Local SQLite Migration 003 (Phase 03: Quran Foundation & Reader)
-- Non-breaking extension preserving all Phase 01 & Phase 02 tables and bookmarks.
-- =============================================================================

CREATE TABLE IF NOT EXISTS quran_surahs (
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
);

CREATE TABLE IF NOT EXISTS quran_ayahs (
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
);

CREATE INDEX IF NOT EXISTS idx_quran_ayahs_surah ON quran_ayahs (surah_id, ayah_number);
CREATE INDEX IF NOT EXISTS idx_quran_ayahs_page ON quran_ayahs (page_number);
CREATE INDEX IF NOT EXISTS idx_quran_ayahs_juz ON quran_ayahs (juz_number);

CREATE TABLE IF NOT EXISTS quran_juz (
  juz_number INTEGER PRIMARY KEY,
  first_verse_key TEXT,
  last_verse_key TEXT,
  verses_count INTEGER NOT NULL,
  verse_mapping_json TEXT NOT NULL,
  source_name TEXT NOT NULL,
  imported_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS quran_translations_meta (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  author_name TEXT NOT NULL,
  slug TEXT,
  language_name TEXT NOT NULL,
  language_code TEXT,
  source_name TEXT NOT NULL,
  attribution TEXT NOT NULL,
  imported_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS quran_ayah_translations (
  verse_key TEXT NOT NULL,
  translation_id INTEGER NOT NULL,
  resource_name TEXT NOT NULL,
  translated_text TEXT NOT NULL,
  footnotes_json TEXT,
  source_name TEXT NOT NULL,
  imported_at TEXT NOT NULL,
  PRIMARY KEY (verse_key, translation_id)
);

CREATE INDEX IF NOT EXISTS idx_quran_ayah_translations_tid ON quran_ayah_translations (translation_id);

CREATE TABLE IF NOT EXISTS quran_tafsirs_meta (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  author_name TEXT NOT NULL,
  slug TEXT,
  language_name TEXT NOT NULL,
  language_code TEXT,
  source_name TEXT NOT NULL,
  attribution TEXT NOT NULL,
  imported_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS quran_ayah_tafsirs (
  verse_key TEXT NOT NULL,
  tafsir_id INTEGER NOT NULL,
  tafsir_name TEXT NOT NULL,
  tafsir_text TEXT NOT NULL,
  source_name TEXT NOT NULL,
  attribution TEXT NOT NULL,
  imported_at TEXT NOT NULL,
  PRIMARY KEY (verse_key, tafsir_id)
);

-- Persistent local reading state (last read position + active translation/tafsir selections)
CREATE TABLE IF NOT EXISTS quran_reading_state (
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
);

-- Content synchronization metadata (never deletes user bookmarks/progress on sync)
CREATE TABLE IF NOT EXISTS quran_sync_state (
  entity TEXT PRIMARY KEY,
  source_id TEXT NOT NULL,
  source_name TEXT NOT NULL,
  environment TEXT NOT NULL,
  content_version TEXT,
  last_synced_at TEXT NOT NULL,
  status TEXT NOT NULL,
  license_attribution TEXT NOT NULL,
  record_count INTEGER NOT NULL DEFAULT 0
);

-- Extend existing bookmarks table safely with display metadata
ALTER TABLE bookmarks ADD COLUMN verse_key TEXT;
ALTER TABLE bookmarks ADD COLUMN surah_name_ar TEXT;
