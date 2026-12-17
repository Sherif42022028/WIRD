import type {
  AyahFootnoteDTO,
  AyahRecord,
  AyahTranslationDTO,
  PaginatedVersesDTO,
} from '@wird/shared-types';
import { QuranFoundationHttpClient } from './client';
import { buildQuranFoundationProvenance } from './config';

interface RawTranslationItem {
  id: number;
  resource_id: number;
  resource_name?: string;
  text: string;
}

interface RawVerse {
  id: number;
  verse_number: number;
  verse_key: string;
  hizb_number?: number;
  rub_el_hizb_number?: number;
  page_number?: number;
  juz_number?: number;
  text_uthmani: string;
  translations?: RawTranslationItem[];
}

interface RawPagination {
  per_page: number;
  current_page: number;
  next_page: number | null;
  total_pages: number;
  total_records: number;
}

interface RawVersesResponse {
  verses: RawVerse[];
  pagination?: RawPagination;
}

interface RawSingleVerseResponse {
  verse: RawVerse;
}

export interface FetchVersesOptions {
  page?: number;
  perPage?: number;
  translationId?: number;
  tafsirId?: number;
}

const VERSE_FIELDS = 'text_uthmani,page_number,juz_number,hizb_number,rub_el_hizb_number';

function extractTranslationFootnotes(rawHtml: string): {
  cleanText: string;
  footnotes: AyahFootnoteDTO[];
} {
  // Translations from Quran Foundation may include <sup foot_note=ID>N</sup> tags.
  // Never run this on Quranic Arabic text — ONLY on translation text.
  const footnotes: AyahFootnoteDTO[] = [];
  const cleanText = rawHtml
    .replace(/<sup\s+foot_note=["']?(\d+)["']?[^>]*>([^<]*)<\/sup>/gi, (_m, id: string, num: string) => {
      footnotes.push({ id, number: num.trim(), text: '' });
      return `[${num.trim()}]`;
    })
    .replace(/<[^>]+>/g, '')
    .trim();

  return { cleanText, footnotes };
}

function mapVerse(raw: RawVerse, client: QuranFoundationHttpClient): AyahRecord {
  const [surahPart] = raw.verse_key.split(':');
  const surahId = Number(surahPart);

  const translations: AyahTranslationDTO[] | undefined = raw.translations?.map((tr) => {
    const { cleanText, footnotes } = extractTranslationFootnotes(tr.text);
    return {
      translationId: tr.resource_id ?? tr.id,
      resourceName: tr.resource_name ?? `Translation #${tr.resource_id ?? tr.id}`,
      text: cleanText,
      ...(footnotes.length > 0 ? { footnotes } : {}),
    };
  });

  // Preserve text_uthmani VERBATIM — zero normalization or alteration.
  return {
    id: raw.id,
    verseKey: raw.verse_key,
    surahId,
    ayahNumber: raw.verse_number,
    textUthmani: raw.text_uthmani,
    datasetReference: `quran-foundation:${client.config.environment}:uthmani:v4`,
    pageNumber: raw.page_number,
    juzNumber: raw.juz_number,
    hizbNumber: raw.hizb_number,
    rubElHizbNumber: raw.rub_el_hizb_number,
    ...(translations ? { translations } : {}),
    provenance: buildQuranFoundationProvenance(client.config, {
      editionScript: 'uthmani',
      language: 'ar',
    }),
  };
}

function mapPaginatedVerses(
  response: RawVersesResponse,
  client: QuranFoundationHttpClient,
  fallbackPerPage: number,
): PaginatedVersesDTO {
  const verses = (Array.isArray(response.verses) ? response.verses : [])
    .map((v) => mapVerse(v, client))
    .sort((a, b) => a.id - b.id);

  const pagination = response.pagination ?? {
    per_page: fallbackPerPage,
    current_page: 1,
    next_page: null,
    total_pages: 1,
    total_records: verses.length,
  };

  return {
    verses,
    pagination: {
      perPage: pagination.per_page,
      currentPage: pagination.current_page,
      nextPage: pagination.next_page,
      totalPages: pagination.total_pages,
      totalRecords: pagination.total_records,
    },
    provenance: buildQuranFoundationProvenance(client.config, {
      editionScript: 'uthmani',
      language: 'ar',
    }),
  };
}

export class QuranVersesService {
  constructor(private readonly client: QuranFoundationHttpClient) {}

  public async getByChapter(
    chapterId: number,
    options: FetchVersesOptions = {},
  ): Promise<PaginatedVersesDTO> {
    const perPage = options.perPage ?? 50;
    const response = await this.client.get<RawVersesResponse>(
      `/verses/by_chapter/${chapterId}`,
      {
        fields: VERSE_FIELDS,
        page: options.page ?? 1,
        per_page: perPage,
        translations: options.translationId,
        translation_fields: options.translationId ? 'resource_name' : undefined,
        tafsirs: options.tafsirId,
      },
    );
    return mapPaginatedVerses(response, this.client, perPage);
  }

  public async getByPage(
    pageNumber: number,
    options: FetchVersesOptions = {},
  ): Promise<PaginatedVersesDTO> {
    const perPage = options.perPage ?? 50;
    const response = await this.client.get<RawVersesResponse>(
      `/verses/by_page/${pageNumber}`,
      {
        fields: VERSE_FIELDS,
        page: options.page ?? 1,
        per_page: perPage,
        translations: options.translationId,
        translation_fields: options.translationId ? 'resource_name' : undefined,
      },
    );
    return mapPaginatedVerses(response, this.client, perPage);
  }

  public async getByJuz(
    juzNumber: number,
    options: FetchVersesOptions = {},
  ): Promise<PaginatedVersesDTO> {
    const perPage = options.perPage ?? 50;
    const response = await this.client.get<RawVersesResponse>(
      `/verses/by_juz/${juzNumber}`,
      {
        fields: VERSE_FIELDS,
        page: options.page ?? 1,
        per_page: perPage,
        translations: options.translationId,
        translation_fields: options.translationId ? 'resource_name' : undefined,
      },
    );
    return mapPaginatedVerses(response, this.client, perPage);
  }

  public async getByVerseKey(
    verseKey: string,
    options: { translationId?: number } = {},
  ): Promise<AyahRecord> {
    const response = await this.client.get<RawSingleVerseResponse>(
      `/verses/by_key/${encodeURIComponent(verseKey)}`,
      {
        fields: VERSE_FIELDS,
        translations: options.translationId,
        translation_fields: options.translationId ? 'resource_name' : undefined,
      },
    );
    return mapVerse(response.verse, this.client);
  }
}
