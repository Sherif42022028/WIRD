import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { LanguageResourceDTO, TranslationEditionDTO } from '@wird/shared-types';
import {
  AppButton,
  AppCard,
  AppHeader,
  AppText,
  EmptyState,
  LoadingState,
  ScreenContainer,
} from '../../src/components';
import { useI18n } from '../../src/i18n/useI18n';
import {
  loadLanguages,
  loadTranslationsOfflineFirst,
} from '../../src/services/quranService';
import { useQuranStore } from '../../src/store/useQuranStore';
import { useTheme } from '../../src/theme/ThemeProvider';

export default function QuranTranslationScreen(): React.JSX.Element {
  const { theme, rowDirection } = useTheme();
  const { t } = useI18n();

  const selectedTranslationId = useQuranStore((s) => s.readingState.selectedTranslationId);
  const selectTranslation = useQuranStore((s) => s.selectTranslation);

  const [languages, setLanguages] = useState<LanguageResourceDTO[]>([]);
  const [editions, setEditions] = useState<TranslationEditionDTO[]>([]);
  const [selectedLang, setSelectedLang] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  const fetchAll = async (): Promise<void> => {
    setLoading(true);
    try {
      const [langRes, trRes] = await Promise.all([
        loadLanguages(),
        loadTranslationsOfflineFirst(),
      ]);
      setLanguages(langRes.data);
      setEditions(trRes.data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchAll();
  }, []);

  const filteredEditions = useMemo(() => {
    if (selectedLang === 'all') return editions;
    const lowered = selectedLang.toLowerCase();
    return editions.filter((e) => e.languageName.toLowerCase().includes(lowered));
  }, [editions, selectedLang]);

  return (
    <ScreenContainer scrollable={false}>
      <AppHeader
        title={t.quran.translationsTitle}
        subtitle={t.quran.translationsSubtitle}
        showBack
      />

      {selectedTranslationId ? (
        <AppButton
          label={t.quran.translationOff}
          onPress={() => void selectTranslation(null)}
          variant="outline"
          size="sm"
        />
      ) : null}

      {languages.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsRow}
        >
          <Pressable
            onPress={() => setSelectedLang('all')}
            style={[
              styles.chip,
              {
                backgroundColor:
                  selectedLang === 'all' ? theme.colors.accentSubtle : theme.colors.surface,
                borderColor:
                  selectedLang === 'all' ? theme.colors.accent : theme.colors.border,
              },
            ]}
          >
            <AppText
              variant="caption"
              weight={selectedLang === 'all' ? 'bold' : 'medium'}
              tone={selectedLang === 'all' ? 'accent' : 'secondary'}
            >
              {t.quran.translationAllLanguages}
            </AppText>
          </Pressable>
          {languages.slice(0, 15).map((lang) => {
            const active = selectedLang.toLowerCase() === lang.name.toLowerCase();
            return (
              <Pressable
                key={lang.id}
                onPress={() => setSelectedLang(lang.name)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active
                      ? theme.colors.accentSubtle
                      : theme.colors.surface,
                    borderColor: active ? theme.colors.accent : theme.colors.border,
                  },
                ]}
              >
                <AppText
                  variant="caption"
                  weight={active ? 'bold' : 'medium'}
                  tone={active ? 'accent' : 'secondary'}
                >
                  {lang.nativeName || lang.name}
                </AppText>
              </Pressable>
            );
          })}
        </ScrollView>
      ) : null}

      {loading ? (
        <LoadingState message={t.common.loading} />
      ) : filteredEditions.length === 0 ? (
        <AppCard variant="elevated" accentBorder>
          <EmptyState
            icon="language-outline"
            title={t.quran.translationsTitle}
            description={t.quran.translationEmpty}
            actionLabel={t.common.retry}
            onActionPress={() => void fetchAll()}
          />
        </AppCard>
      ) : (
        <FlatList
          data={filteredEditions}
          keyExtractor={(item) => String(item.id)}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const active = selectedTranslationId === item.id;
            return (
              <AppCard
                variant="elevated"
                accentBorder={active}
                onPress={() => void selectTranslation(item.id)}
                padding={14}
              >
                <View style={[styles.itemRow, { flexDirection: rowDirection }]}>
                  <View style={styles.flex1}>
                    <AppText variant="h4" weight="bold" tone={active ? 'accent' : 'primary'}>
                      {item.name}
                    </AppText>
                    <AppText variant="caption" tone="secondary">
                      {`${item.authorName}  •  ${item.languageName}`}
                    </AppText>
                    <AppText variant="caption" tone="muted">
                      {item.attribution}
                    </AppText>
                  </View>
                  {active ? (
                    <Ionicons name="checkmark-circle" size={22} color={theme.colors.accent} />
                  ) : null}
                </View>
              </AppCard>
            );
          }}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  chipsRow: {
    gap: 8,
    paddingBottom: 6,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  separator: {
    height: 10,
  },
  listContent: {
    paddingBottom: 32,
  },
  itemRow: {
    alignItems: 'center',
    gap: 12,
  },
  flex1: {
    flex: 1,
    gap: 2,
  },
});
