import type { JuzMetadataDTO, RecitationMetadataDTO } from '@wird/shared-types';
import { QuranFoundationHttpClient } from './client';

interface RawJuz {
  id: number;
  juz_number: number;
  verse_mapping: Record<string, string>;
  first_verse_id?: number;
  last_verse_id?: number;
  verses_count: number;
}

interface RawRecitation {
  id: number;
  reciter_name: string;
  style: string | null;
  translated_name?: {
    name?: string;
    language_name?: string;
  };
}

export class QuranMetadataService {
  constructor(private readonly client: QuranFoundationHttpClient) {}

  public async listJuzs(): Promise<JuzMetadataDTO[]> {
    const response = await this.client.get<{ juzs: RawJuz[] }>('/juzs');
    const items = Array.isArray(response.juzs) ? response.juzs : [];
    const uniqueByJuz = new Map<number, JuzMetadataDTO>();

    for (const item of items) {
      if (uniqueByJuz.has(item.juz_number)) continue;
      const mapping = item.verse_mapping ?? {};
      const surahKeys = Object.keys(mapping)
        .map(Number)
        .filter((n) => Number.isFinite(n))
        .sort((a, b) => a - b);

      const firstSurah = surahKeys[0];
      const lastSurah = surahKeys[surahKeys.length - 1];
      const firstRange = firstSurah !== undefined ? mapping[String(firstSurah)] : undefined;
      const lastRange = lastSurah !== undefined ? mapping[String(lastSurah)] : undefined;

      const firstAyah = firstRange?.split('-')[0];
      const lastAyah = lastRange?.split('-')[1] ?? lastRange?.split('-')[0];

      uniqueByJuz.set(item.juz_number, {
        juzNumber: item.juz_number,
        firstVerseKey:
          firstSurah && firstAyah ? `${firstSurah}:${firstAyah}` : undefined,
        lastVerseKey:
          lastSurah && lastAyah ? `${lastSurah}:${lastAyah}` : undefined,
        versesCount: item.verses_count,
        verseMapping: mapping,
      });
    }

    return Array.from(uniqueByJuz.values()).sort((a, b) => a.juzNumber - b.juzNumber);
  }

  public async listRecitations(language = 'ar'): Promise<RecitationMetadataDTO[]> {
    const response = await this.client.get<{ recitations: RawRecitation[] }>(
      '/resources/recitations',
      { language },
    );
    const items = Array.isArray(response.recitations) ? response.recitations : [];
    return items.map((r) => ({
      id: r.id,
      reciterName: r.reciter_name,
      style: r.style,
      translatedName: r.translated_name?.name,
    }));
  }
}
