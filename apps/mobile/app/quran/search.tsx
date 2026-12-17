import React, { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import type { QuranSearchResponseDTO, QuranSearchResultDTO } from '@wird/shared-types';
import {
  AppButton,
  AppCard,
  AppHeader,
  AppInput,
  AppText,
  EmptyState,
  LoadingState,
  ScreenContainer,
} from '../../src/components';
import { getTanzilSurahById } from '../../src/data/tanzilDataset';
import { useI18n } from '../../src/i18n/useI18n';
import { searchQuranSmart } from '../../src/services/quranService';
import { useTheme } from '../../src/theme/ThemeProvider';

export default function QuranSearchScreen(): React.JSX.Element {
  const router = useRouter();
  const { rowDirection } = useTheme();
  const { t, language } = useI18n();

  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [response, setResponse] = useState<QuranSearchResponseDTO | null>(null);
  const [scopeNotice, setScopeNotice] = useState(false);

  const handleSearch = async (): Promise<void> => {
    const trimmed = query.trim();
    if (!trimmed) return;
    setSearching(true);
    try {
      const res = await searchQuranSmart(trimmed, language);
      setResponse(res.data);
      setScopeNotice(
        res.errorCode === 'QURAN_SEARCH_SCOPE_NOT_ENABLED' ||
          res.errorCode === 'QURAN_API_FORBIDDEN' ||
          res.errorCode === 'QURAN_FOUNDATION_NOT_CONFIGURED',
      );
    } finally {
      setSearching(false);
    }
  };

  const handleOpenResult = (item: QuranSearchResultDTO): void => {
    router.push({
      pathname: '/quran/reader',
      params: {
        surahId: String(item.surahId),
        ayahNumber: String(item.ayahNumber),
      },
    });
  };

  return (
    <ScreenContainer scrollable={false}>
      <AppHeader title={t.quran.searchTitle} showBack />

      <View style={[styles.searchRow, { flexDirection: rowDirection }]}>
        <AppInput
          placeholder={t.quran.searchPlaceholder}
          value={query}
          onChangeText={setQuery}
          returnKeyType="search"
          onSubmitEditing={() => void handleSearch()}
          containerStyle={styles.flex1}
        />
        <AppButton
          label={t.quran.searchButton}
          onPress={() => void handleSearch()}
          loading={searching}
          variant="primary"
        />
      </View>

      {scopeNotice ? (
        <AppCard variant="subtle" padding={12}>
          <AppText variant="caption" tone="info">
            {t.quran.searchScopeNotice}
          </AppText>
        </AppCard>
      ) : null}

      {response ? (
        <AppText variant="caption" tone="muted">
          {response.mode === 'remote' ? t.quran.searchModeRemote : t.quran.searchModeLocal}
        </AppText>
      ) : null}

      {searching ? (
        <LoadingState message={t.common.loading} />
      ) : !response ? (
        <AppCard variant="elevated">
          <EmptyState
            icon="search-outline"
            title={t.quran.searchEmptyTitle}
            description={t.quran.searchEmptyBody}
          />
        </AppCard>
      ) : response.results.length === 0 ? (
        <AppCard variant="elevated">
          <EmptyState
            icon="search-outline"
            title={t.quran.searchTitle}
            description={t.quran.searchNoResults}
          />
        </AppCard>
      ) : (
        <FlatList
          data={response.results}
          keyExtractor={(item, idx) => `${item.verseKey}_${idx}`}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const surah = getTanzilSurahById(item.surahId);
            const surahTitle = surah
              ? language === 'ar'
                ? surah.nameAr
                : surah.nameSimple
              : null;
            return (
              <AppCard
                variant="elevated"
                onPress={() => handleOpenResult(item)}
                padding={14}
              >
                <AppText variant="label" weight="bold" tone="accent">
                  {[surahTitle, item.verseKey, item.translationName]
                    .filter(Boolean)
                    .join('  •  ')}
                </AppText>
                <AppText
                  variant={item.matchedIn === 'arabic' ? 'quran' : 'body'}
                  quranFontSize={20}
                  tone="primary"
                >
                  {item.text}
                </AppText>
              </AppCard>
            );
          }}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  searchRow: {
    alignItems: 'center',
    gap: 10,
  },
  separator: {
    height: 10,
  },
  listContent: {
    paddingBottom: 32,
  },
  flex1: {
    flex: 1,
  },
});
