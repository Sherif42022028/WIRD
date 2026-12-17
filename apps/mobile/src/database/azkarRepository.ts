import type { AzkarCategoryDTO, AzkarItemDTO } from '@wird/shared-types';
import { VERIFIED_AZKAR_DATASET } from '../data/azkarDataset';
import { initializeDatabase } from './sqlite';

export interface AzkarCategoryWithProgress extends AzkarCategoryDTO {
  totalCount: number;
  completedCount: number;
}

export interface AzkarItemWithState extends AzkarItemDTO {
  completedCount: number;
  isCompleted: boolean;
  isFavorite: boolean;
}

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Idempotently seeds ONLY APPROVED verified Hisn al-Muslim records and Tasbeeh presets
 * into local SQLite. Never overwrites or deletes user progress, favorites, or sessions.
 */
export async function seedVerifiedAzkarIfNeeded(): Promise<void> {
  const db = await initializeDatabase();

  await db.withTransactionAsync(async () => {
    for (const cat of VERIFIED_AZKAR_DATASET.categories) {
      await db.runAsync(
        `INSERT INTO azkar_categories (id, slug, title_ar, title_en, icon, sort_order)
         VALUES (?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           slug = excluded.slug,
           title_ar = excluded.title_ar,
           title_en = excluded.title_en,
           icon = excluded.icon,
           sort_order = excluded.sort_order;`,
        cat.id,
        cat.slug,
        cat.titleAr,
        cat.titleEn,
        cat.icon,
        cat.sortOrder,
      );
    }

    for (const item of VERIFIED_AZKAR_DATASET.items) {
      if (item.reviewStatus !== 'APPROVED') continue;
      await db.runAsync(
        `INSERT INTO azkar_items (
           id, category_id, category_slug, text_ar, translation_en,
           repetitions, reference, source_book, grading, content_version,
           review_status, sort_order
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           category_id = excluded.category_id,
           category_slug = excluded.category_slug,
           text_ar = excluded.text_ar,
           translation_en = excluded.translation_en,
           repetitions = excluded.repetitions,
           reference = excluded.reference,
           source_book = excluded.source_book,
           grading = excluded.grading,
           content_version = excluded.content_version,
           review_status = excluded.review_status,
           sort_order = excluded.sort_order;`,
        item.id,
        item.categoryId,
        item.categorySlug,
        item.textAr,
        item.translationEn ?? null,
        item.repetitions,
        item.reference,
        item.sourceBook,
        item.grading ?? null,
        item.contentVersion,
        item.reviewStatus,
        item.sortOrder,
      );
    }

    for (const preset of VERIFIED_AZKAR_DATASET.tasbeehPresets) {
      await db.runAsync(
        `INSERT INTO tasbeeh_presets (
           id, text_ar, transliteration, translation_en, default_target,
           reference, source_book, sort_order, is_custom
         ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)
         ON CONFLICT(id) DO UPDATE SET
           text_ar = excluded.text_ar,
           transliteration = excluded.transliteration,
           translation_en = excluded.translation_en,
           default_target = excluded.default_target,
           reference = excluded.reference,
           source_book = excluded.source_book,
           sort_order = excluded.sort_order;`,
        preset.id,
        preset.textAr,
        preset.transliteration ?? null,
        preset.translationEn ?? null,
        preset.defaultTarget,
        preset.reference,
        preset.sourceBook,
        preset.sortOrder,
      );
    }
  });
}

export async function getAzkarCategoriesWithProgress(
  dateKey: string = getLocalDateKey(),
): Promise<AzkarCategoryWithProgress[]> {
  const db = await initializeDatabase();
  const rows = await db.getAllAsync<{
    id: number;
    slug: string;
    title_ar: string;
    title_en: string;
    icon: string;
    sort_order: number;
    total_count: number;
    completed_count: number;
  }>(
    `SELECT
       c.id, c.slug, c.title_ar, c.title_en, c.icon, c.sort_order,
       COUNT(i.id) AS total_count,
       SUM(CASE WHEN COALESCE(p.is_completed, 0) = 1 THEN 1 ELSE 0 END) AS completed_count
     FROM azkar_categories c
     LEFT JOIN azkar_items i
       ON i.category_id = c.id AND i.review_status = 'APPROVED'
     LEFT JOIN azkar_daily_progress p
       ON p.azkar_id = i.id AND p.date_key = ?
     GROUP BY c.id
     ORDER BY c.sort_order ASC;`,
    dateKey,
  );

  return rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    titleAr: r.title_ar,
    titleEn: r.title_en,
    icon: r.icon,
    sortOrder: r.sort_order,
    itemCount: r.total_count,
    totalCount: r.total_count,
    completedCount: r.completed_count ?? 0,
  }));
}

export async function getAzkarCategoryBySlugOrId(
  categorySlugOrId: string,
): Promise<AzkarCategoryDTO | null> {
  const db = await initializeDatabase();
  const numId = Number(categorySlugOrId);
  const row = await db.getFirstAsync<{
    id: number;
    slug: string;
    title_ar: string;
    title_en: string;
    icon: string;
    sort_order: number;
  }>(
    `SELECT id, slug, title_ar, title_en, icon, sort_order
     FROM azkar_categories
     WHERE slug = ? OR id = ?;`,
    categorySlugOrId,
    Number.isInteger(numId) ? numId : -1,
  );

  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    titleAr: row.title_ar,
    titleEn: row.title_en,
    icon: row.icon,
    sortOrder: row.sort_order,
  };
}

export async function getAzkarItemsByCategory(
  categorySlugOrId: string,
  dateKey: string = getLocalDateKey(),
): Promise<AzkarItemWithState[]> {
  const db = await initializeDatabase();
  const numId = Number(categorySlugOrId);

  const rows = await db.getAllAsync<{
    id: number;
    category_id: number;
    category_slug: string;
    text_ar: string;
    translation_en: string | null;
    repetitions: number;
    reference: string;
    source_book: string;
    grading: string | null;
    content_version: string;
    review_status: string;
    sort_order: number;
    completed_count: number | null;
    is_completed: number | null;
    fav_id: number | null;
  }>(
    `SELECT
       i.*,
       p.completed_count,
       p.is_completed,
       f.azkar_id AS fav_id
     FROM azkar_items i
     LEFT JOIN azkar_daily_progress p
       ON p.azkar_id = i.id AND p.date_key = ?
     LEFT JOIN azkar_favorites f
       ON f.azkar_id = i.id
     WHERE i.review_status = 'APPROVED'
       AND (i.category_slug = ? OR i.category_id = ?)
     ORDER BY i.sort_order ASC;`,
    dateKey,
    categorySlugOrId,
    Number.isInteger(numId) ? numId : -1,
  );

  return rows.map((r) => ({
    id: r.id,
    categoryId: r.category_id,
    categorySlug: r.category_slug,
    textAr: r.text_ar,
    translationEn: r.translation_en,
    repetitions: r.repetitions,
    reference: r.reference,
    sourceBook: r.source_book,
    grading: r.grading,
    contentVersion: r.content_version,
    reviewStatus: 'APPROVED',
    sortOrder: r.sort_order,
    completedCount: r.completed_count ?? 0,
    isCompleted: (r.is_completed ?? 0) === 1,
    isFavorite: r.fav_id !== null,
  }));
}

export async function incrementAzkarRepetition(
  azkarId: number,
  targetCount: number,
  dateKey: string = getLocalDateKey(),
): Promise<{ completedCount: number; isCompleted: boolean }> {
  const db = await initializeDatabase();
  const existing = await db.getFirstAsync<{ completed_count: number }>(
    'SELECT completed_count FROM azkar_daily_progress WHERE date_key = ? AND azkar_id = ?;',
    dateKey,
    azkarId,
  );

  const nextCount = Math.min(targetCount, (existing?.completed_count ?? 0) + 1);
  const isCompleted = nextCount >= targetCount;
  const now = new Date().toISOString();

  await db.runAsync(
    `INSERT INTO azkar_daily_progress (date_key, azkar_id, completed_count, target_count, is_completed, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(date_key, azkar_id) DO UPDATE SET
       completed_count = excluded.completed_count,
       target_count = excluded.target_count,
       is_completed = excluded.is_completed,
       updated_at = excluded.updated_at;`,
    dateKey,
    azkarId,
    nextCount,
    targetCount,
    isCompleted ? 1 : 0,
    now,
  );

  return { completedCount: nextCount, isCompleted };
}

export async function resetAzkarCategoryProgress(
  categoryId: number,
  dateKey: string = getLocalDateKey(),
): Promise<void> {
  const db = await initializeDatabase();
  await db.runAsync(
    `DELETE FROM azkar_daily_progress
     WHERE date_key = ?
       AND azkar_id IN (SELECT id FROM azkar_items WHERE category_id = ?);`,
    dateKey,
    categoryId,
  );
}

export async function toggleAzkarFavorite(azkarId: number): Promise<boolean> {
  const db = await initializeDatabase();
  const existing = await db.getFirstAsync<{ azkar_id: number }>(
    'SELECT azkar_id FROM azkar_favorites WHERE azkar_id = ?;',
    azkarId,
  );

  if (existing) {
    await db.runAsync('DELETE FROM azkar_favorites WHERE azkar_id = ?;', azkarId);
    return false;
  }

  await db.runAsync(
    'INSERT INTO azkar_favorites (azkar_id, created_at) VALUES (?, ?);',
    azkarId,
    new Date().toISOString(),
  );
  return true;
}

export async function getFavoriteAzkarItems(
  dateKey: string = getLocalDateKey(),
): Promise<AzkarItemWithState[]> {
  const db = await initializeDatabase();
  const rows = await db.getAllAsync<{
    id: number;
    category_id: number;
    category_slug: string;
    text_ar: string;
    translation_en: string | null;
    repetitions: number;
    reference: string;
    source_book: string;
    grading: string | null;
    content_version: string;
    review_status: string;
    sort_order: number;
    completed_count: number | null;
    is_completed: number | null;
  }>(
    `SELECT
       i.*,
       p.completed_count,
       p.is_completed
     FROM azkar_favorites f
     INNER JOIN azkar_items i ON i.id = f.azkar_id AND i.review_status = 'APPROVED'
     LEFT JOIN azkar_daily_progress p ON p.azkar_id = i.id AND p.date_key = ?
     ORDER BY f.created_at DESC;`,
    dateKey,
  );

  return rows.map((r) => ({
    id: r.id,
    categoryId: r.category_id,
    categorySlug: r.category_slug,
    textAr: r.text_ar,
    translationEn: r.translation_en,
    repetitions: r.repetitions,
    reference: r.reference,
    sourceBook: r.source_book,
    grading: r.grading,
    contentVersion: r.content_version,
    reviewStatus: 'APPROVED',
    sortOrder: r.sort_order,
    completedCount: r.completed_count ?? 0,
    isCompleted: (r.is_completed ?? 0) === 1,
    isFavorite: true,
  }));
}
