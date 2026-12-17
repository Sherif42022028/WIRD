import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import type { AppLanguage } from '@wird/shared-types';
import type {
  NotificationCategoryKey,
  NotificationPreferenceRecord,
} from '../database/notificationsRepository';
import type { LocalPrayerPreferences } from '../database/prayerPreferencesRepository';
import { calculateDayPrayers, resolveActiveCoordinates } from './prayerEngine';

export const DEFAULT_REMINDER_TIMES: Record<NotificationCategoryKey, string> = {
  morning_azkar: '06:30',
  evening_azkar: '17:30',
  daily_quran: '20:30',
  daily_dhikr: '13:00',
  khatmah: '21:30',
  prayer: '05:00',
};

const PRAYER_SCHEDULE_HORIZON_DAYS = 7;
let runtimeConfigured = false;

function parseHourMinute(hhmm: string): { hour: number; minute: number } {
  const [hStr, mStr] = hhmm.split(':');
  const hour = Math.max(0, Math.min(23, Number(hStr) || 8));
  const minute = Math.max(0, Math.min(59, Number(mStr) || 0));
  return { hour, minute };
}

export async function ensureAndroidNotificationChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;
  try {
    await Notifications.setNotificationChannelAsync('wird-prayers', {
      name: 'مواقيت الصلاة | Prayer Alerts',
      description: 'تنبيهات دخول أوقات الصلوات الخمس في موعدها',
      importance: Notifications.AndroidImportance.MAX,
      sound: 'default',
      enableVibrate: true,
      vibrationPattern: [0, 350, 200, 350],
      lightColor: '#C7A45B',
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
      bypassDnd: false,
    });
    await Notifications.setNotificationChannelAsync('wird-reminders', {
      name: 'الأذكار والوِرد اليومي | Daily Reminders',
      description: 'تذكيرات أذكار الصباح والمساء والقرآن والختمة',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
      enableVibrate: true,
      vibrationPattern: [0, 250, 150, 250],
      lightColor: '#C7A45B',
      lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
    });
  } catch {
    // Graceful no-op in limited runtime environments
  }
}

/**
 * Configures global foreground notification presentation and Android channels
 * so WIRD behaves like a standard native Android application at all times.
 */
export function configureNotificationRuntime(): void {
  if (runtimeConfigured) return;
  runtimeConfigured = true;
  try {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
      }),
    });
  } catch {
    // Graceful no-op in unit test or non-native environments
  }
  void ensureAndroidNotificationChannels();
}

export function getRouteForNotificationCategory(
  category: string | undefined,
): string | null {
  switch (category) {
    case 'prayer':
      return '/prayer/times';
    case 'morning_azkar':
      return '/azkar/morning';
    case 'evening_azkar':
      return '/azkar/evening';
    case 'daily_quran':
      return '/(tabs)/quran';
    case 'daily_dhikr':
      return '/(tabs)/tasbeeh';
    case 'khatmah':
      return '/khatmah/overview';
    case 'test':
      return '/(tabs)';
    default:
      return null;
  }
}

function getReminderCopy(
  key: NotificationCategoryKey,
  language: AppLanguage,
): { title: string; body: string } {
  if (language === 'en') {
    switch (key) {
      case 'morning_azkar':
        return {
          title: 'Morning Adhkar',
          body: 'Begin your morning with verified Prophetic remembrance.',
        };
      case 'evening_azkar':
        return {
          title: 'Evening Adhkar',
          body: 'Take a peaceful moment for your evening Adhkar.',
        };
      case 'daily_quran':
        return {
          title: 'Daily Quran Reading',
          body: 'Keep your daily connection with the Holy Quran.',
        };
      case 'daily_dhikr':
        return {
          title: 'Daily Dhikr',
          body: 'Remember Allah today with Tasbeeh and Istighfar.',
        };
      case 'khatmah':
        return {
          title: 'Khatmah Reminder',
          body: 'Continue today’s pages toward your Khatmah plan.',
        };
      case 'prayer':
      default:
        return { title: 'Prayer Time', body: 'It is time for prayer.' };
    }
  }

  switch (key) {
    case 'morning_azkar':
      return {
        title: 'أذكار الصباح',
        body: 'ابدأ يومك بحصن المسلم وأذكار الصباح الموثّقة.',
      };
    case 'evening_azkar':
      return {
        title: 'أذكار المساء',
        body: 'حان وقت أذكار المساء لسكينة قلبك وختام يومك.',
      };
    case 'daily_quran':
      return {
        title: 'وِرد القرآن اليومي',
        body: 'اجعل للخير وِردًا كل يوم — تلاوة مباركة.',
      };
    case 'daily_dhikr':
      return {
        title: 'الذكر اليومي',
        body: 'ألا بذكر الله تطمئن القلوب — افتح المسبحة الآن.',
      };
    case 'khatmah':
      return {
        title: 'تذكير الختمة',
        body: 'واصل قراءة وِردك اليومي لإتمام ختمتك المباركة.',
      };
    case 'prayer':
    default:
      return { title: 'حان وقت الصلاة', body: 'حيّ على الصلاة — تقبّل الله طاعتك.' };
  }
}

/**
 * Synchronizes all local scheduled notifications with saved user preferences:
 * - Repeating daily reminders (Morning/Evening Adhkar, Quran, Dhikr, Khatmah)
 * - Exact 7-day rolling horizon of upcoming 5 daily prayer alerts (up to 35 alarms)
 */
export async function syncScheduledNotifications(options: {
  preferences: Record<NotificationCategoryKey, NotificationPreferenceRecord>;
  prayerPreferences: LocalPrayerPreferences | null;
  language: AppLanguage;
}): Promise<{ scheduledCount: number; permissionGranted: boolean }> {
  try {
    const perms = await Notifications.getPermissionsAsync();
    if (perms.status !== 'granted') {
      return { scheduledCount: 0, permissionGranted: false };
    }

    await ensureAndroidNotificationChannels();
    await Notifications.cancelAllScheduledNotificationsAsync();

    let scheduledCount = 0;
    const dailyKeys: readonly NotificationCategoryKey[] = [
      'morning_azkar',
      'evening_azkar',
      'daily_quran',
      'daily_dhikr',
      'khatmah',
    ];

    for (const key of dailyKeys) {
      const pref = options.preferences[key];
      if (!pref?.enabled) continue;
      const { hour, minute } = parseHourMinute(
        pref.scheduledTime ?? DEFAULT_REMINDER_TIMES[key],
      );
      const copy = getReminderCopy(key, options.language);

      await Notifications.scheduleNotificationAsync({
        content: {
          title: copy.title,
          body: copy.body,
          sound: 'default',
          priority: Notifications.AndroidNotificationPriority.HIGH,
          data: {
            category: key,
            route: getRouteForNotificationCategory(key),
          },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour,
          minute,
          channelId: 'wird-reminders',
        },
      });
      scheduledCount += 1;
    }

    // Schedule upcoming 7 full days of the 5 daily prayer alerts
    if (options.preferences.prayer?.enabled) {
      const coords = resolveActiveCoordinates(options.prayerPreferences);
      if (coords && options.prayerPreferences) {
        const now = new Date();
        const nowMs = now.getTime();

        for (let dayOffset = 0; dayOffset < PRAYER_SCHEDULE_HORIZON_DAYS; dayOffset += 1) {
          const targetDate = new Date(
            now.getFullYear(),
            now.getMonth(),
            now.getDate() + dayOffset,
            12,
            0,
            0,
          );
          const dayPrayers = calculateDayPrayers(
            targetDate,
            coords,
            options.prayerPreferences.calculationMethod,
            options.prayerPreferences.madhab,
            options.prayerPreferences.manualAdjustments,
          );

          const prayers: readonly { key: string; ar: string; en: string; time: Date }[] = [
            { key: 'fajr', ar: 'الفجر', en: 'Fajr', time: dayPrayers.fajr },
            { key: 'dhuhr', ar: 'الظهر', en: 'Dhuhr', time: dayPrayers.dhuhr },
            { key: 'asr', ar: 'العصر', en: 'Asr', time: dayPrayers.asr },
            { key: 'maghrib', ar: 'المغرب', en: 'Maghrib', time: dayPrayers.maghrib },
            { key: 'isha', ar: 'العشاء', en: 'Isha', time: dayPrayers.isha },
          ];

          for (const p of prayers) {
            if (p.time.getTime() <= nowMs + 5000) continue;
            await Notifications.scheduleNotificationAsync({
              content: {
                title:
                  options.language === 'ar'
                    ? `حان الآن موعد صلاة ${p.ar}`
                    : `Time for ${p.en} Prayer`,
                body:
                  options.language === 'ar'
                    ? 'حيّ على الصلاة — تقبّل الله صلاتك وطاعتك.'
                    : 'May Allah accept your prayer.',
                sound: 'default',
                priority: Notifications.AndroidNotificationPriority.MAX,
                data: {
                  category: 'prayer',
                  prayer: p.key,
                  route: '/prayer/times',
                },
              },
              trigger: {
                type: Notifications.SchedulableTriggerInputTypes.DATE,
                date: p.time,
                channelId: 'wird-prayers',
              },
            });
            scheduledCount += 1;
          }
        }
      }
    }

    return { scheduledCount, permissionGranted: true };
  } catch {
    return { scheduledCount: 0, permissionGranted: false };
  }
}

/**
 * Schedules a real local test notification firing in 3 seconds so the user can
 * confirm Android notification sound, banner, and tap navigation immediately.
 */
export async function sendTestNotification(
  language: AppLanguage,
): Promise<{ sent: boolean; permissionGranted: boolean }> {
  try {
    let perms = await Notifications.getPermissionsAsync();
    if (perms.status !== 'granted') {
      perms = await Notifications.requestPermissionsAsync();
    }
    if (perms.status !== 'granted') {
      return { sent: false, permissionGranted: false };
    }

    await ensureAndroidNotificationChannels();
    await Notifications.scheduleNotificationAsync({
      content: {
        title: language === 'ar' ? 'وِرد | الإشعارات تعمل بنجاح' : 'WIRD | Notifications Active',
        body:
          language === 'ar'
            ? 'ستصلك تنبيهات الصلاة والأذكار في أوقاتها تلقائياً بإذن الله.'
            : 'Prayer alerts and daily reminders will arrive automatically on time.',
        sound: 'default',
        priority: Notifications.AndroidNotificationPriority.MAX,
        data: { category: 'test', route: '/(tabs)' },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: 3,
        repeats: false,
        channelId: 'wird-prayers',
      },
    });
    return { sent: true, permissionGranted: true };
  } catch {
    return { sent: false, permissionGranted: false };
  }
}
