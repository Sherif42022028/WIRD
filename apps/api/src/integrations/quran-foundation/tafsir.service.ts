import type { AyahTafsirDTO, TafsirEditionDTO } from '@wird/shared-types';
import { QuranFoundationHttpClient } from './client';
import { QURAN_FOUNDATION_ATTRIBUTION } from './config';

interface RawTafsirEdition {
  id: number;
  name: string;
  author_name: string;
  slug?: string;
  language_name: string;
  translated_name?: {
    name?: string;
    language_name?: string;
  };
}

interface RawTafsirContentResponse {
  tafsir: {
    resource_id: number;
    resource_name?: string;
    text: string;
    verse_key?: string;
  };
}

function sanitizeTafsirHtmlToReadableText(raw: string): string {
  // Converts basic HTML block breaks from Tafsir resources to clean paragraphs
  // without altering scholarly wording.
  return raw
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export class QuranTafsirService {
  constructor(private readonly client: QuranFoundationHttpClient) {}

  public async listTafsirs(language?: string): Promise<TafsirEditionDTO[]> {
    const response = await this.client.get<{ tafsirs: RawTafsirEdition[] }>(
      '/resources/tafsirs',
      { language },
    );
    const items = Array.isArray(response.tafsirs) ? response.tafsirs : [];
    return items.map((item) => ({
      id: item.id,
      name: item.translated_name?.name || item.name,
      authorName: item.author_name || item.name,
      slug: item.slug,
      languageName: item.language_name,
      sourceName: 'Quran Foundation Content API v4',
      attribution: `${item.author_name || item.name} — ${QURAN_FOUNDATION_ATTRIBUTION}`,
    }));
  }

  public async getTafsirByAyah(tafsirId: number, ayahKey: string): Promise<AyahTafsirDTO> {
    const response = await this.client.get<RawTafsirContentResponse>(
      `/tafsirs/${tafsirId}/by_ayah/${encodeURIComponent(ayahKey)}`,
    );

    const tafsirName = response.tafsir.resource_name ?? `Tafsir #${tafsirId}`;
    return {
      tafsirId: response.tafsir.resource_id ?? tafsirId,
      tafsirName,
      verseKey: response.tafsir.verse_key ?? ayahKey,
      text: sanitizeTafsirHtmlToReadableText(response.tafsir.text ?? ''),
      sourceName: 'Quran Foundation Content API v4',
      attribution: `${tafsirName} — ${QURAN_FOUNDATION_ATTRIBUTION}`,
    };
  }
}
