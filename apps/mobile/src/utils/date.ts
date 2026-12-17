import type { AppLanguage } from '@wird/shared-types';

/**
 * Formats the current Hijri date using the runtime's standard ICU Umm al-Qura calendar.
 * Returns null gracefully if the JS engine does not support the Islamic calendar,
 * ensuring we never display a hardcoded or fabricated Hijri date.
 */
export function formatReliableHijriDate(
  date: Date = new Date(),
  language: AppLanguage = 'ar',
): string | null {
  try {
    const locale =
      language === 'ar'
        ? 'ar-SA-u-ca-islamic-umalqura'
        : 'en-US-u-ca-islamic-umalqura';

    const formatter = new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });

    const resolved = formatter.resolvedOptions().calendar;
    if (!resolved || !resolved.toLowerCase().includes('islamic')) {
      return null;
    }

    const formatted = formatter.format(date);
    return formatted && formatted.trim().length > 0 ? formatted : null;
  } catch {
    return null;
  }
}

export function formatGregorianDate(
  date: Date = new Date(),
  language: AppLanguage = 'ar',
): string {
  try {
    const locale = language === 'ar' ? 'ar-EG' : 'en-US';
    return new Intl.DateTimeFormat(locale, {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export type TimeOfDayPeriod = 'morning' | 'afternoon' | 'evening';

export function getTimeOfDayPeriod(date: Date = new Date()): TimeOfDayPeriod {
  const hour = date.getHours();
  if (hour >= 4 && hour < 12) {
    return 'morning';
  }
  if (hour >= 12 && hour < 17) {
    return 'afternoon';
  }
  return 'evening';
}
