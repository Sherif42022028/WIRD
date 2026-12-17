import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import type { AppLanguage, ThemePreference } from '@wird/shared-types';
import {
  AppButton,
  AppCard,
  AppInput,
  AppText,
  ScreenContainer,
} from '../../components';
import { useI18n } from '../../i18n/useI18n';
import {
  getLocationPermissionStatus,
  getNotificationPermissionStatus,
  requestLocationPermission,
  requestNotificationPermission,
  type PermissionState,
} from '../../services/permissions';
import { useAppStore } from '../../store/useAppStore';
import { useTheme } from '../../theme/ThemeProvider';
import { OnboardingArtwork } from './OnboardingArtwork';

const TOTAL_STEPS = 5;

export function OnboardingFlow(): React.JSX.Element {
  const router = useRouter();
  const { theme, rowDirection } = useTheme();
  const { t, language, interpolate } = useI18n();

  const themePreference = useAppStore((s) => s.themePreference);
  const storedDisplayName = useAppStore((s) => s.displayName);
  const setThemePreference = useAppStore((s) => s.setThemePreference);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const setDisplayName = useAppStore((s) => s.setDisplayName);
  const completeOnboarding = useAppStore((s) => s.completeOnboarding);

  const [step, setStep] = useState(0);
  const [nameDraft, setNameDraft] = useState(storedDisplayName ?? '');
  const [notifStatus, setNotifStatus] = useState<PermissionState>('undetermined');
  const [locationStatus, setLocationStatus] = useState<PermissionState>('undetermined');
  const [finishing, setFinishing] = useState(false);

  useEffect(() => {
    void (async () => {
      const [n, l] = await Promise.all([
        getNotificationPermissionStatus(),
        getLocationPermissionStatus(),
      ]);
      setNotifStatus(n);
      setLocationStatus(l);
    })();
  }, []);

  const handleFinish = async (): Promise<void> => {
    setFinishing(true);
    try {
      if (nameDraft.trim() !== (storedDisplayName ?? '')) {
        await setDisplayName(nameDraft.trim() || null);
      }
      await completeOnboarding();
      router.replace('/(tabs)/home');
    } finally {
      setFinishing(false);
    }
  };

  const handleSkip = async (): Promise<void> => {
    setFinishing(true);
    try {
      await completeOnboarding();
      router.replace('/(tabs)/home');
    } finally {
      setFinishing(false);
    }
  };

  const handleNext = (): void => {
    if (step < TOTAL_STEPS - 1) {
      setStep((prev) => prev + 1);
    } else {
      void handleFinish();
    }
  };

  const handleBack = (): void => {
    if (step > 0) {
      setStep((prev) => prev - 1);
    }
  };

  const handleRequestNotifications = async (): Promise<void> => {
    const status = await requestNotificationPermission();
    setNotifStatus(status);
  };

  const handleRequestLocation = async (): Promise<void> => {
    const status = await requestLocationPermission();
    setLocationStatus(status);
  };

  const permissionLabel = (status: PermissionState): string => {
    if (status === 'granted') return t.common.granted;
    if (status === 'denied') return t.common.denied;
    return t.common.undetermined;
  };

  const slideCopy = [
    {
      title: t.onboarding.slide1Title,
      subtitle: t.onboarding.slide1Subtitle,
      body: t.onboarding.slide1Body,
    },
    {
      title: t.onboarding.slide2Title,
      subtitle: t.onboarding.slide2Subtitle,
      body: t.onboarding.slide2Body,
    },
    {
      title: t.onboarding.slide3Title,
      subtitle: t.onboarding.slide3Subtitle,
      body: t.onboarding.slide3Body,
    },
    {
      title: t.onboarding.slide4Title,
      subtitle: t.onboarding.slide4Subtitle,
      body: t.onboarding.slide4Body,
    },
    {
      title: t.onboarding.slide5Title,
      subtitle: t.onboarding.slide5Subtitle,
      body: t.onboarding.slide5Body,
    },
  ][step]!;

  const themeChoices: readonly { id: ThemePreference; label: string }[] = [
    { id: 'dark', label: t.settings.themeDark },
    { id: 'light', label: t.settings.themeLight },
    { id: 'system', label: t.settings.themeSystem },
  ];

  const languageChoices: readonly { id: AppLanguage; label: string }[] = [
    { id: 'ar', label: t.settings.langArabic },
    { id: 'en', label: t.settings.langEnglish },
  ];

  return (
    <ScreenContainer edges={['top', 'bottom', 'left', 'right']}>
      {/* Top progress & skip bar */}
      <View style={[styles.topBar, { flexDirection: rowDirection }]}>
        <AppText variant="caption" weight="semibold" tone="muted">
          {interpolate(t.onboarding.stepOf, { current: step + 1, total: TOTAL_STEPS })}
        </AppText>
        <AppButton
          label={t.common.skip}
          onPress={() => void handleSkip()}
          variant="ghost"
          size="sm"
          disabled={finishing}
        />
      </View>

      {/* Progress Indicator Pills */}
      <View style={[styles.dotsRow, { flexDirection: rowDirection }]}>
        {Array.from({ length: TOTAL_STEPS }).map((_, idx) => {
          const isActive = idx === step;
          const isDone = idx < step;
          return (
            <View
              key={idx}
              style={[
                styles.progressBarSegment,
                {
                  backgroundColor: isActive
                    ? theme.colors.accent
                    : isDone
                      ? theme.colors.accentSoft
                      : theme.colors.border,
                  opacity: isDone ? 0.55 : 1,
                },
              ]}
            />
          );
        })}
      </View>

      {/* Visual Artwork */}
      <OnboardingArtwork step={step} />

      {/* Narrative Header */}
      <View style={styles.copyBlock}>
        <AppText variant="overline" weight="semibold" tone="accent" align="center">
          {slideCopy.subtitle}
        </AppText>
        <AppText variant="h1" weight="bold" tone="primary" align="center">
          {slideCopy.title}
        </AppText>
        <AppText variant="body" tone="secondary" align="center">
          {slideCopy.body}
        </AppText>
      </View>

      {/* Step 4: Optional Permissions (Explained Before Requesting) */}
      {step === 3 ? (
        <View style={styles.interactiveStack}>
          <AppCard variant="elevated">
            <View style={[styles.permHeader, { flexDirection: rowDirection }]}>
              <Ionicons name="notifications-outline" size={20} color={theme.colors.accent} />
              <AppText variant="h4" weight="semibold" style={styles.flex1}>
                {t.onboarding.notifPermTitle}
              </AppText>
              <AppText
                variant="caption"
                weight="semibold"
                tone={notifStatus === 'granted' ? 'success' : 'muted'}
              >
                {permissionLabel(notifStatus)}
              </AppText>
            </View>
            <AppText variant="caption" tone="secondary">
              {t.onboarding.notifPermDesc}
            </AppText>
            {notifStatus !== 'granted' ? (
              <AppButton
                label={t.onboarding.notifPermAction}
                onPress={() => void handleRequestNotifications()}
                variant="outline"
                size="sm"
              />
            ) : null}
          </AppCard>

          <AppCard variant="elevated">
            <View style={[styles.permHeader, { flexDirection: rowDirection }]}>
              <Ionicons name="location-outline" size={20} color={theme.colors.accent} />
              <AppText variant="h4" weight="semibold" style={styles.flex1}>
                {t.onboarding.locationPermTitle}
              </AppText>
              <AppText
                variant="caption"
                weight="semibold"
                tone={locationStatus === 'granted' ? 'success' : 'muted'}
              >
                {permissionLabel(locationStatus)}
              </AppText>
            </View>
            <AppText variant="caption" tone="secondary">
              {t.onboarding.locationPermDesc}
            </AppText>
            {locationStatus !== 'granted' ? (
              <AppButton
                label={t.onboarding.locationPermAction}
                onPress={() => void handleRequestLocation()}
                variant="outline"
                size="sm"
              />
            ) : null}
          </AppCard>
        </View>
      ) : null}

      {/* Step 5: Language, Appearance & Optional Name */}
      {step === 4 ? (
        <AppCard variant="elevated" accentBorder>
          <View style={styles.prefSection}>
            <AppText variant="label" weight="semibold" tone="secondary">
              {t.onboarding.languageLabel}
            </AppText>
            <View style={[styles.choiceRow, { flexDirection: rowDirection }]}>
              {languageChoices.map((choice) => {
                const selected = language === choice.id;
                return (
                  <Pressable
                    key={choice.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => void setLanguage(choice.id)}
                    style={[
                      styles.choiceChip,
                      {
                        backgroundColor: selected
                          ? theme.colors.accentSubtle
                          : theme.colors.backgroundElevated,
                        borderColor: selected ? theme.colors.accent : theme.colors.border,
                        borderRadius: theme.radii.md,
                      },
                    ]}
                  >
                    <AppText
                      variant="label"
                      weight={selected ? 'bold' : 'medium'}
                      tone={selected ? 'accent' : 'primary'}
                      align="center"
                    >
                      {choice.label}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.prefSection}>
            <AppText variant="label" weight="semibold" tone="secondary">
              {t.onboarding.themeLabel}
            </AppText>
            <View style={[styles.choiceRow, { flexDirection: rowDirection }]}>
              {themeChoices.map((choice) => {
                const selected = themePreference === choice.id;
                return (
                  <Pressable
                    key={choice.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => void setThemePreference(choice.id)}
                    style={[
                      styles.choiceChip,
                      {
                        backgroundColor: selected
                          ? theme.colors.accentSubtle
                          : theme.colors.backgroundElevated,
                        borderColor: selected ? theme.colors.accent : theme.colors.border,
                        borderRadius: theme.radii.md,
                      },
                    ]}
                  >
                    <AppText
                      variant="caption"
                      weight={selected ? 'bold' : 'medium'}
                      tone={selected ? 'accent' : 'primary'}
                      align="center"
                    >
                      {choice.label}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <AppInput
            label={t.onboarding.nameLabel}
            placeholder={t.onboarding.namePlaceholder}
            value={nameDraft}
            onChangeText={setNameDraft}
            maxLength={40}
          />
        </AppCard>
      ) : null}

      {/* Footer Navigation Buttons */}
      <View style={[styles.footerRow, { flexDirection: rowDirection }]}>
        {step > 0 ? (
          <AppButton
            label={t.common.back}
            onPress={handleBack}
            variant="secondary"
            style={styles.backBtn}
            disabled={finishing}
          />
        ) : null}
        <AppButton
          label={step === TOTAL_STEPS - 1 ? t.onboarding.getStarted : t.common.continue}
          onPress={handleNext}
          variant="primary"
          loading={finishing}
          style={styles.flex1}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topBar: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dotsRow: {
    gap: 8,
  },
  progressBarSegment: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  copyBlock: {
    gap: 8,
    paddingHorizontal: 8,
  },
  interactiveStack: {
    gap: 12,
  },
  permHeader: {
    alignItems: 'center',
    gap: 10,
  },
  prefSection: {
    gap: 8,
  },
  choiceRow: {
    gap: 8,
  },
  choiceChip: {
    flex: 1,
    minHeight: 44,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
  },
  footerRow: {
    gap: 12,
    marginTop: 8,
  },
  backBtn: {
    minWidth: 104,
  },
  flex1: {
    flex: 1,
  },
});
