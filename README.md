<div align="center">

# وِرد | WIRD

### **«اجعل للخير وِردًا كل يوم»**
*Your Daily Connection with the Quran — Offline-First Islamic Companion*

![Version](https://img.shields.io/badge/version-1.0.4-153B30?style=for-the-badge)
![Platform](https://img.shields.io/badge/Android-Expo%20SDK%2053-C7A45B?style=for-the-badge)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-102A22?style=for-the-badge)
![Architecture](https://img.shields.io/badge/Offline--First-SQLite-153B30?style=for-the-badge)
[![CI](https://github.com/Sherif42022028/WIRD/actions/workflows/ci.yml/badge.svg)](https://github.com/Sherif42022028/WIRD/actions/workflows/ci.yml)

</div>

---

## Overview

**WIRD (وِرد)** is a complete, offline-first, Arabic-first (RTL + English LTR) Islamic lifestyle mobile application engineered as a modular TypeScript monorepo. Built around an Emerald & Gold brand identity (`#0B211B`, `#153B30`, `#C7A45B`, `#F5F0E5`), it combines authentic verbatim Quranic calligraphy, offline audio recitations & scholarly Tafsir, verified *Hisn al-Muslim* Adhkar, astronomical prayer calculations, 3D tilt-compensated Qibla guidance, Khatmah planning, optional cloud sync, and an RBAC Admin Dashboard.

> **Religious Content Integrity Policy:** Zero AI-generated or synthetic Quranic verses, Hadith, Adhkar, or Tafsir exist anywhere in this codebase. Every text and audio source is strictly verified, versioned, and attributed.

---

## Key Features

| Module | Highlights |
| --- | --- |
| **Authentic Madani Mushaf** | Verbatim **Tanzil Uthmani v1.1** (`CC BY 3.0`, SHA-256 verified: 114 Surahs, 6,236 Ayahs, 30 Juz, 604 pages) rendered with the official **KFGQPC Uthmanic Script HAFS v18** calligraphy font, full-bleed book pages with spine shadows, `۝` Ayah rosettes, `۞` Hizb markers, Verse-by-Verse toggle, Bookmarks, and instant offline Arabic search. |
| **Offline Audio & Tafsir Center** | 8 verified Murattal reciters (`QuranicAudio.com` & `EveryAyah.com`), background `expo-audio` player with floating Mini Bar, managed concurrency download queue (`2` concurrent), atomic `.part` writes with retries & cancel, 1-tap **Full Quran (114)** or **Juz Amma (37)** downloads, screen keep-awake protection, and 1-tap offline **Al-Tafsir Al-Muyassar** (`6,236` Ayahs in SQLite). |
| **Adhkar & Digital Tasbeeh** | Verified *Hisn al-Muslim* offline collection (10 categories + 8 Tasbeeh presets), interactive counter with haptics, favorites, and daily statistics. |
| **Prayer Times & 3D Qibla** | Offline astronomical engine (`adhan`, 9 methods, Shafi/Hanafi Asr, ±30 min adjustments, 24 cities + GPS, monthly timetable) and **3D tilt-compensated Qibla Compass** using OS True North sensor fusion (`Location.watchHeadingAsync`) + Android `SensorManager` rotation-matrix fallback. |
| **Native Android Notifications** | `POST_NOTIFICATIONS`, `SCHEDULE_EXACT_ALARM`, `USE_EXACT_ALARM`, and `RECEIVE_BOOT_COMPLETED` support; rolling 7-day prayer alerts (up to 35 alarms), daily Adhkar/Quran/Khatmah reminders, foreground banner & sound handler, tap-to-screen routing, and built-in 3-second Test Notification. |
| **Khatmah & Daily Worship** | Dynamic Khatmah planner (auto-calculated daily pages based on remaining days), worship streak tracking, and Home dashboard widgets. |
| **Auth, Cloud Sync & Admin** | Optional account login/register (Guest Mode default) using RFC 9106 Argon2id + JWT + SHA-256 refresh token rotation, deterministic timestamp-based Cloud Sync, and standalone React + Vite + Tailwind RBAC Admin Dashboard (`apps/admin`). |

---

## Repository Structure

```text
WIRD/
├── apps/
│   ├── mobile/          # React Native + Expo SDK 53 Android app (Expo Router, SQLite v6, Zustand)
│   ├── web/             # Official Islamic landing & APK distribution website (GitHub Pages ready)
│   ├── api/             # Node.js + Express + TypeScript REST API (/api/v1 + /api/docs)
│   └── admin/           # React + Vite + Tailwind CSS RBAC Admin Dashboard
├── packages/
│   ├── design-tokens/   # Shared Emerald & Gold palette, KFGQPC/Cairo/Inter typography & themes
│   ├── shared-types/    # Shared TypeScript DTOs, provenance models & domain enums
│   ├── validation/      # Shared Zod schemas for API & mobile validation
│   └── api-client/      # Typed HTTP client with automatic token refresh
├── database/
│   ├── prisma/          # PostgreSQL Prisma schema
│   ├── local-schema/    # Versioned SQLite DDL reference migrations
│   ├── seeds/           # Clean database seed entrypoint
│   └── sources/         # Verified Tanzil Uthmani, Hisn al-Muslim & Reciters datasets
├── docs/                # Architecture, API, Schema, Security, Store Listing & Master Project Plan
├── scripts/             # Dataset builder, brand PNG asset generator & toolchain utilities
├── .github/             # GitHub Actions CI workflow, Issue & Pull Request templates
├── CHANGELOG.md         # Version history (v1.0.0 -> v1.0.4)
├── CONTRIBUTING.md      # Contribution & religious content integrity guidelines
└── pnpm-workspace.yaml  # pnpm monorepo configuration
```

---

## Quick Start

### Prerequisites
- **Node.js** `>= 24.0.0` (uses native `node:sqlite` and `crypto.argon2`)
- **pnpm** `10.x` (`corepack enable`)
- **Android SDK / JDK** (for local Android APK builds or emulator)

### Install & Verify
```bash
# 1. Install all workspace dependencies
pnpm install

# 2. Copy environment template (never commit .env)
cp .env.example .env

# 3. Build shared packages, API & Admin Dashboard
pnpm build

# 4. Run full TypeScript check across all 8 workspaces
pnpm typecheck

# 5. Run all automated tests (API + Mobile)
pnpm test
```

### Run Apps Locally
```bash
# Mobile app (Expo dev server)
pnpm dev:mobile

# Backend REST API (http://localhost:4000/api/v1 & /api/docs)
pnpm dev:api

# Admin Dashboard (http://localhost:5173)
pnpm dev:admin
```

### Build Android APK / AAB
```bash
# Verify Android JS/Hermes bundle export
pnpm export:android

# Build standalone preview APK via EAS
pnpm build:apk:preview

# Build Play Store production AAB via EAS
pnpm build:aab:production
```

---

## Documentation Index

| Document | Description |
| --- | --- |
| [Docs Hub](docs/README.md) | Complete index of technical and operational docs |
| [Master Project Plan (PDF)](docs/WIRD_Master_Project_Plan.pdf) | Full 8-phase WIRD product & engineering specification |
| [Architecture](docs/ARCHITECTURE.md) | Monorepo layering, offline-first flow & module boundaries |
| [Database Schema](docs/DATABASE_SCHEMA.md) | PostgreSQL Prisma & mobile SQLite v1–v6 schema reference |
| [API Documentation](docs/API_DOCUMENTATION.md) | REST endpoints, Auth, Cloud Sync & Admin RBAC |
| [Content Sources & Licenses](docs/CONTENT_SOURCES.md) | Authoritative Quran, Tafsir, Adhkar & Audio provenance |
| [Offline Strategy](docs/OFFLINE_STRATEGY.md) | SQLite caching, atomic MP3 downloads & sync conflict rules |
| [Security](docs/SECURITY.md) | Argon2id, token rotation, SecureStore & secret isolation |
| [Testing & QA](docs/TESTING.md) | Automated unit/integration tests & release gate checks |
| [Deployment](docs/DEPLOYMENT.md) | Android APK/AAB signing, backend hosting & CI/CD |
| [Store Listing](docs/STORE_LISTING.md) | Arabic & English Google Play Store metadata |
| [Changelog](CHANGELOG.md) | Detailed release notes (`v1.0.0` – `v1.0.4`) |

---

## Attribution & Licensing

- **Quranic Text:** [Tanzil Project](https://tanzil.net/) — Uthmani Script v1.1 (`CC BY 3.0`), plus official [Quran Foundation Content APIs](https://quran.foundation/) backend integration.
- **Quranic Calligraphy Font:** King Fahd Glorious Quran Printing Complex (**KFGQPC Uthmanic Script HAFS v18**).
- **Audio Recitations:** [QuranicAudio.com](https://quranicaudio.com/) & [EveryAyah.com](https://everyayah.com/) (non-commercial personal & educational listening).
- **Tafsir & Translations:** *Al-Tafsir Al-Muyassar* (King Fahd Complex), *Al-Jalalayn*, and *Saheeh International* via [AlQuran.cloud](https://alquran.cloud/).
- **Adhkar:** Verified *Hisn al-Muslim* supplications with graded Hadith references.
