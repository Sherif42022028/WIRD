import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Linking, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import type { JuzMetadataDTO, QuranApiStatusDTO, SurahSummary } from '@wird/shared-types';
import {
  AppButton,
  AppCard,
  AppHeader,
  AppInput,
  AppText,
  EmptyState,
  IconButton,
  LoadingState,
  ScreenContainer,
} from '../../src/components';
import { getTanzilPagesIndex, type TanzilPageSummary } from '../../src/data/tanzilDataset';
import { SurahListItem } from '../../src/features/quran/SurahListItem';
import { toArabicIndicDigits } from '../../src/features/quran/mushafLayout';
import { useI18n } from '../../src/i18n/useI18n';
import {
  fetchQuranBackendStatus,
  loadJuzListOfflineFirst,
  loadSurahsOfflineFirst,
} from '../../src/services/quranService';
import { isRemoteApiConfigured } from '../../src/services/api';
import { useQuranStore } from '../../src/store/useQuranStore';
import { useTheme } from '../../src/theme/ThemeProvider';

type LibraryTab = 'surahs' | 'juz' | 'pages';

export default function QuranLibraryScreen(): React.JSX.Element {
  const router = useRouter();
  const { theme, isRtl, rowDirection } = useTheme();
  const { t, language, interpolate } = useI18n();
  const refreshLocalMeta = useQuranStore((s) => s.refreshLocalMeta);
  const lastPageNumber = useQuranStore((s) => s.readingState.lastPageNumber);

  const [activeTab, setActiveTab] = useState<LibraryTab>('surahs');
  const [searchQuery, setSearchQuery] = useState('');
  const [surahs, setSurahs] = useState<SurahSummary[]>([]);
  const [juzList, setJuzList] = useState<JuzMetadataDTO[]>([]);
  const [apiStatus, setApiStatus] = useState<QuranApiStatusDTO | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [offlineBanner, setOfflineBanner] = useState(false);
  const [errorCode, setErrorCode] = useState<string | null>(null);

  const pagesIndex = useMemo(() => getTanzilPagesIndex(), []);

  const loadData = useCallback(
    async (forceRefresh = false) => {
      if (forceRefresh) {
        setSyncing(true);
      } else {
        setLoading(true);
      }
      try {
        const [surahsRes, juzRes] = await Promise.all([
          loadSurahsOfflineFirst(language, forceRefresh),
          loadJuzListOfflineFirst(forceRefresh),
        ]);
        // Strictly guarantee canonical Mushaf ordering 1..114 (Al-Fatihah -> An-Nas)
        const orderedSurahs = [...surahsRes.data].sort((a, b) => a.id - b.id);
        const orderedJuz = [...juzRes.data].sort((a, b) => a.juzNumber - b.juzNumber);
        setSurahs(orderedSurahs);
        setJuzList(orderedJuz);
        setOfflineBanner(surahsRes.offline);
        setErrorCode(surahsRes.errorCode ?? null);
        await refreshLocalMeta();
        if (isRemoteApiConfigured) {
          void fetchQuranBackendStatus().then((statusRes) => setApiStatus(statusRes));
        }
      } finally {
        setLoading(false);
        setSyncing(false);
      }
    },
    [language, refreshLocalMeta],
  );

  useEffect(() => {
    void loadData(false);
  }, [loadData]);

  const filteredSurahs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return surahs;
    const normalizedArQuery = q.replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي');
    return surahs.filter((s) => {
      const normalizedArName = s.nameAr.replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي');
      return (
        s.nameAr.includes(q) ||
        normalizedArName.includes(normalizedArQuery) ||
        s.nameSimple.toLowerCase().includes(q) ||
        s.nameEn.toLowerCase().includes(q) ||
        s.transliteration.toLowerCase().includes(q) ||
        String(s.id) === q
      );
    });
  }, [surahs, searchQuery]);

  const handleOpenSurah = useCallback(
    (surah: SurahSummary) => {
      router.push({
        pathname: '/quran/reader',
        params: { surahId: String(surah.id) },
      });
    },
    [router],
  );

  const handleOpenJuz = useCallback(
    (juz: JuzMetadataDTO) => {
      router.push({
        pathname: '/quran/reader',
        params: { juzNumber: String(juz.juzNumber) },
      });
    },
    [router],
  );

  const handleOpenPage = useCallback(
    (pageNumber: number) => {
      router.push({
        pathname: '/quran/reader',
        params: { pageNumber: String(pageNumber) },
      });
    },
    [router],
  );

  const isTanzilSource =
    surahs[0]?.provenance?.sourceId?.startsWith('tanzil:') ?? false;

  const isAwaitingCredentials =
    errorCode === 'QURAN_FOUNDATION_NOT_CONFIGURED' ||
    (apiStatus !== null && !apiStatus.configured && surahs.length === 0);

  const handleOpenTanzilLink = useCallback(() => {
    void Linking.openURL('https://tanzil.net');
  }, []);

  const renderPageItem = useCallback(
    ({ item }: { item: TanzilPageSummary }) => {
      const surahTitle = isRtl
        ? item.surahNamesAr.map((n) => `${t.quran.surahPrefix} ${n}`).join(' • ')
        : item.surahNamesEn.join(' • ');
      return (
        <AppCard
          variant="elevated"
          onPress={() => handleOpenPage(item.pageNumber)}
          padding={12}
        >
          <View style={[styles.juzRow, { flexDirection: rowDirection }]}>
            <View
              style={[
                styles.juzBadge,
                {
                  backgroundColor: theme.colors.accentSubtle,
                  borderColor: theme.colors.goldBorder,
                },
              ]}
            >
              <AppText variant="label" weight="bold" tone="accent">
                {isRtl ? toArabicIndicDigits(item.pageNumber) : String(item.pageNumber)}
              </AppText>
            </View>
            <View style={styles.flex1}>
              <AppText variant="h4" weight="bold" numberOfLines={1}>
                {surahTitle}
              </AppText>
              <AppText variant="caption" tone="secondary">
                {[
                  interpolate(t.quran.pageLabel, {
                    page: isRtl ? toArabicIndicDigits(item.pageNumber) : item.pageNumber,
                  }),
                  interpolate(t.quran.juzLabel, {
                    juz: isRtl ? toArabicIndicDigits(item.juzNumber) : item.juzNumber,
                  }),
                  interpolate(t.quran.hizbLabel, {
                    hizb: isRtl ? toArabicIndicDigits(item.hizbNumber) : item.hizbNumber,
                  }),
                ].join('  •  ')}
              </AppText>
            </View>
            <Ionicons name="book-outline" size={18} color={theme.colors.accent} />
          </View>
        </AppCard>
      );
    },
    [handleOpenPage, interpolate, isRtl, rowDirection, t, theme],
  );

  return (
    <ScreenContainer scrollable={false}>
      <AppHeader
        title={t.quran.libraryTitle}
        subtitle={t.quran.librarySubtitle}
        rightSlot={
          <View style={[styles.headerActions, { flexDirection: rowDirection }]}>
            <IconButton
              icon="headset-outline"
              accessibilityLabel={t.quran.audioShortcut}
              onPress={() => router.push('/audio/player')}
              variant="surface"
            />
            <IconButton
              icon="search-outline"
              accessibilityLabel={t.quran.searchTitle}
              onPress={() => router.push('/quran/search')}
              variant="surface"
            />
            <IconButton
              icon="bookmark-outline"
              accessibilityLabel={t.quran.bookmarksTitle}
              onPress={() => router.push('/quran/bookmarks')}
              variant="surface"
            />
            <IconButton
              icon="language-outline"
              accessibilityLabel={t.quran.translationsTitle}
              onPress={() => router.push('/quran/translation')}
              variant="surface"
            />
          </View>
        }
      />

      {/* Quick Open Madani Mushaf Hero Strip */}
      <AppCard
        variant="hero"
        accentBorder
        padding={12}
        onPress={() => handleOpenPage(lastPageNumber ?? 1)}
      >
        <View style={[styles.mushafHeroRow, { flexDirection: rowDirection }]}>
          <View
            style={[
              styles.mushafHeroIcon,
              {
                backgroundColor: 'rgba(199, 164, 91, 0.16)',
                borderColor: 'rgba(199, 164, 91, 0.5)',
              },
            ]}
          >
            <Ionicons name="book" size={20} color="#D8BE83" />
          </View>
          <View style={styles.flex1}>
            <AppText variant="label" weight="bold" tone="heroPrimary">
              {t.quran.openMushafLabel}
            </AppText>
            <AppText variant="caption" tone="heroSecondary" numberOfLines={1}>
              {t.quran.openMushafSubtitle}
            </AppText>
          </View>
          <Ionicons
            name={isRtl ? 'chevron-back' : 'chevron-forward'}
            size={18}
            color="#D8BE83"
          />
        </View>
      </AppCard>

      {/* Offline / Pre-live Status Banner */}
      {offlineBanner && surahs.length > 0 ? (
        <AppCard variant="subtle" accentBorder padding={10}>
          <View style={[styles.bannerRow, { flexDirection: rowDirection }]}>
            <Ionicons name="cloud-offline-outline" size={18} color={theme.colors.accent} />
            <AppText variant="caption" tone="accent" style={styles.flex1}>
              {t.quran.offlineBadge}
            </AppText>
          </View>
        </AppCard>
      ) : null}

      {apiStatus?.environment === 'prelive' && apiStatus.configured ? (
        <AppCard variant="subtle" padding={10}>
          <AppText variant="caption" tone="info">
            {t.quran.preliveNotice}
          </AppText>
        </AppCard>
      ) : null}

      {/* Surahs / Juz / Pages 3-Tab Segmented Switch */}
      <View
        style={[
          styles.segmented,
          {
            flexDirection: rowDirection,
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
            borderRadius: theme.radii.md,
          },
        ]}
      >
        {(['surahs', 'juz', 'pages'] as const).map((tabKey) => {
          const active = activeTab === tabKey;
          const label =
            tabKey === 'surahs'
              ? `${t.quran.tabSurahs}${surahs.length > 0 ? ` (${surahs.length})` : ''}`
              : tabKey === 'juz'
                ? `${t.quran.tabJuz}${juzList.length > 0 ? ` (${juzList.length})` : ''}`
                : `${t.quran.tabPages} (${pagesIndex.length})`;
          return (
            <Pressable
              key={tabKey}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => setActiveTab(tabKey)}
              style={[
                styles.segmentItem,
                {
                  backgroundColor: active ? theme.colors.accentSubtle : 'transparent',
                  borderColor: active ? theme.colors.goldBorder : 'transparent',
                  borderRadius: theme.radii.sm,
                },
              ]}
            >
              <AppText
                variant="caption"
                weight={active ? 'bold' : 'medium'}
                tone={active ? 'accent' : 'secondary'}
                align="center"
              >
                {label}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {activeTab === 'surahs' && surahs.length > 0 ? (
        <AppInput
          placeholder={t.quran.searchSurahPlaceholder}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      ) : null}

      {loading ? (
        <LoadingState message={t.common.loading} />
      ) : activeTab === 'surahs' ? (
        surahs.length === 0 ? (
          <AppCard variant="elevated" accentBorder>
            <EmptyState
              icon={isAwaitingCredentials ? 'key-outline' : 'cloud-offline-outline'}
              title={
                isAwaitingCredentials
                  ? t.quran.awaitingCredentialsTitle
                  : t.quran.offlineEmptyTitle
              }
              description={
                isAwaitingCredentials
                  ? t.quran.awaitingCredentialsBody
                  : t.quran.offlineEmptyBody
              }
              actionLabel={syncing ? t.quran.syncing : t.quran.syncNow}
              onActionPress={() => void loadData(true)}
            />
            <AppText variant="caption" tone="muted" align="center">
              {t.quran.sourceAttribution}
            </AppText>
          </AppCard>
        ) : (
          <FlatList
            data={filteredSurahs}
            keyExtractor={(item) => String(item.id)}
            renderItem={({ item }) => (
              <SurahListItem surah={item} onPress={handleOpenSurah} />
            )}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            ListFooterComponent={
              <View style={styles.listFooter}>
                <AppButton
                  label={t.audio.manageOfflineCenter}
                  onPress={() => router.push('/audio/downloads')}
                  variant="outline"
                  size="sm"
                />
                {isRemoteApiConfigured ? (
                  <AppButton
                    label={syncing ? t.quran.syncing : t.quran.syncNow}
                    onPress={() => void loadData(true)}
                    variant="ghost"
                    size="sm"
                    loading={syncing}
                  />
                ) : null}
                {isTanzilSource ? (
                  <Pressable
                    accessibilityRole="link"
                    onPress={handleOpenTanzilLink}
                  >
                    <AppText variant="caption" tone="accent" align="center">
                      {t.quran.tanzilAttribution}
                    </AppText>
                  </Pressable>
                ) : (
                  <AppText variant="caption" tone="muted" align="center">
                    {t.quran.sourceAttribution}
                  </AppText>
                )}
              </View>
            }
          />
        )
      ) : activeTab === 'juz' ? (
        juzList.length === 0 ? (
          <AppCard variant="elevated" accentBorder>
            <EmptyState
              icon={isAwaitingCredentials ? 'key-outline' : 'layers-outline'}
              title={
                isAwaitingCredentials
                  ? t.quran.awaitingCredentialsTitle
                  : t.quran.offlineEmptyTitle
              }
              description={
                isAwaitingCredentials
                  ? t.quran.awaitingCredentialsBody
                  : t.quran.offlineEmptyBody
              }
              actionLabel={syncing ? t.quran.syncing : t.quran.syncNow}
              onActionPress={() => void loadData(true)}
            />
          </AppCard>
        ) : (
          <FlatList
            data={juzList}
            keyExtractor={(item) => String(item.juzNumber)}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <AppCard
                variant="elevated"
                onPress={() => handleOpenJuz(item)}
                padding={14}
              >
                <View style={[styles.juzRow, { flexDirection: rowDirection }]}>
                  <View
                    style={[
                      styles.juzBadge,
                      {
                        backgroundColor: theme.colors.accentSubtle,
                        borderColor: theme.colors.goldBorder,
                      },
                    ]}
                  >
                    <AppText variant="label" weight="bold" tone="accent">
                      {isRtl
                        ? toArabicIndicDigits(item.juzNumber)
                        : String(item.juzNumber)}
                    </AppText>
                  </View>
                  <View style={styles.flex1}>
                    <AppText variant="h4" weight="bold">
                      {interpolate(t.quran.juzTitle, {
                        number: isRtl
                          ? toArabicIndicDigits(item.juzNumber)
                          : item.juzNumber,
                      })}
                    </AppText>
                    <AppText variant="caption" tone="secondary">
                      {[
                        item.firstVerseKey
                          ? `${item.firstVerseKey} → ${item.lastVerseKey ?? ''}`
                          : null,
                        interpolate(t.quran.juzVersesCount, { count: item.versesCount }),
                      ]
                        .filter(Boolean)
                        .join('  •  ')}
                    </AppText>
                  </View>
                  <Ionicons
                    name="book-outline"
                    size={18}
                    color={theme.colors.accent}
                  />
                </View>
              </AppCard>
            )}
          />
        )
      ) : (
        <FlatList
          data={pagesIndex}
          keyExtractor={(item) => `page_${item.pageNumber}`}
          renderItem={renderPageItem}
          initialNumToRender={15}
          maxToRenderPerBatch={20}
          windowSize={9}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerActions: {
    gap: 5,
  },
  mushafHeroRow: {
    alignItems: 'center',
    gap: 12,
  },
  mushafHeroIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerRow: {
    alignItems: 'center',
    gap: 8,
  },
  segmented: {
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    minHeight: 38,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  separator: {
    height: 10,
  },
  listContent: {
    paddingBottom: 32,
  },
  listFooter: {
    alignItems: 'center',
    gap: 8,
    paddingTop: 18,
  },
  juzRow: {
    alignItems: 'center',
    gap: 12,
  },
  juzBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex1: {
    flex: 1,
  },
});
