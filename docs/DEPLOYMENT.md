# WIRD | وِرد — Deployment & Android Release Guide

## 1. Local Development Commands

```powershell
# Install workspace dependencies
pnpm install

# Start Backend API (http://localhost:4000/api/v1 & Swagger at /api/docs)
pnpm dev:api

# Start Admin Governance Dashboard (http://localhost:5173)
pnpm dev:admin

# Start Expo Mobile Dev Server on Wi-Fi LAN
pnpm dev:mobile
```

## 2. Quality Verification Gate

```powershell
pnpm build
pnpm typecheck
pnpm test
pnpm export:android
```

## 3. Android APK (Preview QA) & Google Play AAB (Production Release)

Release signing and build profiles are configured in `apps/mobile/eas.json` and `apps/mobile/app.json` (`com.wird.app`, version `1.0.0`, `versionCode: 1`):

### Option A — EAS Build (Recommended for Signed APK & AAB)
```powershell
# 1. Authenticate with Expo EAS (one-time)
pnpm --filter @wird/mobile exec eas login

# 2. Build standalone installable Android APK for physical device QA
pnpm build:apk:preview

# 3. Build signed Android App Bundle (AAB) for Google Play Console
pnpm build:aab:production
```

### Option B — Local Android Gradle Build (Requires Android SDK + JDK 17 + NDK)
```powershell
cd apps/mobile
npx expo prebuild --platform android
cd android
.\gradlew assembleRelease   # Generates APK: android/app/build/outputs/apk/release/app-release.apk
.\gradlew bundleRelease     # Generates AAB: android/app/build/outputs/bundle/release/app-release.aab
```

> **Security Note:** Never commit Android release keystores (`.jks` / `.keystore`), keystore passwords, or `.env` files to Git.

## 4. Production Backend & Admin Deployment

- **Backend (`apps/api`):** Build with `pnpm --filter @wird/api build` and start with `node apps/api/dist/server.js`. Set production `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CORS_ORIGINS`, `DATABASE_URL` (PostgreSQL), and `QURAN_FOUNDATION_PROD_*` in your deployment environment.
- **Admin Dashboard (`apps/admin`):** Build static assets with `pnpm --filter @wird/admin build` (`apps/admin/dist`) and serve over HTTPS with `VITE_API_BASE_URL` pointing to your HTTPS API endpoint.
