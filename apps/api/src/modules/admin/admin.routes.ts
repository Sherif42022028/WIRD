import { Router, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import {
  optionalAuth,
  requireAdminRole,
  requireAuth,
} from '../../middleware/authMiddleware';
import { sendSuccess } from '../../utils/apiResponse';
import {
  createAdminAzkar,
  createAnnouncement,
  createContentRegistryEntry,
  createFeedbackReport,
  getAdminOverview,
  listAdminAzkar,
  listAnnouncements,
  listAuditLogs,
  listContentRegistry,
  listFeedbackReports,
  reviewAdminAzkar,
  reviewContentRegistryEntry,
  updateAnnouncementActive,
  updateFeedbackReport,
} from './admin.service';

const reviewStatusEnum = z.enum(['DRAFT', 'UNDER_REVIEW', 'APPROVED', 'REJECTED']);

const createRegistrySchema = z.object({
  contentType: z.string().trim().min(2).max(50),
  title: z.string().trim().min(2).max(160),
  originalSource: z.string().trim().min(2).max(160),
  sourceUrl: z.string().trim().url(),
  attribution: z.string().trim().min(2).max(300),
  licenseInformation: z.string().trim().min(2).max(300),
  version: z.string().trim().min(1).max(40),
  reviewStatus: reviewStatusEnum.optional(),
});

const reviewRegistrySchema = z.object({
  reviewStatus: reviewStatusEnum,
  reviewNotes: z.string().max(500).optional(),
});

const createAzkarSchema = z.object({
  categorySlug: z.string().trim().min(2).max(50),
  textAr: z.string().trim().min(4).max(2000),
  translationEn: z.string().max(2000).optional(),
  repetitions: z.number().int().min(1).max(1000),
  reference: z.string().trim().min(2).max(250),
  sourceBook: z.string().trim().min(2).max(200),
  grading: z.string().max(120).optional(),
  contentVersion: z.string().max(30).optional(),
});

const reviewAzkarSchema = z.object({
  reviewStatus: reviewStatusEnum,
});

const createAnnouncementSchema = z.object({
  titleAr: z.string().trim().min(2).max(160),
  titleEn: z.string().trim().min(2).max(160),
  bodyAr: z.string().trim().min(2).max(2000),
  bodyEn: z.string().trim().min(2).max(2000),
  active: z.boolean().optional(),
});

const toggleAnnouncementSchema = z.object({
  active: z.boolean(),
});

const feedbackSubmitSchema = z.object({
  category: z.enum(['BUG', 'CONTENT', 'SUGGESTION', 'OTHER']),
  message: z.string().trim().min(5).max(2000),
  appVersion: z.string().max(40).optional(),
});

const feedbackUpdateSchema = z.object({
  status: z.enum(['OPEN', 'IN_REVIEW', 'RESOLVED']),
  adminNotes: z.string().max(1000).optional(),
});

export const adminRouter = Router();
adminRouter.use(requireAuth, requireAdminRole());

adminRouter.get('/overview', (_req: Request, res: Response, next: NextFunction) => {
  try {
    sendSuccess(res, getAdminOverview(), 200);
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/content-registry', (_req: Request, res: Response, next: NextFunction) => {
  try {
    const items = listContentRegistry();
    sendSuccess(res, items, 200, { total: items.length });
  } catch (err) {
    next(err);
  }
});

adminRouter.post(
  '/content-registry',
  requireAdminRole('SUPER_ADMIN', 'CONTENT_EDITOR'),
  (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = createRegistrySchema.parse(req.body);
      const created = createContentRegistryEntry(req.authUser!, body);
      sendSuccess(res, created, 201);
    } catch (err) {
      next(err);
    }
  },
);

adminRouter.patch(
  '/content-registry/:id/review',
  requireAdminRole('SUPER_ADMIN', 'RELIGIOUS_CONTENT_REVIEWER'),
  (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = reviewRegistrySchema.parse(req.body);
      const updated = reviewContentRegistryEntry(
        req.authUser!,
        String(req.params.id ?? ''),
        body,
      );
      sendSuccess(res, updated, 200);
    } catch (err) {
      next(err);
    }
  },
);

adminRouter.get('/azkar', (_req: Request, res: Response, next: NextFunction) => {
  try {
    const items = listAdminAzkar();
    sendSuccess(res, items, 200, { total: items.length });
  } catch (err) {
    next(err);
  }
});

adminRouter.post(
  '/azkar',
  requireAdminRole('SUPER_ADMIN', 'CONTENT_EDITOR'),
  (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = createAzkarSchema.parse(req.body);
      const created = createAdminAzkar(req.authUser!, body);
      sendSuccess(res, created, 201);
    } catch (err) {
      next(err);
    }
  },
);

adminRouter.patch(
  '/azkar/:id/review',
  requireAdminRole('SUPER_ADMIN', 'RELIGIOUS_CONTENT_REVIEWER'),
  (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = reviewAzkarSchema.parse(req.body);
      const updated = reviewAdminAzkar(
        req.authUser!,
        String(req.params.id ?? ''),
        body.reviewStatus,
      );
      sendSuccess(res, updated, 200);
    } catch (err) {
      next(err);
    }
  },
);

adminRouter.get('/announcements', (_req: Request, res: Response, next: NextFunction) => {
  try {
    const items = listAnnouncements(false);
    sendSuccess(res, items, 200, { total: items.length });
  } catch (err) {
    next(err);
  }
});

adminRouter.post(
  '/announcements',
  requireAdminRole('SUPER_ADMIN', 'CONTENT_EDITOR'),
  (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = createAnnouncementSchema.parse(req.body);
      const created = createAnnouncement(req.authUser!, body);
      sendSuccess(res, created, 201);
    } catch (err) {
      next(err);
    }
  },
);

adminRouter.patch(
  '/announcements/:id',
  requireAdminRole('SUPER_ADMIN', 'CONTENT_EDITOR'),
  (req: Request, res: Response, next: NextFunction) => {
    try {
      const body = toggleAnnouncementSchema.parse(req.body);
      const updated = updateAnnouncementActive(
        req.authUser!,
        String(req.params.id ?? ''),
        body.active,
      );
      sendSuccess(res, updated, 200);
    } catch (err) {
      next(err);
    }
  },
);

adminRouter.get('/feedback', (_req: Request, res: Response, next: NextFunction) => {
  try {
    const items = listFeedbackReports();
    sendSuccess(res, items, 200, { total: items.length });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/feedback/:id', (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = feedbackUpdateSchema.parse(req.body);
    const updated = updateFeedbackReport(req.authUser!, String(req.params.id ?? ''), body);
    sendSuccess(res, updated, 200);
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/audit-logs', (_req: Request, res: Response, next: NextFunction) => {
  try {
    const items = listAuditLogs(100);
    sendSuccess(res, items, 200, { total: items.length });
  } catch (err) {
    next(err);
  }
});

/**
 * Public / optional-auth endpoints for mobile feedback submission & active announcements.
 */
export const feedbackRouter = Router();
feedbackRouter.post('/', optionalAuth, (req: Request, res: Response, next: NextFunction) => {
  try {
    const body = feedbackSubmitSchema.parse(req.body);
    const created = createFeedbackReport({
      userId: req.authUser?.id ?? null,
      category: body.category,
      message: body.message,
      appVersion: body.appVersion,
    });
    sendSuccess(res, created, 201);
  } catch (err) {
    next(err);
  }
});

export const announcementsPublicRouter = Router();
announcementsPublicRouter.get('/', (_req: Request, res: Response, next: NextFunction) => {
  try {
    const items = listAnnouncements(true);
    sendSuccess(res, items, 200, { total: items.length });
  } catch (err) {
    next(err);
  }
});
