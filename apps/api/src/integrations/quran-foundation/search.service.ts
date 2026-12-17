import type {
  QuranSearchResponseDTO,
  QuranSearchResultDTO,
} from '@wird/shared-types';
import { AppError } from '../../middleware/errorHandler';
import { QuranFoundationHttpClient } from './client';

interface RawSearchResult {
  verse_key: string;
  text: string;
  highlighted?: string;
  translations?: Array<{
    text: string;
    name?: string;
  }>;
}

interface RawSearchResponse {
  search: {
    query: string;
    total_results: number;
    current_page: number;
    total_pages: number;
    results: RawSearchResult[];
  };
}

export class QuranSearchService {
  constructor(private readonly client: QuranFoundationHttpClient) {}

  public async search(
    query: string,
    options: { language?: string; page?: number; pageSize?: number } = {},
  ): Promise<QuranSearchResponseDTO> {
    if (!this.client.config.searchEnabled) {
      throw new AppError(
        403,
        'QURAN_SEARCH_SCOPE_NOT_ENABLED',
        'Quran Foundation Search API scope is not enabled for this backend configuration. Enable QURAN_FOUNDATION_ENABLE_SEARCH_SCOPE=true when granted search permissions, or use verified local SQLite search.',
        { searchAvailable: false },
      );
    }

    const response = await this.client.get<RawSearchResponse>('/search', {
      q: query,
      language: options.language,
      page: options.page ?? 1,
      size: options.pageSize ?? 20,
    });

    const searchData = response.search;
    const results: QuranSearchResultDTO[] = (searchData?.results ?? []).map((item) => {
      const [surahStr, ayahStr] = item.verse_key.split(':');
      const translationMatch = item.translations?.[0];
      return {
        verseKey: item.verse_key,
        surahId: Number(surahStr),
        ayahNumber: Number(ayahStr),
        text: translationMatch?.text
          ? translationMatch.text.replace(/<[^>]+>/g, '')
          : item.text,
        highlightedText: item.highlighted,
        translationName: translationMatch?.name,
        matchedIn: translationMatch ? 'translation' : 'arabic',
      };
    });

    return {
      query: searchData?.query ?? query,
      mode: 'remote',
      totalResults: searchData?.total_results ?? results.length,
      page: searchData?.current_page ?? (options.page ?? 1),
      totalPages: searchData?.total_pages ?? 1,
      results,
    };
  }
}
