import { initializeDatabase } from './sqlite';

export type NotificationCategoryKey =
  | 'morning_azkar'
  | 'evening_azkar'
  | 'daily_quran'
  | 'daily_dhikr'
  | 'khatmah'
  | 'prayer';

export const NOTIFICATION_CATEGORIES: readonly NotificationCategoryKey[] = [
  'morning_azkar',
  'evening_azkar',
  'daily_quran',
  'daily_dhikr',
  'khatmah',
  'prayer',
] as const;

export interface NotificationPreferenceRecord {
  type: NotificationCategoryKey;
  enabled: boolean;
  scheduledTime: string | null;
}

interface RawNotificationRow {
  notification_type: string;
  enabled: number;
  scheduled_time: string | null;
}

export async function getNotificationPreferences(): Promise<
  Record<NotificationCategoryKey, NotificationPreferenceRecord>
> {
  const db = await initializeDatabase();
  const rows = await db.getAllAsync<RawNotificationRow>(
    'SELECT notification_type, enabled, scheduled_time FROM notification_settings;',
  );

  const byType = new Map(rows.map((row) => [row.notification_type, row]));

  const result = {} as Record<NotificationCategoryKey, NotificationPreferenceRecord>;
  for (const key of NOTIFICATION_CATEGORIES) {
    const existing = byType.get(key);
    result[key] = {
      type: key,
      enabled: existing ? existing.enabled === 1 : false,
      scheduledTime: existing?.scheduled_time ?? null,
    };
  }

  return result;
}

export async function setNotificationPreference(
  type: NotificationCategoryKey,
  enabled: boolean,
  scheduledTime: string | null = null,
): Promise<NotificationPreferenceRecord> {
  const db = await initializeDatabase();
  const now = new Date().toISOString();

  await db.runAsync(
    `INSERT INTO notification_settings (id, notification_type, enabled, scheduled_time, updated_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(notification_type) DO UPDATE SET
       enabled = excluded.enabled,
       scheduled_time = COALESCE(excluded.scheduled_time, notification_settings.scheduled_time),
       updated_at = excluded.updated_at;`,
    `notif_${type}`,
    type,
    enabled ? 1 : 0,
    scheduledTime,
    now,
  );

  return { type, enabled, scheduledTime };
}
