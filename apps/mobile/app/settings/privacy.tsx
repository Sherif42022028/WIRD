import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppCard, AppHeader, AppText, ScreenContainer } from '../../src/components';
import { useI18n } from '../../src/i18n/useI18n';
import { useTheme } from '../../src/theme/ThemeProvider';

export default function SettingsPrivacyScreen(): React.JSX.Element {
  const { theme, rowDirection } = useTheme();
  const { t } = useI18n();

  const points: readonly {
    icon: keyof typeof Ionicons.glyphMap;
    title: string;
    body: string;
  }[] = [
    {
      icon: 'person-outline',
      title: t.settings.privacyPoint1Title,
      body: t.settings.privacyPoint1Body,
    },
    {
      icon: 'phone-portrait-outline',
      title: t.settings.privacyPoint2Title,
      body: t.settings.privacyPoint2Body,
    },
    {
      icon: 'lock-closed-outline',
      title: t.settings.privacyPoint3Title,
      body: t.settings.privacyPoint3Body,
    },
    {
      icon: 'shield-checkmark-outline',
      title: t.settings.privacyPoint4Title,
      body: t.settings.privacyPoint4Body,
    },
  ];

  return (
    <ScreenContainer>
      <AppHeader
        title={t.settings.privacyTitle}
        subtitle={t.settings.privacyHeading}
        showBack
      />

      {points.map((pt) => (
        <AppCard key={pt.title} variant="elevated">
          <View style={[styles.row, { flexDirection: rowDirection }]}>
            <View
              style={[
                styles.iconCircle,
                {
                  backgroundColor: theme.colors.accentSubtle,
                  borderColor: theme.colors.goldBorder,
                },
              ]}
            >
              <Ionicons name={pt.icon} size={18} color={theme.colors.accent} />
            </View>
            <AppText variant="h4" weight="bold" style={styles.flex1}>
              {pt.title}
            </AppText>
          </View>
          <AppText variant="body" tone="secondary">
            {pt.body}
          </AppText>
        </AppCard>
      ))}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex1: {
    flex: 1,
  },
});
