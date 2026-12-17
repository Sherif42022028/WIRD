import type {
  AzkarCategoryDTO,
  AzkarItemDTO,
  TasbeehPresetDTO,
} from '@wird/shared-types';
import rawDataset from '../../../../database/sources/hisn-al-muslim.verified.json';

export interface VerifiedAzkarDatasetBundle {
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

export const VERIFIED_AZKAR_DATASET = rawDataset as VerifiedAzkarDatasetBundle;
