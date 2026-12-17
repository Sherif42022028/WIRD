import type {
  LanguageResourceDTO,
  TranslationEditionDTO,
} from '@wird/shared-types';
import { QuranFoundationHttpClient } from './client';
import { QURAN_FOUNDATION_ATTRIBUTION } from './config';

interface RawLanguage {
  id: number;
  name: string;
  iso_code: string;
  native_name: string;
  direction?: string;
  translations_count?: number;
}

interface RawTranslationEdition {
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

export class QuranTranslationsService {
  constructor(private readonly client: QuranFoundationHttpClient) {}

  public async listLanguages(): Promise<LanguageResourceDTO[]> {
    const response = await this.client.get<{ languages: RawLanguage[] }>(
      '/resources/languages',
    );
    const items = Array.isArray(response.languages) ? response.languages : [];
    return items.map((lang) => ({
      id: lang.id,
      name: lang.name,
      isoCode: lang.iso_code,
      nativeName: lang.native_name || lang.name,
      direction: lang.direction === 'rtl' ? 'rtl' : 'ltr',
      translationsCount: lang.translations_count,
    }));
  }

  public async listTranslations(language?: string): Promise<TranslationEditionDTO[]> {
    const response = await this.client.get<{ translations: RawTranslationEdition[] }>(
      '/resources/translations',
      { language },
    );
    const items = Array.isArray(response.translations) ? response.translations : [];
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
}
