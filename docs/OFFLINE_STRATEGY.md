# WIRD | وِرد — Offline-First Strategy

Offline availability is a core requirement of WIRD.

## Offline Capability Matrix

| Feature | Offline Support | Storage Layer |
| --- | --- | --- |
| App settings (theme, language, font size) | Yes (Phase 01 active) | SQLite `local_settings` |
| Bookmarks & reading history | Yes (schema active; UI Phase 03) | SQLite `bookmarks`, `reading_sessions` |
| Quran reading | Yes, using authorized synced content (Phase 03) | SQLite + authorized sync |
| Azkar & Digital Tasbeeh | Yes (Phase 04) | SQLite `tasbeeh_sessions` + verified Azkar |
| Downloaded Tafsir, Translations, Recitations | Yes (Phase 05) | Expo FileSystem + SQLite `downloaded_content` |
| Prayer calculations & Qibla | Yes (Phase 06, sensor-dependent for Qibla) | Local calculation + device magnetometer |
| Account sync & remote updates | Requires network (Phase 07) | SQLite `sync_queue` + `sync_metadata` |

## Conflict Resolution & Sync Queue Principles

1. Check SQLite before making network requests.
2. Persist all user mutations immediately to SQLite and enqueue them in `sync_queue`.
3. Synchronize deterministically when connectivity returns.
4. Never overwrite newer local user progress with stale server records.
5. Respect Quran Foundation's official Content Sync and caching policies.
