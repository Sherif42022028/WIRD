import type { ReciterDTO } from '@wird/shared-types';
import rawReciters from '../../../../database/sources/reciters.verified.json';

interface RawRecitersFile {
  metadata: {
    contentVersion: string;
    sourceName: string;
    sourceUrl: string;
    licenseReference: string;
    reviewStatus: string;
    verifiedAt: string;
  };
  reciters: ReciterDTO[];
}

const DATA = rawReciters as unknown as RawRecitersFile;

export const RECITERS_METADATA = DATA.metadata;

export function getVerifiedReciters(): ReciterDTO[] {
  return DATA.reciters
    .filter((r) => r.reviewStatus === 'APPROVED')
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export function getReciterById(reciterId: string): ReciterDTO {
  const list = getVerifiedReciters();
  return list.find((r) => r.id === reciterId) ?? list[0]!;
}

export function pad3(value: number): string {
  return String(value).padStart(3, '0');
}

export function buildSurahAudioUrl(reciter: ReciterDTO, surahId: number): string {
  const base = reciter.surahAudioBaseUrl.replace(/\/+$/, '');
  return `${base}/${pad3(surahId)}.mp3`;
}

export function buildAyahAudioUrl(
  reciter: ReciterDTO,
  surahId: number,
  ayahNumber: number,
): string | null {
  if (!reciter.ayahAudioBaseUrl) return null;
  const base = reciter.ayahAudioBaseUrl.replace(/\/+$/, '');
  return `${base}/${pad3(surahId)}${pad3(ayahNumber)}.mp3`;
}
