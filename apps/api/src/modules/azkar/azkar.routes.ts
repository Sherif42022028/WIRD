import { Router } from 'express';
import { azkarCategoryParamSchema } from '@wird/validation';
import { validateRequest } from '../../middleware/validateRequest';
import {
  getAzkarByCategoryController,
  getAzkarCategoriesController,
  getTasbeehPresetsController,
} from './azkar.controller';

export const azkarRouter = Router();

azkarRouter.get('/categories', getAzkarCategoriesController);
azkarRouter.get('/presets/tasbeeh', getTasbeehPresetsController);
azkarRouter.get(
  '/:categoryId',
  validateRequest({ params: azkarCategoryParamSchema }),
  getAzkarByCategoryController,
);
