# WIRD | وِرد — System Architecture

## Architectural Overview

WIRD follows a **modular, offline-first monorepo architecture** separating mobile, backend API, admin dashboard, shared domain packages, and relational persistence.

```text
┌───────────────────────────────┐        HTTPS / REST (/api/v1)        ┌──────────────────────────────┐
│  Android App (Expo / RN)      │ ◄──────────────────────────────────► │  Backend API (Express + TS)  │
│  - Expo Router (5 Tabs+Stack) │                                      │  - Zod Request Validation    │
│  - Zustand + TanStack Query   │                                      │  - Rate Limiting & Helmet    │
│  - Expo SQLite (wird.db)      │                                      │  - Prisma ORM                │
│  - RTL + @wird/design-tokens  │                                      │  - External API Secrets      │
└──────────────┬────────────────┘                                      └──────────────┬───────────────┘
               │ Local-First Persistence                                              │
               ▼                                                                      ▼
     [ SQLite (wird.db) ]                                                    [ PostgreSQL DB ]
     - Settings, Bookmarks,                                                  - Canonical Content
       Khatmah, Tasbeeh,                                                     - Content Registry
       Sync Queue, Downloads                                                 - Users, Auth, Audit
```

## Workspace Separation

1. **`apps/mobile`**: Android-first React Native + Expo application. Never embeds external API secrets. Reads/writes user state to local SQLite immediately and queues remote mutations via `sync_queue`.
2. **`apps/api`**: Node.js + Express + TypeScript backend serving versioned `/api/v1` endpoints and `/api/docs` OpenAPI UI. Owns external provider credentials (Quran Foundation, Sunnah.com) and PostgreSQL access.
3. **`apps/admin`**: Separate web admin interface (scheduled for Phase 07) with RBAC (`SUPER_ADMIN`, `CONTENT_EDITOR`, `RELIGIOUS_CONTENT_REVIEWER`).
4. **`packages/design-tokens`**: Single source of truth for the WIRD color palette (`#0B211B`, `#153B30`, `#102A22`, `#C7A45B`, `#D8BE83`, `#F5F0E5`, `#F7F4EB`, `#B9C5BD`, `#FFFFFF`, `#142F27`), typography scales, spacing, and dark/light themes.
5. **`packages/shared-types` & `packages/validation`**: Shared TypeScript contracts and Zod schemas ensuring mobile and backend stay strictly aligned.
6. **`packages/api-client`**: Reusable typed HTTP client with timeout, bearer auth injection, and structured error handling.
7. **`database/`**: Centralized PostgreSQL Prisma schema (`prisma/schema.prisma`) and matching mobile SQLite DDL (`local-schema/001_initial_sqlite.sql`).

## Navigation Architecture (Part 05)

- **Bottom Tabs (`app/(tabs)/`)**: `home` (الرئيسية), `quran` (القرآن), `azkar` (الأذكار), `tasbeeh` (المسبحة), `more` (المزيد).
- **Stack Routes**: `onboarding/`, `(auth)/login`, `(auth)/register`, `quran/reader`, `audio/player`, `prayer/times`, `prayer/qibla`, `khatmah/overview`, `settings/appearance`.

## RTL & Accessibility Strategy

- Arabic (`ar`) is the default language with RTL configured via `I18nManager.allowRTL(true)` and `I18nManager.forceRTL(true)`.
- Touch targets default to `>= 48dp` (`layout.minTouchTarget`), Quranic text uses a `2.0x` line-height multiplier to preserve Arabic diacritics at every font size, and both Dark & Light themes maintain accessible contrast.
