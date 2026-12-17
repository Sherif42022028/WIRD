# WIRD Documentation Hub

All architecture, database, API, security, content licensing, and release documentation for **WIRD | وِرد**.

## Core Specifications
- [Master Project Plan (PDF)](WIRD_Master_Project_Plan.pdf) — Full 8-phase product specification
- [Architecture](ARCHITECTURE.md) — Monorepo layers, offline-first architecture & data flow
- [Development Roadmap](DEVELOPMENT_ROADMAP.md) — Phase-by-phase engineering status

## Engineering & Data
- [Database Schema](DATABASE_SCHEMA.md) — PostgreSQL Prisma & mobile SQLite v1–v6 schema
- [API Documentation](API_DOCUMENTATION.md) — REST v1 endpoints, Auth, Sync & Admin RBAC
- [Offline Strategy](OFFLINE_STRATEGY.md) — Local caching, atomic audio downloads & sync rules
- [Content Sources](CONTENT_SOURCES.md) — Verified Quran, Tafsir, Adhkar & Audio provenance
- [Content Licenses](CONTENT_LICENSES.md) — Licensing & attribution obligations

## Quality, Security & Release
- [Security](SECURITY.md) — Argon2id, token rotation, secret isolation & mobile storage
- [Testing & QA](TESTING.md) — Automated Vitest/Supertest suites & release verification gates
- [Deployment](DEPLOYMENT.md) — Android APK/AAB signing, EAS Build, backend & CI/CD
- [Store Listing](STORE_LISTING.md) — Arabic & English Google Play Store listing copy
