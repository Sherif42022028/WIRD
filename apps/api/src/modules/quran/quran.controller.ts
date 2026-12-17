import type { NextFunction, Request, Response } from 'express';
import {
  buildQuranFoundationProvenance,
  quranFoundation,
  type QuranFoundationBundle,
} from '../../integrations/quran-foundation';
import { sendSuccess } from '../../utils/apiResponse';

export function createQuranController(bundle: QuranFoundationBundle = quranFoundation) {
  return {
    getStatus: (_req: Request, res: Response): void => {
      sendSuccess(res, bundle.getStatus());
    },

    listSurahs: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const language = typeof req.query.language === 'string' ? req.query.language : 'en';
        const surahs = await bundle.chapters.listChapters(language);
        sendSuccess(res, surahs, 200, { total: surahs.length });
      } catch (error) {
        next(error);
      }
    },

    getSurah: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const id = Number(req.params.id);
        const language = typeof req.query.language === 'string' ? req.query.language : 'en';
        const surah = await bundle.chapters.getChapterById(id, language);
        sendSuccess(res, surah);
      } catch (error) {
        next(error);
      }
    },

    getSurahAyahs: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const id = Number(req.params.id);
        const page = req.query.page ? Number(req.query.page) : 1;
        const perPage = req.query.perPage ? Number(req.query.perPage) : 50;
        const translationId = req.query.translationId
          ? Number(req.query.translationId)
          : undefined;
        const tafsirId = req.query.tafsirId ? Number(req.query.tafsirId) : undefined;

        const data = await bundle.verses.getByChapter(id, {
          page,
          perPage,
          translationId,
          tafsirId,
        });
        sendSuccess(res, data, 200, {
          page: data.pagination.currentPage,
          pageSize: data.pagination.perPage,
          total: data.pagination.totalRecords,
          hasMore: data.pagination.nextPage !== null,
        });
      } catch (error) {
        next(error);
      }
    },

    getPageAyahs: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const pageNumber = Number(req.params.number);
        const translationId = req.query.translationId
          ? Number(req.query.translationId)
          : undefined;
        const data = await bundle.verses.getByPage(pageNumber, { translationId });
        sendSuccess(res, data);
      } catch (error) {
        next(error);
      }
    },

    listJuzs: async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const juzs = await bundle.metadata.listJuzs();
        sendSuccess(res, juzs, 200, { total: juzs.length });
      } catch (error) {
        next(error);
      }
    },

    getJuzAyahs: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const juzNumber = Number(req.params.number);
        const page = req.query.page ? Number(req.query.page) : 1;
        const perPage = req.query.perPage ? Number(req.query.perPage) : 50;
        const translationId = req.query.translationId
          ? Number(req.query.translationId)
          : undefined;
        const data = await bundle.verses.getByJuz(juzNumber, {
          page,
          perPage,
          translationId,
        });
        sendSuccess(res, data, 200, {
          page: data.pagination.currentPage,
          pageSize: data.pagination.perPage,
          total: data.pagination.totalRecords,
          hasMore: data.pagination.nextPage !== null,
        });
      } catch (error) {
        next(error);
      }
    },

    listLanguages: async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const languages = await bundle.translations.listLanguages();
        sendSuccess(res, languages, 200, { total: languages.length });
      } catch (error) {
        next(error);
      }
    },

    listTranslations: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const language = typeof req.query.language === 'string' ? req.query.language : undefined;
        const items = await bundle.translations.listTranslations(language);
        sendSuccess(res, items, 200, { total: items.length });
      } catch (error) {
        next(error);
      }
    },

    getVerseByKey: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const ayahKey = String(req.params.ayahKey);
        const translationId = req.query.translationId
          ? Number(req.query.translationId)
          : undefined;
        const verse = await bundle.verses.getByVerseKey(ayahKey, { translationId });
        sendSuccess(res, verse);
      } catch (error) {
        next(error);
      }
    },

    listTafsirs: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const language = typeof req.query.language === 'string' ? req.query.language : undefined;
        const items = await bundle.tafsir.listTafsirs(language);
        sendSuccess(res, items, 200, { total: items.length });
      } catch (error) {
        next(error);
      }
    },

    getAyahTafsir: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const tafsirId = Number(req.params.tafsirId);
        const ayahKey = String(req.params.ayahKey);
        const tafsir = await bundle.tafsir.getTafsirByAyah(tafsirId, ayahKey);
        sendSuccess(res, tafsir);
      } catch (error) {
        next(error);
      }
    },

    listRecitations: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const language = typeof req.query.language === 'string' ? req.query.language : 'ar';
        const items = await bundle.metadata.listRecitations(language);
        sendSuccess(res, items, 200, { total: items.length });
      } catch (error) {
        next(error);
      }
    },

    search: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const q = String(req.query.q);
        const language = typeof req.query.language === 'string' ? req.query.language : undefined;
        const page = req.query.page ? Number(req.query.page) : 1;
        const pageSize = req.query.pageSize ? Number(req.query.pageSize) : 20;
        const results = await bundle.search.search(q, { language, page, pageSize });
        sendSuccess(res, results);
      } catch (error) {
        next(error);
      }
    },

    syncSurah: async (req: Request, res: Response, next: NextFunction): Promise<void> => {
      try {
        const id = Number(req.params.id);
        const translationId = req.query.translationId
          ? Number(req.query.translationId)
          : undefined;
        const report = await bundle.sync.fetchVerifiedCompleteSurah(id, { translationId });
        sendSuccess(res, {
          ...report,
          provenance: buildQuranFoundationProvenance(bundle.config),
        });
      } catch (error) {
        next(error);
      }
    },
  };
}
