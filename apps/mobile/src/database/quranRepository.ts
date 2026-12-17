import type {
  AyahFootnoteDTO,
  AyahRecord,
  AyahTafsirDTO,
  AyahTranslationDTO,
  JuzMetadataDTO,
  QuranSearchResponseDTO,
  QuranSearchResultDTO,
  SurahSummary,
  TafsirEditionDTO,
  TranslationEditionDTO,
} from '@wird/shared-types';
import { initializeDatabase } from './sqlite';

export interface SyncStateRecord {
  entity: string;
  sourceId: string;
  sourceName: string;
  environment: string;
  contentVersion: string | null;
  lastSyncedAt: string;
  status: string;
  licenseAttribution: string;
  recordCount: number;
}

interface RawSurahRow {
  id: number;
  name_ar: string;
  name_simple: string;
  name_en: string;
  name_en_translation: string | null;
  transliteration: string;
  revelation_type: string;
  revelation_order: number | null;
  ayah_count: number;
  page_start: number | null;
  page_end: number | null;
  juz_start: number | null;
  bismillah_pre: number;
  source_id: string;
  source_name: string;
  content_version: string | null;
  edition_script: string | null;
  verification_status: string;
  license_info: string;
  attribution: string;
  imported_at: string;
}

interface RawAyahRow {
  id: number;
  verse_key: string;
  surah_id: number;
  ayah_number: number;
  text_uthmani: string;
  page_number: number | null;
  juz_number: number | null;
  hizb_number: number | null;
  rub_number: number | null;
  source_id: string;
  source_name: string;
  content_version: string | null;
  edition_script: string;
  verification_status: string;
  license_info: string;
  attribution: string;
  imported_at: string;
}

interface RawTranslationRow {
  verse_key: string;
  translation_id: number;
  resource_name: string;
  translated_text: string;
  footnotes_json: string | null;
}

function mapSurahRow(row: RawSurahRow): SurahSummary {
  return {
    id: row.id,
    nameAr: row.name_ar,
    nameSimple: row.name_simple,
    nameEn: row.name_en,
    nameEnTranslation: row.name_en_translation ?? undefined,
    transliteration: row.transliteration,
    revelationType: row.revelation_type === 'medinan' ? 'medinan' : 'meccan',
    revelationOrder: row.revelation_order ?? undefined,
    ayahCount: row.ayah_count,
    pageStart: row.page_start ?? undefined,
    pageEnd: row.page_end ?? undefined,
    juzStart: row.juz_start ?? undefined,
    bismillahPre: row.bismillah_pre === 1,
    sortOrder: row.id,
    provenance: {
      sourceId: row.source_id,
      sourceName: row.source_name,
      sourceUrl: row.source_id.startsWith('tanzil:')
        ? 'https://tanzil.net/'
        : 'https://api-docs.quran.com/',
      contentVersion: row.content_version ?? undefined,
      editionScript: row.edition_script ?? undefined,
      verificationStatus:
        row.verification_status === 'VERIFIED' ? 'VERIFIED' : 'AWAITING_VERIFICATION',
      license: row.license_info,
      attribution: row.attribution,
      importedAt: row.imported_at,
    },
  };
}

function mapAyahRow(
  row: RawAyahRow,
  translationsMap?: Map<string, AyahTranslationDTO[]>,
): AyahRecord {
  const translations = translationsMap?.get(row.verse_key);
  return {
    id: row.id,
    verseKey: row.verse_key,
    surahId: row.surah_id,
    ayahNumber: row.ayah_number,
    textUthmani: row.text_uthmani,
    datasetReference: row.source_id,
    pageNumber: row.page_number ?? undefined,
    juzNumber: row.juz_number ?? undefined,
    hizbNumber: row.hizb_number ?? undefined,
    rubElHizbNumber: row.rub_number ?? undefined,
    ...(translations && translations.length > 0 ? { translations } : {}),
    provenance: {
      sourceId: row.source_id,
      sourceName: row.source_name,
      sourceUrl: row.source_id.startsWith('tanzil:')
        ? 'https://tanzil.net/'
        : 'https://api-docs.quran.com/',
      contentVersion: row.content_version ?? undefined,
      editionScript: row.edition_script,
      verificationStatus:
        row.verification_status === 'VERIFIED' ? 'VERIFIED' : 'AWAITING_VERIFICATION',
      license: row.license_info,
      attribution: row.attribution,
      importedAt: row.imported_at,
    },
  };
}

export async function upsertSurahs(surahs: readonly SurahSummary[]): Promise<void> {
  if (surahs.length === 0) return;
  const db = await initializeDatabase();
  const now = new Date().toISOString();

  await db.withTransactionAsync(async () => {
    for (const s of surahs) {
      await db.runAsync(
        `INSERT INTO quran_surahs (
          id, name_ar, name_simple, name_en, name_en_translation, transliteration,
          revelation_type, revelation_order, ayah_count, page_start, page_end, juz_start,
          bismillah_pre, source_id, source_name, content_version, edition_script,
          verification_status, license_info, attribution, imported_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          name_ar = excluded.name_ar,
          name_simple = excluded.name_simple,
          name_en = excluded.name_en,
          name_en_translation = excluded.name_en_translation,
          transliteration = excluded.transliteration,
          revelation_type = excluded.revelation_type,
          revelation_order = excluded.revelation_order,
          ayah_count = excluded.ayah_count,
          page_start = excluded.page_start,
          page_end = excluded.page_end,
          juz_start = COALESCE(excluded.juz_start, quran_surahs.juz_start),
          bismillah_pre = excluded.bismillah_pre,
          source_id = excluded.source_id,
          source_name = excluded.source_name,
          content_version = excluded.content_version,
          edition_script = excluded.edition_script,
          verification_status = excluded.verification_status,
          license_info = excluded.license_info,
          attribution = excluded.attribution,
          imported_at = excluded.imported_at;`,
        s.id,
        s.nameAr,
        s.nameSimple,
        s.nameEn,
        s.nameEnTranslation ?? null,
        s.transliteration,
        s.revelationType,
        s.revelationOrder ?? null,
        s.ayahCount,
        s.pageStart ?? null,
        s.pageEnd ?? null,
        s.juzStart ?? null,
        s.bismillahPre ? 1 : 0,
        s.provenance?.sourceId ?? 'quran-foundation:v4',
        s.provenance?.sourceName ?? 'Quran Foundation Content API v4',
        s.provenance?.contentVersion ?? 'v4',
        s.provenance?.editionScript ?? 'uthmani',
        s.provenance?.verificationStatus ?? 'VERIFIED',
        s.provenance?.license ?? 'Quran Foundation API Terms',
        s.provenance?.attribution ?? 'Quran Foundation (https://quran.foundation/)',
        s.provenance?.importedAt ?? now,
      );
    }
  });
}

export async function getCachedSurahs(): Promise<SurahSummary[]> {
  const db = await initializeDatabase();
  const rows = await db.getAllAsync<RawSurahRow>(
    'SELECT * FROM quran_surahs ORDER BY id ASC;',
  );
  return rows.map(mapSurahRow);
}

export async function getCachedSurahById(surahId: number): Promise<SurahSummary | null> {
  const db = await initializeDatabase();
  const row = await db.getFirstAsync<RawSurahRow>(
    'SELECT * FROM quran_surahs WHERE id = ?;',
    surahId,
  );
  return row ? mapSurahRow(row) : null;
}

export async function upsertAyahs(ayahs: readonly AyahRecord[]): Promise<void> {
  if (ayahs.length === 0) return;
  const db = await initializeDatabase();
  const now = new Date().toISOString();

  await db.withTransactionAsync(async () => {
    for (const a of ayahs) {
      await db.runAsync(
        `INSERT INTO quran_ayahs (
          id, verse_key, surah_id, ayah_number, text_uthmani,
          page_number, juz_number, hizb_number, rub_number,
          source_id, source_name, content_version, edition_script,
          verification_status, license_info, attribution, imported_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          verse_key = excluded.verse_key,
          surah_id = excluded.surah_id,
          ayah_number = excluded.ayah_number,
          text_uthmani = excluded.text_uthmani,
          page_number = excluded.page_number,
          juz_number = excluded.juz_number,
          hizb_number = excluded.hizb_number,
          rub_number = excluded.rub_number,
          source_id = excluded.source_id,
          source_name = excluded.source_name,
          content_version = excluded.content_version,
          edition_script = excluded.edition_script,
          verification_status = excluded.verification_status,
          license_info = excluded.license_info,
          attribution = excluded.attribution,
          imported_at = excluded.imported_at;`,
        a.id,
        a.verseKey,
        a.surahId,
        a.ayahNumber,
        a.textUthmani,
        a.pageNumber ?? null,
        a.juzNumber ?? null,
        a.hizbNumber ?? null,
        a.rubElHizbNumber ?? null,
        a.provenance?.sourceId ?? a.datasetReference,
        a.provenance?.sourceName ?? 'Quran Foundation Content API v4',
        a.provenance?.contentVersion ?? 'v4',
        a.provenance?.editionScript ?? 'uthmani',
        a.provenance?.verificationStatus ?? 'VERIFIED',
        a.provenance?.license ?? 'Quran Foundation API Terms',
        a.provenance?.attribution ?? 'Quran Foundation (https://quran.foundation/)',
        a.provenance?.importedAt ?? now,
      );

      if (a.translations && a.translations.length > 0) {
        for (const tr of a.translations) {
          await db.runAsync(
            `INSERT INTO quran_ayah_translations (
              verse_key, translation_id, resource_name, translated_text,
              footnotes_json, source_name, imported_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(verse_key, translation_id) DO UPDATE SET
              resource_name = excluded.resource_name,
              translated_text = excluded.translated_text,
              footnotes_json = excluded.footnotes_json,
              imported_at = excluded.imported_at;`,
            a.verseKey,
            tr.translationId,
            tr.resourceName,
            tr.text,
            tr.footnotes ? JSON.stringify(tr.footnotes) : null,
            a.provenance?.sourceName ?? 'Quran Foundation Content API v4',
            now,
          );
        }
      }
    }
  });
}

async function loadTranslationsForKeys(
  verseKeys: readonly string[],
  translationId?: number | null,
): Promise<Map<string, AyahTranslationDTO[]>> {
  const map = new Map<string, AyahTranslationDTO[]>();
  if (verseKeys.length === 0 || !translationId) return map;

  const db = await initializeDatabase();
  const rows = await db.getAllAsync<RawTranslationRow>(
    `SELECT verse_key, translation_id, resource_name, translated_text, footnotes_json
     FROM quran_ayah_translations
     WHERE translation_id = ?;`,
    translationId,
  );

  const keySet = new Set(verseKeys);
  for (const row of rows) {
    if (!keySet.has(row.verse_key)) continue;
    let footnotes: AyahFootnoteDTO[] | undefined;
    if (row.footnotes_json) {
      try {
        footnotes = JSON.parse(row.footnotes_json) as AyahFootnoteDTO[];
      } catch {
        footnotes = undefined;
      }
    }
    const list = map.get(row.verse_key) ?? [];
    list.push({
      translationId: row.translation_id,
      resourceName: row.resource_name,
      text: row.translated_text,
      ...(footnotes && footnotes.length > 0 ? { footnotes } : {}),
    });
    map.set(row.verse_key, list);
  }
  return map;
}

export async function getCachedSurahAyahs(
  surahId: number,
  translationId?: number | null,
): Promise<AyahRecord[]> {
  const db = await initializeDatabase();
  const rows = await db.getAllAsync<RawAyahRow>(
    'SELECT * FROM quran_ayahs WHERE surah_id = ? ORDER BY ayah_number ASC;',
    surahId,
  );
  const trMap = await loadTranslationsForKeys(
    rows.map((r) => r.verse_key),
    translationId,
  );
  return rows.map((r) => mapAyahRow(r, trMap));
}

export async function getCachedPageAyahs(
  pageNumber: number,
  translationId?: number | null,
): Promise<AyahRecord[]> {
  const db = await initializeDatabase();
  const rows = await db.getAllAsync<RawAyahRow>(
    'SELECT * FROM quran_ayahs WHERE page_number = ? ORDER BY id ASC;',
    pageNumber,
  );
  const trMap = await loadTranslationsForKeys(
    rows.map((r) => r.verse_key),
    translationId,
  );
  return rows.map((r) => mapAyahRow(r, trMap));
}

export async function getCachedJuzAyahs(
  juzNumber: number,
  translationId?: number | null,
): Promise<AyahRecord[]> {
  const db = await initializeDatabase();
  const rows = await db.getAllAsync<RawAyahRow>(
    'SELECT * FROM quran_ayahs WHERE juz_number = ? ORDER BY id ASC;',
    juzNumber,
  );
  const trMap = await loadTranslationsForKeys(
    rows.map((r) => r.verse_key),
    translationId,
  );
  return rows.map((r) => mapAyahRow(r, trMap));
}

export async function upsertJuzList(
  juzs: readonly JuzMetadataDTO[],
  sourceName = 'Quran Foundation Content API v4',
): Promise<void> {
  if (juzs.length === 0) return;
  const db = await initializeDatabase();
  const now = new Date().toISOString();

  await db.withTransactionAsync(async () => {
    for (const j of juzs) {
      await db.runAsync(
        `INSERT INTO quran_juz (
          juz_number, first_verse_key, last_verse_key, verses_count,
          verse_mapping_json, source_name, imported_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(juz_number) DO UPDATE SET
          first_verse_key = excluded.first_verse_key,
          last_verse_key = excluded.last_verse_key,
          verses_count = excluded.verses_count,
          verse_mapping_json = excluded.verse_mapping_json,
          source_name = excluded.source_name,
          imported_at = excluded.imported_at;`,
        j.juzNumber,
        j.firstVerseKey ?? null,
        j.lastVerseKey ?? null,
        j.versesCount,
        JSON.stringify(j.verseMapping),
        sourceName,
        now,
      );
    }
  });
}

export async function getCachedJuzList(): Promise<JuzMetadataDTO[]> {
  const db = await initializeDatabase();
  const rows = await db.getAllAsync<{
    juz_number: number;
    first_verse_key: string | null;
    last_verse_key: string | null;
    verses_count: number;
    verse_mapping_json: string;
  }>('SELECT * FROM quran_juz ORDER BY juz_number ASC;');

  return rows.map((r) => ({
    juzNumber: r.juz_number,
    firstVerseKey: r.first_verse_key ?? undefined,
    lastVerseKey: r.last_verse_key ?? undefined,
    versesCount: r.verses_count,
    verseMapping: JSON.parse(r.verse_mapping_json) as Record<string, string>,
  }));
}

export async function upsertTranslationEditions(
  items: readonly TranslationEditionDTO[],
): Promise<void> {
  if (items.length === 0) return;
  const db = await initializeDatabase();
  const now = new Date().toISOString();

  await db.withTransactionAsync(async () => {
    for (const item of items) {
      await db.runAsync(
        `INSERT INTO quran_translations_meta (
          id, name, author_name, slug, language_name, language_code,
          source_name, attribution, imported_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          name = excluded.name,
          author_name = excluded.author_name,
          slug = excluded.slug,
          language_name = excluded.language_name,
          language_code = excluded.language_code,
          attribution = excluded.attribution,
          imported_at = excluded.imported_at;`,
        item.id,
        item.name,
        item.authorName,
        item.slug ?? null,
        item.languageName,
        item.languageCode ?? null,
        item.sourceName,
        item.attribution,
        now,
      );
    }
  });
}

export async function getCachedTranslationEditions(): Promise<TranslationEditionDTO[]> {
  const db = await initializeDatabase();
  const rows = await db.getAllAsync<{
    id: number;
    name: string;
    author_name: string;
    slug: string | null;
    language_name: string;
    language_code: string | null;
    source_name: string;
    attribution: string;
  }>('SELECT * FROM quran_translations_meta ORDER BY language_name ASC, name ASC;');

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    authorName: r.author_name,
    slug: r.slug ?? undefined,
    languageName: r.language_name,
    languageCode: r.language_code ?? undefined,
    sourceName: r.source_name,
    attribution: r.attribution,
  }));
}

export async function upsertTafsirEditions(
  items: readonly TafsirEditionDTO[],
): Promise<void> {
  if (items.length === 0) return;
  const db = await initializeDatabase();
  const now = new Date().toISOString();

  await db.withTransactionAsync(async () => {
    for (const item of items) {
      await db.runAsync(
        `INSERT INTO quran_tafsirs_meta (
          id, name, author_name, slug, language_name, language_code,
          source_name, attribution, imported_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          name = excluded.name,
          author_name = excluded.author_name,
          slug = excluded.slug,
          language_name = excluded.language_name,
          language_code = excluded.language_code,
          attribution = excluded.attribution,
          imported_at = excluded.imported_at;`,
        item.id,
        item.name,
        item.authorName,
        item.slug ?? null,
        item.languageName,
        item.languageCode ?? null,
        item.sourceName,
        item.attribution,
        now,
      );
    }
  });
}

export async function getCachedTafsirEditions(): Promise<TafsirEditionDTO[]> {
  const db = await initializeDatabase();
  const rows = await db.getAllAsync<{
    id: number;
    name: string;
    author_name: string;
    slug: string | null;
    language_name: string;
    language_code: string | null;
    source_name: string;
    attribution: string;
  }>('SELECT * FROM quran_tafsirs_meta ORDER BY language_name ASC, name ASC;');

  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    authorName: r.author_name,
    slug: r.slug ?? undefined,
    languageName: r.language_name,
    languageCode: r.language_code ?? undefined,
    sourceName: r.source_name,
    attribution: r.attribution,
  }));
}

export async function cacheAyahTafsir(tafsir: AyahTafsirDTO): Promise<void> {
  const db = await initializeDatabase();
  const now = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO quran_ayah_tafsirs (
      verse_key, tafsir_id, tafsir_name, tafsir_text, source_name, attribution, imported_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(verse_key, tafsir_id) DO UPDATE SET
      tafsir_name = excluded.tafsir_name,
      tafsir_text = excluded.tafsir_text,
      attribution = excluded.attribution,
      imported_at = excluded.imported_at;`,
    tafsir.verseKey,
    tafsir.tafsirId,
    tafsir.tafsirName,
    tafsir.text,
    tafsir.sourceName,
    tafsir.attribution,
    now,
  );
}

export async function cacheAyahTafsirBatch(
  tafsirs: readonly AyahTafsirDTO[],
  onProgress?: (savedCount: number, totalCount: number) => void,
): Promise<void> {
  if (tafsirs.length === 0) return;
  const db = await initializeDatabase();
  const now = new Date().toISOString();
  const chunkSize = 400;

  for (let offset = 0; offset < tafsirs.length; offset += chunkSize) {
    const chunk = tafsirs.slice(offset, offset + chunkSize);
    await db.withTransactionAsync(async () => {
      for (const tafsir of chunk) {
        await db.runAsync(
          `INSERT INTO quran_ayah_tafsirs (
            verse_key, tafsir_id, tafsir_name, tafsir_text, source_name, attribution, imported_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(verse_key, tafsir_id) DO UPDATE SET
            tafsir_name = excluded.tafsir_name,
            tafsir_text = excluded.tafsir_text,
            attribution = excluded.attribution,
            imported_at = excluded.imported_at;`,
          tafsir.verseKey,
          tafsir.tafsirId,
          tafsir.tafsirName,
          tafsir.text,
          tafsir.sourceName,
          tafsir.attribution,
          now,
        );
      }
    });
    onProgress?.(Math.min(offset + chunk.length, tafsirs.length), tafsirs.length);
  }
}

export async function getCachedTafsirCount(tafsirId: number): Promise<number> {
  const db = await initializeDatabase();
  const row = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM quran_ayah_tafsirs WHERE tafsir_id = ?;',
    tafsirId,
  );
  return row?.count ?? 0;
}

export async function getCachedAyahTafsir(
  tafsirId: number,
  verseKey: string,
): Promise<AyahTafsirDTO | null> {
  const db = await initializeDatabase();
  const row = await db.getFirstAsync<{
    verse_key: string;
    tafsir_id: number;
    tafsir_name: string;
    tafsir_text: string;
    source_name: string;
    attribution: string;
  }>(
    'SELECT * FROM quran_ayah_tafsirs WHERE tafsir_id = ? AND verse_key = ?;',
    tafsirId,
    verseKey,
  );

  if (!row) return null;
  return {
    tafsirId: row.tafsir_id,
    tafsirName: row.tafsir_name,
    verseKey: row.verse_key,
    text: row.tafsir_text,
    sourceName: row.source_name,
    attribution: row.attribution,
  };
}

/**
 * Local offline search strictly over verified cached SQLite Quran content.
 */
export async function searchCachedQuran(query: string): Promise<QuranSearchResponseDTO> {
  const trimmed = query.trim();
  if (!trimmed) {
    return { query: '', mode: 'local', totalResults: 0, page: 1, totalPages: 1, results: [] };
  }

  const db = await initializeDatabase();
  const pattern = `%${trimmed}%`;

  const [arabicRows, translationRows] = await Promise.all([
    db.getAllAsync<{
      verse_key: string;
      surah_id: number;
      ayah_number: number;
      text_uthmani: string;
    }>(
      `SELECT verse_key, surah_id, ayah_number, text_uthmani
       FROM quran_ayahs
       WHERE text_uthmani LIKE ?
       ORDER BY id ASC
       LIMIT 40;`,
      pattern,
    ),
    db.getAllAsync<{
      verse_key: string;
      translated_text: string;
      resource_name: string;
    }>(
      `SELECT verse_key, translated_text, resource_name
       FROM quran_ayah_translations
       WHERE translated_text LIKE ?
       LIMIT 40;`,
      pattern,
    ),
  ]);

  const seen = new Set<string>();
  const results: QuranSearchResultDTO[] = [];

  for (const r of arabicRows) {
    seen.add(r.verse_key);
    results.push({
      verseKey: r.verse_key,
      surahId: r.surah_id,
      ayahNumber: r.ayah_number,
      text: r.text_uthmani,
      matchedIn: 'arabic',
    });
  }

  for (const t of translationRows) {
    if (seen.has(t.verse_key)) continue;
    const [s, a] = t.verse_key.split(':');
    results.push({
      verseKey: t.verse_key,
      surahId: Number(s),
      ayahNumber: Number(a),
      text: t.translated_text,
      translationName: t.resource_name,
      matchedIn: 'translation',
    });
  }

  return {
    query: trimmed,
    mode: 'local',
    totalResults: results.length,
    page: 1,
    totalPages: 1,
    results,
  };
}

export async function recordSyncState(record: SyncStateRecord): Promise<void> {
  const db = await initializeDatabase();
  await db.runAsync(
    `INSERT INTO quran_sync_state (
      entity, source_id, source_name, environment, content_version,
      last_synced_at, status, license_attribution, record_count
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(entity) DO UPDATE SET
      source_id = excluded.source_id,
      source_name = excluded.source_name,
      environment = excluded.environment,
      content_version = excluded.content_version,
      last_synced_at = excluded.last_synced_at,
      status = excluded.status,
      license_attribution = excluded.license_attribution,
      record_count = excluded.record_count;`,
    record.entity,
    record.sourceId,
    record.sourceName,
    record.environment,
    record.contentVersion,
    record.lastSyncedAt,
    record.status,
    record.licenseAttribution,
    record.recordCount,
  );
}

export async function getSyncStates(): Promise<SyncStateRecord[]> {
  const db = await initializeDatabase();
  const rows = await db.getAllAsync<{
    entity: string;
    source_id: string;
    source_name: string;
    environment: string;
    content_version: string | null;
    last_synced_at: string;
    status: string;
    license_attribution: string;
    record_count: number;
  }>('SELECT * FROM quran_sync_state ORDER BY entity ASC;');

  return rows.map((r) => ({
    entity: r.entity,
    sourceId: r.source_id,
    sourceName: r.source_name,
    environment: r.environment,
    contentVersion: r.content_version,
    lastSyncedAt: r.last_synced_at,
    status: r.status,
    licenseAttribution: r.license_attribution,
    recordCount: r.record_count,
  }));
}

export async function getCachedQuranCounts(): Promise<{
  surahsCount: number;
  ayahsCount: number;
}> {
  const db = await initializeDatabase();
  const [sRow, aRow] = await Promise.all([
    db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM quran_surahs;'),
    db.getFirstAsync<{ count: number }>('SELECT COUNT(*) as count FROM quran_ayahs;'),
  ]);
  return {
    surahsCount: sRow?.count ?? 0,
    ayahsCount: aRow?.count ?? 0,
  };
}
