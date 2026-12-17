import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';

describe('Phase 04 — Verified Azkar & Tasbeeh Backend API', () => {
  const app = createApp();

  it('GET /api/v1/azkar/categories returns all 10 ordered Azkar categories', async () => {
    const res = await request(app).get('/api/v1/azkar/categories');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(10);
    expect(res.body.data[0].slug).toBe('morning');
    expect(res.body.data[1].slug).toBe('evening');
    expect(res.body.data.every((c: { itemCount: number }) => c.itemCount > 0)).toBe(true);
  });

  it('GET /api/v1/azkar/:categoryId serves ONLY APPROVED verified records with source attribution', async () => {
    const res = await request(app).get('/api/v1/azkar/morning');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBeGreaterThan(0);
    expect(res.body.meta.source.sourceName).toContain('حصن المسلم');

    for (const item of res.body.data) {
      expect(item.reviewStatus).toBe('APPROVED');
      expect(item.textAr.length).toBeGreaterThan(5);
      expect(item.repetitions).toBeGreaterThanOrEqual(1);
      expect(item.reference.length).toBeGreaterThan(3);
      expect(item.sourceBook.length).toBeGreaterThan(3);
    }
  });

  it('GET /api/v1/azkar/:categoryId returns 404 for unknown category', async () => {
    const res = await request(app).get('/api/v1/azkar/nonexistent_cat');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('AZKAR_CATEGORY_NOT_FOUND');
  });

  it('GET /api/v1/azkar/presets/tasbeeh returns verified Dhikr presets', async () => {
    const res = await request(app).get('/api/v1/azkar/presets/tasbeeh');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(6);
    expect(res.body.data[0].defaultTarget).toBe(33);
  });
});
