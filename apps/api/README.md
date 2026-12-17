# @wird/api — WIRD Backend REST API

Express + TypeScript REST API serving `/api/v1` and interactive OpenAPI docs at `/api/docs`.

## Modules (`src/modules/`)
- `health/` — Liveness & readiness probes
- `auth/` — RFC 9106 Argon2id authentication, JWT access tokens & SHA-256 refresh token rotation with reuse detection
- `user/` — Authenticated user profile & deterministic Cloud Sync
- `quran/` — Backend-only Quran Foundation OAuth2 integration (secrets never exposed to mobile)
- `azkar/` — Verified *Hisn al-Muslim* endpoints
- `audio/` — Verified Murattal reciters catalog
- `prayer/` — Astronomical prayer times & Qibla calculation endpoints
- `admin/` — RBAC governance (`SUPER_ADMIN`, `CONTENT_EDITOR`, `RELIGIOUS_CONTENT_REVIEWER`), audit logs, feedback & announcements (Quran remains strictly read-only)

## Commands
```bash
pnpm --filter @wird/api dev
pnpm --filter @wird/api build
pnpm --filter @wird/api typecheck
pnpm --filter @wird/api test
```
