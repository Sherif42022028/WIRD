import React, { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Switch, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  AppButton,
  AppCard,
  AppHeader,
  AppText,
  ScreenContainer,
  SectionHeader,
} from '../../src/components';
import type { NotificationCategoryKey } from '../../src/database/notificationsRepository';
import { useI18n } from '../../src/i18n/useI18n';
import {
  DEFAULT_REMINDER_TIMES,
  sendTestNotification,
  syncScheduledNotifications,
} from '../../src/services/notificationScheduler';
import { formatHHMM12Hour } from '../../src/services/prayerEngine';
import {
  getNotificationPermissionStatus,
  requestNotificationPermission,
  type PermissionState,
} from '../../src/services/permissions';
import { useAppStore } from '../../src/store/useAppStore';
import { useTheme } from '../../src/theme/ThemeProvider';

const TIME_PRESETS: Record<NotificationCategoryKey, readonly string[]> = {
  morning_azkar: ['05:30', '06:30', '07:30'],
  evening_azkar: ['16:30', '17:30', '18:30'],
  daily_quran: ['08:00', '20:30', '22:00'],
  daily_dhikr: ['12:30', '15:00', '19:00'],
  khatmah: ['09:00', '21:00', '22:30'],
  prayer: [],
};

export default function SettingsNotificationsScreen(): React.JSX.Element {
  const { theme, rowDirection } = useTheme();
  const { t, language, interpolate } = useI18n();

  const notificationPreferences = useAppStore((s) => s.notificationPreferences);
  const prayerPreferences = useAppStore((s) => s.prayerPreferences);
  const toggleNotificationCategory = useAppStore((s) => s.toggleNotificationCategory);
  const [permStatus, setPermStatus] = useState<PermissionState>('undetermined');
  const [scheduledCount, setScheduledCount] = useState<number>(0);
  const [testSentMessage, setTestSentMessage] = useState<string | null>(null);

  useEffect(() => {
    void getNotificationPermissionStatus().then(setPermStatus);
  }, []);

  useEffect(() => {
    if (!notificationPreferences) return;
    void syncScheduledNotifications({
      preferences: notificationPreferences,
      prayerPreferences,
      language,
    }).then((res) => setScheduledCount(res.scheduledCount));
  }, [notificationPreferences, prayerPreferences, language, permStatus]);

  const handleRequestPermission = async (): Promise<void> => {
    const status = await requestNotificationPermission();
    setPermStatus(status);
  };

  const handleToggleCategory = async (
    key: NotificationCategoryKey,
    enabled: boolean,
    timeStr: string,
  ): Promise<void> => {
    if (enabled && permStatus !== 'granted') {
      const grantedStatus = await requestNotificationPermission();
      setPermStatus(grantedStatus);
    }
    await toggleNotificationCategory(key, enabled, timeStr);
  };

  const handleSendTest = async (): Promise<void> => {
    setTestSentMessage(null);
    const res = await sendTestNotification(language);
    if (res.permissionGranted) {
      setPermStatus('granted');
      setTestSentMessage(t.settings.notifTestSentHint);
    } else {
      setPermStatus('denied');
    }
  };

  const categories: readonly {
    key: NotificationCategoryKey;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
  }[] = [
    { key: 'morning_azkar', label: t.settings.notifMorningAzkar, icon: 'sunny-outline' },
    { key: 'evening_azkar', label: t.settings.notifEveningAzkar, icon: 'moon-outline' },
    { key: 'daily_quran', label: t.settings.notifDailyQuran, icon: 'book-outline' },
    { key: 'daily_dhikr', label: t.settings.notifDailyDhikr, icon: 'sparkles-outline' },
    { key: 'khatmah', label: t.settings.notifKhatmah, icon: 'calendar-outline' },
    { key: 'prayer', label: t.settings.notifPrayer, icon: 'time-outline' },
  ];

  const statusLabel =
    permStatus === 'granted'
      ? t.common.granted
      : permStatus === 'denied'
        ? t.common.denied
        : t.common.undetermined;

  return (
    <ScreenContainer>
      <AppHeader
        title={t.settings.notificationsTitle}
        subtitle={t.settings.notificationsSubtitle}
        showBack
      />

      <AppCard variant="elevated" accentBorder={permStatus !== 'granted'}>
        <View style={[styles.permRow, { flexDirection: rowDirection }]}>
          <Ionicons name="notifications-outline" size={22} color={theme.colors.accent} />
          <AppText variant="h4" weight="semibold" style={styles.flex1}>
            {t.settings.notifPermissionCardTitle}
          </AppText>
          <AppText
            variant="label"
            weight="bold"
            tone={permStatus === 'granted' ? 'success' : 'warning'}
          >
            {statusLabel}
          </AppText>
        </View>
        {permStatus === 'granted' ? (
          <View style={styles.grantedActions}>
            <AppText variant="caption" tone="accent">
              {interpolate(t.prayer.scheduledCountHint, { count: scheduledCount })}
            </AppText>
            <AppButton
              label={t.settings.notifSendTestCta}
              onPress={() => void handleSendTest()}
              variant="outline"
              size="sm"
            />
            {testSentMessage ? (
              <AppText variant="caption" tone="success">
                {testSentMessage}
              </AppText>
            ) : null}
          </View>
        ) : (
          <View style={styles.grantedActions}>
            <AppButton
              label={t.settings.notifRequestCta}
              onPress={() => void handleRequestPermission()}
              variant="primary"
              size="sm"
            />
            {permStatus === 'denied' ? (
              <AppButton
                label={t.settings.openSystemSettings}
                onPress={() => void Linking.openSettings()}
                variant="outline"
                size="sm"
              />
            ) : null}
          </View>
        )}
      </AppCard>

      <View style={styles.section}>
        <SectionHeader title={t.settings.notifCategoriesTitle} />
        <AppCard variant="elevated" padding={14}>
          {categories.map((item, idx) => {
            const pref = notificationPreferences?.[item.key];
            const enabled = pref?.enabled ?? false;
            const currentTime = pref?.scheduledTime ?? DEFAULT_REMINDER_TIMES[item.key];
            const presets = TIME_PRESETS[item.key];

            return (
              <View
                key={item.key}
                style={[
                  styles.itemBlock,
                  {
                    borderBottomColor: theme.colors.borderSubtle,
                    borderBottomWidth:
                      idx < categories.length - 1 ? StyleSheet.hairlineWidth : 0,
                  },
                ]}
              >
                <View style={[styles.switchRow, { flexDirection: rowDirection }]}>
                  <Ionicons name={item.icon} size={18} color={theme.colors.accent} />
                  <View style={styles.flex1}>
                    <AppText variant="body" weight="medium">
                      {item.label}
                    </AppText>
                    {presets.length > 0 && enabled ? (
                      <AppText variant="caption" tone="accent">
                        {`${t.prayer.reminderTimeLabel}: ${formatHHMM12Hour(
                          currentTime,
                          language,
                        )}`}
                      </AppText>
                    ) : null}
                  </View>
                  <Switch
                    value={enabled}
                    onValueChange={(val) =>
                      void handleToggleCategory(item.key, val, currentTime)
                    }
                    trackColor={{
                      false: theme.colors.border,
                      true: theme.colors.accent,
                    }}
                    thumbColor={theme.colors.surface}
                  />
                </View>

                {enabled && presets.length > 0 ? (
                  <View style={[styles.timeChipsRow, { flexDirection: rowDirection }]}>
                    {presets.map((timeStr) => {
                      const active = currentTime === timeStr;
                      return (
                        <Pressable
                          key={timeStr}
                          onPress={() =>
                            void toggleNotificationCategory(item.key, true, timeStr)
                          }
                          style={[
                            styles.timeChip,
                            {
                              backgroundColor: active
                                ? theme.colors.accentSubtle
                                : theme.colors.backgroundElevated,
                              borderColor: active
                                ? theme.colors.accent
                                : theme.colors.borderSubtle,
                            },
                          ]}
                        >
                          <AppText
                            variant="caption"
                            weight={active ? 'bold' : 'regular'}
                            tone={active ? 'accent' : 'secondary'}
                          >
                            {formatHHMM12Hour(timeStr, language)}
                          </AppText>
                        </Pressable>
                      );
                    })}
                  </View>
                ) : null}
              </View>
            );
          })}
        </AppCard>
        <AppText variant="caption" tone="muted">
          {t.settings.notifSavedHint}
        </AppText>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  permRow: {
    alignItems: 'center',
    gap: 10,
  },
  section: {
    gap: 10,
  },
  itemBlock: {
    paddingVertical: 10,
    gap: 8,
  },
  switchRow: {
    alignItems: 'center',
    gap: 12,
    minHeight: 44,
  },
  timeChipsRow: {
    gap: 8,
    paddingHorizontal: 30,
  },
  timeChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  flex1: {
    flex: 1,
  },
  grantedActions: {
    gap: 8,
  },
});
