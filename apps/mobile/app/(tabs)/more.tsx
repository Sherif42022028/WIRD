import React from 'react';
import { StyleSheet, View } from 'react-native';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { palette } from '@wird/design-tokens';
import {
  AppButton,
  AppCard,
  AppHeader,
  AppText,
  ScreenContainer,
  SectionHeader,
  WirdLogo,
} from '../../src/components';
import { SettingsRow } from '../../src/features/settings/SettingsRow';
import { useI18n } from '../../src/i18n/useI18n';
import { useAppStore } from '../../src/store/useAppStore';
import { useAuthStore } from '../../src/store/useAuthStore';
import { useTheme } from '../../src/theme/ThemeProvider';

export default function MoreTabScreen(): React.JSX.Element {
  const router = useRouter();
  const { rowDirection } = useTheme();
  const { t, language } = useI18n();
  const displayName = useAppStore((s) => s.displayName);
  const authUser = useAuthStore((s) => s.user);
  const syncing = useAuthStore((s) => s.syncing);
  const lastSyncAt = useAuthStore((s) => s.lastSyncAt);
  const syncMessage = useAuthStore((s) => s.syncMessage);
  const authError = useAuthStore((s) => s.authError);
  const syncNow = useAuthStore((s) => s.syncNow);
  const logout = useAuthStore((s) => s.logout);
  const appVersion = Constants.expoConfig?.version ?? '0.1.0';

  return (
    <ScreenContainer>
      <AppHeader title={t.more.title} subtitle={t.more.subtitle} />

      {/* Identity, Optional Account & Cloud Sync Card */}
      <AppCard variant="hero" accentBorder>
        <View style={[styles.profileRow, { flexDirection: rowDirection }]}>
          <WirdLogo size={48} color={palette.mutedGold} accentColor={palette.softGold} />
          <View style={styles.profileInfo}>
            <AppText variant="h3" weight="bold" tone="heroPrimary">
              {authUser?.name ?? displayName ?? t.common.guestDefaultName}
            </AppText>
            <AppText variant="caption" tone="heroAccent">
              {authUser ? authUser.email : t.more.guestBadge}
            </AppText>
            {lastSyncAt ? (
              <AppText variant="caption" tone="heroSecondary">
                {`${t.auth.lastSyncLabel}: ${lastSyncAt.slice(0, 16).replace('T', ' ')}`}
              </AppText>
            ) : null}
          </View>
        </View>

        {authUser ? (
          <View style={[styles.authActionsRow, { flexDirection: rowDirection }]}>
            <AppButton
              label={syncing ? t.auth.syncingLabel : t.auth.syncNowCta}
              onPress={() => void syncNow()}
              loading={syncing}
              variant="primary"
              size="sm"
              style={styles.flex1}
            />
            <AppButton
              label={t.auth.signOutCta}
              onPress={() => void logout()}
              variant="outline"
              size="sm"
              style={styles.flex1}
            />
          </View>
        ) : (
          <AppButton
            label={t.auth.loginTitle}
            onPress={() => router.push('/(auth)/login')}
            variant="outline"
            size="sm"
            icon="cloud-upload-outline"
          />
        )}

        {syncMessage ? (
          <AppText variant="caption" tone="success" align="center">
            {t.auth.syncSuccessToast}
          </AppText>
        ) : null}
        {authError ? (
          <AppText variant="caption" tone="error" align="center">
            {authError}
          </AppText>
        ) : null}
      </AppCard>

      {/* Worship Tools */}
      <View style={styles.section}>
        <SectionHeader title={t.more.worshipGroup} />
        <AppCard variant="elevated" padding={14}>
          <SettingsRow
            icon="time-outline"
            title={t.more.prayerTimes}
            onPress={() => router.push('/prayer/times')}
          />
          <SettingsRow
            icon="compass-outline"
            title={t.more.qibla}
            onPress={() => router.push('/prayer/qibla')}
          />
          <SettingsRow
            icon="calendar-outline"
            title={t.more.khatmah}
            onPress={() => router.push('/khatmah/overview')}
          />
          <SettingsRow
            icon="headset-outline"
            title={t.more.audio}
            onPress={() => router.push('/audio/player')}
            showDivider={false}
          />
        </AppCard>
      </View>

      {/* Settings & Preferences */}
      <View style={styles.section}>
        <SectionHeader title={t.more.settingsGroup} />
        <AppCard variant="elevated" padding={14}>
          <SettingsRow
            icon="settings-outline"
            title={t.more.settingsHub}
            onPress={() => router.push('/settings')}
          />
          <SettingsRow
            icon="color-palette-outline"
            title={t.more.appearance}
            onPress={() => router.push('/settings/appearance')}
          />
          <SettingsRow
            icon="notifications-outline"
            title={t.more.notifications}
            onPress={() => router.push('/settings/notifications')}
          />
          <SettingsRow
            icon="language-outline"
            title={t.more.language}
            valueLabel={language === 'ar' ? 'العربية' : 'English'}
            onPress={() => router.push('/settings/language')}
          />
          <SettingsRow
            icon="shield-checkmark-outline"
            title={t.more.privacy}
            onPress={() => router.push('/settings/privacy')}
          />
          <SettingsRow
            icon="information-circle-outline"
            title={t.more.about}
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
  profileRow: {
    alignItems: 'center',
    gap: 14,
  },
  profileInfo: {
    flex: 1,
    gap: 2,
  },
  section: {
    gap: 10,
  },
  authActionsRow: {
    gap: 10,
    paddingTop: 4,
  },
  flex1: {
    flex: 1,
  },
});
