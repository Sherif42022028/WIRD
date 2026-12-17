import * as SQLite from 'expo-sqlite';
import { SQLITE_MIGRATIONS } from './migrations';

const DATABASE_NAME = 'wird.db';

let dbInstance: SQLite.SQLiteDatabase | null = null;
let initPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export interface SqliteDiagnostics {
  databaseName: string;
  schemaVersion: number;
  tableCount: number;
  initialized: boolean;
}

async function runMigrations(db: SQLite.SQLiteDatabase): Promise<void> {
  await db.execAsync('PRAGMA foreign_keys = ON;');
  await db.execAsync('PRAGMA journal_mode = WAL;');

  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      version INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      applied_at TEXT NOT NULL
    );
  `);

  const appliedRows = await db.getAllAsync<{ version: number }>(
    'SELECT version FROM schema_migrations ORDER BY version ASC;',
  );
  const appliedVersions = new Set(appliedRows.map((row) => row.version));

  for (const migration of SQLITE_MIGRATIONS) {
    if (appliedVersions.has(migration.version)) {
      continue;
    }

    await db.withTransactionAsync(async () => {
      for (const statement of migration.statements) {
        await db.execAsync(statement);
      }
      await db.runAsync(
        'INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?);',
        migration.version,
        migration.name,
        new Date().toISOString(),
      );
    });
  }

  // Ensure singleton rows exist for guest-first offline usage
  const now = new Date().toISOString();
  await db.runAsync(
    `INSERT OR IGNORE INTO local_settings
      (id, language, theme, font_size, quran_font_size, onboarding_completed, updated_at)
     VALUES (1, 'ar', 'dark', 16, 26, 0, ?);`,
    now,
  );
  await db.runAsync(
    `INSERT OR IGNORE INTO prayer_preferences
      (id, calculation_method, madhab, manual_adjustments_json, updated_at)
     VALUES (1, 'MWL', 'shafi', '{}', ?);`,
    now,
  );
  await db.runAsync(
    `INSERT OR IGNORE INTO sync_metadata (id, last_sync_at, server_version)
     VALUES (1, NULL, NULL);`,
  );
  await db.runAsync(
    `INSERT OR IGNORE INTO quran_reading_state (id, updated_at)
     VALUES (1, ?);`,
    now,
  );
  await db.runAsync(
    `INSERT OR IGNORE INTO tasbeeh_active_state
      (id, active_dhikr_id, current_count, target_count, haptics_enabled, sound_enabled, updated_at)
     VALUES (1, 'subhanallah', 0, 33, 1, 0, ?);`,
    now,
  );
}

export async function initializeDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (dbInstance) {
    return dbInstance;
  }

  if (!initPromise) {
    initPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
      await runMigrations(db);
      dbInstance = db;
      return db;
    })();
  }

  return initPromise;
}

export async function getDatabaseDiagnostics(): Promise<SqliteDiagnostics> {
  const db = await initializeDatabase();
  const versionRow = await db.getFirstAsync<{ max_version: number | null }>(
    'SELECT MAX(version) as max_version FROM schema_migrations;',
  );
  const tableRow = await db.getFirstAsync<{ count: number }>(
    "SELECT COUNT(*) as count FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%';",
  );

  return {
    databaseName: DATABASE_NAME,
    schemaVersion: versionRow?.max_version ?? 0,
    tableCount: tableRow?.count ?? 0,
    initialized: true,
  };
}
