import { Router, type Request, type Response } from 'express';
import { getQuranFoundationIntegrationStatus } from '../integrations/quranFoundation.integration';
import { sendSuccess } from '../utils/apiResponse';
import {
  adminRouter,
  announcementsPublicRouter,
  feedbackRouter,
} from './admin/admin.routes';
import { audioRouter } from './audio/audio.routes';
import { authRouter } from './auth/auth.routes';
import { azkarRouter } from './azkar/azkar.routes';
import { healthRouter } from './health/health.routes';
import { prayerRouter } from './prayer/prayer.routes';
import { quranRouter } from './quran/quran.routes';
import { userRouter } from './user/user.routes';

export const v1Router = Router();

// Active REST API modules (Phases 01–07)
v1Router.use('/health', healthRouter);

v1Router.get('/status/integrations', (_req: Request, res: Response) => {
  sendSuccess(res, {
    quranFoundation: getQuranFoundationIntegrationStatus(),
  });
});

v1Router.use('/auth', authRouter);
v1Router.use('/user', userRouter);
v1Router.use('/admin', adminRouter);
v1Router.use('/feedback', feedbackRouter);
v1Router.use('/announcements', announcementsPublicRouter);
v1Router.use('/quran', quranRouter);
v1Router.use('/azkar', azkarRouter);
v1Router.use('/audio', audioRouter);
v1Router.use('/prayer', prayerRouter);
