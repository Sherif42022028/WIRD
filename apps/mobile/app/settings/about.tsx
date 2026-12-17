import React from 'react';
import { StyleSheet, View } from 'react-native';
import Constants from 'expo-constants';
import { palette } from '@wird/design-tokens';
import {
  AppCard,
  AppDivider,
  AppHeader,
  AppText,
  ScreenContainer,
  WirdLogo,
} from '../../src/components';
import { useI18n } from '../../src/i18n/useI18n';
import { useAppStore } from '../../src/store/useAppStore';

export default function SettingsAboutScreen(): React.JSX.Element {
  const { t } = useI18n();
  const dbDiagnostics = useAppStore((s) => s.dbDiagnostics);
  const appVersion = Constants.expoConfig?.version ?? '0.1.0';

  return (
    <ScreenContainer>
      <AppHeader title={t.settings.aboutTitle} showBack />

      <AppCard variant="hero" accentBorder>
        <View style={styles.brandBlock}>
          <WirdLogo size={64} color={palette.mutedGold} accentColor={palette.softGold} />
          <AppText variant="h1" weight="bold" tone="heroAccent" align="center">
            {t.brand.fullName}
          </AppText>
          <AppText variant="body" tone="heroSecondary" align="center">
            {t.brand.tagline}
          </AppText>
          <View style={styles.versionPill}>
            <AppText variant="caption" weight="semibold" tone="heroAccent">
              {`${t.settings.versionLabel} ${appVersion}`}
              {dbDiagnostics ? `  •  SQLite v${dbDiagnostics.schemaVersion}` : ''}
            </AppText>
          </View>
        </View>
      </AppCard>

      <AppCard variant="elevated">
        <AppText variant="h4" weight="bold" tone="primary">
          {t.settings.aboutMissionTitle}
        </AppText>
        <AppText variant="body" tone="secondary">
          {t.settings.aboutMissionBody}
        </AppText>

        <AppDivider ornamental spacing={6} />

        <AppText variant="h4" weight="bold" tone="primary">
          {t.settings.aboutPrinciplesTitle}
        </AppText>
        <AppText variant="body" tone="secondary">
          {t.settings.aboutPrinciplesBody}
        </AppText>
      </AppCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  brandBlock: {
    alignItems: 'center',
    paddingVertical: 12,
    gap: 8,
  },
  versionPill: {
    marginTop: 4,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(199, 164, 91, 0.35)',
    backgroundColor: 'rgba(11, 33, 27, 0.45)',
  },
});
