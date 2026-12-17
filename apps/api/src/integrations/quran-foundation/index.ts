import { QuranChaptersService } from './chapters.service';
import { QuranFoundationHttpClient, type QuranHttpClientOptions } from './client';
import {
  getPublicQuranStatus,
  resolveQuranFoundationConfig,
  type QuranFoundationRuntimeConfig,
} from './config';
import { QuranMetadataService } from './metadata.service';
import { QuranSearchService } from './search.service';
import { QuranSyncService } from './sync.service';
import { QuranTafsirService } from './tafsir.service';
import {
  QuranFoundationTokenManager,
  type TokenManagerOptions,
} from './tokenManager';
import { QuranTranslationsService } from './translations.service';
import { QuranVersesService } from './verses.service';

export interface QuranFoundationBundle {
  config: QuranFoundationRuntimeConfig;
  tokenManager: QuranFoundationTokenManager;
  client: QuranFoundationHttpClient;
  chapters: QuranChaptersService;
  verses: QuranVersesService;
  translations: QuranTranslationsService;
  tafsir: QuranTafsirService;
  metadata: QuranMetadataService;
  search: QuranSearchService;
  sync: QuranSyncService;
  getStatus: () => ReturnType<typeof getPublicQuranStatus>;
}

export function createQuranFoundationBundle(
  configOverrides?: Partial<QuranFoundationRuntimeConfig>,
  options?: {
    tokenOptions?: TokenManagerOptions;
    httpOptions?: QuranHttpClientOptions;
  },
): QuranFoundationBundle {
  const config = resolveQuranFoundationConfig(configOverrides);
  const tokenManager = new QuranFoundationTokenManager(config, options?.tokenOptions);
  const client = new QuranFoundationHttpClient(config, tokenManager, options?.httpOptions);
  const chapters = new QuranChaptersService(client);
  const verses = new QuranVersesService(client);
  const translations = new QuranTranslationsService(client);
  const tafsir = new QuranTafsirService(client);
  const metadata = new QuranMetadataService(client);
  const search = new QuranSearchService(client);
  const sync = new QuranSyncService(client, chapters, verses);

  return {
    config,
    tokenManager,
    client,
    chapters,
    verses,
    translations,
    tafsir,
    metadata,
    search,
    sync,
    getStatus: () => getPublicQuranStatus(config),
  };
}

export const quranFoundation = createQuranFoundationBundle();

export * from './config';
export * from './tokenManager';
export * from './client';
export * from './chapters.service';
export * from './verses.service';
export * from './translations.service';
export * from './tafsir.service';
export * from './metadata.service';
export * from './search.service';
export * from './sync.service';
export * from './integrity';
