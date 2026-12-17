import type { AyahRecord, SurahSummary } from '@wird/shared-types';
import { QuranChaptersService } from './chapters.service';
import { QuranFoundationHttpClient } from './client';
import {
  verifySurahAyahsIntegrity,
  verifySurahListIntegrity,
  type IntegrityCheckResult,
} from './integrity';
import { QuranVersesService } from './verses.service';

export interface SurahSyncReport {
  surahId: number;
  environment: string;
  ayahs: AyahRecord[];
  integrity: IntegrityCheckResult;
  syncedAt: string;
}

export interface CatalogSyncReport {
  environment: string;
  surahs: SurahSummary[];
  integrity: IntegrityCheckResult;
  syncedAt: string;
}

/**
 * Coordinates authorized fetching and structural integrity checks for Quran content
 * without mutating Quranic text.
 */
export class QuranSyncService {
  constructor(
    private readonly client: QuranFoundationHttpClient,
    private readonly chaptersService: QuranChaptersService,
    private readonly versesService: QuranVersesService,
  ) {}

  public async fetchVerifiedSurahCatalog(language = 'en'): Promise<CatalogSyncReport> {
    const surahs = await this.chaptersService.listChapters(language);
    const integrity = verifySurahListIntegrity(surahs, this.client.config.environment);
    return {
      environment: this.client.config.environment,
      surahs,
      integrity,
      syncedAt: new Date().toISOString(),
    };
  }

  public async fetchVerifiedCompleteSurah(
    surahId: number,
    options?: { translationId?: number },
  ): Promise<SurahSyncReport> {
    const allAyahs: AyahRecord[] = [];
    let page = 1;
    let totalPages = 1;

    do {
      const batch = await this.versesService.getByChapter(surahId, {
        page,
        perPage: 50,
        translationId: options?.translationId,
      });
      allAyahs.push(...batch.verses);
      totalPages = batch.pagination.totalPages;
      page += 1;
    } while (page <= totalPages && page <= 10);

    const integrity = verifySurahAyahsIntegrity(surahId, allAyahs, true);

    return {
      surahId,
      environment: this.client.config.environment,
      ayahs: allAyahs,
      integrity,
      syncedAt: new Date().toISOString(),
    };
  }
}
