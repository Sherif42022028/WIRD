import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app';

describe('WIRD API — Phase 01 Foundation', () => {
  const app = createApp();

  it('GET /api/v1/health returns structured health status', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.service).toBe('@wird/api');
    expect(['ok', 'degraded']).toContain(res.body.data.status);
    expect(res.body.data.database).toHaveProperty('status');
  });

  it('GET /api/docs.json serves valid OpenAPI 3.0 spec', async () => {
    const res = await request(app).get('/api/docs.json');
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe('3.0.3');
    expect(res.body.info.title).toContain('WIRD');
  });

  it('GET /api/v1/status/integrations reports integration configuration state without secrets', async () => {
    const res = await request(app).get('/api/v1/status/integrations');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.quranFoundation).toHaveProperty('status');
    expect(res.body.data.quranFoundation).not.toHaveProperty('clientSecret');
  });

  it('protects authenticated user endpoints with 401 when no Bearer token is provided', async () => {
    const res = await request(app).get('/api/v1/user/progress');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('UNAUTHORIZED');
  });

  it('returns structured 404 for unknown routes', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('ROUTE_NOT_FOUND');
  });
});
