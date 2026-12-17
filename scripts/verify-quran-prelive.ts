/**
 * WIRD | Phase 03 Live Quran Foundation Verification Script
 *
 * Security:
 * - Reads credentials exclusively from D:\WIRD\.env via backend config.
 * - NEVER prints client_secret or OAuth access tokens.
 * - Verifies OAuth2 auth, token caching, Surah 1 (7 Ayahs), Surah 2 (286 Ayahs),
 *   verbatim Arabic integrity & SHA-256, and available translations & tafsir editions.
 */
import {
  createQuranFoundationBundle,
  verifySurahAyahsIntegrity,
  verifySurahListIntegrity,
} from '../apps/api/src/integrations/quran-foundation';

async function main(): Promise<void> {
  const bundle = createQuranFoundationBundle();
  const status = bundle.getStatus();

  console.log('=== WIRD Quran Foundation Live Verification ===');
  console.log(`Environment : ${status.environment}`);
  console.log(`Scope Mode  : ${status.scopeMode}`);
  console.log(`Scopes      : ${status.requestedScopes.join(' ')}`);
  console.log(`Auth URL    : ${status.authBaseUrl}`);
  console.log(`API URL     : ${status.apiBaseUrl}`);
  console.log(`Configured  : ${status.configured}`);

  if (!status.configured) {
    console.error(
      `\n[BLOCKED] Missing credentials in D:\\WIRD\\.env. Required: ${status.requiredEnvVars.join(', ')}`,
    );
    process.exitCode = 1;
    return;
  }

  // 1. OAuth2 Authentication & Token Caching
  const token1 = await bundle.tokenManager.getAccessToken();
  const token2 = await bundle.tokenManager.getAccessToken();
  const cacheReused = token1 === token2 && token1.length > 0;
  console.log(`\n[1] OAuth2 Token Acquired   : YES (length=${token1.length}, value redacted)`);
  console.log(`[2] Token Cache Reused      : ${cacheReused ? 'YES' : 'NO'}`);

  // 2. Surah Catalog Check
  const catalog = await bundle.sync.fetchVerifiedSurahCatalog('en');
  console.log(
    `[3] Surahs Retrieved        : ${catalog.surahs.length} (integrity valid=${catalog.integrity.valid})`,
  );
  if (!catalog.integrity.valid) {
    console.log('    Catalog notes:', catalog.integrity.errors.join(' | '));
  }

  // 3. Surah 1 (Al-Fatihah — 7 Ayahs)
  const surah1 = await bundle.sync.fetchVerifiedCompleteSurah(1);
  console.log(
    `[4] Surah 1 (Al-Fatihah)    : ${surah1.ayahs.length}/7 Ayahs | valid=${surah1.integrity.valid} | sha256=${surah1.integrity.sha256.slice(0, 16)}...`,
  );
  if (!surah1.integrity.valid) {
    console.error('    Surah 1 integrity errors:', surah1.integrity.errors);
    process.exitCode = 1;
  }

  // 4. Surah 2 (Al-Baqarah — 286 Ayahs)
  const surah2 = await bundle.sync.fetchVerifiedCompleteSurah(2);
  console.log(
    `[5] Surah 2 (Al-Baqarah)    : ${surah2.ayahs.length}/286 Ayahs | valid=${surah2.integrity.valid} | sha256=${surah2.integrity.sha256.slice(0, 16)}...`,
  );
  if (!surah2.integrity.valid) {
    console.error('    Surah 2 integrity errors:', surah2.integrity.errors);
    process.exitCode = 1;
  }

  // 5. Languages, Translations & Tafsirs availability
  try {
    const languages = await bundle.translations.listLanguages();
    const translations = await bundle.translations.listTranslations();
    console.log(
      `[6] Languages & Translations: ${languages.length} languages, ${translations.length} translation editions`,
    );
  } catch (err) {
    console.log(
      `[6] Languages & Translations: Unavailable (${err instanceof Error ? err.message : 'unknown error'})`,
    );
  }

  try {
    const tafsirs = await bundle.tafsir.listTafsirs();
    console.log(`[7] Tafsir Editions         : ${tafsirs.length} editions available`);
    if (tafsirs[0]) {
      const sampleTafsir = await bundle.tafsir.getTafsirByAyah(tafsirs[0].id, '1:1');
      console.log(
        `    Sample Tafsir (1:1)     : "${sampleTafsir.tafsirName}" (${sampleTafsir.text.length} chars)`,
      );
    }
  } catch (err) {
    console.log(
      `[7] Tafsir Editions         : Unavailable (${err instanceof Error ? err.message : 'unknown error'})`,
    );
  }

  // Re-verify pure integrity helpers directly
  const listCheck = verifySurahListIntegrity(catalog.surahs, status.environment);
  const s1Check = verifySurahAyahsIntegrity(1, surah1.ayahs, true);
  const s2Check = verifySurahAyahsIntegrity(2, surah2.ayahs, true);
  console.log(
    `\n[8] Integrity Summary       : catalog=${listCheck.valid}, surah1=${s1Check.valid}, surah2=${s2Check.valid}`,
  );
}

void main().catch((err) => {
  console.error('[ERROR]', err instanceof Error ? err.message : 'Verification failed');
  process.exitCode = 1;
});
