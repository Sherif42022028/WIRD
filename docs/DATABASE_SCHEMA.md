# WIRD | وِرد — Database Schema

## PostgreSQL Schema (`database/prisma/schema.prisma`)

Designed with PostgreSQL best practices:
- **Stable Canonical IDs**: `surahs` (`1..114`), `ayahs` (`1..6236`), `quran_pages` (`1..604`), `juz` (`1..30`) use deterministic integer primary keys.
- **Sequential BigInt PKs**: Dynamic tables (`users`, `bookmarks`, `reading_sessions`, `tasbeeh_sessions`, `audit_logs`, etc.) use `BIGINT` identity keys to avoid UUIDv4 B-tree fragmentation.
- **Timezone-Aware Timestamps**: All timestamps use `TIMESTAMPTZ` (`@db.Timestamptz(6)`).
- **Indexed Foreign Keys**: Every foreign key column is explicitly indexed for fast joins and cascade operations.
- **Unique Constraints**: Prevent duplicate bookmarks (`user_id, surah_id, ayah_id`), duplicate ayah numbers per surah, and duplicate audio recitations per surah.

### Domains Covered
1. **Governance & Audit**: `content_registry`, `audit_logs`
2. **Quran**: `surahs`, `ayahs`, `quran_pages`, `ayah_pages`, `juz`, `ayah_juz`, `translations`, `ayah_translations`, `tafsirs`, `ayah_tafsirs`
3. **Audio**: `reciters`, `recitations`, `audio_files`
4. **Azkar**: `azkar_categories`, `azkar`, `azkar_translations`
5. **Users & Worship**: `users`, `refresh_tokens`, `user_settings`, `bookmarks`, `reading_sessions`, `reading_goals`, `khatmah_plans`, `khatmah_progress`, `tasbeeh_sessions`, `notification_settings`, `prayer_preferences`

## Local Mobile SQLite Schema (`database/local-schema/001_initial_sqlite.sql`)

Executed at app startup by `apps/mobile/src/database/sqlite.ts` using versioned migrations (`schema_migrations`) in WAL mode with `PRAGMA foreign_keys = ON`.

### Tables Initialized in Phase 01 & Extended in Phase 02
- `schema_migrations` (currently at version `2`)
- `local_settings` (singleton row for guest-first preferences; v2 adds `display_name`, `daily_goal_pages`, `daily_goal_ayahs`)
- `prayer_preferences` (singleton row for local calculation method, madhab, and manual city)
- `bookmarks` (unique on `surah_id, ayah_id`)
- `reading_sessions`, `reading_goals`
- `khatmah_plans`, `khatmah_progress` (FK cascade on `plan_id`)
- `tasbeeh_sessions`
- `notification_settings`
- `downloaded_content`, `sync_queue`, `sync_metadata`
