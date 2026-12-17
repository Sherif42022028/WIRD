import type { AyahRecord, SurahSummary } from '@wird/shared-types';
import { getTanzilSurahById } from '../../data/tanzilDataset';

export interface MushafPageSegment {
  surahId: number;
  surah: SurahSummary | null;
  startsAtAyahOne: boolean;
  ayahs: AyahRecord[];
}

export interface MushafPageGroup {
  pageNumber: number;
  juzNumber: number | null;
  hizbNumber: number | null;
  segments: MushafPageSegment[];
  firstAyah: AyahRecord;
}

export function toArabicIndicDigits(num: number): string {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num)
    .split('')
    .map((ch) => digits[Number(ch)] ?? ch)
    .join('');
}

/**
 * Groups an ordered list of Ayahs into real Madani Mushaf pages (1..604),
 * splitting consecutive Surah runs so multi-Surah pages (e.g. Page 604) render
 * each Surah header cartouche and Bismillah in its authentic position.
 */
export function groupAyahsIntoMushafPages(
  ayahs: readonly AyahRecord[],
  fallbackSurah?: SurahSummary | null,
): MushafPageGroup[] {
  if (ayahs.length === 0) return [];

  const pages: MushafPageGroup[] = [];

  for (const ayah of ayahs) {
    const pageNumber = ayah.pageNumber ?? 1;
    let currentPage = pages[pages.length - 1];

    if (!currentPage || currentPage.pageNumber !== pageNumber) {
      currentPage = {
        pageNumber,
        juzNumber: ayah.juzNumber ?? null,
        hizbNumber: ayah.hizbNumber ?? null,
        segments: [],
        firstAyah: ayah,
      };
      pages.push(currentPage);
    }

    let currentSegment = currentPage.segments[currentPage.segments.length - 1];
    if (!currentSegment || currentSegment.surahId !== ayah.surahId) {
      const resolvedSurah =
        fallbackSurah && fallbackSurah.id === ayah.surahId
          ? fallbackSurah
          : getTanzilSurahById(ayah.surahId);
      currentSegment = {
        surahId: ayah.surahId,
        surah: resolvedSurah,
        startsAtAyahOne: ayah.ayahNumber === 1,
        ayahs: [],
      };
      currentPage.segments.push(currentSegment);
    }

    currentSegment.ayahs.push(ayah);
  }

  return pages;
}
