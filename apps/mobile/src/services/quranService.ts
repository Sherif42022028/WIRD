import { WirdApiError } from '@wird/api-client';
import type {
  AyahRecord,
  AyahTafsirDTO,
  JuzMetadataDTO,
  LanguageResourceDTO,
  QuranApiStatusDTO,
  QuranSearchResponseDTO,
  RecitationMetadataDTO,
  SurahSummary,
  TafsirEditionDTO,
  TranslationEditionDTO,
} from '@wird/shared-types';
import {
  TANZIL_METADATA,
  getTanzilJuzAyahs,
  getTanzilJuzList,
  getTanzilPageAyahs,
  getTanzilSurahAyahs,
  getTanzilSurahs,
  searchTanzilArabic,
} from '../data/tanzilDataset';
import {
  cacheAyahTafsir,
  cacheAyahTafsirBatch,
  getCachedAyahTafsir,
  getCachedJuzAyahs,
  getCachedJuzList,
  getCachedPageAyahs,
  getCachedSurahAyahs,
  getCachedSurahs,
  getCachedTafsirCount,
  getCachedTafsirEditions,
  getCachedTranslationEditions,
  recordSyncState,
  searchCachedQuran,
  upsertAyahs,
  upsertJuzList,
  upsertSurahs,
  upsertTafsirEditions,
  upsertTranslationEditions,
} from '../database/quranRepository';
import { apiClient, isRemoteApiConfigured } from './api';

export type DataOrigin = 'network' | 'cache' | 'unavailable';

export interface QuranFetchResult<T> {
  data: T;
  origin: DataOrigin;
  offline: boolean;
  errorCode?: string;
  errorMessage?: string;
}

function classifyError(error: unknown): { offline: boolean; code: string; message: string } {
  if (error instanceof WirdApiError) {
    return {
      offline: false,
      code: error.code,
      message: error.message,
    };
  }
  const message =
    error instanceof Error ? error.message : 'Unable to reach WIRD backend API';
  return {
    offline: true,
    code: 'NETWORK_OFFLINE',
    message,
  };
}

export async function fetchQuranBackendStatus(): Promise<QuranApiStatusDTO | null> {
  if (!isRemoteApiConfigured) {
    return null;
  }
  try {
    return await apiClient.getQuranStatus();
  } catch {
    return null;
  }
}

async function seedTanzilSurahsIntoCache(): Promise<SurahSummary[]> {
  const tanzilSurahs = getTanzilSurahs();
  await upsertSurahs(tanzilSurahs);
  await recordSyncState({
    entity: 'surahs',
    sourceId: TANZIL_METADATA.sourceId,
    sourceName: TANZIL_METADATA.sourceName,
    environment: 'offline-verified',
    contentVersion: TANZIL_METADATA.version,
    lastSyncedAt: new Date().toISOString(),
    status: 'SYNCED',
    licenseAttribution: `${TANZIL_METADATA.attribution} — ${TANZIL_METADATA.license}`,
    recordCount: tanzilSurahs.length,
  });
  return tanzilSurahs;
}

export async function loadSurahsOfflineFirst(
  language = 'ar',
  forceRefresh = false,
): Promise<QuranFetchResult<SurahSummary[]>> {
  const cached = await getCachedSurahs();
  if (cached.length > 0 && !forceRefresh) {
    return { data: cached, origin: 'cache', offline: false };
  }

  if (!forceRefresh && cached.length === 0) {
    const seeded = await seedTanzilSurahsIntoCache();
    return { data: seeded, origin: 'cache', offline: false };
  }

  try {
    const remote = await apiClient.getSurahs(language);
    await upsertSurahs(remote);
    await recordSyncState({
      entity: 'surahs',
      sourceId: remote[0]?.provenance?.sourceId ?? 'quran-foundation:v4',
      sourceName: remote[0]?.provenance?.sourceName ?? 'Quran Foundation Content API v4',
      environment: remote[0]?.provenance?.environment ?? 'production',
      contentVersion: remote[0]?.provenance?.contentVersion ?? 'v4',
      lastSyncedAt: new Date().toISOString(),
      status: 'SYNCED',
      licenseAttribution:
        remote[0]?.provenance?.attribution ?? 'Quran Foundation (https://quran.foundation/)',
      recordCount: remote.length,
    });
    return { data: remote, origin: 'network', offline: false };
  } catch (error) {
    const info = classifyError(error);
    if (cached.length > 0) {
      return {
        data: cached,
        origin: 'cache',
        offline: info.offline,
        errorCode: info.code,
        errorMessage: info.message,
      };
    }
    const seeded = await seedTanzilSurahsIntoCache();
    return {
      data: seeded,
      origin: 'cache',
      offline: false,
      errorCode: info.code,
      errorMessage: info.message,
    };
  }
}

export async function loadJuzListOfflineFirst(
  forceRefresh = false,
): Promise<QuranFetchResult<JuzMetadataDTO[]>> {
  const cached = await getCachedJuzList();
  if (cached.length > 0 && !forceRefresh) {
    return { data: cached, origin: 'cache', offline: false };
  }

  if (!forceRefresh && cached.length === 0) {
    const tanzilJuz = getTanzilJuzList();
    await upsertJuzList(tanzilJuz, TANZIL_METADATA.sourceName);
    return { data: tanzilJuz, origin: 'cache', offline: false };
  }

  try {
    const remote = await apiClient.getJuzList();
    await upsertJuzList(remote, 'Quran Foundation Content API v4');
    return { data: remote, origin: 'network', offline: false };
  } catch (error) {
    const info = classifyError(error);
    if (cached.length > 0) {
      return {
        data: cached,
        origin: 'cache',
        offline: info.offline,
        errorCode: info.code,
        errorMessage: info.message,
      };
    }
    const tanzilJuz = getTanzilJuzList();
    await upsertJuzList(tanzilJuz, TANZIL_METADATA.sourceName);
    return {
      data: tanzilJuz,
      origin: 'cache',
      offline: false,
      errorCode: info.code,
      errorMessage: info.message,
    };
  }
}

export async function loadSurahAyahsOfflineFirst(
  surahId: number,
  options?: { translationId?: number | null; forceRefresh?: boolean },
): Promise<QuranFetchResult<AyahRecord[]>> {
  const expectedAyahs = getTanzilSurahAyahs(surahId);
  const cached = await getCachedSurahAyahs(surahId, options?.translationId);
  const isCompleteInCache =
    cached.length > 0 && (expectedAyahs.length === 0 || cached.length >= expectedAyahs.length);
  const needsTranslationFetch =
    Boolean(options?.translationId) &&
    isCompleteInCache &&
    !cached.some((a) =>
      a.translations?.some((tr) => tr.translationId === options?.translationId),
    );

  if (isCompleteInCache && !options?.forceRefresh && !needsTranslationFetch) {
    return { data: cached, origin: 'cache', offline: false };
  }

  if (!options?.forceRefresh && !options?.translationId && expectedAyahs.length > 0) {
    await upsertAyahs(expectedAyahs);
    return { data: expectedAyahs, origin: 'cache', offline: false };
  }

  // If the user selected one of the open verified scholarly translations (801..803),
  // fetch and cache it alongside the verbatim Tanzil Uthmani Ayahs.
  if (
    options?.translationId &&
    OPEN_SCHOLARLY_TRANSLATIONS.some((tr) => tr.id === options.translationId) &&
    expectedAyahs.length > 0
  ) {
    try {
      const merged = await fetchOpenSurahTranslation(
        surahId,
        options.translationId,
        expectedAyahs,
      );
      if (merged) {
        await upsertAyahs(merged);
        return { data: merged, origin: 'network', offline: false };
      }
    } catch {
      // Fall back gracefully to cached/verbatim Arabic Ayahs below
    }
  }

  try {
    const allVerses: AyahRecord[] = [];
    let page = 1;
    let totalPages = 1;

    do {
      const batch = await apiClient.getSurahAyahs(surahId, {
        page,
        perPage: 50,
        translationId: options?.translationId ?? undefined,
      });
      allVerses.push(...batch.verses);
      totalPages = batch.pagination.totalPages;
      page += 1;
    } while (page <= totalPages && page <= 10);

    await upsertAyahs(allVerses);
    return { data: allVerses, origin: 'network', offline: false };
  } catch (error) {
    const info = classifyError(error);
    if (isCompleteInCache) {
      return {
        data: cached,
        origin: 'cache',
        offline: info.offline,
        errorCode: info.code,
        errorMessage: info.message,
      };
    }
    if (expectedAyahs.length > 0) {
      await upsertAyahs(expectedAyahs);
      return {
        data: expectedAyahs,
        origin: 'cache',
        offline: false,
        errorCode: info.code,
        errorMessage: info.message,
      };
    }
    return {
      data: [],
      origin: 'unavailable',
      offline: info.offline,
      errorCode: info.code,
      errorMessage: info.message,
    };
  }
}

export async function loadPageAyahsOfflineFirst(
  pageNumber: number,
  translationId?: number | null,
): Promise<QuranFetchResult<AyahRecord[]>> {
  const expectedAyahs = getTanzilPageAyahs(pageNumber);
  const cached = await getCachedPageAyahs(pageNumber, translationId);
  const isCompleteInCache =
    cached.length > 0 && (expectedAyahs.length === 0 || cached.length >= expectedAyahs.length);
  const needsTranslationFetch =
    Boolean(translationId) &&
    isCompleteInCache &&
    !cached.some((a) => a.translations?.some((tr) => tr.translationId === translationId));

  if (isCompleteInCache && !needsTranslationFetch) {
    return { data: cached, origin: 'cache', offline: false };
  }

  if (!translationId && expectedAyahs.length > 0) {
    await upsertAyahs(expectedAyahs);
    return { data: expectedAyahs, origin: 'cache', offline: false };
  }

  try {
    const batch = await apiClient.getPageAyahs(pageNumber, {
      translationId: translationId ?? undefined,
    });
    await upsertAyahs(batch.verses);
    return { data: batch.verses, origin: 'network', offline: false };
  } catch (error) {
    const info = classifyError(error);
    if (isCompleteInCache) {
      return {
        data: cached,
        origin: 'cache',
        offline: info.offline,
        errorCode: info.code,
        errorMessage: info.message,
      };
    }
    if (expectedAyahs.length > 0) {
      await upsertAyahs(expectedAyahs);
      return {
        data: expectedAyahs,
        origin: 'cache',
        offline: false,
        errorCode: info.code,
        errorMessage: info.message,
      };
    }
    return {
      data: [],
      origin: 'unavailable',
      offline: info.offline,
      errorCode: info.code,
      errorMessage: info.message,
    };
  }
}

export async function loadJuzAyahsOfflineFirst(
  juzNumber: number,
  translationId?: number | null,
): Promise<QuranFetchResult<AyahRecord[]>> {
  const expectedAyahs = getTanzilJuzAyahs(juzNumber);
  const cached = await getCachedJuzAyahs(juzNumber, translationId);
  const isCompleteInCache =
    cached.length > 0 && (expectedAyahs.length === 0 || cached.length >= expectedAyahs.length);
  const needsTranslationFetch =
    Boolean(translationId) &&
    isCompleteInCache &&
    !cached.some((a) => a.translations?.some((tr) => tr.translationId === translationId));

  if (isCompleteInCache && !needsTranslationFetch) {
    return { data: cached, origin: 'cache', offline: false };
  }

  if (!translationId && expectedAyahs.length > 0) {
    await upsertAyahs(expectedAyahs);
    return { data: expectedAyahs, origin: 'cache', offline: false };
  }

  try {
    const batch = await apiClient.getJuzAyahs(juzNumber, {
      page: 1,
      perPage: 50,
      translationId: translationId ?? undefined,
    });
    await upsertAyahs(batch.verses);
    return { data: batch.verses, origin: 'network', offline: false };
  } catch (error) {
    const info = classifyError(error);
    if (isCompleteInCache) {
      return {
        data: cached,
        origin: 'cache',
        offline: info.offline,
        errorCode: info.code,
        errorMessage: info.message,
      };
    }
    if (expectedAyahs.length > 0) {
      await upsertAyahs(expectedAyahs);
      return {
        data: expectedAyahs,
        origin: 'cache',
        offline: false,
        errorCode: info.code,
        errorMessage: info.message,
      };
    }
    return {
      data: [],
      origin: 'unavailable',
      offline: info.offline,
      errorCode: info.code,
      errorMessage: info.message,
    };
  }
}

export const OPEN_SCHOLARLY_TAFSIRS: readonly (TafsirEditionDTO & {
  alquranCloudId: string;
})[] = [
  {
    id: 901,
    alquranCloudId: 'ar.muyassar',
    name: 'التفسير الميسر',
    authorName: 'مجمع الملك فهد لطباعة المصحف الشريف',
    slug: 'ar-muyassar',
    languageName: 'العربية',
    languageCode: 'ar',
    sourceName: 'AlQuran.cloud (King Fahd Complex)',
    attribution: 'التفسير الميسر — مجمع الملك فهد لطباعة المصحف الشريف (عبر AlQuran.cloud)',
  },
  {
    id: 902,
    alquranCloudId: 'ar.jalalayn',
    name: 'تفسير الجلالين',
    authorName: 'جلال الدين المحلي وجلال الدين السيوطي',
    slug: 'ar-jalalayn',
    languageName: 'العربية',
    languageCode: 'ar',
    sourceName: 'AlQuran.cloud',
    attribution: 'تفسير الجلالين — المحلي والسيوطي (عبر AlQuran.cloud)',
  },
];

export const OPEN_SCHOLARLY_TRANSLATIONS: readonly (TranslationEditionDTO & {
  alquranCloudId: string;
})[] = [
  {
    id: 801,
    alquranCloudId: 'en.sahih',
    name: 'Saheeh International',
    authorName: 'Saheeh International',
    slug: 'en-sahih',
    languageName: 'English',
    languageCode: 'en',
    sourceName: 'AlQuran.cloud',
    attribution: 'Saheeh International Translation (via AlQuran.cloud)',
  },
  {
    id: 802,
    alquranCloudId: 'en.pickthall',
    name: 'Marmaduke Pickthall',
    authorName: 'Mohammed Marmaduke William Pickthall',
    slug: 'en-pickthall',
    languageName: 'English',
    languageCode: 'en',
    sourceName: 'AlQuran.cloud',
    attribution: 'The Meaning of the Glorious Koran — Pickthall (via AlQuran.cloud)',
  },
  {
    id: 803,
    alquranCloudId: 'en.yusufali',
    name: 'Abdullah Yusuf Ali',
    authorName: 'Abdullah Yusuf Ali',
    slug: 'en-yusufali',
    languageName: 'English',
    languageCode: 'en',
    sourceName: 'AlQuran.cloud',
    attribution: 'The Holy Quran — Abdullah Yusuf Ali (via AlQuran.cloud)',
  },
];

async function fetchOpenSurahTranslation(
  surahId: number,
  translationId: number,
  baseAyahs: AyahRecord[],
): Promise<AyahRecord[] | null> {
  const edition = OPEN_SCHOLARLY_TRANSLATIONS.find((tr) => tr.id === translationId);
  if (!edition) return null;

  const response = await fetch(
    `https://api.alquran.cloud/v1/surah/${surahId}/${edition.alquranCloudId}`,
  );
  if (!response.ok) return null;
  const payload = (await response.json()) as {
    code?: number;
    data?: { ayahs?: Array<{ numberInSurah: number; text: string }> };
  };
  const items = payload.data?.ayahs;
  if (!items || items.length === 0) return null;

  const byAyahNum = new Map(items.map((a) => [a.numberInSurah, a.text]));
  return baseAyahs.map((ayah) => {
    const trText = byAyahNum.get(ayah.ayahNumber);
    if (!trText) return ayah;
    return {
      ...ayah,
      translations: [
        {
          translationId: edition.id,
          resourceName: edition.name,
          authorName: edition.authorName,
          languageName: edition.languageName,
          text: trText,
        },
      ],
    };
  });
}

async function fetchOpenSurahTafsirBatch(
  tafsirId: number,
  surahId: number,
): Promise<AyahTafsirDTO[] | null> {
  const edition = OPEN_SCHOLARLY_TAFSIRS.find((tf) => tf.id === tafsirId);
  if (!edition) return null;

  const response = await fetch(
    `https://api.alquran.cloud/v1/surah/${surahId}/${edition.alquranCloudId}`,
  );
  if (!response.ok) return null;
  const payload = (await response.json()) as {
    code?: number;
    data?: { ayahs?: Array<{ numberInSurah: number; text: string }> };
  };
  const items = payload.data?.ayahs;
  if (!items || items.length === 0) return null;

  return items
    .filter((item) => Boolean(item.text?.trim()))
    .map((item) => ({
      tafsirId: edition.id,
      tafsirName: edition.name,
      authorName: edition.authorName,
      verseKey: `${surahId}:${item.numberInSurah}`,
      text: item.text.trim(),
      sourceName: edition.sourceName,
      attribution: edition.attribution,
    }));
}

/**
 * Downloads the complete verified Tafsir edition (all 6,236 Ayahs) in a single
 * network request and stores it in local SQLite for 100% offline access.
 */
export async function downloadFullTafsirOffline(
  tafsirId: number,
  onProgress?: (ratio: number) => void,
): Promise<{ savedCount: number; editionName: string }> {
  const edition = OPEN_SCHOLARLY_TAFSIRS.find((tf) => tf.id === tafsirId);
  if (!edition) {
    throw new Error('Selected Tafsir edition does not support direct offline download.');
  }

  onProgress?.(0.05);
  const response = await fetch(`https://api.alquran.cloud/v1/quran/${edition.alquranCloudId}`);
  if (!response.ok) {
    throw new Error(`Tafsir download failed with HTTP ${response.status}`);
  }
  onProgress?.(0.35);

  const payload = (await response.json()) as {
    code?: number;
    data?: {
      surahs?: Array<{
        number: number;
        ayahs?: Array<{ numberInSurah: number; text: string }>;
      }>;
    };
  };

  const surahs = payload.data?.surahs;
  if (!surahs || surahs.length !== 114) {
    throw new Error('Incomplete Tafsir dataset received.');
  }

  const allRecords: AyahTafsirDTO[] = [];
  for (const surah of surahs) {
    for (const ayah of surah.ayahs ?? []) {
      const trimmed = ayah.text?.trim();
      if (!trimmed) continue;
      allRecords.push({
        tafsirId: edition.id,
        tafsirName: edition.name,
        authorName: edition.authorName,
        verseKey: `${surah.number}:${ayah.numberInSurah}`,
        text: trimmed,
        sourceName: edition.sourceName,
        attribution: edition.attribution,
      });
    }
  }

  onProgress?.(0.45);
  await cacheAyahTafsirBatch(allRecords, (saved, total) => {
    const ratio = 0.45 + (saved / Math.max(1, total)) * 0.55;
    onProgress?.(Math.min(1, ratio));
  });

  onProgress?.(1);
  return { savedCount: allRecords.length, editionName: edition.name };
}

export async function getOfflineTafsirCachedCount(tafsirId: number): Promise<number> {
  return getCachedTafsirCount(tafsirId);
}

async function fetchOpenAyahTafsir(
  tafsirId: number,
  verseKey: string,
): Promise<AyahTafsirDTO | null> {
  const edition = OPEN_SCHOLARLY_TAFSIRS.find((tf) => tf.id === tafsirId);
  if (!edition) return null;

  const response = await fetch(
    `https://api.alquran.cloud/v1/ayah/${encodeURIComponent(verseKey)}/${edition.alquranCloudId}`,
  );
  if (!response.ok) return null;
  const payload = (await response.json()) as {
    code?: number;
    data?: { text?: string };
  };
  const text = payload.data?.text?.trim();
  if (!text) return null;

  return {
    tafsirId: edition.id,
    tafsirName: edition.name,
    authorName: edition.authorName,
    verseKey,
    text,
    sourceName: edition.sourceName,
    attribution: edition.attribution,
  };
}

export async function loadLanguages(): Promise<QuranFetchResult<LanguageResourceDTO[]>> {
  try {
    const items = await apiClient.getQuranLanguages();
    return { data: items, origin: 'network', offline: false };
  } catch (error) {
    const info = classifyError(error);
    return {
      data: [
        { id: 1, name: 'Arabic', isoCode: 'ar', nativeName: 'العربية', direction: 'rtl' },
        { id: 2, name: 'English', isoCode: 'en', nativeName: 'English', direction: 'ltr' },
      ],
      origin: 'cache',
      offline: info.offline,
      errorCode: info.code,
      errorMessage: info.message,
    };
  }
}

export async function loadTranslationsOfflineFirst(
  language?: string,
  forceRefresh = false,
): Promise<QuranFetchResult<TranslationEditionDTO[]>> {
  const cached = await getCachedTranslationEditions();
  if (cached.length > 0 && !forceRefresh && !language) {
    return { data: cached, origin: 'cache', offline: false };
  }

  if (!isRemoteApiConfigured) {
    const openList: TranslationEditionDTO[] = OPEN_SCHOLARLY_TRANSLATIONS.map(
      ({ alquranCloudId: _omit, ...dto }) => dto,
    );
    await upsertTranslationEditions(openList);
    return { data: openList, origin: 'cache', offline: false };
  }

  try {
    const remote = await apiClient.getTranslations(language);
    await upsertTranslationEditions(remote);
    return { data: remote, origin: 'network', offline: false };
  } catch (error) {
    const info = classifyError(error);
    if (cached.length > 0) {
      return {
        data: cached,
        origin: 'cache',
        offline: info.offline,
        errorCode: info.code,
        errorMessage: info.message,
      };
    }
    const openList: TranslationEditionDTO[] = OPEN_SCHOLARLY_TRANSLATIONS.map(
      ({ alquranCloudId: _omit, ...dto }) => dto,
    );
    await upsertTranslationEditions(openList);
    return {
      data: openList,
      origin: 'cache',
      offline: false,
      errorCode: info.code,
      errorMessage: info.message,
    };
  }
}

export async function loadTafsirsOfflineFirst(
  language?: string,
  forceRefresh = false,
): Promise<QuranFetchResult<TafsirEditionDTO[]>> {
  const cached = await getCachedTafsirEditions();
  if (cached.length > 0 && !forceRefresh && !language) {
    return { data: cached, origin: 'cache', offline: false };
  }

  if (!isRemoteApiConfigured) {
    const openList: TafsirEditionDTO[] = OPEN_SCHOLARLY_TAFSIRS.map(
      ({ alquranCloudId: _omit, ...dto }) => dto,
    );
    await upsertTafsirEditions(openList);
    return { data: openList, origin: 'cache', offline: false };
  }

  try {
    const remote = await apiClient.getTafsirs(language);
    await upsertTafsirEditions(remote);
    return { data: remote, origin: 'network', offline: false };
  } catch (error) {
    const info = classifyError(error);
    if (cached.length > 0) {
      return {
        data: cached,
        origin: 'cache',
        offline: info.offline,
        errorCode: info.code,
        errorMessage: info.message,
      };
    }
    const openList: TafsirEditionDTO[] = OPEN_SCHOLARLY_TAFSIRS.map(
      ({ alquranCloudId: _omit, ...dto }) => dto,
    );
    await upsertTafsirEditions(openList);
    return {
      data: openList,
      origin: 'cache',
      offline: false,
      errorCode: info.code,
      errorMessage: info.message,
    };
  }
}

export async function loadAyahTafsirOfflineFirst(
  tafsirId: number,
  verseKey: string,
): Promise<QuranFetchResult<AyahTafsirDTO | null>> {
  const cached = await getCachedAyahTafsir(tafsirId, verseKey);
  if (cached) {
    return { data: cached, origin: 'cache', offline: false };
  }

  // If this is one of the verified open scholarly Tafsir editions, fetch the entire Surah
  // in 1 call and batch-cache all its Ayahs so subsequent Ayahs work instantaneously offline.
  const isOpenEdition = OPEN_SCHOLARLY_TAFSIRS.some((tf) => tf.id === tafsirId);
  if (isOpenEdition) {
    try {
      const surahIdNum = Number(verseKey.split(':')[0]);
      if (Number.isInteger(surahIdNum) && surahIdNum >= 1 && surahIdNum <= 114) {
        const batch = await fetchOpenSurahTafsirBatch(tafsirId, surahIdNum);
        if (batch && batch.length > 0) {
          await cacheAyahTafsirBatch(batch);
          const match = batch.find((item) => item.verseKey === verseKey);
          if (match) {
            return { data: match, origin: 'network', offline: false };
          }
        }
      }
      const openTafsir = await fetchOpenAyahTafsir(tafsirId, verseKey);
      if (openTafsir) {
        await cacheAyahTafsir(openTafsir);
        return { data: openTafsir, origin: 'network', offline: false };
      }
    } catch (err) {
      const info = classifyError(err);
      return {
        data: null,
        origin: 'unavailable',
        offline: info.offline,
        errorCode: info.code,
        errorMessage: info.message,
      };
    }
  }

  try {
    const remote = await apiClient.getAyahTafsir(tafsirId, verseKey);
    await cacheAyahTafsir(remote);
    return { data: remote, origin: 'network', offline: false };
  } catch (error) {
    const info = classifyError(error);
    return {
      data: null,
      origin: 'unavailable',
      offline: info.offline,
      errorCode: info.code,
      errorMessage: info.message,
    };
  }
}

export async function loadRecitationsMetadata(): Promise<RecitationMetadataDTO[]> {
  if (!isRemoteApiConfigured) {
    return [];
  }
  try {
    return await apiClient.getRecitations();
  } catch {
    return [];
  }
}

/**
 * Queries remote Quran Foundation Search API when explicitly configured & reachable;
 * otherwise runs instantaneously against the verified local Tanzil + SQLite index.
 */
export async function searchQuranSmart(
  query: string,
  language?: string,
): Promise<QuranFetchResult<QuranSearchResponseDTO>> {
  if (isRemoteApiConfigured) {
    try {
      const remote = await apiClient.searchQuran(query, { language, page: 1, pageSize: 25 });
      return { data: remote, origin: 'network', offline: false };
    } catch {
      // Fall through to verified local offline index below
    }
  }

  const [cachedResults, tanzilArabicMatches] = await Promise.all([
    searchCachedQuran(query),
    Promise.resolve(searchTanzilArabic(query, 50)),
  ]);

  const seen = new Set<string>();
  const merged = [];

  for (const item of tanzilArabicMatches) {
    seen.add(item.verseKey);
    merged.push(item);
  }

  for (const item of cachedResults.results) {
    if (seen.has(item.verseKey)) continue;
    seen.add(item.verseKey);
    merged.push(item);
  }

  return {
    data: {
      query: query.trim(),
      mode: 'local',
      totalResults: merged.length,
      page: 1,
      totalPages: 1,
      results: merged,
    },
    origin: 'cache',
    offline: false,
  };
}
