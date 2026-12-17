import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppText, SectionHeader } from '../../components';
import { useI18n } from '../../i18n/useI18n';
import { useTheme } from '../../theme/ThemeProvider';

interface QuickItem {
  key: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  href: Href;
}

export function QuickAccessGrid(): React.JSX.Element {
  const router = useRouter();
  const { theme, rowDirection } = useTheme();
  const { t } = useI18n();

  const items: readonly QuickItem[] = [
    { key: 'quran', label: t.home.quickQuran, icon: 'book-outline', href: '/(tabs)/quran' },
    { key: 'azkar', label: t.home.quickAzkar, icon: 'sparkles-outline', href: '/(tabs)/azkar' },
    {
      key: 'tasbeeh',
      label: t.home.quickTasbeeh,
      icon: 'radio-button-on-outline',
      href: '/(tabs)/tasbeeh',
    },
    { key: 'prayer', label: t.home.quickPrayer, icon: 'time-outline', href: '/prayer/times' },
    { key: 'qibla', label: t.home.quickQibla, icon: 'compass-outline', href: '/prayer/qibla' },
  ];

  return (
    <View style={styles.section}>
      <SectionHeader title={t.home.quickAccessTitle} />
      <View style={[styles.row, { flexDirection: rowDirection }]}>
        {items.map((item) => (
          <Pressable
            key={item.key}
            accessibilityRole="button"
            accessibilityLabel={item.label}
            onPress={() => router.push(item.href)}
            style={({ pressed }) => [
              styles.tile,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                borderRadius: theme.radii.md,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <View
              style={[
                styles.iconWrap,
                { backgroundColor: theme.colors.accentSubtle },
              ]}
            >
              <Ionicons name={item.icon} size={20} color={theme.colors.accent} />
            </View>
            <AppText variant="caption" weight="semibold" tone="primary" align="center" numberOfLines={1}>
              {item.label}
            </AppText>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  row: {
    gap: 8,
  },
  tile: {
    flex: 1,
    borderWidth: 1,
    paddingVertical: 12,
    paddingHorizontal: 4,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 82,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
