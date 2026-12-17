import { Router, type NextFunction, type Request, type Response } from 'express';
import { sendSuccess } from '../../utils/apiResponse';
import { calculateDailyPrayerTimes, calculateQiblaDirection } from './prayer.service';

export const prayerRouter = Router();

prayerRouter.get('/times', (req: Request, res: Response, next: NextFunction) => {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const date = typeof req.query.date === 'string' ? req.query.date : undefined;
    const method = typeof req.query.method === 'string' ? req.query.method : undefined;
    const madhab = typeof req.query.madhab === 'string' ? req.query.madhab : undefined;

    const result = calculateDailyPrayerTimes({ lat, lng, date, method, madhab });
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
});

prayerRouter.get('/qibla', (req: Request, res: Response, next: NextFunction) => {
  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const result = calculateQiblaDirection(lat, lng);
    sendSuccess(res, result);
  } catch (err) {
    next(err);
  }
});
