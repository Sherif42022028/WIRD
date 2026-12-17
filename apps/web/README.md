# @wird/web — Official WIRD Islamic Landing & APK Download Website

Static, bilingual (Arabic RTL + English LTR) website built with React + TypeScript + Vite + Tailwind CSS using the official **WIRD Emerald & Gold** visual identity and bundled **KFGQPC Uthmanic Script HAFS** calligraphy font.

## Local Preview
```bash
pnpm dev:web
```

## Production Static Build
```bash
pnpm build:web
# Static output ready to host anywhere: apps/web/dist/
```

## Updating the Latest APK Link
Edit [src/config/release.ts](src/config/release.ts) (or set `VITE_APK_DOWNLOAD_URL` in your hosting provider's environment variables) whenever you publish a new APK version.

## Hosting Options
1. **GitHub Pages (Automatic — Included):** Enable **Settings → Pages → Source: GitHub Actions** in your repository, then attach `WIRD-v1.0.3-arm64.apk` to the `v1.0.3` GitHub Release.
2. **Vercel / Cloudflare Pages / Netlify:** Import the repo, set Root Directory to `apps/web`, Build Command to `pnpm build`, and Output Directory to `dist`.
