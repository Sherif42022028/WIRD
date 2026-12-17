import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import {
  AppButton,
  AppCard,
  AppHeader,
  AppInput,
  AppText,
  ScreenContainer,
  SectionHeader,
} from '../../src/components';
import { SettingsRow } from '../../src/features/settings/SettingsRow';
import { useI18n } from '../../src/i18n/useI18n';
import { useAppStore } from '../../src/store/useAppStore';

export default function SettingsHubScreen(): React.JSX.Element {
  const router = useRouter();
  const { t, language } = useI18n();

  const displayName = useAppStore((s) => s.displayName);
  const themePreference = useAppStore((s) => s.themePreference);
  const setDisplayName = useAppStore((s) => s.setDisplayName);
  const resetOnboarding = useAppStore((s) => s.resetOnboarding);

  const [nameInput, setNameInput] = useState(displayName ?? '');
  const [nameSaved, setNameSaved] = useState(false);

  const appVersion = Constants.expoConfig?.version ?? '0.1.0';

  const themeLabel =
    themePreference === 'light'
      ? t.settings.themeLight
      : themePreference === 'system'
        ? t.settings.themeSystem
        : t.settings.themeDark;

  const handleSaveName = async (): Promise<void> => {
    await setDisplayName(nameInput.trim() || null);
    setNameSaved(true);
    setTimeout(() => setNameSaved(false), 2500);
  };

  const handleReplayOnboarding = async (): Promise<void> => {
    await resetOnboarding();
    router.replace('/onboarding');
  };

  return (
    <ScreenContainer>
      <AppHeader title={t.settings.title} subtitle={t.settings.subtitle} showBack />

      {/* Local Guest Profile */}
      <View style={styles.section}>
        <SectionHeader title={t.settings.sectionProfile} />
        <AppCard variant="elevated">
          <AppInput
            label={t.settings.displayNameLabel}
            placeholder={t.settings.displayNamePlaceholder}
            value={nameInput}
            onChangeText={(val) => {
              setNameInput(val);
              setNameSaved(false);
            }}
            maxLength={40}
          />
          <AppButton
            label={t.common.save}
            onPress={() => void handleSaveName()}
            variant="primary"
            size="sm"
          />
          {nameSaved ? (
            <AppText variant="caption" tone="success" weight="semibold">
              {t.settings.saveNameSuccess}
            </AppText>
          ) : null}
        </AppCard>
      </View>

      {/* Core Preferences */}
      <View style={styles.section}>
        <SectionHeader title={t.settings.sectionPreferences} />
        <AppCard variant="elevated" padding={14}>
          <SettingsRow
            icon="color-palette-outline"
            title={t.settings.appearanceTitle}
            subtitle={t.settings.appearanceSubtitle}
            valueLabel={themeLabel}
            onPress={() => router.push('/settings/appearance')}
          />
          <SettingsRow
            icon="language-outline"
            title={t.settings.languageTitle}
            subtitle={t.settings.languageSubtitle}
            valueLabel={language === 'ar' ? 'العربية' : 'English'}
            onPress={() => router.push('/settings/language')}
          />
          <SettingsRow
            icon="notifications-outline"
            title={t.settings.notificationsTitle}
            subtitle={t.settings.notificationsSubtitle}
            onPress={() => router.push('/settings/notifications')}
          />
          <SettingsRow
            icon="location-outline"
            title={t.settings.locationTitle}
            subtitle={t.settings.locationSubtitle}
            onPress={() => router.push('/prayer/settings')}
            showDivider={false}
          />
        </AppCard>
      </View>

      {/* About & Privacy */}
      <View style={styles.section}>
        <SectionHeader title={t.settings.sectionApp} />
        <AppCard variant="elevated" padding={14}>
          <SettingsRow
            icon="sparkles-outline"
            title={t.settings.replayOnboardingTitle}
            subtitle={t.settings.replayOnboardingSubtitle}
            onPress={() => void handleReplayOnboarding()}
          />
          <SettingsRow
            icon="shield-checkmark-outline"
            title={t.settings.privacyTitle}
            subtitle={t.settings.privacySubtitle}
            onPress={() => router.push('/settings/privacy')}
          />
          <SettingsRow
            icon="information-circle-outline"
            title={t.settings.aboutTitle}
            subtitle={t.settings.aboutSubtitle}
            valueLabel={`v${appVersion}`}
            onPress={() => router.push('/settings/about')}
            showDivider={false}
          />
        </AppCard>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
});
