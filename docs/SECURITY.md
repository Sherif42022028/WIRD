# WIRD | وِرد — Security & Privacy

## Implemented Controls (Phases 01–08)

1. **Zero Exposed Secrets (Static Automated Gate):**
   - `.env` is excluded via `.gitignore`; only `.env.example` is committed.
   - Backend secrets (`QURAN_FOUNDATION_*_CLIENT_SECRET`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `ADMIN_BOOTSTRAP_PASSWORD`, `DATABASE_URL`) live strictly in `apps/api`.
   - Automated test (`apps/mobile/tests/phase08.release.test.ts`) scans every mobile `.ts`/`.tsx` file to guarantee zero secret references leak into the Android bundle.
2. **RFC 9106 Argon2id Password Hashing:**
   - Implemented in `apps/api/src/modules/auth/password.ts` using native Node 24 `crypto.argon2Sync('argon2id', { memory: 65536, passes: 3, parallelism: 1, tagLength: 32 })` and constant-time `crypto.timingSafeEqual`.
3. **JWT Access Tokens + Refresh Token Rotation & Reuse Detection:**
   - Short-lived signed access tokens (`15m`) + opaque high-entropy refresh tokens stored hashed with SHA-256 (`refresh_tokens`).
   - Rotating a refresh token revokes the prior token immediately; replaying a revoked token invalidates the entire `family_id` session family.
4. **Encrypted On-Device Token Storage (Android):**
   - Mobile optional accounts store tokens exclusively via `expo-secure-store` (Android Keystore) in `apps/mobile/src/services/secureTokenStorage.ts`.
5. **Role-Based Access Control (RBAC) & Immutable Audit Logs:**
   - Strict separation between `USER`, `CONTENT_EDITOR`, `RELIGIOUS_CONTENT_REVIEWER`, and `SUPER_ADMIN`.
   - Every Admin Dashboard mutation writes an immutable record to `audit_logs`.
   - Quranic text is read-only (`editableInAdmin: false`) and cannot be modified through the Admin Dashboard.
6. **HTTP & Input Hardening:**
   - `helmet`, disabled `x-powered-by`, explicit `CORS_ORIGINS` allowlist, 1 MB body limit, `express-rate-limit`, Zod request validation, and sanitized error responses.
7. **Guest-First Privacy & Zero Ads:**
   - All core worship features work 100% offline in Guest Mode with zero tracking SDKs, zero ads, and foreground-only just-in-time permissions.
