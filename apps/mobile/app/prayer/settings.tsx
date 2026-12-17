import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import type {
  PrayerAdjustmentsDTO,
  PrayerCalculationMethodId,
  PrayerName,
} from '@wird/shared-types';
import {
  AppButton,
  AppCard,
  AppHeader,
  AppInput,
  AppText,
  ScreenContainer,
  SectionHeader,
} from '../../src/components';
import type { MadhabId } from '../../src/database/prayerPreferencesRepository';
import { useI18n } from '../../src/i18n/useI18n';
import {
  getLocationPermissionStatus,
  requestLocationPermission,
  type PermissionState,
} from '../../src/services/permissions';
import { MAJOR_CITIES, type CityPreset } from '../../src/services/prayerEngine';
import { useAppStore } from '../../src/store/useAppStore';
import { useTheme } from '../../src/theme/ThemeProvider';

export default function PrayerSettingsScreen(): React.JSX.Element {
  const { theme, isRtl, rowDirection } = useTheme();
  const { t } = useI18n();

  const prayerPreferences = useAppStore((s) => s.prayerPreferences);
  const savePrayerPreferences = useAppStore((s) => s.savePrayerPreferences);

  const [permStatus, setPermStatus] = useState<PermissionState>('undetermined');
  const [citySearch, setCitySearch] = useState('');
  const [detectingGps, setDetectingGps] = useState(false);
  const [method, setMethod] = useState<PrayerCalculationMethodId>(
    prayerPreferences?.calculationMethod ?? 'EGYPTIAN',
  );
  const [madhab, setMadhab] = useState<MadhabId>(prayerPreferences?.madhab ?? 'shafi');
  const [adjustments, setAdjustments] = useState<PrayerAdjustmentsDTO>(
    prayerPreferences?.manualAdjustments ?? {},
  );
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    void getLocationPermissionStatus().then(setPermStatus);
  }, []);

  const filteredCities = useMemo(() => {
    const q = citySearch.trim().toLowerCase();
    if (!q) return MAJOR_CITIES.slice(0, 12);
    return MAJOR_CITIES.filter(
      (c) =>
        c.nameAr.includes(q) ||
        c.nameEn.toLowerCase().includes(q) ||
        c.countryAr.includes(q) ||
        c.countryEn.toLowerCase().includes(q),
    );
  }, [citySearch]);

  const methodOptions: readonly { id: PrayerCalculationMethodId; label: string }[] = [
    { id: 'EGYPTIAN', label: t.prayer.methodEgyptian },
    { id: 'UMM_AL_QURA', label: t.prayer.methodUmmAlQura },
    { id: 'MWL', label: t.prayer.methodMwl },
    { id: 'ISNA', label: t.prayer.methodIsna },
    { id: 'KARACHI', label: t.prayer.methodKarachi },
    { id: 'DUBAI', label: t.prayer.methodDubai },
    { id: 'QATAR', label: t.prayer.methodQatar },
    { id: 'KUWAIT', label: t.prayer.methodKuwait },
    { id: 'TURKEY', label: t.prayer.methodTurkey },
  ];

  const handleDetectGps = async (): Promise<void> => {
    setDetectingGps(true);
    setSavedNotice(false);
    try {
      const status = await requestLocationPermission();
      setPermStatus(status);
      if (status !== 'granted') return;

      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      const { latitude, longitude } = position.coords;

      let resolvedCityName = `${latitude.toFixed(2)}, ${longitude.toFixed(2)}`;
      try {
        const places = await Location.reverseGeocodeAsync({ latitude, longitude });
        const place = places[0];
        if (place?.city || place?.region || place?.country) {
          resolvedCityName = [place.city ?? place.subregion ?? place.region, place.country]
            .filter(Boolean)
            .join(', ');
        }
      } catch {
        // Fallback cleanly to coordinates label when offline
      }

      await savePrayerPreferences({
        cityName: resolvedCityName,
        latitude,
        longitude,
      });
      setSavedNotice(true);
    } finally {
      setDetectingGps(false);
    }
  };

  const handleSelectCity = async (city: CityPreset): Promise<void> => {
    setMethod(city.defaultMethod);
    await savePrayerPreferences({
      cityName: isRtl ? city.nameAr : city.nameEn,
      latitude: city.latitude,
      longitude: city.longitude,
      calculationMethod: city.defaultMethod,
    });
    setSavedNotice(true);
  };

  const handleAdjustMinute = async (prayer: PrayerName, delta: number): Promise<void> => {
    const current = adjustments[prayer] ?? 0;
    const clamped = Math.max(-30, Math.min(30, current + delta));
    const next = { ...adjustments, [prayer]: clamped };
    setAdjustments(next);
    await savePrayerPreferences({ manualAdjustments: next });
    setSavedNotice(true);
  };

  const handleSaveMethodAndMadhab = async (
    nextMethod: PrayerCalculationMethodId,
    nextMadhab: MadhabId,
  ): Promise<void> => {
    setMethod(nextMethod);
    setMadhab(nextMadhab);
    await savePrayerPreferences({
      calculationMethod: nextMethod,
      madhab: nextMadhab,
    });
    setSavedNotice(true);
  };

  const adjustablePrayers: readonly { key: PrayerName; label: string }[] = [
    { key: 'fajr', label: t.prayer.fajr },
    { key: 'dhuhr', label: t.prayer.dhuhr },
    { key: 'asr', label: t.prayer.asr },
    { key: 'maghrib', label: t.prayer.maghrib },
    { key: 'isha', label: t.prayer.isha },
  ];

  return (
    <ScreenContainer>
      <AppHeader
        title={t.prayer.settingsTitle}
        subtitle={t.prayer.settingsSubtitle}
        showBack
      />

      {/* GPS Location Card */}
      <AppCard variant="elevated" accentBorder>
        <View style={[styles.rowBetween, { flexDirection: rowDirection }]}>
          <Ionicons name="navigate-outline" size={20} color={theme.colors.accent} />
          <AppText variant="h4" weight="semibold" style={styles.flex1}>
            {prayerPreferences?.cityName ?? t.settings.locationPermissionCardTitle}
          </AppText>
          <AppText
            variant="caption"
            weight="bold"
            tone={permStatus === 'granted' ? 'success' : 'warning'}
          >
            {permStatus === 'granted'
              ? t.common.granted
              : permStatus === 'denied'
                ? t.common.denied
                : t.common.undetermined}
          </AppText>
        </View>
        <AppText variant="caption" tone="secondary">
          {t.prayer.gpsPermissionExplain}
        </AppText>
        <AppButton
          label={detectingGps ? t.prayer.detectingGps : t.prayer.detectGpsCta}
          icon="locate-outline"
          loading={detectingGps}
          onPress={() => void handleDetectGps()}
          variant="primary"
          size="sm"
        />
      </AppCard>

      {/* Manual City Catalog */}
      <View style={styles.section}>
        <SectionHeader title={t.prayer.chooseCityTitle} />
        <AppInput
          placeholder={t.prayer.searchCityPlaceholder}
          value={citySearch}
          onChangeText={setCitySearch}
        />
        <View style={styles.cityGrid}>
          {filteredCities.map((city) => {
            const active =
              prayerPreferences?.latitude === city.latitude &&
              prayerPreferences?.longitude === city.longitude;
            return (
              <Pressable
                key={city.id}
                onPress={() => void handleSelectCity(city)}
                style={[
                  styles.cityChip,
                  {
                    backgroundColor: active
                      ? theme.colors.accentSubtle
                      : theme.colors.surface,
                    borderColor: active ? theme.colors.accent : theme.colors.border,
                    borderRadius: theme.radii.md,
                  },
                ]}
              >
                <AppText
                  variant="caption"
                  weight={active ? 'bold' : 'medium'}
                  tone={active ? 'accent' : 'primary'}
                >
                  {isRtl ? city.nameAr : city.nameEn}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Calculation Method */}
      <View style={styles.section}>
        <SectionHeader title={t.settings.calculationMethodLabel} />
        <AppCard variant="elevated" padding={12}>
          {methodOptions.map((item, idx) => {
            const active = method === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => void handleSaveMethodAndMadhab(item.id, madhab)}
                style={[
                  styles.optionRow,
                  {
                    flexDirection: rowDirection,
                    borderBottomColor: theme.colors.borderSubtle,
                    borderBottomWidth:
                      idx < methodOptions.length - 1 ? StyleSheet.hairlineWidth : 0,
                  },
                ]}
              >
                <AppText
                  variant="body"
                  weight={active ? 'bold' : 'regular'}
                  tone={active ? 'accent' : 'primary'}
                  style={styles.flex1}
                >
                  {item.label}
                </AppText>
                {active ? (
                  <Ionicons name="checkmark-circle" size={20} color={theme.colors.accent} />
                ) : null}
              </Pressable>
            );
          })}
        </AppCard>
      </View>

      {/* Madhab Selection */}
      <View style={styles.section}>
        <SectionHeader title={t.settings.madhabLabel} />
        <View style={[styles.madhabRow, { flexDirection: rowDirection }]}>
          {(
            [
              { id: 'shafi', label: t.settings.madhabShafi },
              { id: 'hanafi', label: t.settings.madhabHanafi },
            ] as const
          ).map((item) => {
            const active = madhab === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => void handleSaveMethodAndMadhab(method, item.id)}
                style={[
                  styles.madhabCard,
                  {
                    backgroundColor: active
                      ? theme.colors.accentSubtle
                      : theme.colors.surface,
                    borderColor: active ? theme.colors.accent : theme.colors.border,
                    borderRadius: theme.radii.md,
                  },
                ]}
              >
                <AppText
                  variant="caption"
                  weight={active ? 'bold' : 'medium'}
                  tone={active ? 'accent' : 'primary'}
                  align="center"
                >
                  {item.label}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Manual Minute Adjustments */}
      <View style={styles.section}>
        <SectionHeader
          title={t.prayer.manualAdjustmentsTitle}
          actionLabel={t.prayer.resetAdjustments}
          onActionPress={() => {
            setAdjustments({});
            void savePrayerPreferences({ manualAdjustments: {} });
            setSavedNotice(true);
          }}
        />
        <AppCard variant="elevated" padding={12}>
          {adjustablePrayers.map((item, idx) => {
            const val = adjustments[item.key] ?? 0;
            return (
              <View
                key={item.key}
                style={[
                  styles.adjustRow,
                  {
                    flexDirection: rowDirection,
                    borderBottomColor: theme.colors.borderSubtle,
                    borderBottomWidth:
                      idx < adjustablePrayers.length - 1 ? StyleSheet.hairlineWidth : 0,
                  },
                ]}
              >
                <AppText variant="body" weight="medium" style={styles.flex1}>
                  {item.label}
                </AppText>
                <View style={styles.stepper}>
                  <Pressable
                    onPress={() => void handleAdjustMinute(item.key, -1)}
                    style={[styles.stepBtn, { borderColor: theme.colors.border }]}
                  >
                    <Ionicons name="remove" size={16} color={theme.colors.textPrimary} />
                  </Pressable>
                  <AppText variant="label" weight="bold" tone="accent" style={styles.stepVal} align="center">
                    {val > 0 ? `+${val}` : String(val)}
                  </AppText>
                  <Pressable
                    onPress={() => void handleAdjustMinute(item.key, 1)}
                    style={[styles.stepBtn, { borderColor: theme.colors.border }]}
                  >
                    <Ionicons name="add" size={16} color={theme.colors.textPrimary} />
                  </Pressable>
                </View>
              </View>
            );
          })}
        </AppCard>
      </View>

      {savedNotice ? (
        <AppText variant="caption" tone="success" weight="semibold" align="center">
          {t.settings.locationSavedToast}
        </AppText>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  rowBetween: {
    alignItems: 'center',
    gap: 10,
  },
  section: {
    gap: 10,
  },
  cityGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  cityChip: {
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  optionRow: {
    alignItems: 'center',
    paddingVertical: 11,
    minHeight: 46,
    gap: 8,
  },
  madhabRow: {
    gap: 10,
  },
  madhabCard: {
    flex: 1,
    borderWidth: 1,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  adjustRow: {
    alignItems: 'center',
    paddingVertical: 10,
    gap: 10,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepVal: {
    minWidth: 36,
  },
  flex1: {
    flex: 1,
  },
});
