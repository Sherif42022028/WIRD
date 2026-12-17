import { Router, type Request, type Response, type NextFunction } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import {
  getAudioProvenance,
  getAyahAudioTrack,
  getSurahAudioTrack,
  listApprovedReciters,
} from './audio.service';

export const audioRouter = Router();

audioRouter.get('/reciters', (_req: Request, res: Response, next: NextFunction) => {
  try {
    const reciters = listApprovedReciters();
    sendSuccess(res, reciters, 200, {
      total: reciters.length,
      source: getAudioProvenance(),
    });
  } catch (err) {
    next(err);
  }
});

audioRouter.get('/surahs/:id', (req: Request, res: Response, next: NextFunction) => {
  try {
    const surahId = Number(req.params.id);
    const reciterId =
      typeof req.query.reciterId === 'string' && req.query.reciterId.trim().length > 0
        ? req.query.reciterId.trim()
        : undefined;
    const track = getSurahAudioTrack(surahId, reciterId);
    sendSuccess(res, track, 200, {
      source: getAudioProvenance(),
    });
  } catch (err) {
    next(err);
  }
});

audioRouter.get(
  '/surahs/:id/ayahs/:ayahNumber',
  (req: Request, res: Response, next: NextFunction) => {
    try {
      const surahId = Number(req.params.id);
      const ayahNumber = Number(req.params.ayahNumber);
      const reciterId =
        typeof req.query.reciterId === 'string' && req.query.reciterId.trim().length > 0
          ? req.query.reciterId.trim()
          : undefined;
      const track = getAyahAudioTrack(surahId, ayahNumber, reciterId);
      sendSuccess(res, track, 200, {
        source: getAudioProvenance(),
      });
    } catch (err) {
      next(err);
    }
  },
);
