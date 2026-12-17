# WIRD | وِرد — Complete Islamic Mobile Application

> **"اجعل للخير وِرداً كل يوم"** — *Your Daily Connection with the Quran*

WIRD is a production-oriented, offline-first, Android-first Islamic daily companion built as a modular TypeScript monorepo.

## Current Status

- **Completed:**
  - **Phase 01 — Foundation** (Monorepo, Expo Android shell, SQLite, Express API, PostgreSQL Prisma schema, OpenAPI docs).
  - **Phase 02 — Design System & Home** (Reusable theme-aware/RTL component library, Cairo/Noto Naskh Arabic/Inter fonts, Animated Splash Screen, 5-step Onboarding, Arabic-first Home Dashboard, polished 5-tab Bottom Navigation, functional Settings & Prayer/Notification preferences persisted in SQLite).
  - **Phase 03 — Quran Foundation & Reader** (Backend-only Quran Foundation OAuth2 client & REST API, SQLite v3 offline cache with content provenance, Quran Library, Reader, Ayah Actions, Translations, Tafsir, Search, Bookmarks & Reading Progress, Home Continue Reading integration).
  - **Phase 04 — Azkar & Tasbeeh** (Verified Hisn al-Muslim offline dataset across 10 categories, `/api/v1/azkar/*` REST API, SQLite v4 persistence, interactive Azkar Reader & Favorites, persistent Digital Tasbeeh with haptics, targets, and daily statistics, Home Adhkar & Tasbeeh integration).
- **Next Phase:** Phase 05 — Audio & Tafsir (not started; awaiting review).

## Monorepo Structure

```text
WIRD/
├── apps/
│   ├── mobile/          # React Native + Expo + TypeScript (Android-first, Expo Router, SQLite)
│   ├── api/             # Node.js + Express + TypeScript REST API (/api/v1 + /api/docs)
│   └── admin/           # Admin Dashboard workspace (scheduled for Phase 07)
├── packages/
│   ├── design-tokens/   # Shared WIRD emerald/gold/ivory palette, typography & dark/light themes
│   ├── shared-types/    # Shared TypeScript DTOs and domain enums
│   ├── validation/      # Shared Zod validation schemas
│   └── api-client/      # Typed HTTP client for mobile/admin consumers
├── database/
│   ├── prisma/          # PostgreSQL Prisma schema
│   ├── local-schema/    # Versioned SQLite DDL for mobile offline persistence
│   ├── migrations/      # SQL migration artifacts
│   ├── seeds/           # Database seed entrypoint (no synthetic religious content)
│   └── sources/         # Verified content source staging
├── docs/                # Project architecture, schema, API, security, offline & roadmap docs
├── scripts/             # Automation & verification scripts
├── .env.example         # Environment variable template (never commit .env)
└── pnpm-workspace.yaml
```

## Prerequisites

- **Node.js** `>= 20` (tested on `v24.14.1`)
- **pnpm** `10.x` (managed via `packageManager` / Corepack)
- **PostgreSQL** `15+` (required to apply Prisma migrations and connect the API database)
- **Android Studio / Android SDK + Java** (for Android emulator or physical device builds)

## Setup & Environment

1. Copy `.env.example` to `.env` and fill in your local PostgreSQL `DATABASE_URL` and secrets:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Install dependencies across all workspace packages:
   ```powershell
   pnpm install
   ```
3. Generate the Prisma Client:
   ```powershell
   pnpm db:generate
   ```
4. Once PostgreSQL is running locally, apply database migrations:
   ```powershell
   pnpm db:migrate
   ```

## Development Commands

```powershell
# Build all workspace packages & backend
pnpm build

# Typecheck all packages and apps
pnpm typecheck

# Run all automated tests (API + Mobile SQLite/Design Tokens)
pnpm test

# Start the Express API in watch mode (http://localhost:4000/api/v1)
pnpm dev:api

# Start the Expo dev server for mobile
pnpm dev:mobile

# Launch on Android emulator / connected device (requires ANDROID_HOME & adb on PATH)
pnpm android

# Export Android JavaScript/Metro bundle to verify bundling
pnpm --filter @wird/mobile export:android
```

## Documented Package Versions (Phase 01)

| Layer | Key Packages |
| --- | --- |
| Mobile (`@wird/mobile`) | `expo ^53.0.9`, `react-native 0.79.6`, `react 19.0.0`, `expo-router ~5.1.11`, `expo-sqlite ~15.2.14`, `zustand ^5.0.5`, `@tanstack/react-query ^5.76.1`, `zod ^3.24.4` |
| Backend (`@wird/api`) | `express ^4.21.2`, `helmet ^8.1.0`, `cors ^2.8.5`, `express-rate-limit ^7.5.0`, `swagger-ui-express ^5.0.1`, `zod ^3.24.4` |
| Database (`@wird/database`) | `prisma ^6.8.2`, `@prisma/client ^6.8.2` |
| Tooling | `typescript ^5.8.3`, `vitest ^3.1.4`, `supertest ^7.1.1`, `tsx ^4.19.4` |

## Documentation Index

- [Architecture](docs/ARCHITECTURE.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [API Documentation](docs/API_DOCUMENTATION.md)
- [Content Sources](docs/CONTENT_SOURCES.md)
- [Content Licenses](docs/CONTENT_LICENSES.md)
- [Offline Strategy](docs/OFFLINE_STRATEGY.md)
- [Security](docs/SECURITY.md)
- [Testing](docs/TESTING.md)
- [Deployment](docs/DEPLOYMENT.md)
- [Development Roadmap](docs/DEVELOPMENT_ROADMAP.md)
- [Changelog](CHANGELOG.md)
