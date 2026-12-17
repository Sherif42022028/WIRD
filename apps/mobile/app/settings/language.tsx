import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { AppLanguage } from '@wird/shared-types';
import { AppCard, AppHeader, AppText, ScreenContainer } from '../../src/components';
import { useI18n } from '../../src/i18n/useI18n';
import { useAppStore } from '../../src/store/useAppStore';
import { useTheme } from '../../src/theme/ThemeProvider';

export default function SettingsLanguageScreen(): React.JSX.Element {
  const { theme, rowDirection } = useTheme();
  const { t, language } = useI18n();
  const setLanguage = useAppStore((s) => s.setLanguage);
  const rtlRestartRecommended = useAppStore((s) => s.rtlRestartRecommended);

  const choices: readonly { id: AppLanguage; title: string; subtitle: string }[] = [
    { id: 'ar', title: t.settings.langArabic, subtitle: t.settings.langArabicDesc },
    { id: 'en', title: t.settings.langEnglish, subtitle: t.settings.langEnglishDesc },
  ];

  return (
    <ScreenContainer>
      <AppHeader
        title={t.settings.languageTitle}
        subtitle={t.settings.languageSubtitle}
        showBack
      />

      <AppCard variant="elevated">
        <View style={styles.stack}>
          {choices.map((item) => {
            const selected = language === item.id;
            return (
              <Pressable
                key={item.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                onPress={() => void setLanguage(item.id)}
                style={[
                  styles.option,
                  {
                    flexDirection: rowDirection,
                    backgroundColor: selected
                      ? theme.colors.accentSubtle
                      : theme.colors.backgroundElevated,
                    borderColor: selected ? theme.colors.accent : theme.colors.border,
                    borderRadius: theme.radii.md,
                  },
                ]}
              >
                <View style={styles.flex1}>
                  <AppText
                    variant="h4"
                    weight="bold"
                    tone={selected ? 'accent' : 'primary'}
                  >
                    {item.title}
                  </AppText>
                  <AppText variant="caption" tone="secondary">
                    {item.subtitle}
                  </AppText>
                </View>
                {selected ? (
                  <Ionicons name="checkmark-circle" size={22} color={theme.colors.accent} />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </AppCard>

      {rtlRestartRecommended ? (
        <AppCard variant="subtle" accentBorder>
          <AppText variant="caption" tone="info">
            {t.settings.rtlRestartBanner}
          </AppText>
        </AppCard>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: 10,
  },
  option: {
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    padding: 14,
    minHeight: 62,
  },
  flex1: {
    flex: 1,
    gap: 2,
  },
});
