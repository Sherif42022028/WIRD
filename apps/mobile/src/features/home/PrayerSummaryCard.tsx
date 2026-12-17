import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import type { PrayerName } from '@wird/shared-types';
import { AppButton, AppCard, AppText, SectionHeader } from '../../components';
import { useI18n } from '../../i18n/useI18n';
import {
  calculateDayPrayers,
  formatPrayerClock,
  getNextPrayer,
  resolveActiveCoordinates,
} from '../../services/prayerEngine';
import { useAppStore } from '../../store/useAppStore';
import { useTheme } from '../../theme/ThemeProvider';

export function PrayerSummaryCard(): React.JSX.Element {
  const router = useRouter();
  const { theme, rowDirection } = useTheme();
  const { t, language, interpolate } = useI18n();
  const prayerPreferences = useAppStore((s) => s.prayerPreferences);

  const [now, setNow] = useState<Date>(() => new Date());

  const coords = useMemo(
    () => resolveActiveCoordinates(prayerPreferences),
    [prayerPreferences],
  );

  useEffect(() => {
    if (!coords) return;
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, [coords]);

  const method = prayerPreferences?.calculationMethod ?? 'EGYPTIAN';
  const madhab = prayerPreferences?.madhab ?? 'shafi';
  const adjustments = prayerPreferences?.manualAdjustments;

  const todayPrayers = useMemo(() => {
    if (!coords) return null;
    return calculateDayPrayers(now, coords, method, madhab, adjustments);
  }, [coords, method, madhab, adjustments, now.getDate(), now.getMonth(), now.getFullYear()]);

  const nextPrayer = useMemo(() => {
    if (!coords) return null;
    return getNextPrayer(now, coords, method, madhab, adjustments);
  }, [coords, method, madhab, adjustments, now]);

  const prayerNameMap: Record<PrayerName, string> = {
    fajr: t.prayer.fajr,
    sunrise: t.prayer.sunrise,
    dhuhr: t.prayer.dhuhr,
    asr: t.prayer.asr,
    maghrib: t.prayer.maghrib,
    isha: t.prayer.isha,
  };

  if (!coords || !todayPrayers || !nextPrayer) {
    const madhabLabel =
      madhab === 'hanafi' ? t.settings.madhabHanafi : t.settings.madhabShafi;
    return (
      <View style={styles.section}>
        <SectionHeader
          title={t.home.prayerSectionTitle}
          actionLabel={t.home.prayerSectionAction}
          onActionPress={() => router.push('/prayer/settings')}
        />
        <AppCard variant="elevated">
          <View style={[styles.headerRow, { flexDirection: rowDirection }]}>
            <View
              style={[
                styles.iconBox,
                {
                  backgroundColor: theme.colors.accentSubtle,
                  borderColor: theme.colors.goldBorder,
                },
              ]}
            >
              <Ionicons name="time-outline" size={22} color={theme.colors.accent} />
            </View>
            <View style={styles.textBlock}>
              <AppText variant="h4" weight="semibold" tone="primary">
                {t.home.prayerSetupTitle}
              </AppText>
              <AppText variant="caption" tone="muted">
                {interpolate(t.home.prayerConfiguredMethod, { method, madhab: madhabLabel })}
              </AppText>
            </View>
          </View>

          <AppText variant="body" tone="secondary">
            {t.home.prayerSetupBody}
          </AppText>

          <AppButton
            label={t.home.prayerSetupCta}
            onPress={() => router.push('/prayer/settings')}
            variant="outline"
            size="sm"
            icon="location-outline"
          />
        </AppCard>
      </View>
    );
  }

  const fivePrayers: readonly { key: PrayerName; time: Date }[] = [
    { key: 'fajr', time: todayPrayers.fajr },
    { key: 'dhuhr', time: todayPrayers.dhuhr },
    { key: 'asr', time: todayPrayers.asr },
    { key: 'maghrib', time: todayPrayers.maghrib },
    { key: 'isha', time: todayPrayers.isha },
  ];

  return (
    <View style={styles.section}>
      <SectionHeader
        title={t.home.prayerSectionTitle}
        actionLabel={t.prayer.timesTitle}
        onActionPress={() => router.push('/prayer/times')}
      />
      <AppCard
        variant="hero"
        accentBorder
        padding={16}
        onPress={() => router.push('/prayer/times')}
      >
        <View style={[styles.headerRow, { flexDirection: rowDirection }]}>
          <View style={styles.textBlock}>
            <AppText variant="caption" weight="semibold" tone="heroAccent">
              {`${t.prayer.nextPrayerLabel}${coords.cityLabel ? ` • ${coords.cityLabel}` : ''}`}
            </AppText>
            <AppText variant="h2" weight="bold" tone="heroPrimary">
              {prayerNameMap[nextPrayer.name]}
            </AppText>
          </View>
          <View style={styles.countdownBox}>
            <AppText variant="h3" weight="bold" tone="heroAccent" align="center">
              {nextPrayer.formattedCountdown}
            </AppText>
            <AppText variant="caption" tone="heroSecondary" align="center">
              {formatPrayerClock(nextPrayer.time, language)}
            </AppText>
          </View>
        </View>

        {/* Compact 5 Daily Prayers Strip */}
        <View style={[styles.stripRow, { flexDirection: rowDirection }]}>
          {fivePrayers.map((p) => {
            const isNext = nextPrayer.name === p.key && !nextPrayer.isTomorrow;
            return (
              <View
                key={p.key}
                style={[
                  styles.stripCell,
                  {
                    backgroundColor: isNext
                      ? 'rgba(199, 164, 91, 0.22)'
                      : 'rgba(255, 255, 255, 0.06)',
                    borderColor: isNext ? 'rgba(216, 190, 131, 0.6)' : 'transparent',
                  },
                ]}
              >
                <AppText
                  variant="caption"
                  weight={isNext ? 'bold' : 'regular'}
                  tone={isNext ? 'heroAccent' : 'heroSecondary'}
                  align="center"
                  numberOfLines={1}
                >
                  {prayerNameMap[p.key]}
                </AppText>
                <AppText
                  variant="caption"
                  weight="bold"
                  tone={isNext ? 'heroPrimary' : 'heroSecondary'}
                  align="center"
                  numberOfLines={1}
                >
                  {`${String(p.time.getHours()).padStart(2, '0')}:${String(p.time.getMinutes()).padStart(2, '0')}`}
                </AppText>
              </View>
            );
          })}
        </View>
      </AppCard>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  headerRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBlock: {
    flex: 1,
    gap: 2,
  },
  countdownBox: {
    alignItems: 'center',
  },
  stripRow: {
    gap: 6,
    paddingTop: 4,
  },
  stripCell: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 7,
    paddingHorizontal: 3,
    gap: 2,
  },
});
