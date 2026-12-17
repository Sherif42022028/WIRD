import type { KhatmahPlanDTO, KhatmahStatus } from '@wird/shared-types';
import { computeKhatmahMetrics, TOTAL_MUSHAF_PAGES } from './khatmahMath';
import { initializeDatabase } from './sqlite';

export { computeKhatmahMetrics, TOTAL_MUSHAF_PAGES } from './khatmahMath';

interface RawKhatmahRow {
  id: string;
  title: string | null;
  start_date: string;
  target_date: string;
  status: string;
  current_page: number | null;
  daily_target_pages: number | null;
  reminder_enabled: number | null;
  reminder_time: string | null;
  created_at: string;
  updated_at: string | null;
  completed_pages: number | null;
  progress_updated_at: string | null;
}

function mapRow(row: RawKhatmahRow): KhatmahPlanDTO {
  const status: KhatmahStatus =
    row.status === 'PAUSED' || row.status === 'COMPLETED' || row.status === 'ARCHIVED'
      ? row.status
      : 'ACTIVE';
  const metrics = computeKhatmahMetrics({
    completedPages: row.completed_pages ?? 0,
    targetDate: row.target_date,
  });

  return {
    id: row.id,
    title: row.title && row.title.trim().length > 0 ? row.title : 'ختمة القرآن الكريم',
    startDate: row.start_date,
    targetDate: row.target_date,
    status,
    completedPages: metrics.completedPages,
    totalPages: TOTAL_MUSHAF_PAGES,
    remainingPages: metrics.remainingPages,
    daysRemaining: metrics.daysRemaining,
    dailyTargetPages: metrics.dailyTargetPages,
    completedJuz: metrics.completedJuz,
    currentPage: metrics.currentPage,
    reminderEnabled: (row.reminder_enabled ?? 0) === 1,
    reminderTime: row.reminder_time ?? null,
    createdAt: row.created_at,
    updatedAt: row.progress_updated_at ?? row.updated_at ?? row.created_at,
  };
}

export async function listKhatmahPlans(): Promise<KhatmahPlanDTO[]> {
  const db = await initializeDatabase();
  const rows = await db.getAllAsync<RawKhatmahRow>(
    `SELECT p.*, pr.completed_pages, pr.updated_at AS progress_updated_at
     FROM khatmah_plans p
     LEFT JOIN khatmah_progress pr ON pr.plan_id = p.id
     ORDER BY
       CASE WHEN p.status = 'ACTIVE' THEN 0 WHEN p.status = 'PAUSED' THEN 1 ELSE 2 END ASC,
       p.created_at DESC;`,
  );
  return rows.map(mapRow);
}

export async function getActiveKhatmahPlan(): Promise<KhatmahPlanDTO | null> {
  const all = await listKhatmahPlans();
  return all.find((p) => p.status === 'ACTIVE') ?? all.find((p) => p.status === 'PAUSED') ?? null;
}

export async function createKhatmahPlan(input: {
  title: string;
  targetDays: number;
  reminderEnabled?: boolean;
  reminderTime?: string | null;
}): Promise<KhatmahPlanDTO> {
  const db = await initializeDatabase();
  const now = new Date();
  const nowIso = now.toISOString();
  const safeDays = Math.max(3, Math.min(365, Math.floor(input.targetDays)));
  const target = new Date(now.getFullYear(), now.getMonth(), now.getDate() + safeDays);
  const startDate = nowIso.slice(0, 10);
  const targetDate = target.toISOString().slice(0, 10);
  const dailyTargetPages = Math.max(1, Math.ceil(TOTAL_MUSHAF_PAGES / safeDays));

  const id = `khatmah_${Date.now()}`;
  const progId = `kprog_${Date.now()}`;

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO khatmah_plans (
         id, title, start_date, target_date, status, current_page,
         daily_target_pages, reminder_enabled, reminder_time, created_at, updated_at
       ) VALUES (?, ?, ?, ?, 'ACTIVE', 1, ?, ?, ?, ?, ?);`,
      id,
      input.title.trim() || 'ختمة القرآن الكريم',
      startDate,
      targetDate,
      dailyTargetPages,
      input.reminderEnabled ? 1 : 0,
      input.reminderTime ?? null,
      nowIso,
      nowIso,
    );

    await db.runAsync(
      `INSERT INTO khatmah_progress (id, plan_id, completed_pages, updated_at)
       VALUES (?, ?, 0, ?);`,
      progId,
      id,
      nowIso,
    );
  });

  const all = await listKhatmahPlans();
  return all.find((p) => p.id === id)!;
}

export async function setKhatmahCompletedPages(
  planId: string,
  completedPages: number,
): Promise<KhatmahPlanDTO | null> {
  const db = await initializeDatabase();
  const clamped = Math.max(0, Math.min(TOTAL_MUSHAF_PAGES, Math.floor(completedPages)));
  const nowIso = new Date().toISOString();
  const isCompleted = clamped >= TOTAL_MUSHAF_PAGES;

  await db.withTransactionAsync(async () => {
    const existing = await db.getFirstAsync<{ id: string }>(
      'SELECT id FROM khatmah_progress WHERE plan_id = ?;',
      planId,
    );

    if (existing) {
      await db.runAsync(
        'UPDATE khatmah_progress SET completed_pages = ?, updated_at = ? WHERE plan_id = ?;',
        clamped,
        nowIso,
        planId,
      );
    } else {
      await db.runAsync(
        'INSERT INTO khatmah_progress (id, plan_id, completed_pages, updated_at) VALUES (?, ?, ?, ?);',
        `kprog_${Date.now()}`,
        planId,
        clamped,
        nowIso,
      );
    }

    await db.runAsync(
      `UPDATE khatmah_plans
       SET current_page = ?,
           status = CASE WHEN ? = 1 THEN 'COMPLETED' ELSE CASE WHEN status = 'COMPLETED' THEN 'ACTIVE' ELSE status END END,
           completed_at = CASE WHEN ? = 1 THEN ? ELSE NULL END,
           updated_at = ?
       WHERE id = ?;`,
      Math.min(TOTAL_MUSHAF_PAGES, clamped + 1),
      isCompleted ? 1 : 0,
      isCompleted ? 1 : 0,
      nowIso,
      nowIso,
      planId,
    );
  });

  const all = await listKhatmahPlans();
  return all.find((p) => p.id === planId) ?? null;
}

export async function setKhatmahStatus(
  planId: string,
  status: KhatmahStatus,
): Promise<void> {
  const db = await initializeDatabase();
  await db.runAsync(
    'UPDATE khatmah_plans SET status = ?, updated_at = ? WHERE id = ?;',
    status,
    new Date().toISOString(),
    planId,
  );
}

export async function deleteKhatmahPlan(planId: string): Promise<void> {
  const db = await initializeDatabase();
  await db.runAsync('DELETE FROM khatmah_plans WHERE id = ?;', planId);
}
