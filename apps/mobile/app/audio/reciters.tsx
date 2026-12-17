import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  AppCard,
  AppHeader,
  AppInput,
  AppText,
  ScreenContainer,
} from '../../src/components';
import { useI18n } from '../../src/i18n/useI18n';
import { useAudioStore } from '../../src/store/useAudioStore';
import { useTheme } from '../../src/theme/ThemeProvider';

export default function AudioRecitersScreen(): React.JSX.Element {
  const router = useRouter();
  const { theme, isRtl, rowDirection } = useTheme();
  const { t } = useI18n();

  const reciters = useAudioStore((s) => s.reciters);
  const activeReciterId = useAudioStore((s) => s.activeReciterId);
  const selectReciter = useAudioStore((s) => s.selectReciter);

  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return reciters;
    return reciters.filter(
      (r) =>
        r.nameAr.includes(q) ||
        r.nameEn.toLowerCase().includes(q) ||
        r.countryAr.includes(q) ||
        r.countryEn.toLowerCase().includes(q),
    );
  }, [reciters, query]);

  const handleSelect = async (id: string): Promise<void> => {
    await selectReciter(id);
    router.back();
  };

  return (
    <ScreenContainer scrollable={false}>
      <AppHeader
        title={t.audio.recitersTitle}
        subtitle={t.audio.recitersSubtitle}
        showBack
      />

      <AppInput
        placeholder={t.audio.searchReciterPlaceholder}
        value={query}
        onChangeText={setQuery}
      />

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const active = item.id === activeReciterId;
          return (
            <AppCard
              variant="elevated"
              accentBorder={active}
              padding={14}
              onPress={() => void handleSelect(item.id)}
            >
              <View style={[styles.row, { flexDirection: rowDirection }]}>
                <View
                  style={[
                    styles.avatar,
                    {
                      backgroundColor: active
                        ? theme.colors.accent
                        : theme.colors.accentSubtle,
                      borderColor: theme.colors.goldBorder,
                    },
                  ]}
                >
                  <Ionicons
                    name="mic"
                    size={20}
                    color={active ? theme.colors.accentOnPrimary : theme.colors.accent}
                  />
                </View>

                <View style={styles.flex1}>
                  <AppText
                    variant="h4"
                    weight="bold"
                    tone={active ? 'accent' : 'primary'}
                  >
                    {isRtl ? item.nameAr : item.nameEn}
                  </AppText>
                  <AppText variant="caption" tone="accent">
                    {[
                      isRtl ? item.styleAr : item.styleEn,
                      isRtl ? item.narrationAr : item.narrationEn,
                      isRtl ? item.countryAr : item.countryEn,
                    ].join('  •  ')}
                  </AppText>
                  <AppText variant="caption" tone="secondary" numberOfLines={2}>
                    {isRtl ? item.biographyAr : item.biographyEn}
                  </AppText>
                </View>

                {active ? (
                  <Ionicons
                    name="checkmark-circle"
                    size={22}
                    color={theme.colors.accent}
                  />
                ) : null}
              </View>
            </AppCard>
          );
        }}
        ListFooterComponent={
          <AppText variant="caption" tone="muted" align="center" style={styles.footer}>
            {t.audio.sourceAttribution}
          </AppText>
        }
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  separator: {
    height: 10,
  },
  listContent: {
    paddingBottom: 32,
  },
  row: {
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex1: {
    flex: 1,
    gap: 3,
  },
  footer: {
    paddingTop: 16,
  },
});
