import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { ThemePreference } from '@wird/shared-types';
import {
  AppCard,
  AppDivider,
  AppHeader,
  AppText,
  IconButton,
  ScreenContainer,
} from '../../src/components';
import { useI18n } from '../../src/i18n/useI18n';
import { useAppStore } from '../../src/store/useAppStore';
import { useTheme } from '../../src/theme/ThemeProvider';

export default function SettingsAppearanceScreen(): React.JSX.Element {
  const { theme, rowDirection } = useTheme();
  const { t } = useI18n();

  const themePreference = useAppStore((s) => s.themePreference);
  const fontSize = useAppStore((s) => s.fontSize);
  const quranFontSize = useAppStore((s) => s.quranFontSize);
  const setThemePreference = useAppStore((s) => s.setThemePreference);
  const setFontSize = useAppStore((s) => s.setFontSize);
  const setQuranFontSize = useAppStore((s) => s.setQuranFontSize);

  const options: readonly {
    id: ThemePreference;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
  }[] = [
    { id: 'dark', label: t.settings.themeDark, icon: 'moon-outline' },
    { id: 'light', label: t.settings.themeLight, icon: 'sunny-outline' },
    { id: 'system', label: t.settings.themeSystem, icon: 'phone-portrait-outline' },
  ];

  return (
    <ScreenContainer>
      <AppHeader
        title={t.settings.appearanceTitle}
        subtitle={t.settings.appearanceSubtitle}
        showBack
      />

      {/* Theme Selector */}
      <AppCard variant="elevated">
        <View style={styles.optionStack}>
          {options.map((opt) => {
            const selected = themePreference === opt.id;
            return (
              <Pressable
                key={opt.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                onPress={() => void setThemePreference(opt.id)}
                style={[
                  styles.optionRow,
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
                <Ionicons
                  name={opt.icon}
                  size={20}
                  color={selected ? theme.colors.accent : theme.colors.textSecondary}
                />
                <AppText
                  variant="body"
                  weight={selected ? 'bold' : 'medium'}
                  tone={selected ? 'accent' : 'primary'}
                  style={styles.flex1}
                >
                  {opt.label}
                </AppText>
                {selected ? (
                  <Ionicons name="checkmark-circle" size={20} color={theme.colors.accent} />
                ) : null}
              </Pressable>
            );
          })}
        </View>
      </AppCard>

      {/* Interface Font Size */}
      <AppCard variant="elevated">
        <View style={[styles.stepperHeader, { flexDirection: rowDirection }]}>
          <AppText variant="h4" weight="semibold" style={styles.flex1}>
            {t.settings.uiFontSizeTitle}
          </AppText>
          <AppText variant="label" weight="bold" tone="accent">
            {`${fontSize} px`}
          </AppText>
        </View>
        <View style={[styles.stepperRow, { flexDirection: rowDirection }]}>
          <IconButton
            icon="remove"
            accessibilityLabel="Decrease interface font size"
            onPress={() => void setFontSize(fontSize - 1)}
            variant="subtle"
          />
          <View style={styles.previewBox}>
            <AppText variant="body" tone="primary" align="center">
              {t.settings.fontPreviewUi}
            </AppText>
          </View>
          <IconButton
            icon="add"
            accessibilityLabel="Increase interface font size"
            onPress={() => void setFontSize(fontSize + 1)}
            variant="subtle"
          />
        </View>

        <AppDivider ornamental spacing={4} />

        {/* Quran Font Size (Scale Preview without fabricating Quranic verses) */}
        <View style={[styles.stepperHeader, { flexDirection: rowDirection }]}>
          <AppText variant="h4" weight="semibold" style={styles.flex1}>
            {t.settings.quranFontSizeTitle}
          </AppText>
          <AppText variant="label" weight="bold" tone="accent">
            {`${quranFontSize} px`}
          </AppText>
        </View>
        <View style={[styles.stepperRow, { flexDirection: rowDirection }]}>
          <IconButton
            icon="remove"
            accessibilityLabel="Decrease Quran font size"
            onPress={() => void setQuranFontSize(quranFontSize - 2)}
            variant="subtle"
          />
          <View style={styles.previewBox}>
            <AppText variant="quran" quranFontSize={quranFontSize} align="center">
              وِرد — اِجْعَلْ لِلْخَيْرِ وِرْدًا
            </AppText>
          </View>
          <IconButton
            icon="add"
            accessibilityLabel="Increase Quran font size"
            onPress={() => void setQuranFontSize(quranFontSize + 2)}
            variant="subtle"
          />
        </View>
        <AppText variant="caption" tone="muted">
          {t.settings.fontPreviewNote}
        </AppText>
      </AppCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  optionStack: {
    gap: 10,
  },
  optionRow: {
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 14,
    minHeight: 54,
  },
  stepperHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  stepperRow: {
    alignItems: 'center',
    gap: 12,
  },
  previewBox: {
    flex: 1,
    paddingVertical: 8,
  },
  flex1: {
    flex: 1,
  },
});
