import crypto from 'node:crypto';
import type { AyahRecord, QuranFoundationEnvironment, SurahSummary } from '@wird/shared-types';

/**
 * Canonical Ayah counts for all 114 Surahs (Hafs 'an 'Asim Kufi counting: 6,236 Ayahs total).
 * Used strictly for structural integrity validation of imported content—never as Quran text.
 */
export const CANONICAL_SURAH_AYAH_COUNTS: readonly number[] = [
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109,
  123, 111, 43, 52, 99, 128, 111, 110, 98, 135,
  112, 78, 118, 64, 77, 227, 93, 88, 69, 60,
  34, 30, 73, 54, 45, 83, 182, 88, 75, 85,
  54, 53, 89, 59, 37, 35, 38, 29, 18, 45,
  60, 49, 62, 55, 78, 96, 29, 22, 24, 13,
  14, 11, 11, 18, 12, 12, 30, 52, 52, 44,
  28, 28, 20, 56, 40, 31, 50, 40, 46, 42,
  29, 19, 36, 25, 22, 17, 19, 26, 30, 20,
  15, 21, 11, 8, 8, 19, 5, 8, 8, 11,
  11, 8, 3, 9, 5, 4, 7, 3, 6, 3,
  5, 4, 5, 6,
] as const;

export const TOTAL_CANONICAL_SURAHS = 114;
export const TOTAL_CANONICAL_AYAHS = 6236;

export interface IntegrityCheckResult {
  valid: boolean;
  checkedCount: number;
  sha256: string;
  errors: string[];
}

const ARABIC_CHAR_REGEX = /[\u0600-\u06FF]/;
const CORRUPTED_CHAR_REGEX = /\uFFFD/;

export function computeVerbatimSha256(texts: readonly string[]): string {
  const hash = crypto.createHash('sha256');
  for (const text of texts) {
    hash.update(text, 'utf8');
    hash.update('\n', 'utf8');
  }
  return hash.digest('hex');
}

export function verifySurahListIntegrity(
  surahs: readonly SurahSummary[],
  environment: QuranFoundationEnvironment = 'production',
): IntegrityCheckResult {
  const errors: string[] = [];
  const expectedCount = environment === 'prelive' ? 2 : TOTAL_CANONICAL_SURAHS;

  if (surahs.length < expectedCount) {
    errors.push(
      `Expected at least ${expectedCount} Surahs for "${environment}", received ${surahs.length}.`,
    );
  }

  const seenIds = new Set<number>();
  for (let i = 0; i < surahs.length; i++) {
    const surah = surahs[i]!;
    const expectedId = i + 1;
    if (surah.id !== expectedId) {
      errors.push(`Surah ordering mismatch at index ${i}: expected id ${expectedId}, got ${surah.id}.`);
    }
    if (seenIds.has(surah.id)) {
      errors.push(`Duplicate Surah id detected: ${surah.id}.`);
    }
    seenIds.add(surah.id);

    const canonicalCount = CANONICAL_SURAH_AYAH_COUNTS[surah.id - 1];
    if (canonicalCount !== undefined && surah.ayahCount !== canonicalCount) {
      errors.push(
        `Surah ${surah.id} ayahCount mismatch: expected ${canonicalCount}, got ${surah.ayahCount}.`,
      );
    }

    if (!surah.nameAr || !ARABIC_CHAR_REGEX.test(surah.nameAr) || CORRUPTED_CHAR_REGEX.test(surah.nameAr)) {
      errors.push(`Surah ${surah.id} has missing or corrupted Arabic name.`);
    }
  }

  return {
    valid: errors.length === 0,
    checkedCount: surahs.length,
    sha256: computeVerbatimSha256(surahs.map((s) => `${s.id}|${s.nameAr}|${s.ayahCount}`)),
    errors,
  };
}

export function verifySurahAyahsIntegrity(
  surahId: number,
  ayahs: readonly AyahRecord[],
  expectCompleteSurah = true,
): IntegrityCheckResult {
  const errors: string[] = [];
  const expectedCount = CANONICAL_SURAH_AYAH_COUNTS[surahId - 1];

  if (expectedCount === undefined) {
    errors.push(`Invalid Surah id: ${surahId}. Must be between 1 and 114.`);
  } else if (expectCompleteSurah && ayahs.length !== expectedCount) {
    errors.push(
      `Surah ${surahId} expected ${expectedCount} Ayahs, received ${ayahs.length}.`,
    );
  }

  const seenKeys = new Set<string>();
  let previousNumber = 0;

  for (const ayah of ayahs) {
    if (ayah.surahId !== surahId) {
      errors.push(`Ayah ${ayah.verseKey} has surahId ${ayah.surahId}, expected ${surahId}.`);
    }
    if (ayah.ayahNumber <= previousNumber) {
      errors.push(
        `Out-of-order or duplicate Ayah in Surah ${surahId}: ${ayah.ayahNumber} after ${previousNumber}.`,
      );
    }
    previousNumber = ayah.ayahNumber;

    if (seenKeys.has(ayah.verseKey)) {
      errors.push(`Duplicate verse_key detected: ${ayah.verseKey}.`);
    }
    seenKeys.add(ayah.verseKey);

    if (
      !ayah.textUthmani ||
      ayah.textUthmani.trim().length === 0 ||
      !ARABIC_CHAR_REGEX.test(ayah.textUthmani) ||
      CORRUPTED_CHAR_REGEX.test(ayah.textUthmani)
    ) {
      errors.push(`Ayah ${ayah.verseKey} contains empty or corrupted Arabic text.`);
    }
  }

  return {
    valid: errors.length === 0,
    checkedCount: ayahs.length,
    sha256: computeVerbatimSha256(ayahs.map((a) => `${a.verseKey}|${a.textUthmani}`)),
    errors,
  };
}

/**
 * Verifies verbatim equality between imported Quranic verses and an authoritative reference
 * (such as an official Tanzil CC BY 3.0 Uthmani text file) without altering either side.
 */
export function verifyAgainstAuthoritativeReference(
  imported: readonly { verseKey: string; textUthmani: string }[],
  referenceByKey: ReadonlyMap<string, string>,
): { matched: number; mismatches: Array<{ verseKey: string; reason: string }> } {
  let matched = 0;
  const mismatches: Array<{ verseKey: string; reason: string }> = [];

  for (const item of imported) {
    const refText = referenceByKey.get(item.verseKey);
    if (refText === undefined) {
      mismatches.push({ verseKey: item.verseKey, reason: 'Missing in reference source' });
      continue;
    }
    if (item.textUthmani !== refText) {
      mismatches.push({
        verseKey: item.verseKey,
        reason: 'Exact UTF-8 mismatch with reference source',
      });
      continue;
    }
    matched += 1;
  }

  return { matched, mismatches };
}
