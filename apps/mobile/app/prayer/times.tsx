import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import type { PrayerName } from '@wird/shared-types';
import {
  AppButton,
  AppCard,
  AppHeader,
  AppText,
  EmptyState,
  IconButton,
  ScreenContainer,
} from '../../src/components';
import { useI18n } from '../../src/i18n/useI18n';
import {
  MAJOR_CITIES,
  calculateDayPrayers,
  calculateMonthlyTimetable,
  formatPrayerClock,
  getNextPrayer,
  resolveActiveCoordinates,
  type CalculatedDayPrayers,
} from '../../src/services/prayerEngine';
import { useAppStore } from '../../src/store/useAppStore';
import { useTheme } from '../../src/theme/ThemeProvider';

type PrayerTab = 'today' | 'monthly';

export default function PrayerTimesScreen(): React.JSX.Element {
  const router = useRouter();
  const { theme, isRtl, rowDirection } = useTheme();
  const { t, language } = useI18n();

  const prayerPreferences = useAppStore((s) => s.prayerPreferences);
  const savePrayerPreferences = useAppStore((s) => s.savePrayerPreferences);

  const [activeTab, setActiveTab] = useState<PrayerTab>('today');
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const coords = useMemo(
    () => resolveActiveCoordinates(prayerPreferences),
    [prayerPreferences],
  );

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

  const monthlyTable = useMemo(() => {
    if (!coords || activeTab !== 'monthly') return [];
    return calculateMonthlyTimetable(
      now.getFullYear(),
      now.getMonth(),
      coords,
      method,
      madhab,
      adjustments,
    );
  }, [coords, activeTab, method, madhab, adjustments, now.getMonth(), now.getFullYear()]);

  const prayerLabels: Record<PrayerName, { label: string; icon: keyof typeof Ionicons.glyphMap }> =
    {
      fajr: { label: t.prayer.fajr, icon: 'moon-outline' },
      sunrise: { label: t.prayer.sunrise, icon: 'sunny-outline' },
      dhuhr: { label: t.prayer.dhuhr, icon: 'sunny' },
      asr: { label: t.prayer.asr, icon: 'partly-sunny-outline' },
      maghrib: { label: t.prayer.maghrib, icon: 'cloudy-night-outline' },
      isha: { label: t.prayer.isha, icon: 'moon' },
    };

  const todayList: readonly { key: PrayerName; time: Date }[] = todayPrayers
    ? [
        { key: 'fajr', time: todayPrayers.fajr },
        { key: 'sunrise', time: todayPrayers.sunrise },
        { key: 'dhuhr', time: todayPrayers.dhuhr },
        { key: 'asr', time: todayPrayers.asr },
        { key: 'maghrib', time: todayPrayers.maghrib },
        { key: 'isha', time: todayPrayers.isha },
      ]
    : [];

  const renderMonthRow = ({ item }: { item: CalculatedDayPrayers }) => {
    const isToday = item.dateKey === todayPrayers?.dateKey;
    const dayNum = item.date.getDate();
    return (
      <View
        style={[
          styles.monthRow,
          {
            flexDirection: rowDirection,
            backgroundColor: isToday ? theme.colors.accentSubtle : theme.colors.surface,
            borderColor: isToday ? theme.colors.goldBorder : theme.colors.borderSubtle,
            borderRadius: theme.radii.md,
          },
        ]}
      >
        <View style={styles.monthDayBadge}>
          <AppText
            variant="caption"
            weight="bold"
            tone={isToday ? 'accent' : 'primary'}
            align="center"
          >
            {String(dayNum)}
          </AppText>
        </View>
        {([item.fajr, item.dhuhr, item.asr, item.maghrib, item.isha] as const).map(
          (dt, idx) => (
            <AppText
              key={idx}
              variant="caption"
              weight={isToday ? 'bold' : 'regular'}
              tone={isToday ? 'accent' : 'secondary'}
              align="center"
              style={styles.monthCell}
            >
              {`${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`}
            </AppText>
          ),
        )}
      </View>
    );
  };

  return (
    <ScreenContainer scrollable={activeTab === 'today'}>
      <AppHeader
        title={t.prayer.timesTitle}
        subtitle={
          coords?.cityLabel
            ? `${coords.cityLabel} • ${method}`
            : t.prayer.timesSubtitle
        }
        showBack
        rightSlot={
          <View style={[styles.headerActions, { flexDirection: rowDirection }]}>
            <IconButton
              icon="compass-outline"
              accessibilityLabel={t.prayer.qiblaTitle}
              onPress={() => router.push('/prayer/qibla')}
              variant="surface"
            />
            <IconButton
              icon="options-outline"
              accessibilityLabel={t.prayer.settingsTitle}
              onPress={() => router.push('/prayer/settings')}
              variant="surface"
            />
          </View>
        }
      />

      {!coords || !todayPrayers || !nextPrayer ? (
        <AppCard variant="elevated" accentBorder>
          <EmptyState
            icon="location-outline"
            title={t.prayer.setupLocationTitle}
            description={t.prayer.setupLocationBody}
            actionLabel={t.prayer.settingsTitle}
            onActionPress={() => router.push('/prayer/settings')}
          />
          <View style={styles.quickCities}>
            {MAJOR_CITIES.slice(0, 6).map((city) => (
              <AppButton
                key={city.id}
                label={isRtl ? `${city.nameAr} (${city.countryAr})` : `${city.nameEn} (${city.countryEn})`}
                variant="outline"
                size="sm"
                onPress={() =>
                  void savePrayerPreferences({
                    cityName: isRtl ? city.nameAr : city.nameEn,
                    latitude: city.latitude,
                    longitude: city.longitude,
                    calculationMethod: city.defaultMethod,
                  })
                }
              />
            ))}
          </View>
        </AppCard>
      ) : (
        <>
          {/* Next Prayer Countdown Hero Card */}
          <AppCard variant="hero" accentBorder padding={18}>
            <View style={[styles.heroTop, { flexDirection: rowDirection }]}>
              <AppText variant="caption" weight="semibold" tone="heroAccent">
                {nextPrayer.isTomorrow
                  ? `${t.prayer.nextPrayerLabel} • ${t.prayer.tomorrowHint}`
                  : t.prayer.nextPrayerLabel}
              </AppText>
              <AppText variant="caption" tone="heroSecondary">
                {coords.cityLabel ?? `${coords.latitude.toFixed(2)}, ${coords.longitude.toFixed(2)}`}
              </AppText>
            </View>

            <View style={styles.heroCenter}>
              <AppText variant="h1" weight="bold" tone="heroPrimary" align="center">
                {prayerLabels[nextPrayer.name].label}
              </AppText>
              <AppText variant="h2" weight="bold" tone="heroAccent" align="center">
                {nextPrayer.formattedCountdown}
              </AppText>
              <AppText variant="caption" tone="heroSecondary" align="center">
                {`${t.prayer.remainingPrefix} • ${formatPrayerClock(nextPrayer.time, language)}`}
              </AppText>
            </View>
          </AppCard>

          {/* Today / Monthly Segmented Switch */}
          <View
            style={[
              styles.segmented,
              {
                flexDirection: rowDirection,
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                borderRadius: theme.radii.md,
              },
            ]}
          >
            {(['today', 'monthly'] as const).map((tab) => {
              const active = activeTab === tab;
              return (
                <Pressable
                  key={tab}
                  onPress={() => setActiveTab(tab)}
                  style={[
                    styles.segItem,
                    {
                      backgroundColor: active ? theme.colors.accentSubtle : 'transparent',
                      borderColor: active ? theme.colors.goldBorder : 'transparent',
                      borderRadius: theme.radii.sm,
                    },
                  ]}
                >
                  <AppText
                    variant="label"
                    weight={active ? 'bold' : 'medium'}
                    tone={active ? 'accent' : 'secondary'}
                    align="center"
                  >
                    {tab === 'today' ? t.prayer.tabToday : t.prayer.tabMonthly}
                  </AppText>
                </Pressable>
              );
            })}
          </View>

          {activeTab === 'today' ? (
            <View style={styles.prayerList}>
              {todayList.map((row) => {
                const isNext = nextPrayer.name === row.key && !nextPrayer.isTomorrow;
                const info = prayerLabels[row.key];
                return (
                  <AppCard
                    key={row.key}
                    variant={isNext ? 'elevated' : 'default'}
                    accentBorder={isNext}
                    padding={14}
                  >
                    <View style={[styles.prayerRow, { flexDirection: rowDirection }]}>
                      <View
                        style={[
                          styles.prayerIcon,
                          {
                            backgroundColor: isNext
                              ? theme.colors.accent
                              : theme.colors.accentSubtle,
                            borderColor: theme.colors.goldBorder,
                          },
                        ]}
                      >
                        <Ionicons
                          name={info.icon}
                          size={18}
                          color={
                            isNext ? theme.colors.accentOnPrimary : theme.colors.accent
                          }
                        />
                      </View>
                      <AppText
                        variant="h4"
                        weight={isNext ? 'bold' : 'semibold'}
                        tone={isNext ? 'accent' : 'primary'}
                        style={styles.flex1}
                      >
                        {info.label}
                      </AppText>
                      <AppText
                        variant="h4"
                        weight="bold"
                        tone={isNext ? 'accent' : 'primary'}
                      >
                        {formatPrayerClock(row.time, language)}
                      </AppText>
                    </View>
                  </AppCard>
                );
              })}

              <View style={[styles.footerBtns, { flexDirection: rowDirection }]}>
                <AppButton
                  label={t.prayer.qiblaTitle}
                  icon="compass-outline"
                  variant="outline"
                  size="sm"
                  onPress={() => router.push('/prayer/qibla')}
                  style={styles.flex1}
                />
                <AppButton
                  label={t.prayer.settingsTitle}
                  icon="options-outline"
                  variant="outline"
                  size="sm"
                  onPress={() => router.push('/prayer/settings')}
                  style={styles.flex1}
                />
              </View>
            </View>
          ) : (
            <View style={styles.monthContainer}>
              <View style={[styles.monthHeader, { flexDirection: rowDirection }]}>
                <AppText variant="caption" weight="bold" tone="muted" style={styles.monthDayBadge} align="center">
                  #
                </AppText>
                {(
                  [
                    t.prayer.fajr,
                    t.prayer.dhuhr,
                    t.prayer.asr,
                    t.prayer.maghrib,
                    t.prayer.isha,
                  ] as const
                ).map((label) => (
                  <AppText
                    key={label}
                    variant="caption"
                    weight="bold"
                    tone="accent"
                    align="center"
                    style={styles.monthCell}
                  >
                    {label}
                  </AppText>
                ))}
              </View>
              <FlatList
                data={monthlyTable}
                keyExtractor={(item) => item.dateKey}
                renderItem={renderMonthRow}
                ItemSeparatorComponent={() => <View style={styles.monthSep} />}
                contentContainerStyle={styles.monthListContent}
                showsVerticalScrollIndicator={false}
              />
            </View>
          )}
        </>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerActions: {
    gap: 6,
  },
  quickCities: {
    gap: 8,
    marginTop: 8,
  },
  heroTop: {
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroCenter: {
    alignItems: 'center',
    gap: 4,
    paddingVertical: 8,
  },
  segmented: {
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  segItem: {
    flex: 1,
    minHeight: 38,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  prayerList: {
    gap: 10,
  },
  prayerRow: {
    alignItems: 'center',
    gap: 12,
  },
  prayerIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerBtns: {
    gap: 10,
    paddingTop: 6,
  },
  monthContainer: {
    flex: 1,
    gap: 8,
  },
  monthHeader: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  monthRow: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 10,
    alignItems: 'center',
  },
  monthDayBadge: {
    width: 28,
  },
  monthCell: {
    flex: 1,
  },
  monthSep: {
    height: 6,
  },
  monthListContent: {
    paddingBottom: 28,
  },
  flex1: {
    flex: 1,
  },
});
