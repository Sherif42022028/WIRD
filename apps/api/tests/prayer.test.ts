import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';

describe('WIRD API — Phase 06 Prayer Times & Qibla Astronomical Engine', () => {
  const app = createApp();

  it('GET /api/v1/prayer/times calculates accurate chronological prayer times for Cairo (Egyptian method)', async () => {
    const res = await request(app).get(
      '/api/v1/prayer/times?lat=30.0444&lng=31.2357&method=EGYPTIAN&madhab=shafi&date=2026-06-15',
    );
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.calculationMethod).toBe('EGYPTIAN');
    expect(res.body.data.madhab).toBe('shafi');

    const fajr = new Date(res.body.data.fajr).getTime();
    const sunrise = new Date(res.body.data.sunrise).getTime();
    const dhuhr = new Date(res.body.data.dhuhr).getTime();
    const asr = new Date(res.body.data.asr).getTime();
    const maghrib = new Date(res.body.data.maghrib).getTime();
    const isha = new Date(res.body.data.isha).getTime();

    expect(fajr).toBeLessThan(sunrise);
    expect(sunrise).toBeLessThan(dhuhr);
    expect(dhuhr).toBeLessThan(asr);
    expect(asr).toBeLessThan(maghrib);
    expect(maghrib).toBeLessThan(isha);
  });

  it('GET /api/v1/prayer/times respects Hanafi Asr later time compared to Shafi', async () => {
    const shafi = await request(app).get(
      '/api/v1/prayer/times?lat=30.0444&lng=31.2357&method=EGYPTIAN&madhab=shafi&date=2026-06-15',
    );
    const hanafi = await request(app).get(
      '/api/v1/prayer/times?lat=30.0444&lng=31.2357&method=EGYPTIAN&madhab=hanafi&date=2026-06-15',
    );
    expect(new Date(hanafi.body.data.asr).getTime()).toBeGreaterThan(
      new Date(shafi.body.data.asr).getTime(),
    );
  });

  it('GET /api/v1/prayer/qibla computes accurate SE bearing (~136 deg) and distance for Cairo', async () => {
    const res = await request(app).get('/api/v1/prayer/qibla?lat=30.0444&lng=31.2357');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.bearingDegrees).toBeGreaterThan(130);
    expect(res.body.data.bearingDegrees).toBeLessThan(142);
    expect(res.body.data.cardinalDirection).toBe('SE');
    expect(res.body.data.distanceToKaabaKm).toBeGreaterThan(1200);
    expect(res.body.data.distanceToKaabaKm).toBeLessThan(1350);
  });

  it('rejects missing or out-of-range coordinates with 400', async () => {
    const res = await request(app).get('/api/v1/prayer/qibla?lat=999&lng=31.2');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_COORDINATES');
  });
});
