import express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createApp } from '../src/app';
import {
  createQuranFoundationBundle,
  verifyAgainstAuthoritativeReference,
  verifySurahAyahsIntegrity,
  verifySurahListIntegrity,
} from '../src/integrations/quran-foundation';
import { errorHandler } from '../src/middleware/errorHandler';
import { createQuranRouter } from '../src/modules/quran/quran.routes';

function jsonResponse(body: unknown, status = 200, headers?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...headers },
  });
}

describe('Phase 03 — Quran Foundation Backend Integration', () => {
  it('GET /api/v1/quran/status reports public configuration without leaking secrets', async () => {
    const app = createApp();
    const res = await request(app).get('/api/v1/quran/status');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('environment');
    expect(res.body.data).toHaveProperty('scopeMode');
    expect(res.body.data).toHaveProperty('configured');
    expect(res.body.data).not.toHaveProperty('clientSecret');
  });

  it('returns honest 503 when Quran Foundation credentials are not configured (never fabricates verses)', async () => {
    const app = createApp();
    const res = await request(app).get('/api/v1/quran/surahs');

    expect(res.status).toBe(503);
    expect(res.body.success).toBe(false);
    expect(res.body.error.code).toBe('QURAN_FOUNDATION_NOT_CONFIGURED');
  });

  it('validates route parameters (rejects invalid surah id and verse key)', async () => {
    const app = createApp();
    const badSurah = await request(app).get('/api/v1/quran/surahs/999/ayahs');
    expect(badSurah.status).toBe(400);
    expect(badSurah.body.error.code).toBe('VALIDATION_ERROR');

    const badTafsirKey = await request(app).get('/api/v1/quran/tafsirs/169/ayah/not-a-key');
    expect(badTafsirKey.status).toBe(400);
    expect(badTafsirKey.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('caches OAuth2 access tokens and refreshes before expiry without logging secrets', async () => {
    let currentTime = 1_000_000;
    let tokenCalls = 0;

    const mockFetch = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url.endsWith('/oauth2/token')) {
        tokenCalls += 1;
        return jsonResponse({ access_token: `tok_${tokenCalls}`, expires_in: 300 });
      }
      return jsonResponse({ chapters: [] });
    }) as unknown as typeof fetch;

    const bundle = createQuranFoundationBundle(
      {
        environment: 'prelive',
        clientId: 'test-client-id',
        clientSecret: 'super-secret-value',
        configured: true,
      },
      {
        tokenOptions: { fetchFn: mockFetch, now: () => currentTime, refreshBufferMs: 60_000 },
        httpOptions: { fetchFn: mockFetch, sleep: async () => undefined },
      },
    );

    const t1 = await bundle.tokenManager.getAccessToken();
    const t2 = await bundle.tokenManager.getAccessToken();
    expect(t1).toBe('tok_1');
    expect(t2).toBe('tok_1');
    expect(tokenCalls).toBe(1);

    // Advance into refresh buffer (250s elapsed out of 300s expiry)
    currentTime += 250_000;
    const t3 = await bundle.tokenManager.getAccessToken();
    expect(t3).toBe('tok_2');
    expect(tokenCalls).toBe(2);
  });

  it('retries ONCE on 401 expired token, handles 429 backoff, and surfaces 403 scope denials', async () => {
    let tokenCalls = 0;
    let chapterCalls = 0;
    let rateLimitedCalls = 0;

    const mockFetch = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/oauth2/token')) {
        tokenCalls += 1;
        return jsonResponse({ access_token: `token_${tokenCalls}`, expires_in: 3600 });
      }

      const headers = init?.headers as Record<string, string>;
      expect(headers['x-client-id']).toBe('cid-123');
      expect(headers['x-auth-token']).toMatch(/^token_\d+$/);

      if (url.includes('/chapters')) {
        chapterCalls += 1;
        if (chapterCalls === 1) {
          return jsonResponse({ error: 'expired' }, 401);
        }
        return jsonResponse({
          chapters: [
            {
              id: 1,
              revelation_place: 'makkah',
              revelation_order: 5,
              bismillah_pre: false,
              name_simple: 'Al-Fatihah',
              name_complex: 'Al-Fātiĥah',
              name_arabic: 'الفاتحة',
              verses_count: 7,
              pages: [1, 1],
              translated_name: { language_name: 'english', name: 'The Opener' },
            },
          ],
        });
      }

      if (url.includes('/resources/languages')) {
        rateLimitedCalls += 1;
        if (rateLimitedCalls === 1) {
          return jsonResponse({ error: 'too many requests' }, 429, { 'retry-after': '1' });
        }
        return jsonResponse({
          languages: [
            { id: 38, name: 'English', iso_code: 'en', native_name: 'English', direction: 'ltr' },
          ],
        });
      }

      if (url.includes('/resources/tafsirs')) {
        return jsonResponse({ error: 'forbidden' }, 403);
      }

      return jsonResponse({}, 404);
    }) as unknown as typeof fetch;

    const bundle = createQuranFoundationBundle(
      {
        environment: 'prelive',
        clientId: 'cid-123',
        clientSecret: 'csec-456',
        configured: true,
      },
      {
        tokenOptions: { fetchFn: mockFetch },
        httpOptions: { fetchFn: mockFetch, sleep: async () => undefined, baseRetryDelayMs: 1 },
      },
    );

    // 401 retry once succeeds with refreshed token
    const chapters = await bundle.chapters.listChapters('en');
    expect(chapters).toHaveLength(1);
    expect(chapters[0]?.nameAr).toBe('الفاتحة');
    expect(chapters[0]?.ayahCount).toBe(7);
    expect(tokenCalls).toBe(2);
    expect(chapterCalls).toBe(2);

    // 429 transient backoff succeeds
    const languages = await bundle.translations.listLanguages();
    expect(languages).toHaveLength(1);
    expect(rateLimitedCalls).toBe(2);

    // 403 scope error is surfaced honestly
    await expect(bundle.tafsir.listTafsirs()).rejects.toMatchObject({
      statusCode: 403,
      code: 'QURAN_API_FORBIDDEN',
    });
  });

  it('serves verbatim verses, translations, tafsirs, and enforces search scope through Express routes', async () => {
    // Minimal mock Arabic fixture string used ONLY to assert zero string mutation in transport
    const sampleFixtureText = 'نص عربي للتحقق من عدم التعديل';

    const mockFetch = vi.fn(async (input: string | URL | Request) => {
      const url = String(input);
      if (url.endsWith('/oauth2/token')) {
        return jsonResponse({ access_token: 'valid_tok', expires_in: 3600 });
      }
      if (url.includes('/verses/by_chapter/1')) {
        return jsonResponse({
          verses: [
            {
              id: 1,
              verse_number: 1,
              verse_key: '1:1',
              page_number: 1,
              juz_number: 1,
              hizb_number: 1,
              rub_el_hizb_number: 1,
              text_uthmani: sampleFixtureText,
              translations: [
                {
                  id: 131,
                  resource_id: 131,
                  resource_name: 'Dr. Mustafa Khattab',
                  text: 'Sample translation text<sup foot_note=12>1</sup>.',
                },
              ],
            },
          ],
          pagination: {
            per_page: 50,
            current_page: 1,
            next_page: null,
            total_pages: 1,
            total_records: 1,
          },
        });
      }
      if (url.includes('/tafsirs/169/by_ayah/1%3A1')) {
        return jsonResponse({
          tafsir: {
            resource_id: 169,
            resource_name: 'Tafsir Ibn Kathir',
            verse_key: '1:1',
            text: '<p>Scholarly explanation paragraph.</p>',
          },
        });
      }
      return jsonResponse({}, 404);
    }) as unknown as typeof fetch;

    const bundle = createQuranFoundationBundle(
      {
        environment: 'prelive',
        clientId: 'cid',
        clientSecret: 'csec',
        searchEnabled: false,
        configured: true,
      },
      {
        tokenOptions: { fetchFn: mockFetch },
        httpOptions: { fetchFn: mockFetch, sleep: async () => undefined },
      },
    );

    const testApp = express();
    testApp.use('/api/v1/quran', createQuranRouter(bundle));
    testApp.use(errorHandler);

    const versesRes = await request(testApp).get(
      '/api/v1/quran/surahs/1/ayahs?translationId=131',
    );
    expect(versesRes.status).toBe(200);
    expect(versesRes.body.data.verses[0].textUthmani).toBe(sampleFixtureText);
    expect(versesRes.body.data.verses[0].translations[0].text).toBe(
      'Sample translation text[1].',
    );
    expect(versesRes.body.data.verses[0].translations[0].footnotes[0].id).toBe('12');

    const tafsirRes = await request(testApp).get('/api/v1/quran/tafsirs/169/ayah/1:1');
    expect(tafsirRes.status).toBe(200);
    expect(tafsirRes.body.data.text).toBe('Scholarly explanation paragraph.');

    // Search disabled when search scope not granted
    const searchRes = await request(testApp).get('/api/v1/quran/search?q=test');
    expect(searchRes.status).toBe(403);
    expect(searchRes.body.error.code).toBe('QURAN_SEARCH_SCOPE_NOT_ENABLED');
  });

  it('verifies Surah ordering, Ayah integrity, corruption detection, and verbatim reference matching', () => {
    const validPreLiveSurahs = [
      {
        id: 1,
        nameAr: 'الفاتحة',
        nameSimple: 'Al-Fatihah',
        nameEn: 'The Opener',
        transliteration: 'Al-Fatihah',
        revelationType: 'meccan' as const,
        ayahCount: 7,
        bismillahPre: false,
        sortOrder: 1,
      },
      {
        id: 2,
        nameAr: 'البقرة',
        nameSimple: 'Al-Baqarah',
        nameEn: 'The Cow',
        transliteration: 'Al-Baqarah',
        revelationType: 'medinan' as const,
        ayahCount: 286,
        bismillahPre: true,
        sortOrder: 2,
      },
    ];

    const catalogCheck = verifySurahListIntegrity(validPreLiveSurahs, 'prelive');
    expect(catalogCheck.valid).toBe(true);

    // Out-of-order / wrong count must fail
    const badCatalogCheck = verifySurahListIntegrity(
      [{ ...validPreLiveSurahs[1]!, id: 2 }],
      'prelive',
    );
    expect(badCatalogCheck.valid).toBe(false);

    // Corrupted character must fail Ayah integrity
    const badAyahCheck = verifySurahAyahsIntegrity(
      1,
      [
        {
          id: 1,
          verseKey: '1:1',
          surahId: 1,
          ayahNumber: 1,
          textUthmani: 'نص \uFFFD معطوب',
          datasetReference: 'test',
        },
      ],
      false,
    );
    expect(badAyahCheck.valid).toBe(false);

    // Authoritative verbatim reference comparison detects any single-character mutation
    const refMap = new Map<string, string>([['1:1', 'نص مطابق']]);
    expect(
      verifyAgainstAuthoritativeReference(
        [{ verseKey: '1:1', textUthmani: 'نص مطابق' }],
        refMap,
      ),
    ).toEqual({ matched: 1, mismatches: [] });

    const diff = verifyAgainstAuthoritativeReference(
      [{ verseKey: '1:1', textUthmani: 'نص معدل' }],
      refMap,
    );
    expect(diff.matched).toBe(0);
    expect(diff.mismatches).toHaveLength(1);
  });
});
