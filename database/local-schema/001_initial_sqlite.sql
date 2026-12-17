-- =============================================================================
-- WIRD | وِرد — Local SQLite Schema (Version 1)
-- Offline-first persistence for mobile app (Expo SQLite)
-- Mirrors required entities from Part 08 & Part 10 of WIRD Master Project Plan.
-- =============================================================================

PRAGMA foreign_keys = ON;
PRAGMA journal_mode = WAL;

CREATE TABLE IF NOT EXISTS schema_migrations (
  version INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  applied_at TEXT NOT NULL
);

-- Local application & user settings (Guest-first, works completely offline)
CREATE TABLE IF NOT EXISTS local_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  language TEXT NOT NULL DEFAULT 'ar',
  theme TEXT NOT NULL DEFAULT 'dark',
  font_size INTEGER NOT NULL DEFAULT 16,
  quran_font_size INTEGER NOT NULL DEFAULT 26,
  onboarding_completed INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

-- Prayer calculation preferences
CREATE TABLE IF NOT EXISTS prayer_preferences (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  calculation_method TEXT NOT NULL DEFAULT 'MWL',
  madhab TEXT NOT NULL DEFAULT 'shafi',
  manual_adjustments_json TEXT NOT NULL DEFAULT '{}',
  city_name TEXT,
  latitude REAL,
  longitude REAL,
  updated_at TEXT NOT NULL
);

-- Bookmarks (unique per surah+ayah to prevent duplicates)
CREATE TABLE IF NOT EXISTS bookmarks (
  id TEXT PRIMARY KEY,
  surah_id INTEGER NOT NULL,
  ayah_id INTEGER NOT NULL,
  page_number INTEGER NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL,
  UNIQUE(surah_id, ayah_id)
);

CREATE INDEX IF NOT EXISTS idx_bookmarks_surah ON bookmarks (surah_id);

-- Reading progress & history
CREATE TABLE IF NOT EXISTS reading_sessions (
  id TEXT PRIMARY KEY,
  start_ayah INTEGER NOT NULL,
  end_ayah INTEGER NOT NULL,
  duration INTEGER NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_reading_sessions_created ON reading_sessions (created_at);

-- Daily reading goals
CREATE TABLE IF NOT EXISTS reading_goals (
  id TEXT PRIMARY KEY,
  target_pages INTEGER NOT NULL,
  target_ayahs INTEGER NOT NULL,
  created_at TEXT NOT NULL
);

-- Khatmah plans & progress
CREATE TABLE IF NOT EXISTS khatmah_plans (
  id TEXT PRIMARY KEY,
  start_date TEXT NOT NULL,
  target_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ACTIVE',
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS khatmah_progress (
  id TEXT PRIMARY KEY,
  plan_id TEXT NOT NULL,
  completed_pages INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (plan_id) REFERENCES khatmah_plans(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_khatmah_progress_plan ON khatmah_progress (plan_id);

-- Persistent Tasbeeh counter sessions
CREATE TABLE IF NOT EXISTS tasbeeh_sessions (
  id TEXT PRIMARY KEY,
  dhikr_id TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  target INTEGER NOT NULL DEFAULT 33,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_tasbeeh_sessions_dhikr ON tasbeeh_sessions (dhikr_id);

-- Notification preferences
CREATE TABLE IF NOT EXISTS notification_settings (
  id TEXT PRIMARY KEY,
  notification_type TEXT NOT NULL UNIQUE,
  enabled INTEGER NOT NULL DEFAULT 0,
  scheduled_time TEXT,
  updated_at TEXT NOT NULL
);

-- Offline-first tracking tables (Part 08 & Part 10)
CREATE TABLE IF NOT EXISTS downloaded_content (
  id TEXT PRIMARY KEY,
  content_type TEXT NOT NULL,
  content_id TEXT NOT NULL,
  version TEXT NOT NULL,
  downloaded_at TEXT NOT NULL,
  local_path TEXT NOT NULL,
  UNIQUE(content_type, content_id)
);

CREATE TABLE IF NOT EXISTS sync_queue (
  id TEXT PRIMARY KEY,
  entity TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  operation TEXT NOT NULL,
  payload_json TEXT,
  created_at TEXT NOT NULL,
  sync_status TEXT NOT NULL DEFAULT 'PENDING'
);

CREATE INDEX IF NOT EXISTS idx_sync_queue_status ON sync_queue (sync_status, created_at);

CREATE TABLE IF NOT EXISTS sync_metadata (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  last_sync_at TEXT,
  server_version TEXT
);
