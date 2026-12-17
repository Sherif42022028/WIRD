import fs from 'node:fs';
import path from 'node:path';
import type {
  AyahAudioTrackDTO,
  ContentProvenance,
  ReciterDTO,
  SurahAudioTrackDTO,
} from '@wird/shared-types';
import { AppError } from '../../middleware/errorHandler';

interface VerifiedRecitersDataset {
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

let cachedDataset: VerifiedRecitersDataset | null = null;

function loadVerifiedReciters(): VerifiedRecitersDataset {
  if (cachedDataset) {
    return cachedDataset;
  }

  const candidatePaths = [
    path.resolve(__dirname, '../../../../../database/sources/reciters.verified.json'),
    path.resolve(process.cwd(), 'database/sources/reciters.verified.json'),
    path.resolve(process.cwd(), '../../database/sources/reciters.verified.json'),
  ];

  const existingPath = candidatePaths.find((p) => fs.existsSync(p));
  if (!existingPath) {
    throw new AppError(
      500,
      'RECITERS_DATASET_MISSING',
      'Verified reciters dataset file could not be located.',
    );
  }

  const raw = fs.readFileSync(existingPath, 'utf8');
  cachedDataset = JSON.parse(raw) as VerifiedRecitersDataset;
  return cachedDataset;
}

export function getAudioProvenance(): ContentProvenance {
  const ds = loadVerifiedReciters();
  return {
    sourceId: `quranicaudio-everyayah:v${ds.metadata.contentVersion}`,
    sourceName: ds.metadata.sourceName,
    sourceUrl: ds.metadata.sourceUrl,
    contentVersion: ds.metadata.contentVersion,
    language: 'ar',
    verificationStatus: 'VERIFIED',
    license: ds.metadata.licenseReference,
    attribution: `${ds.metadata.sourceName} (${ds.metadata.sourceUrl})`,
    importedAt: ds.metadata.verifiedAt,
  };
}

export function listApprovedReciters(): ReciterDTO[] {
  const ds = loadVerifiedReciters();
  return ds.reciters
    .filter((r) => r.reviewStatus === 'APPROVED')
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export function getReciterOrDefault(reciterId?: string): ReciterDTO {
  const approved = listApprovedReciters();
  if (!reciterId) {
    const first = approved[0];
    if (!first) {
      throw new AppError(500, 'NO_APPROVED_RECITERS', 'No approved reciters available.');
    }
    return first;
  }

  const match = approved.find((r) => r.id === reciterId);
  if (!match) {
    throw new AppError(
      404,
      'RECITER_NOT_FOUND',
      `Reciter "${reciterId}" was not found in approved catalog.`,
    );
  }
  return match;
}

export function pad3(value: number): string {
  return String(value).padStart(3, '0');
}

export function getSurahAudioTrack(
  surahId: number,
  reciterId?: string,
): SurahAudioTrackDTO {
  if (!Number.isInteger(surahId) || surahId < 1 || surahId > 114) {
    throw new AppError(400, 'INVALID_SURAH_ID', 'surahId must be an integer between 1 and 114.');
  }
  const reciter = getReciterOrDefault(reciterId);
  const base = reciter.surahAudioBaseUrl.replace(/\/+$/, '');
  return {
    reciterId: reciter.id,
    reciterNameAr: reciter.nameAr,
    reciterNameEn: reciter.nameEn,
    surahId,
    audioUrl: `${base}/${pad3(surahId)}.mp3`,
    sourceName: reciter.sourceName,
    licenseReference: reciter.licenseReference,
  };
}

export function getAyahAudioTrack(
  surahId: number,
  ayahNumber: number,
  reciterId?: string,
): AyahAudioTrackDTO {
  if (!Number.isInteger(surahId) || surahId < 1 || surahId > 114) {
    throw new AppError(400, 'INVALID_SURAH_ID', 'surahId must be an integer between 1 and 114.');
  }
  if (!Number.isInteger(ayahNumber) || ayahNumber < 1 || ayahNumber > 286) {
    throw new AppError(400, 'INVALID_AYAH_NUMBER', 'ayahNumber must be a valid positive integer.');
  }
  const reciter = getReciterOrDefault(reciterId);
  if (!reciter.ayahAudioBaseUrl) {
    throw new AppError(
      404,
      'AYAH_AUDIO_UNAVAILABLE',
      `Ayah-level audio is not configured for reciter "${reciter.id}".`,
    );
  }
  const base = reciter.ayahAudioBaseUrl.replace(/\/+$/, '');
  return {
    reciterId: reciter.id,
    reciterNameAr: reciter.nameAr,
    reciterNameEn: reciter.nameEn,
    surahId,
    ayahNumber,
    verseKey: `${surahId}:${ayahNumber}`,
    audioUrl: `${base}/${pad3(surahId)}${pad3(ayahNumber)}.mp3`,
    sourceName: reciter.sourceName,
    licenseReference: reciter.licenseReference,
  };
}
