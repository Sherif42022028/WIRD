# @wird/mobile — Android-First Offline Islamic App

React Native + Expo SDK 53 (`expo-router`, `expo-sqlite`, `zustand`, `expo-audio`, `expo-notifications`, `expo-sensors`) mobile application for **WIRD | وِرد**.

## Folder Layout
- `app/` — Expo Router screens (`(tabs)/`, `quran/`, `azkar/`, `audio/`, `prayer/`, `khatmah/`, `settings/`, `onboarding/`, `(auth)/`)
- `src/components/` — Reusable theme-aware & RTL/LTR design system components
- `src/features/` — Feature-specific UI (`MushafPageView`, `AyahActionSheet`, `MiniAudioBar`, `TasbeehCounterRing`, etc.)
- `src/database/` — SQLite v1–v6 schema migrations & offline repositories
- `src/services/` — Quran offline loader, atomic audio downloader, 7-day notification scheduler, astronomical prayer engine & 3D Qibla compass math
- `src/store/` — Zustand state stores (`useAppStore`, `useQuranStore`, `useAudioStore`, `useAzkarTasbeehStore`, `useWorshipStore`, `useAuthStore`)
- `assets/` — Brand PNG icons/splash & bundled **KFGQPC Uthmanic Script HAFS v18** calligraphy font
- `tests/` — Vitest unit & SQLite persistence suites

## Commands
```bash
pnpm --filter @wird/mobile start
pnpm --filter @wird/mobile typecheck
pnpm --filter @wird/mobile test
pnpm --filter @wird/mobile export:android
```
