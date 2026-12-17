import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { AppText, IconButton } from '../../components';
import { useI18n } from '../../i18n/useI18n';
import { useAppStore } from '../../store/useAppStore';
import { useTheme } from '../../theme/ThemeProvider';
import {
  formatGregorianDate,
  formatReliableHijriDate,
  getTimeOfDayPeriod,
} from '../../utils/date';

export function HomeHeader(): React.JSX.Element {
  const router = useRouter();
  const { rowDirection } = useTheme();
  const { t, language } = useI18n();
  const displayName = useAppStore((s) => s.displayName);

  const { greeting, hijriDate, gregorianDate } = useMemo(() => {
    const now = new Date();
    const period = getTimeOfDayPeriod(now);
    const greetingText =
      period === 'morning'
        ? t.greetings.morning
        : period === 'afternoon'
          ? t.greetings.afternoon
          : t.greetings.evening;

    return {
      greeting: greetingText,
      hijriDate: formatReliableHijriDate(now, language),
      gregorianDate: formatGregorianDate(now, language),
    };
  }, [language, t.greetings]);

  const resolvedName = displayName ?? t.common.guestDefaultName;

  return (
    <View style={[styles.container, { flexDirection: rowDirection }]}>
      <View style={styles.greetingBlock}>
        <AppText variant="caption" weight="semibold" tone="accent">
          {hijriDate ? `${hijriDate}  •  ${gregorianDate}` : gregorianDate}
        </AppText>
        <AppText variant="h2" weight="bold" tone="primary" numberOfLines={1}>
          {`${greeting}، ${resolvedName}`}
        </AppText>
      </View>

      <View style={[styles.actions, { flexDirection: rowDirection }]}>
        <IconButton
          icon="notifications-outline"
          accessibilityLabel={t.home.notificationsA11y}
          onPress={() => router.push('/settings/notifications')}
          variant="surface"
        />
        <IconButton
          icon="settings-outline"
          accessibilityLabel={t.home.settingsA11y}
          onPress={() => router.push('/settings')}
          variant="surface"
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  greetingBlock: {
    flex: 1,
    gap: 3,
  },
  actions: {
    gap: 8,
  },
});
