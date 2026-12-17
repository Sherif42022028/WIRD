# Changelog — WIRD | وِرد

## [1.0.4] — Unified 12-Hour Clock Format (2026-12-17)

- Standardized `formatPrayerClock` and added `formatHHMM12Hour` in `apps/mobile/src/services/prayerEngine.ts` to render deterministic 12-hour times (`ص`/`م` in Arabic, `AM`/`PM` in English) across all Android devices.
- Updated Home `PrayerSummaryCard`, Monthly Prayer Timetable (`/prayer/times`), Notification reminder presets (`/settings/notifications`), and the web Phone Showcase to 12-hour display while preserving internal `HH:mm` SQLite scheduling keys.

## [1.0.3] — Native Android Notifications & 3D Qibla Compass (2026-12-17)

### Notifications & Native Android Behavior
- Added required Android 13–15 permissions in `AndroidManifest.xml` and `app.json`: `POST_NOTIFICATIONS`, `SCHEDULE_EXACT_ALARM`, `USE_EXACT_ALARM`, `RECEIVE_BOOT_COMPLETED`, and `VIBRATE`.
- Registered global `Notifications.setNotificationHandler` and high-priority Android notification channels (`wird-prayers` MAX, `wird-reminders` HIGH) with sound, vibration, and lockscreen visibility.
- Upgraded prayer scheduling to a rolling **7-day horizon** (up to 35 upcoming exact prayer alerts) that automatically refreshes on app startup and foreground resume (`AppState`).
- Added native notification tap routing (foreground, background, and cold start) opening the exact relevant screen (Prayer Times, Morning/Evening Adhkar, Quran, Tasbeeh, or Khatmah).
- Added a **3-second Test Notification** button, automatic permission prompting on toggle, and a direct device notification settings shortcut in `/settings/notifications`.

### Qibla Compass Precision
- Fixed mirrored East/West magnetometer heading formula (`90 - atan2(y, x)`) by introducing a unit-tested 3D tilt-compensated compass math engine (`apps/mobile/src/services/qiblaCompassMath.ts`) matching Android `SensorManager.getRotationMatrix` + `getOrientation`.
- Added primary OS True North sensor fusion via `Location.watchHeadingAsync` with seamless 3D `Accelerometer` + `Magnetometer` fallback, wrap-safe circular smoothing, fixed 12-o'clock aim marker, Kaaba tip emblem, live phone heading readout, and tilt guidance.

## [1.0.2] — Authentic KFGQPC Madani Mushaf Redesign (2026-12-17)

- Bundled the official **KFGQPC Uthmanic Script HAFS v18** TrueType font (`apps/mobile/assets/fonts/KFGQPCUthmanicScriptHAFS.ttf`), verified for 100% glyph coverage across all 6,236 Tanzil Ayahs (62/62 code points, 0 missing).
- Redesigned `MushafPageView` and `/quran/reader` to a full-bleed printed Madani Mushaf layout with alternating left/right emerald book spine shadows (`LinearGradient`), justified calligraphy text, native `۝` Ayah end rosettes, automatic `۞` Hizb boundary ornaments, and a sleek minimal top toolbar in both Light (warm parchment) and Dark (WIRD deep emerald) themes.

## [1.0.1] — Offline Quran Performance & Audio Download Center (2026-12-17)

- Eliminated 10-second `10.0.2.2` network stalls on standalone Android devices when opening the Quran Library, searching offline, or loading scholarly Tafsir/Translations.
- Rebuilt `audioDownloadService.ts` with atomic `.part` → `.mp3` swaps, size validation, 3x retry with backoff, throttled MB progress updates, disk reconciliation on startup, Ayah MP3 caching, and true cancellation.
- Upgraded `useAudioStore.ts` with a concurrency-limited download queue (`2` simultaneous), `expo-keep-awake` screen protection, 1-tap **Download Full Quran (114 Surahs)** and **Download Juz Amma (37 Surahs)** actions, and failed-download retry.
- Added 1-tap **Full Offline Al-Tafsir Al-Muyassar** batch download (`6,236` Ayahs cached into SQLite) and automatic Surah-level Tafsir caching.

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
