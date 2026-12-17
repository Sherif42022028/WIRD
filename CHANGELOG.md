# Changelog — WIRD | وِرد

## [1.0.0] — Complete 8-Phase Release Candidate (2026-12-16)

### Phase 08 — Quality & Release
- Generated official WIRD Emerald & Gold PNG release assets (`icon.png`, `adaptive-icon.png`, `splash-icon.png`, `notification-icon.png`) via reproducible generator (`scripts/generate-brand-assets.mjs`).
- Configured `apps/mobile/app.json` (`v1.0.0`, `com.wird.app`) and `apps/mobile/eas.json` (`development`, `preview` APK, `production` AAB).
- Added Phase 08 release gate test suite (`phase08.release.test.ts`) verifying 100% AR/EN key parity, zero mobile secret leakage, PNG binary integrity, and zero-data-loss SQLite restart persistence.
- Prepared complete Google Play Store listing (`docs/STORE_LISTING.md`) and updated all security, testing, and deployment docs.

### Phase 07 — Backend, Auth, Cloud Sync & Admin Dashboard
- Implemented RFC 9106 Argon2id password hashing, JWT access tokens, opaque refresh token rotation with reuse detection, and persistent backend SQLite storage (`apps/api/src/database/serverStore.ts`).
- Built authenticated User & deterministic Cloud Sync APIs (`/api/v1/user/*`) and RBAC Admin Governance APIs (`/api/v1/admin/*`) with immutable Audit Logs and strictly read-only Quran monitoring.
- Built standalone React + TypeScript + Vite + Tailwind CSS Admin Dashboard (`apps/admin`).
- Integrated optional account login/register (`expo-secure-store`) and Cloud Sync into `apps/mobile` while keeping Guest Mode default.

### Phase 06 — Prayer & Worship
- Built offline astronomical Prayer Times engine (`adhan`) with 9 global methods, Shafi/Hanafi Asr, ±30 min manual adjustments, live countdown, 24-city catalog, GPS option, and monthly timetable, plus `/api/v1/prayer/*` backend endpoints.
- Built real `expo-sensors` Qibla Compass with alignment haptics, magnetic interference warning, calibration instructions, and missing-sensor fallback.
- Implemented live local reminder scheduling (`expo-notifications`), SQLite v6 Khatmah Planner (`/khatmah/overview`, `/create`, `/progress`), Daily Worship Tracker & Streak, and live Home Prayer/Khatmah cards.

### Phase 05 — Audio & Tafsir
- Added verified 8-reciter Murattal catalog (`QuranicAudio.com` & `EveryAyah.com`) and `/api/v1/audio/*` endpoints.
- Built background `expo-audio` player, floating Mini Audio Bar, Reciters Library, `expo-file-system` offline Surah MP3 downloads & storage manager, and SQLite v5 persistence.
- Enabled verified scholarly Tafsir (*Al-Tafsir Al-Muyassar*, *Al-Jalalayn*) and Translations (*Saheeh International*, *Pickthall*, *Yusuf Ali*) with offline SQLite caching, plus refined 604-page Madani Mushaf UI.

### Phase 04 — Azkar & Tasbeeh
- Curated verified *Hisn al-Muslim* offline dataset (10 categories + 8 Tasbeeh presets, `APPROVED` only) with `/api/v1/azkar/*` APIs, SQLite v4 persistence, Azkar Reader, Favorites, haptic Digital Tasbeeh, and Home Adhkar integration.

### Phase 03 — Quran Foundation & Reader
- Implemented backend-only Quran Foundation OAuth2 integration + verified offline verbatim Tanzil Uthmani v1.1 dataset (114 Surahs, 6,236 Ayahs, 30 Juz, 604 Madani pages; CC BY 3.0), Mushaf & Verse-by-Verse Reader, offline Arabic Search, Bookmarks, and Continue Reading.

### Phase 02 — Design System & Home
- Built full theme-aware Dark/Light & RTL/LTR component library, Google Fonts (`Cairo`, `Noto Naskh Arabic`, `Inter`), Animated Splash, 5-step Onboarding, polished 5-tab Bottom Navigation, Home Dashboard, and functional Settings.

### Phase 01 — Foundation
- Established pnpm monorepo, shared design tokens, Prisma + SQLite schemas, Express + TypeScript REST API, Expo Android-first shell, and project documentation.
