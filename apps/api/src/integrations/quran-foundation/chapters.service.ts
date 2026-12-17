import type { RevelationType, SurahSummary } from '@wird/shared-types';
import { QuranFoundationHttpClient } from './client';
import { buildQuranFoundationProvenance } from './config';

interface RawChapter {
  id: number;
  revelation_place: string;
  revelation_order: number;
  bismillah_pre: boolean;
  name_simple: string;
  name_complex: string;
  name_arabic: string;
  verses_count: number;
  pages?: [number, number] | number[];
  translated_name?: {
    language_name?: string;
    name?: string;
  };
}

interface RawChaptersResponse {
  chapters: RawChapter[];
}

interface RawChapterResponse {
  chapter: RawChapter;
}

function mapChapter(
  raw: RawChapter,
  client: QuranFoundationHttpClient,
  language: string,
): SurahSummary {
  const revelationType: RevelationType =
    raw.revelation_place?.toLowerCase() === 'madinah' ||
    raw.revelation_place?.toLowerCase() === 'medinan'
      ? 'medinan'
      : 'meccan';

  return {
    id: raw.id,
    nameAr: raw.name_arabic,
    nameSimple: raw.name_simple,
    nameEn: raw.translated_name?.name ?? raw.name_simple,
    nameEnTranslation: raw.translated_name?.name,
    transliteration: raw.name_complex || raw.name_simple,
    revelationType,
    revelationOrder: raw.revelation_order,
    ayahCount: raw.verses_count,
    pageStart: Array.isArray(raw.pages) ? raw.pages[0] : undefined,
    pageEnd: Array.isArray(raw.pages) ? raw.pages[1] : undefined,
    bismillahPre: Boolean(raw.bismillah_pre),
    sortOrder: raw.id,
    provenance: buildQuranFoundationProvenance(client.config, { language }),
  };
}

export class QuranChaptersService {
  constructor(private readonly client: QuranFoundationHttpClient) {}

  public async listChapters(language = 'en'): Promise<SurahSummary[]> {
    const response = await this.client.get<RawChaptersResponse>('/chapters', {
      language,
    });
    const chapters = Array.isArray(response.chapters) ? response.chapters : [];
    return chapters
      .map((ch) => mapChapter(ch, this.client, language))
      .sort((a, b) => a.id - b.id);
  }

  public async getChapterById(id: number, language = 'en'): Promise<SurahSummary> {
    const response = await this.client.get<RawChapterResponse>(`/chapters/${id}`, {
      language,
    });
    return mapChapter(response.chapter, this.client, language);
  }
}
