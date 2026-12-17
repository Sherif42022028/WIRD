# Contributing to WIRD | وِرد

Thank you for helping improve **WIRD**. Please follow these engineering and content-integrity rules for all contributions.

## Non-Negotiable Content Integrity Rules
1. **Never fabricate religious content.** Do not generate or edit Quranic verses, Hadith, Adhkar, or scholarly Tafsir using AI or manual paraphrasing.
2. **Preserve verbatim Uthmani text.** All Quranic text must originate from verified sources (Tanzil Uthmani v1.1 or Quran Foundation Content APIs) with documented provenance and licenses.
3. **Never commit secrets or binaries.** Never commit `.env`, API keys, keystores (`*.jks`, `*.keystore`), or compiled APKs (`*.apk`, `*.aab`).

## Development Workflow
1. Branch from `main` using a clear prefix (`feat/...`, `fix/...`, `docs/...`).
2. Keep Arabic (`ar`) and English (`en`) translation keys in `apps/mobile/src/i18n/translations.ts` at **100% key parity** (enforced by automated tests).
3. Verify your changes before opening a PR:
   ```bash
   pnpm build
   pnpm typecheck
   pnpm test
   ```
