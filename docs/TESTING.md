# WIRD | وِرد — Testing Strategy & Release Verification

## Automated Test Suites

### Backend API (`apps/api/tests/` — Vitest + Supertest)
- `health.test.ts`: `/health`, OpenAPI 3.0.3 `/api/docs.json`, integration status (zero secrets), auth 401 guard, structured 404.
- `quran-foundation.test.ts`: OAuth2 token caching, single retry on 401 expiration, 429/5xx error handling, pre-live/production separation, scope validation.
- `azkar.test.ts`: Verified Hisn al-Muslim categories, `APPROVED`-only enforcement, Tasbeeh presets, 404 handling.
- `audio.test.ts`: 8 approved reciters, canonical padded Surah & Ayah MP3 URLs, 400/404 validation.
- `prayer.test.ts`: Astronomical Cairo prayer times, Hanafi vs Shafi Asr, Qibla bearing & distance, invalid coordinate 400.
- `phase07.test.ts`: RFC 9106 Argon2id hashing, register/login/logout, refresh token rotation + reuse detection family revocation, deterministic Cloud Sync conflict resolution, RBAC enforcement (`USER` / `CONTENT_EDITOR` / `RELIGIOUS_CONTENT_REVIEWER` / `SUPER_ADMIN`), read-only Quran monitoring, and immutable Audit Logs.

### Mobile App (`apps/mobile/tests/` — Vitest + `node:sqlite`)
- `foundation.test.ts`: Design tokens, Quran line height, SQLite initial tables & unique bookmark constraint.
- `phase02.test.ts`: Theme tokens, RTL helpers, SQLite v2 profile/goals persistence, bilingual dictionary.
- `phase03.test.ts`: SQLite v3 Quran cache, zero-duplicate upserts, bookmarks, reading state & history.
- `tanzil.test.ts`: Full 114 Surahs / 6,236 Ayahs verbatim SHA-256 verification, 30 Juz & 604 Madani pages coverage, offline Arabic search returning unmodified verbatim Uthmani text, multi-Surah Mushaf page grouping (Page 604).
- `phase04.test.ts`: Verified Hisn al-Muslim dataset (`APPROVED` only), SQLite v4 Azkar daily progress, favorites & persistent Tasbeeh.
- `phase05.test.ts`: Verified 8 reciters URLs, 604-page Mushaf index, SQLite v5 audio playback & offline download persistence.
- `phase06.test.ts`: Offline `adhan` prayer engine, madhab & minute adjustments, monthly timetable, midnight Fajr rollover, Qibla bearing, dynamic Khatmah daily target math, SQLite v6 persistence.
- `phase08.release.test.ts`: 100% recursive Arabic/English key parity, static zero-secret-leakage scan across all mobile files, `app.json`/`eas.json`/PNG binary header & dimension validation, and full SQLite restart zero-data-loss test.

## Running Full Quality Gate
```powershell
pnpm build
pnpm typecheck
pnpm test
pnpm export:android
```
