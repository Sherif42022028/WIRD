import { Router } from 'express';
import {
  juzNumberParamSchema,
  pageNumberParamSchema,
  quranSearchQuerySchema,
  surahIdParamSchema,
  tafsirAyahParamsSchema,
  verseKeyParamSchema,
  versesListQuerySchema,
} from '@wird/validation';
import type { QuranFoundationBundle } from '../../integrations/quran-foundation';
import { validateRequest } from '../../middleware/validateRequest';
import { createQuranController } from './quran.controller';

export function createQuranRouter(bundle?: QuranFoundationBundle): Router {
  const router = Router();
  const controller = createQuranController(bundle);

  router.get('/status', controller.getStatus);

  router.get('/surahs', controller.listSurahs);
  router.get(
    '/surahs/:id',
    validateRequest({ params: surahIdParamSchema }),
    controller.getSurah,
  );
  router.get(
    '/surahs/:id/ayahs',
    validateRequest({ params: surahIdParamSchema, query: versesListQuerySchema }),
    controller.getSurahAyahs,
  );
  router.get(
    '/surahs/:id/sync',
    validateRequest({ params: surahIdParamSchema }),
    controller.syncSurah,
  );

  router.get(
    '/pages/:number',
    validateRequest({ params: pageNumberParamSchema }),
    controller.getPageAyahs,
  );

  router.get('/juz', controller.listJuzs);
  router.get(
    '/juz/:number',
    validateRequest({ params: juzNumberParamSchema, query: versesListQuerySchema }),
    controller.getJuzAyahs,
  );

  router.get('/languages', controller.listLanguages);
  router.get('/translations', controller.listTranslations);
  router.get(
    '/translations/:ayahKey',
    validateRequest({ params: verseKeyParamSchema }),
    controller.getVerseByKey,
  );

  router.get('/tafsirs', controller.listTafsirs);
  router.get(
    '/tafsirs/:tafsirId/ayah/:ayahKey',
    validateRequest({ params: tafsirAyahParamsSchema }),
    controller.getAyahTafsir,
  );

  router.get('/recitations', controller.listRecitations);

  router.get(
    '/search',
    validateRequest({ query: quranSearchQuerySchema }),
    controller.search,
  );

  return router;
}

export const quranRouter = createQuranRouter();
