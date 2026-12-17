import type {
  TasbeehDailyStatsDTO,
  TasbeehPresetDTO,
  TasbeehSessionDTO,
} from '@wird/shared-types';
import { getLocalDateKey } from './azkarRepository';
import { initializeDatabase } from './sqlite';

export interface ActiveTasbeehState {
  activeDhikrId: string;
  currentCount: number;
  targetCount: number;
  hapticsEnabled: boolean;
  soundEnabled: boolean;
  updatedAt: string;
}

export async function getTasbeehPresets(): Promise<TasbeehPresetDTO[]> {
  const db = await initializeDatabase();
  const rows = await db.getAllAsync<{
    id: string;
    text_ar: string;
    transliteration: string | null;
    translation_en: string | null;
    default_target: number;
    reference: string;
    source_book: string;
    sort_order: number;
    is_custom: number;
  }>('SELECT * FROM tasbeeh_presets ORDER BY is_custom ASC, sort_order ASC;');

  return rows.map((r) => ({
    id: r.id,
    textAr: r.text_ar,
    transliteration: r.transliteration,
    translationEn: r.translation_en,
    defaultTarget: r.default_target,
    reference: r.reference,
    sourceBook: r.source_book,
    sortOrder: r.sort_order,
    isCustom: r.is_custom === 1,
  }));
}

export async function addCustomTasbeehPreset(input: {
  textAr: string;
  defaultTarget: number;
}): Promise<TasbeehPresetDTO> {
  const db = await initializeDatabase();
  const id = `custom_${Date.now()}`;
  const cleanText = input.textAr.trim();
  const target = Math.max(1, Math.min(10000, Math.round(input.defaultTarget)));

  await db.runAsync(
    `INSERT INTO tasbeeh_presets (
       id, text_ar, transliteration, translation_en, default_target,
       reference, source_book, sort_order, is_custom
     ) VALUES (?, ?, NULL, NULL, ?, ?, ?, 999, 1);`,
    id,
    cleanText,
    target,
    'ذكر مخصص بواسطة المستخدم',
    'تخصيص المستخدم',
  );

  return {
    id,
    textAr: cleanText,
    transliteration: null,
    translationEn: null,
    defaultTarget: target,
    reference: 'ذكر مخصص بواسطة المستخدم',
    sourceBook: 'تخصيص المستخدم',
    sortOrder: 999,
    isCustom: true,
  };
}

export async function getActiveTasbeehState(): Promise<ActiveTasbeehState> {
  const db = await initializeDatabase();
  const row = await db.getFirstAsync<{
    active_dhikr_id: string;
    current_count: number;
    target_count: number;
    haptics_enabled: number;
    sound_enabled: number;
    updated_at: string;
  }>('SELECT * FROM tasbeeh_active_state WHERE id = 1;');

  if (!row) {
    return {
      activeDhikrId: 'subhanallah',
      currentCount: 0,
      targetCount: 33,
      hapticsEnabled: true,
      soundEnabled: false,
      updatedAt: new Date().toISOString(),
    };
  }

  return {
    activeDhikrId: row.active_dhikr_id,
    currentCount: row.current_count,
    targetCount: row.target_count,
    hapticsEnabled: row.haptics_enabled === 1,
    soundEnabled: row.sound_enabled === 1,
    updatedAt: row.updated_at,
  };
}

export async function saveActiveTasbeehState(
  patch: Partial<Omit<ActiveTasbeehState, 'updatedAt'>>,
): Promise<ActiveTasbeehState> {
  const db = await initializeDatabase();
  const current = await getActiveTasbeehState();
  const next: ActiveTasbeehState = {
    activeDhikrId: patch.activeDhikrId ?? current.activeDhikrId,
    currentCount:
      patch.currentCount !== undefined ? Math.max(0, patch.currentCount) : current.currentCount,
    targetCount:
      patch.targetCount !== undefined
        ? Math.max(1, Math.min(10000, patch.targetCount))
        : current.targetCount,
    hapticsEnabled: patch.hapticsEnabled ?? current.hapticsEnabled,
    soundEnabled: patch.soundEnabled ?? current.soundEnabled,
    updatedAt: new Date().toISOString(),
  };

  await db.runAsync(
    `INSERT INTO tasbeeh_active_state (
       id, active_dhikr_id, current_count, target_count,
       haptics_enabled, sound_enabled, updated_at
     ) VALUES (1, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       active_dhikr_id = excluded.active_dhikr_id,
       current_count = excluded.current_count,
       target_count = excluded.target_count,
       haptics_enabled = excluded.haptics_enabled,
       sound_enabled = excluded.sound_enabled,
       updated_at = excluded.updated_at;`,
    next.activeDhikrId,
    next.currentCount,
    next.targetCount,
    next.hapticsEnabled ? 1 : 0,
    next.soundEnabled ? 1 : 0,
    next.updatedAt,
  );

  return next;
}

export async function recordTasbeehSession(input: {
  dhikrId: string;
  count: number;
  target: number;
}): Promise<TasbeehSessionDTO | null> {
  if (input.count <= 0) return null;
  const db = await initializeDatabase();
  const now = new Date().toISOString();
  const id = `ts_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

  await db.runAsync(
    `INSERT INTO tasbeeh_sessions (id, dhikr_id, count, target, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?);`,
    id,
    input.dhikrId,
    input.count,
    input.target,
    now,
    now,
  );

  return {
    id,
    dhikrId: input.dhikrId,
    count: input.count,
    target: input.target,
    createdAt: now,
    updatedAt: now,
  };
}

export async function getRecentTasbeehSessions(limit = 20): Promise<TasbeehSessionDTO[]> {
  const db = await initializeDatabase();
  const rows = await db.getAllAsync<{
    id: string;
    dhikr_id: string;
    count: number;
    target: number;
    created_at: string;
    updated_at: string;
  }>(
    'SELECT id, dhikr_id, count, target, created_at, updated_at FROM tasbeeh_sessions ORDER BY created_at DESC LIMIT ?;',
    limit,
  );

  return rows.map((r) => ({
    id: r.id,
    dhikrId: r.dhikr_id,
    count: r.count,
    target: r.target,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));
}

export async function getTasbeehDailyStats(
  dateKey: string = getLocalDateKey(),
): Promise<TasbeehDailyStatsDTO> {
  const db = await initializeDatabase();
  const [todaySessionsRow, allSessionsRow, activeState] = await Promise.all([
    db.getFirstAsync<{ total: number | null; sessions_count: number }>(
      `SELECT SUM(count) as total, COUNT(*) as sessions_count
       FROM tasbeeh_sessions
       WHERE created_at LIKE ?;`,
      `${dateKey}%`,
    ),
    db.getFirstAsync<{ total: number | null }>(
      'SELECT SUM(count) as total FROM tasbeeh_sessions;',
    ),
    getActiveTasbeehState(),
  ]);

  const activeIsToday = activeState.updatedAt.slice(0, 10) === dateKey;
  const activeCountToday = activeIsToday ? activeState.currentCount : 0;

  return {
    todayTotal: (todaySessionsRow?.total ?? 0) + activeCountToday,
    allTimeTotal: (allSessionsRow?.total ?? 0) + activeState.currentCount,
    todaySessionsCount: todaySessionsRow?.sessions_count ?? 0,
  };
}
