import { Router, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { requireAuth } from '../../middleware/authMiddleware';
import { sendSuccess } from '../../utils/apiResponse';
import {
  getUserProgress,
  getUserSettings,
  listUserBookmarks,
  removeUserBookmark,
  saveUserSettings,
  syncUserCloudData,
  upsertUserBookmark,
} from './user.service';

const bookmarkSchema = z.object({
  id: z.string().min(1).max(120).optional(),
  surahId: z.number().int().min(1).max(114),
  ayahId: z.number().int().min(1).max(6236),
  verseKey: z.string().max(20).optional(),
  surahNameAr: z.string().max(80).nullable().optional(),
  pageNumber: z.number().int().min(1).max(604),
  note: z.string().max(500).nullable().optional(),
  createdAt: z.string().optional(),
});

const settingsSchema = z.object({
  language: z.enum(['ar', 'en']),
  theme: z.enum(['dark', 'light', 'system']),
  fontSize: z.number().int().min(12).max(24),
  quranFontSize: z.number().int().min(16).max(48),
  updatedAt: z.string().min(4),
});

const syncSchema = z.object({
  clientTimestamp: z.string().min(4),
  settings: settingsSchema.optional(),
  bookmarks: z.array(bookmarkSchema).optional(),
  deletedBookmarkIds: z.array(z.string()).optional(),
  progress: z
    .object({
      lastSurahId: z.number().int().min(1).max(114).nullable().optional(),
      lastAyahNumber: z.number().int().min(1).max(286).nullable().optional(),
      lastPageNumber: z.number().int().min(1).max(604).nullable().optional(),
      todayTasbeehCount: z.number().int().min(0).optional(),
      activeKhatmahCompletedPages: z.number().int().min(0).max(604).optional(),
      updatedAt: z.string().min(4),
    })
    .optional(),
});

export const userRouter = Router();
userRouter.use(requireAuth);

userRouter.get('/bookmarks', (req: Request, res: Response, next: NextFunction) => {
  try {
    const items = listUserBookmarks(req.authUser!.id);
    sendSuccess(res, items, 200, { total: items.length });
  } catch (err) {
    next(err);
  }
});

userRouter.post('/bookmarks', (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = bookmarkSchema.parse(req.body);
    const saved = upsertUserBookmark(req.authUser!.id, body);
    sendSuccess(res, saved, 201);
  } catch (err) {
    next(err);
  }
});

userRouter.delete('/bookmarks/:id', (req: Request, res: Response, next: NextFunction) => {
  try {
    const result = removeUserBookmark(req.authUser!.id, String(req.params.id ?? ''));
    sendSuccess(res, result, 200);
  } catch (err) {
    next(err);
  }
});

userRouter.get('/progress', (req: Request, res: Response, next: NextFunction) => {
  try {
    const progress = getUserProgress(req.authUser!.id);
    sendSuccess(res, progress, 200);
  } catch (err) {
    next(err);
  }
});

userRouter.get('/settings', (req: Request, res: Response, next: NextFunction) => {
  try {
    const settings = getUserSettings(req.authUser!.id);
    sendSuccess(res, settings, 200);
  } catch (err) {
    next(err);
  }
});

userRouter.put('/settings', (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = settingsSchema.parse(req.body);
    const saved = saveUserSettings(req.authUser!.id, body);
    sendSuccess(res, saved, 200);
  } catch (err) {
    next(err);
  }
});

userRouter.post('/sync', (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = syncSchema.parse(req.body);
    const result = syncUserCloudData(req.authUser!.id, {
      clientTimestamp: body.clientTimestamp,
      settings: body.settings,
      bookmarks: body.bookmarks?.map((b) => ({
        id: b.id ?? `bm_${b.surahId}_${b.ayahId}`,
        surahId: b.surahId,
        ayahId: b.ayahId,
        verseKey: b.verseKey,
        surahNameAr: b.surahNameAr,
        pageNumber: b.pageNumber,
        note: b.note,
        createdAt: b.createdAt ?? body.clientTimestamp,
      })),
      deletedBookmarkIds: body.deletedBookmarkIds,
      progress: body.progress,
    });
    sendSuccess(res, result, 200);
  } catch (err) {
    next(err);
  }
});
