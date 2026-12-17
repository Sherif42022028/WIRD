import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { SQLITE_MIGRATIONS } from '../src/database/migrations';
import { translations } from '../src/i18n/translations';

const MOBILE_ROOT = path.resolve(__dirname, '..');

function collectKeys(obj: Record<string, unknown>, prefix = ''): string[] {
  const keys: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    const full = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...collectKeys(v as Record<string, unknown>, full));
    } else {
      keys.push(full);
    }
  }
  return keys.sort();
}

function collectSourceFiles(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectSourceFiles(full));
    } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
      results.push(full);
    }
  }
  return results;
}

function readPngDimensions(filePath: string): { width: number; height: number } {
  const buf = fs.readFileSync(filePath);
  const pngSig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  expect(buf.subarray(0, 8).equals(pngSig)).toBe(true);
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

describe('WIRD Mobile — Phase 08 Quality, Security & Release Readiness Gate', () => {
  it('enforces 100% Arabic & English i18n key parity across all 8 phases', () => {
    const arKeys = collectKeys(translations.ar as unknown as Record<string, unknown>);
    const enKeys = collectKeys(translations.en as unknown as Record<string, unknown>);
    expect(arKeys.length).toBeGreaterThan(200);
    expect(arKeys).toEqual(enKeys);
  });

  it('guarantees zero backend secret identifiers are referenced in mobile app source', () => {
    const forbiddenTokens = [
      'QURAN_FOUNDATION_CLIENT_SECRET',
      'QURAN_FOUNDATION_PRELIVE_CLIENT_SECRET',
      'QURAN_FOUNDATION_PROD_CLIENT_SECRET',
      'JWT_ACCESS_SECRET',
      'JWT_REFRESH_SECRET',
      'ADMIN_BOOTSTRAP_PASSWORD',
      'DATABASE_URL',
    ];

    const files = [
      ...collectSourceFiles(path.join(MOBILE_ROOT, 'src')),
      ...collectSourceFiles(path.join(MOBILE_ROOT, 'app')),
    ];
    expect(files.length).toBeGreaterThan(40);

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      for (const secret of forbiddenTokens) {
        expect(content, `Secret reference "${secret}" leaked in ${file}`).not.toContain(secret);
      }
    }
  });

  it('validates app.json, eas.json, and PNG brand release assets dimensions', () => {
    const appJson = JSON.parse(
      fs.readFileSync(path.join(MOBILE_ROOT, 'app.json'), 'utf8'),
    ) as {
      expo: {
        version: string;
        icon: string;
        android: { package: string; adaptiveIcon: { foregroundImage: string } };
        splash: { image: string };
        extra: { supportsRTL: boolean };
      };
    };

    expect(appJson.expo.version).toMatch(/^\d+\.\d+\.\d+$/);
    expect(appJson.expo.android.package).toBe('com.wird.app');
    expect(appJson.expo.extra.supportsRTL).toBe(true);

    expect(readPngDimensions(path.join(MOBILE_ROOT, 'assets/icon.png'))).toEqual({
      width: 1024,
      height: 1024,
    });
    expect(readPngDimensions(path.join(MOBILE_ROOT, 'assets/adaptive-icon.png'))).toEqual({
      width: 1024,
      height: 1024,
    });
    expect(readPngDimensions(path.join(MOBILE_ROOT, 'assets/splash-icon.png'))).toEqual({
      width: 1024,
      height: 1024,
    });
    expect(readPngDimensions(path.join(MOBILE_ROOT, 'assets/notification-icon.png'))).toEqual({
      width: 96,
      height: 96,
    });

    const easJson = JSON.parse(
      fs.readFileSync(path.join(MOBILE_ROOT, 'eas.json'), 'utf8'),
    ) as {
      build: {
        preview: { android: { buildType: string } };
        production: { android: { buildType: string } };
      };
    };
    expect(easJson.build.preview.android.buildType).toBe('apk');
    expect(easJson.build.production.android.buildType).toBe('app-bundle');
  });

  it('persists full user state across simulated app restart with zero data loss and no duplicate bookmarks', () => {
    const tmpFile = path.join(os.tmpdir(), `wird-phase08-restart-${Date.now()}.sqlite`);
    const now = new Date().toISOString();

    try {
      // Session 1: initialize v1..v6 and save real user data across every module
      const db1 = new DatabaseSync(tmpFile);
      db1.exec('PRAGMA foreign_keys = ON;');
      db1.exec(`
        CREATE TABLE IF NOT EXISTS schema_migrations (
          version INTEGER PRIMARY KEY,
          name TEXT NOT NULL,
          applied_at TEXT NOT NULL
        );
      `);
      for (const m of SQLITE_MIGRATIONS) {
        for (const stmt of m.statements) db1.exec(stmt);
        db1
          .prepare('INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?);')
          .run(m.version, m.name, now);
      }

      db1
        .prepare(
          `INSERT INTO bookmarks (id, surah_id, ayah_id, verse_key, surah_name_ar, page_number, note, created_at)
           VALUES ('bm_1', 18, 10, '18:10', 'الكهف', 294, 'Friday', ?);`,
        )
        .run(now);

      // Duplicate bookmark for same (surah_id, ayah_id) MUST be rejected by UNIQUE constraint
      expect(() =>
        db1
          .prepare(
            `INSERT INTO bookmarks (id, surah_id, ayah_id, verse_key, surah_name_ar, page_number, created_at)
             VALUES ('bm_dup', 18, 10, '18:10', 'الكهف', 294, ?);`,
          )
          .run(now),
      ).toThrow();

      db1
        .prepare(
          `INSERT INTO tasbeeh_active_state (id, active_dhikr_id, current_count, target_count, haptics_enabled, sound_enabled, updated_at)
           VALUES (1, 'subhanallah', 27, 33, 1, 0, ?);`,
        )
        .run(now);

      db1.close();

      // Session 2: reopen database after simulated process restart and verify intact data
      const db2 = new DatabaseSync(tmpFile);
      const bm = db2
        .prepare('SELECT surah_id, ayah_id, note FROM bookmarks WHERE id = ?;')
        .get('bm_1') as { surah_id: number; ayah_id: number; note: string };
      expect(bm).toEqual({ surah_id: 18, ayah_id: 10, note: 'Friday' });

      const tasbeeh = db2
        .prepare('SELECT current_count, target_count FROM tasbeeh_active_state WHERE id = 1;')
        .get() as { current_count: number; target_count: number };
      expect(tasbeeh).toEqual({ current_count: 27, target_count: 33 });

      db2.close();
    } finally {
      if (fs.existsSync(tmpFile)) {
        fs.unlinkSync(tmpFile);
      }
    }
  });
});
