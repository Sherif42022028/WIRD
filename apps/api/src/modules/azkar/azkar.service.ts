import fs from 'node:fs';
import path from 'node:path';
import type {
  AzkarCategoryDTO,
  AzkarItemDTO,
  ContentProvenance,
  TasbeehPresetDTO,
} from '@wird/shared-types';
import { AppError } from '../../middleware/errorHandler';

interface VerifiedAzkarDataset {
  metadata: {
    contentVersion: string;
    sourceBook: string;
    sourceBookEn: string;
    referencePortal: string;
    authorizedDigitalSource: string;
    reviewStatus: string;
    verifiedAt: string;
  };
  categories: AzkarCategoryDTO[];
  items: AzkarItemDTO[];
  tasbeehPresets: TasbeehPresetDTO[];
}

let cachedDataset: VerifiedAzkarDataset | null = null;

function loadVerifiedDataset(): VerifiedAzkarDataset {
  if (cachedDataset) {
    return cachedDataset;
  }

  const candidatePaths = [
    path.resolve(__dirname, '../../../../../database/sources/hisn-al-muslim.verified.json'),
    path.resolve(process.cwd(), 'database/sources/hisn-al-muslim.verified.json'),
    path.resolve(process.cwd(), '../../database/sources/hisn-al-muslim.verified.json'),
  ];

  const existingPath = candidatePaths.find((p) => fs.existsSync(p));
  if (!existingPath) {
    throw new AppError(
      500,
      'AZKAR_DATASET_MISSING',
      'Verified Hisn al-Muslim dataset file could not be located.',
    );
  }

  const raw = fs.readFileSync(existingPath, 'utf8');
  cachedDataset = JSON.parse(raw) as VerifiedAzkarDataset;
  return cachedDataset;
}

export function getAzkarProvenance(): ContentProvenance {
  const ds = loadVerifiedDataset();
  return {
    sourceId: `hisn-al-muslim:v${ds.metadata.contentVersion}`,
    sourceName: ds.metadata.sourceBook,
    sourceUrl: ds.metadata.referencePortal,
    contentVersion: ds.metadata.contentVersion,
    language: 'ar',
    verificationStatus: 'VERIFIED',
    license: 'Verified Prophetic Adhkar from Hisn al-Muslim / Sunnah.com references',
    attribution: `${ds.metadata.sourceBook} (${ds.metadata.referencePortal})`,
    importedAt: ds.metadata.verifiedAt,
  };
}

export function listAzkarCategories(): AzkarCategoryDTO[] {
  const ds = loadVerifiedDataset();
  const approvedItems = ds.items.filter((item) => item.reviewStatus === 'APPROVED');

  return ds.categories
    .map((cat) => ({
      ...cat,
      itemCount: approvedItems.filter((item) => item.categoryId === cat.id).length,
    }))
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export function listApprovedAzkarByCategory(categoryIdOrSlug: string): AzkarItemDTO[] {
  const ds = loadVerifiedDataset();
  const numericId = Number(categoryIdOrSlug);

  const category = ds.categories.find(
    (c) =>
      c.slug === categoryIdOrSlug ||
      (Number.isInteger(numericId) && c.id === numericId),
  );

  if (!category) {
    throw new AppError(
      404,
      'AZKAR_CATEGORY_NOT_FOUND',
      `Azkar category "${categoryIdOrSlug}" was not found.`,
    );
  }

  // Strictly enforce Part 07 Section 6: ONLY APPROVED religious content may be published
  return ds.items
    .filter((item) => item.categoryId === category.id && item.reviewStatus === 'APPROVED')
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

export function listTasbeehPresets(): TasbeehPresetDTO[] {
  const ds = loadVerifiedDataset();
  return [...ds.tasbeehPresets].sort((a, b) => a.sortOrder - b.sortOrder);
}
