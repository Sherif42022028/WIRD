-- =============================================================================
-- WIRD | وِرد — Local SQLite Migration 004 (Phase 04: Azkar & Digital Tasbeeh)
-- Non-breaking extension preserving all Phase 01–03 tables and user progress.
-- =============================================================================

CREATE TABLE IF NOT EXISTS azkar_categories (
  id INTEGER PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL,
  icon TEXT NOT NULL,
  sort_order INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS azkar_items (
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
);

CREATE INDEX IF NOT EXISTS idx_azkar_items_category ON azkar_items (category_id, sort_order);

CREATE TABLE IF NOT EXISTS azkar_daily_progress (
  date_key TEXT NOT NULL,
  azkar_id INTEGER NOT NULL,
  completed_count INTEGER NOT NULL DEFAULT 0,
  target_count INTEGER NOT NULL DEFAULT 1,
  is_completed INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (date_key, azkar_id)
);

CREATE INDEX IF NOT EXISTS idx_azkar_daily_progress_date ON azkar_daily_progress (date_key);

CREATE TABLE IF NOT EXISTS azkar_favorites (
  azkar_id INTEGER PRIMARY KEY,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tasbeeh_presets (
  id TEXT PRIMARY KEY,
  text_ar TEXT NOT NULL,
  transliteration TEXT,
  translation_en TEXT,
  default_target INTEGER NOT NULL DEFAULT 33,
  reference TEXT NOT NULL,
  source_book TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_custom INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS tasbeeh_active_state (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  active_dhikr_id TEXT NOT NULL,
  current_count INTEGER NOT NULL DEFAULT 0,
  target_count INTEGER NOT NULL DEFAULT 33,
  haptics_enabled INTEGER NOT NULL DEFAULT 1,
  sound_enabled INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);
