-- =============================================================================
-- WIRD | وِرد — Local SQLite Migration 002 (Phase 02: Profile & Daily Goals)
-- Non-breaking extension of local_settings for display name and daily goal config.
-- =============================================================================

ALTER TABLE local_settings ADD COLUMN display_name TEXT;
ALTER TABLE local_settings ADD COLUMN daily_goal_pages INTEGER;
ALTER TABLE local_settings ADD COLUMN daily_goal_ayahs INTEGER;
