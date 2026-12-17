import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';

describe('WIRD API — Phase 05 Quran Audio & Reciters', () => {
  const app = createApp();

  it('GET /api/v1/audio/reciters returns approved verified reciters with attribution', async () => {
    const res = await request(app).get('/api/v1/audio/reciters');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(8);
    expect(res.body.data.every((r: { reviewStatus: string }) => r.reviewStatus === 'APPROVED')).toBe(
      true,
    );
    expect(res.body.meta?.source?.verificationStatus).toBe('VERIFIED');
  });

  it('GET /api/v1/audio/surahs/1 resolves canonical padded MP3 stream URL', async () => {
    const res = await request(app).get('/api/v1/audio/surahs/1?reciterId=husary');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.reciterId).toBe('husary');
    expect(res.body.data.surahId).toBe(1);
    expect(res.body.data.audioUrl).toMatch(/\/001\.mp3$/);
  });

  it('GET /api/v1/audio/surahs/2/ayahs/255 resolves Ayah-level audio URL', async () => {
    const res = await request(app).get('/api/v1/audio/surahs/2/ayahs/255?reciterId=alafasy');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.verseKey).toBe('2:255');
    expect(res.body.data.audioUrl).toMatch(/\/002255\.mp3$/);
  });

  it('rejects out-of-range surahId with 400 and unknown reciterId with 404', async () => {
    const badSurah = await request(app).get('/api/v1/audio/surahs/115');
    expect(badSurah.status).toBe(400);
    expect(badSurah.body.error.code).toBe('INVALID_SURAH_ID');

    const badReciter = await request(app).get('/api/v1/audio/surahs/1?reciterId=unknown_reciter');
    expect(badReciter.status).toBe(404);
    expect(badReciter.body.error.code).toBe('RECITER_NOT_FOUND');
  });
});
