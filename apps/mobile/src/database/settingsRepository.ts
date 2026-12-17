import type { AppLanguage, ThemePreference } from '@wird/shared-types';
import { initializeDatabase } from './sqlite';

export interface LocalSettingsRecord {
  language: AppLanguage;
  theme: ThemePreference;
  fontSize: number;
  quranFontSize: number;
  onboardingCompleted: boolean;
  displayName: string | null;
  dailyGoalPages: number | null;
  dailyGoalAyahs: number | null;
  updatedAt: string;
}

interface RawLocalSettingsRow {
  language: string;
  theme: string;
  font_size: number;
  quran_font_size: number;
  onboarding_completed: number;
  display_name: string | null;
  daily_goal_pages: number | null;
  daily_goal_ayahs: number | null;
  updated_at: string;
}

export async function getLocalSettings(): Promise<LocalSettingsRecord> {
  const db = await initializeDatabase();
  const row = await db.getFirstAsync<RawLocalSettingsRow>(
    `SELECT language, theme, font_size, quran_font_size, onboarding_completed,
            display_name, daily_goal_pages, daily_goal_ayahs, updated_at
     FROM local_settings WHERE id = 1;`,
  );

  if (!row) {
    return {
      language: 'ar',
      theme: 'dark',
      fontSize: 16,
      quranFontSize: 26,
      onboardingCompleted: false,
      displayName: null,
      dailyGoalPages: null,
      dailyGoalAyahs: null,
      updatedAt: new Date().toISOString(),
    };
  }

  return {
    language: row.language === 'en' ? 'en' : 'ar',
    theme: row.theme === 'light' || row.theme === 'system' ? row.theme : 'dark',
    fontSize: row.font_size,
    quranFontSize: row.quran_font_size,
    onboardingCompleted: row.onboarding_completed === 1,
    displayName: row.display_name && row.display_name.trim().length > 0 ? row.display_name : null,
    dailyGoalPages: row.daily_goal_pages ?? null,
    dailyGoalAyahs: row.daily_goal_ayahs ?? null,
    updatedAt: row.updated_at,
  };
}

export async function updateLocalSettings(
  patch: Partial<Omit<LocalSettingsRecord, 'updatedAt'>>,
): Promise<LocalSettingsRecord> {
  const db = await initializeDatabase();
  const current = await getLocalSettings();

  const normalizedDisplayName =
    patch.displayName !== undefined
      ? patch.displayName && patch.displayName.trim().length > 0
        ? patch.displayName.trim()
        : null
      : current.displayName;

  const next: LocalSettingsRecord = {
    language: patch.language ?? current.language,
    theme: patch.theme ?? current.theme,
    fontSize: patch.fontSize ?? current.fontSize,
    quranFontSize: patch.quranFontSize ?? current.quranFontSize,
    onboardingCompleted: patch.onboardingCompleted ?? current.onboardingCompleted,
    displayName: normalizedDisplayName,
    dailyGoalPages:
      patch.dailyGoalPages !== undefined ? patch.dailyGoalPages : current.dailyGoalPages,
    dailyGoalAyahs:
      patch.dailyGoalAyahs !== undefined ? patch.dailyGoalAyahs : current.dailyGoalAyahs,
    updatedAt: new Date().toISOString(),
  };

  await db.runAsync(
    `UPDATE local_settings
     SET language = ?, theme = ?, font_size = ?, quran_font_size = ?,
         onboarding_completed = ?, display_name = ?,
         daily_goal_pages = ?, daily_goal_ayahs = ?, updated_at = ?
     WHERE id = 1;`,
    next.language,
    next.theme,
    next.fontSize,
    next.quranFontSize,
    next.onboardingCompleted ? 1 : 0,
    next.displayName,
    next.dailyGoalPages,
    next.dailyGoalAyahs,
    next.updatedAt,
  );

  return next;
}
