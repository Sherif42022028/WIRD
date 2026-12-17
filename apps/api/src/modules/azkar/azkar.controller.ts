import type { NextFunction, Request, Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import {
  getAzkarProvenance,
  listApprovedAzkarByCategory,
  listAzkarCategories,
  listTasbeehPresets,
} from './azkar.service';

export function getAzkarCategoriesController(
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  try {
    const categories = listAzkarCategories();
    sendSuccess(res, categories, 200, {
      total: categories.length,
    });
  } catch (error) {
    next(error);
  }
}

export function getTasbeehPresetsController(
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  try {
    const presets = listTasbeehPresets();
    sendSuccess(res, presets, 200, {
      total: presets.length,
    });
  } catch (error) {
    next(error);
  }
}

export function getAzkarByCategoryController(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  try {
    const categoryId = String(req.params.categoryId);
    const items = listApprovedAzkarByCategory(categoryId);
    res.status(200).json({
      success: true,
      data: items,
      meta: {
        total: items.length,
        source: getAzkarProvenance(),
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    next(error);
  }
}
