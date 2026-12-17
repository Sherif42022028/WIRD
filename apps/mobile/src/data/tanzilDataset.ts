import type {
  AyahRecord,
  ContentProvenance,
  JuzMetadataDTO,
  QuranSearchResultDTO,
  SurahSummary,
} from '@wird/shared-types';
import rawMeta from '../../../../database/sources/tanzil/tanzil-meta.verified.json';
import rawAyahs from '../../../../database/sources/tanzil/tanzil-ayahs.verified.json';

type TanzilAyahTuple = readonly [
  id: number,
  surahId: number,
  ayahNumber: number,
  pageNumber: number,
  juzNumber: number,
  hizbNumber: number,
  textUthmani: string,
];

interface RawTanzilSurah {
  id: number;
  nameAr: string;
  nameSimple: string;
  nameEn: string;
  nameEnTranslation?: string;
  transliteration: string;
  revelationType: 'meccan' | 'medinan';
  revelationOrder?: number;
  ayahCount: number;
  pageStart: number;
  pageEnd: number;
  juzStart: number;
  bismillahPre: boolean;
  sortOrder: number;
}

interface RawTanzilMetaFile {
  copyright: string;
  sourceId: string;
  sourceName: string;
  sourceUrl: string;
  license: string;
  attribution: string;
  version: string;
  editionScript: string;
  bismillahText: string;
  totalSurahs: number;
  totalAyahs: number;
  verbatimSha256: string;
  surahs: RawTanzilSurah[];
  juzs: JuzMetadataDTO[];
}

interface RawTanzilAyahsFile {
  copyright: string;
  sourceId: string;
  verbatimSha256: string;
  ayahs: TanzilAyahTuple[];
}

const META = rawMeta as unknown as RawTanzilMetaFile;
const AYAHS_FILE = rawAyahs as unknown as RawTanzilAyahsFile;

export const TANZIL_PROVENANCE: ContentProvenance = {
  sourceId: META.sourceId,
  sourceName: META.sourceName,
  sourceUrl: META.sourceUrl,
  contentVersion: META.version,
  editionScript: META.editionScript,
  verificationStatus: 'VERIFIED',
  license: META.license,
  attribution: META.attribution,
  importedAt: '2026-12-15T00:00:00.000Z',
};

export const TANZIL_METADATA = {
  copyright: META.copyright,
  sourceId: META.sourceId,
  sourceName: META.sourceName,
  sourceUrl: META.sourceUrl,
  license: META.license,
  attribution: META.attribution,
  version: META.version,
  bismillahText: META.bismillahText,
  totalSurahs: META.totalSurahs,
  totalAyahs: META.totalAyahs,
  verbatimSha256: META.verbatimSha256,
} as const;

export interface TanzilPageSummary {
  pageNumber: number;
  juzNumber: number;
  hizbNumber: number;
  surahIds: number[];
  surahNamesAr: string[];
  surahNamesEn: string[];
  firstVerseKey: string;
  lastVerseKey: string;
  ayahsCount: number;
}

let cachedSurahs: SurahSummary[] | null = null;
let cachedSurahById: Map<number, SurahSummary> | null = null;
let cachedBySurah: Map<number, AyahRecord[]> | null = null;
let cachedByPage: Map<number, AyahRecord[]> | null = null;
let cachedByJuz: Map<number, AyahRecord[]> | null = null;
let cachedPagesIndex: TanzilPageSummary[] | null = null;
let cachedHizbStartAyahIds: Set<number> | null = null;

/**
 * Returns true when the given global Ayah ID (1..6236) marks the exact start
 * of a new Hizb (e.g. Al-Baqarah 2:142 -> Hizb 3), used to render the
 * traditional ۞ ornament without altering verbatim Quranic text.
 */
export function isHizbStartAyahId(ayahId: number): boolean {
  if (!cachedHizbStartAyahIds) {
    const starts = new Set<number>();
    let prevHizb = 1;
    for (const tuple of AYAHS_FILE.ayahs) {
      const id = tuple[0];
      const hizb = tuple[5];
      if (hizb > prevHizb) {
        starts.add(id);
        prevHizb = hizb;
      }
    }
    cachedHizbStartAyahIds = starts;
  }
  return cachedHizbStartAyahIds.has(ayahId);
}

function mapTupleToAyah(tuple: TanzilAyahTuple): AyahRecord {
  const [id, surahId, ayahNumber, pageNumber, juzNumber, hizbNumber, textUthmani] = tuple;
  return {
    id,
    verseKey: `${surahId}:${ayahNumber}`,
    surahId,
    ayahNumber,
    textUthmani,
    datasetReference: META.sourceId,
    pageNumber,
    juzNumber,
    hizbNumber,
    provenance: TANZIL_PROVENANCE,
  };
}

function ensureAyahIndexes(): void {
  if (cachedBySurah && cachedByPage && cachedByJuz) return;

  const bySurah = new Map<number, AyahRecord[]>();
  const byPage = new Map<number, AyahRecord[]>();
  const byJuz = new Map<number, AyahRecord[]>();

  for (const tuple of AYAHS_FILE.ayahs) {
    const ayah = mapTupleToAyah(tuple);

    const sList = bySurah.get(ayah.surahId);
    if (sList) sList.push(ayah);
    else bySurah.set(ayah.surahId, [ayah]);

    const pNum = ayah.pageNumber ?? 1;
    const pList = byPage.get(pNum);
    if (pList) pList.push(ayah);
    else byPage.set(pNum, [ayah]);

    const jNum = ayah.juzNumber ?? 1;
    const jList = byJuz.get(jNum);
    if (jList) jList.push(ayah);
    else byJuz.set(jNum, [ayah]);
  }

  cachedBySurah = bySurah;
  cachedByPage = byPage;
  cachedByJuz = byJuz;
}

export function getTanzilSurahs(): SurahSummary[] {
  if (!cachedSurahs) {
    cachedSurahs = [...META.surahs]
      .sort((a, b) => a.id - b.id)
      .map((s) => ({
        ...s,
        provenance: TANZIL_PROVENANCE,
      }));
    cachedSurahById = new Map(cachedSurahs.map((s) => [s.id, s]));
  }
  return cachedSurahs;
}

export function getTanzilSurahById(surahId: number): SurahSummary | null {
  if (!cachedSurahById) {
    getTanzilSurahs();
  }
  return cachedSurahById?.get(surahId) ?? null;
}

export function getTanzilJuzList(): JuzMetadataDTO[] {
  return META.juzs;
}

export function getTanzilSurahAyahs(surahId: number): AyahRecord[] {
  ensureAyahIndexes();
  return cachedBySurah?.get(surahId) ?? [];
}

export function getTanzilPageAyahs(pageNumber: number): AyahRecord[] {
  ensureAyahIndexes();
  return cachedByPage?.get(pageNumber) ?? [];
}

export function getTanzilJuzAyahs(juzNumber: number): AyahRecord[] {
  ensureAyahIndexes();
  return cachedByJuz?.get(juzNumber) ?? [];
}

export function getTanzilPagesIndex(): TanzilPageSummary[] {
  if (cachedPagesIndex) return cachedPagesIndex;
  ensureAyahIndexes();
  const surahs = getTanzilSurahs();
  const surahMap = new Map(surahs.map((s) => [s.id, s]));
  const list: TanzilPageSummary[] = [];

  for (let p = 1; p <= 604; p++) {
    const pageAyahs = cachedByPage?.get(p) ?? [];
    if (pageAyahs.length === 0) continue;
    const first = pageAyahs[0]!;
    const last = pageAyahs[pageAyahs.length - 1]!;
    const surahIds = Array.from(new Set(pageAyahs.map((a) => a.surahId)));
    const surahNamesAr = surahIds
      .map((id) => surahMap.get(id)?.nameAr)
      .filter((n): n is string => Boolean(n));
    const surahNamesEn = surahIds
      .map((id) => surahMap.get(id)?.nameSimple)
      .filter((n): n is string => Boolean(n));

    list.push({
      pageNumber: p,
      juzNumber: first.juzNumber ?? 1,
      hizbNumber: first.hizbNumber ?? 1,
      surahIds,
      surahNamesAr,
      surahNamesEn,
      firstVerseKey: first.verseKey,
      lastVerseKey: last.verseKey,
      ayahsCount: pageAyahs.length,
    });
  }

  cachedPagesIndex = list;
  return list;
}

/**
 * Produces a read-only search comparison key from Arabic text by removing diacritics
 * and unifying Alef/Ya forms so standard keyboard queries match Uthmani script.
 * NEVER used for display, storage, copying, or sharing — only verbatim textUthmani is returned.
 */
function normalizeArabicForSearchKey(input: string, daggerAlefAsAlef: boolean): string {
  const withDaggerHandled = daggerAlefAsAlef
    ? input.replace(/\u0670/g, '\u0627')
    : input.replace(/\u0670/g, '');

  return withDaggerHandled
    .replace(/[\u0610-\u061A\u064B-\u065F\u06D6-\u06ED\u0640]/g, '')
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0624/g, '\u0648')
    .replace(/\u0626/g, '\u064A')
    .replace(/\s+/g, ' ')
    .trim();
}

let cachedSearchIndex: ReadonlyArray<{
  tuple: TanzilAyahTuple;
  keyStripDagger: string;
  keyDaggerAsAlef: string;
}> | null = null;

function ensureSearchIndex(): ReadonlyArray<{
  tuple: TanzilAyahTuple;
  keyStripDagger: string;
  keyDaggerAsAlef: string;
}> {
  if (!cachedSearchIndex) {
    cachedSearchIndex = AYAHS_FILE.ayahs.map((tuple) => ({
      tuple,
      keyStripDagger: normalizeArabicForSearchKey(tuple[6], false),
      keyDaggerAsAlef: normalizeArabicForSearchKey(tuple[6], true),
    }));
  }
  return cachedSearchIndex;
}

/**
 * Offline Arabic search across all 6,236 verified Tanzil Ayahs.
 * Always returns exact, unmodified verbatim Uthmani text from Tanzil.
 */
export function searchTanzilArabic(query: string, limit = 50): QuranSearchResultDTO[] {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const normalizedQuery = normalizeArabicForSearchKey(trimmed, false);
  const queryWords = normalizedQuery.split(' ').filter((w) => w.length > 0);
  const results: QuranSearchResultDTO[] = [];
  const index = ensureSearchIndex();

  for (const entry of index) {
    const [, surahId, ayahNumber, , , , verbatimText] = entry.tuple;
    const directMatch =
      verbatimText.includes(trimmed) ||
      (normalizedQuery.length > 0 &&
        (entry.keyStripDagger.includes(normalizedQuery) ||
          entry.keyDaggerAsAlef.includes(normalizedQuery)));

    const multiWordMatch =
      !directMatch &&
      queryWords.length > 1 &&
      queryWords.every(
        (w) => entry.keyStripDagger.includes(w) || entry.keyDaggerAsAlef.includes(w),
      );

    if (directMatch || multiWordMatch) {
      results.push({
        verseKey: `${surahId}:${ayahNumber}`,
        surahId,
        ayahNumber,
        text: verbatimText,
        matchedIn: 'arabic',
      });
      if (results.length >= limit) break;
    }
  }

  return results;
}
