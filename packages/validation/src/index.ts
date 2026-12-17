import { z } from 'zod';

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const surahIdParamSchema = z.object({
  id: z.coerce.number().int().min(1).max(114),
});

export const pageNumberParamSchema = z.object({
  number: z.coerce.number().int().min(1).max(604),
});

export const juzNumberParamSchema = z.object({
  number: z.coerce.number().int().min(1).max(30),
});

export const ayahIdParamSchema = z.object({
  ayahId: z.coerce.number().int().min(1).max(6236),
});

export const verseKeyParamSchema = z.object({
  ayahKey: z
    .string()
    .trim()
    .regex(/^(11[0-4]|10[0-9]|[1-9][0-9]?):[1-9][0-9]{0,2}$/, 'Verse key must be surah:ayah (e.g. 1:1)'),
});

export const tafsirAyahParamsSchema = z.object({
  tafsirId: z.coerce.number().int().min(1),
  ayahKey: z
    .string()
    .trim()
    .regex(/^(11[0-4]|10[0-9]|[1-9][0-9]?):[1-9][0-9]{0,2}$/, 'Verse key must be surah:ayah (e.g. 1:1)'),
});

export const versesListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(50).default(50),
  translationId: z.coerce.number().int().min(1).optional(),
  tafsirId: z.coerce.number().int().min(1).optional(),
  language: z.string().trim().min(2).max(10).optional(),
});

export const quranLanguageQuerySchema = z.object({
  language: z.string().trim().min(2).max(10).default('ar'),
});

export const quranSearchQuerySchema = z.object({
  q: z.string().trim().min(1).max(200),
  language: z.string().trim().min(2).max(10).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export const azkarCategoryParamSchema = z.object({
  categoryId: z.string().trim().min(1).max(64),
});

export const prayerTimesQuerySchema = z.object({
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD')
    .optional(),
  method: z.string().trim().min(1).max(64).optional(),
  madhab: z.enum(['shafi', 'hanafi']).default('shafi'),
});

export const qiblaQuerySchema = z.object({
  latitude: z.coerce.number().min(-90).max(90),
  longitude: z.coerce.number().min(-180).max(180),
});

export const createBookmarkSchema = z.object({
  surahId: z.number().int().min(1).max(114),
  ayahId: z.number().int().min(1).max(6236),
  pageNumber: z.number().int().min(1).max(604),
  note: z.string().trim().max(500).optional(),
});

export const updateUserSettingsSchema = z.object({
  language: z.enum(['ar', 'en']).optional(),
  theme: z.enum(['dark', 'light', 'system']).optional(),
  fontSize: z.number().int().min(12).max(24).optional(),
  quranFontSize: z.number().int().min(18).max(42).optional(),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(255).toLowerCase(),
  password: z.string().min(8).max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(255).toLowerCase(),
  password: z.string().min(1).max(128),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
export type VersesListQuery = z.infer<typeof versesListQuerySchema>;
export type QuranSearchQuery = z.infer<typeof quranSearchQuerySchema>;
export type CreateBookmarkInput = z.infer<typeof createBookmarkSchema>;
export type UpdateUserSettingsInput = z.infer<typeof updateUserSettingsSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
