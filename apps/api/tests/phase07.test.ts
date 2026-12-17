import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { resetServerDbForTests } from '../src/database/serverStore';
import { registerUser } from '../src/modules/auth/auth.service';
import { hashPasswordArgon2id, verifyPasswordArgon2id } from '../src/modules/auth/password';

describe('WIRD API — Phase 07 Auth (Argon2id + JWT Rotation), Cloud Sync & Admin RBAC', () => {
  const app = createApp();

  beforeEach(() => {
    resetServerDbForTests();
  });

  it('hashes and verifies passwords using RFC 9106 Argon2id', () => {
    const hash = hashPasswordArgon2id('WirdStrongPass!2026');
    expect(hash.startsWith('$argon2id$v=19$')).toBe(true);
    expect(verifyPasswordArgon2id('WirdStrongPass!2026', hash)).toBe(true);
    expect(verifyPasswordArgon2id('WrongPassword', hash)).toBe(false);
  });

  it('supports register, login, refresh token rotation, reuse detection, and logout', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Ashraf',
      email: 'ashraf@wird.app',
      password: 'Password123!',
    });
    expect(reg.status).toBe(201);
    expect(reg.body.data.user.role).toBe('USER');
    const rt1: string = reg.body.data.tokens.refreshToken;
    const at1: string = reg.body.data.tokens.accessToken;

    // Duplicate email rejected with 409
    const dup = await request(app).post('/api/v1/auth/register').send({
      name: 'Ashraf 2',
      email: 'ashraf@wird.app',
      password: 'Password123!',
    });
    expect(dup.status).toBe(409);

    // Authenticated /me succeeds
    const me = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${at1}`);
    expect(me.status).toBe(200);
    expect(me.body.data.email).toBe('ashraf@wird.app');

    // Rotate refresh token rt1 -> rt2
    const rotated = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: rt1 });
    expect(rotated.status).toBe(200);
    const rt2: string = rotated.body.data.tokens.refreshToken;
    expect(rt2).not.toBe(rt1);

    // Replaying revoked rt1 triggers reuse detection and invalidates rt2 as well!
    const replay = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: rt1 });
    expect(replay.status).toBe(401);
    expect(replay.body.error.code).toBe('REFRESH_TOKEN_REUSE_DETECTED');

    const rt2AfterFamilyRevoke = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: rt2 });
    expect(rt2AfterFamilyRevoke.status).toBe(401);

    // Fresh login & clean logout
    const login = await request(app).post('/api/v1/auth/login').send({
      email: 'ashraf@wird.app',
      password: 'Password123!',
    });
    expect(login.status).toBe(200);
    const logout = await request(app)
      .post('/api/v1/auth/logout')
      .send({ refreshToken: login.body.data.tokens.refreshToken });
    expect(logout.status).toBe(200);
    expect(logout.body.data.revoked).toBe(true);
  });

  it('syncs bookmarks, settings, and progress deterministically without overwriting newer data', async () => {
    const reg = await request(app).post('/api/v1/auth/register').send({
      name: 'Reader',
      email: 'reader@wird.app',
      password: 'Password123!',
    });
    const token: string = reg.body.data.tokens.accessToken;

    const t1 = '2026-12-16T10:00:00.000Z';
    const t2 = '2026-12-16T12:00:00.000Z';
    const tOld = '2026-12-16T08:00:00.000Z';

    const sync1 = await request(app)
      .post('/api/v1/user/sync')
      .set('Authorization', `Bearer ${token}`)
      .send({
        clientTimestamp: t2,
        settings: {
          language: 'ar',
          theme: 'light',
          fontSize: 18,
          quranFontSize: 28,
          updatedAt: t2,
        },
        bookmarks: [
          {
            id: 'bm_2_255',
            surahId: 2,
            ayahId: 262,
            verseKey: '2:255',
            surahNameAr: 'البقرة',
            pageNumber: 42,
            note: 'آية الكرسي',
            createdAt: t1,
          },
        ],
        progress: {
          lastSurahId: 2,
          lastAyahNumber: 255,
          lastPageNumber: 42,
          todayTasbeehCount: 99,
          activeKhatmahCompletedPages: 42,
          updatedAt: t2,
        },
      });
    expect(sync1.status).toBe(200);
    expect(sync1.body.data.settings.theme).toBe('light');
    expect(sync1.body.data.bookmarks).toHaveLength(1);
    expect(sync1.body.data.progress.lastPageNumber).toBe(42);

    // Stale client payload (tOld < t2) MUST NOT overwrite newer server settings/progress
    const staleSync = await request(app)
      .post('/api/v1/user/sync')
      .set('Authorization', `Bearer ${token}`)
      .send({
        clientTimestamp: tOld,
        settings: {
          language: 'en',
          theme: 'dark',
          fontSize: 14,
          quranFontSize: 22,
          updatedAt: tOld,
        },
        progress: {
          lastSurahId: 1,
          lastAyahNumber: 1,
          lastPageNumber: 1,
          todayTasbeehCount: 10,
          activeKhatmahCompletedPages: 1,
          updatedAt: tOld,
        },
      });
    expect(staleSync.status).toBe(200);
    expect(staleSync.body.data.conflictsResolved).toBe(2);
    expect(staleSync.body.data.settings.theme).toBe('light');
    expect(staleSync.body.data.progress.lastPageNumber).toBe(42);
  });

  it('enforces RBAC roles, review workflows, read-only Quran monitoring, and immutable audit logs', async () => {
    const regular = registerUser({
      name: 'User',
      email: 'user@wird.app',
      password: 'Password123!',
      role: 'USER',
    });
    const editor = registerUser({
      name: 'Editor',
      email: 'editor@wird.app',
      password: 'Password123!',
      role: 'CONTENT_EDITOR',
    });
    const reviewer = registerUser({
      name: 'Reviewer',
      email: 'reviewer@wird.app',
      password: 'Password123!',
      role: 'RELIGIOUS_CONTENT_REVIEWER',
    });
    const superAdmin = registerUser({
      name: 'Super Admin',
      email: 'admin@wird.app',
      password: 'Password123!',
      role: 'SUPER_ADMIN',
    });

    // Regular USER is forbidden from Admin Overview
    const userAttempt = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${regular.tokens.accessToken}`);
    expect(userAttempt.status).toBe(403);
    expect(userAttempt.body.error.code).toBe('FORBIDDEN_ROLE');

    // Editor submits a new Azkar record -> enters UNDER_REVIEW
    const createAzkar = await request(app)
      .post('/api/v1/admin/azkar')
      .set('Authorization', `Bearer ${editor.tokens.accessToken}`)
      .send({
        categorySlug: 'general',
        textAr: 'اللهم أعني على ذكرك وشكرك وحسن عبادتك',
        repetitions: 1,
        reference: 'Sunan Abi Dawud 1522',
        sourceBook: 'Hisn al-Muslim',
        grading: 'Sahih',
      });
    expect(createAzkar.status).toBe(201);
    expect(createAzkar.body.data.reviewStatus).toBe('UNDER_REVIEW');
    const azkarId: string = createAzkar.body.data.id;

    // Editor CANNOT approve religious content (403)
    const editorApprove = await request(app)
      .patch(`/api/v1/admin/azkar/${azkarId}/review`)
      .set('Authorization', `Bearer ${editor.tokens.accessToken}`)
      .send({ reviewStatus: 'APPROVED' });
    expect(editorApprove.status).toBe(403);

    // Religious Content Reviewer CAN approve
    const reviewerApprove = await request(app)
      .patch(`/api/v1/admin/azkar/${azkarId}/review`)
      .set('Authorization', `Bearer ${reviewer.tokens.accessToken}`)
      .send({ reviewStatus: 'APPROVED' });
    expect(reviewerApprove.status).toBe(200);
    expect(reviewerApprove.body.data.reviewStatus).toBe('APPROVED');

    // Public feedback submission + Admin triage
    const fb = await request(app).post('/api/v1/feedback').send({
      category: 'SUGGESTION',
      message: 'Great Mushaf mode!',
      appVersion: '0.1.0',
    });
    expect(fb.status).toBe(201);

    // Super Admin Overview confirms read-only Quran monitoring & audit trail
    const overview = await request(app)
      .get('/api/v1/admin/overview')
      .set('Authorization', `Bearer ${superAdmin.tokens.accessToken}`);
    expect(overview.status).toBe(200);
    expect(overview.body.data.quranMonitoring.editableInAdmin).toBe(false);
    expect(overview.body.data.quranMonitoring.totalSurahs).toBe(114);
    expect(overview.body.data.quranMonitoring.totalAyahs).toBe(6236);
    expect(overview.body.data.counts.auditLogs).toBeGreaterThanOrEqual(2);
    expect(overview.body.data.counts.openFeedback).toBe(1);
  });
});
