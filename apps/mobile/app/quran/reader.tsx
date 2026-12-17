import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Linking,
  Pressable,
  StyleSheet,
  View,
  type ViewToken,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { AyahRecord, SurahSummary } from '@wird/shared-types';
import {
  AppButton,
  AppCard,
  AppHeader,
  AppText,
  EmptyState,
  IconButton,
  LoadingState,
  ScreenContainer,
} from '../../src/components';
import { TANZIL_METADATA, getTanzilSurahById } from '../../src/data/tanzilDataset';
import { getCachedSurahById } from '../../src/database/quranRepository';
import { AyahActionSheet } from '../../src/features/quran/AyahActionSheet';
import { AyahRow } from '../../src/features/quran/AyahRow';
import { JumpToModal } from '../../src/features/quran/JumpToModal';
import {
  MushafPageView,
  groupAyahsIntoMushafPages,
  type MushafPageGroup,
} from '../../src/features/quran/MushafPageView';
import { QuranText } from '../../src/features/quran/QuranText';
import { useI18n } from '../../src/i18n/useI18n';
import {
  loadJuzAyahsOfflineFirst,
  loadPageAyahsOfflineFirst,
  loadRecitationsMetadata,
  loadSurahAyahsOfflineFirst,
} from '../../src/services/quranService';
import { useAppStore } from '../../src/store/useAppStore';
import { useAudioStore } from '../../src/store/useAudioStore';
import { useQuranStore } from '../../src/store/useQuranStore';
import { useTheme } from '../../src/theme/ThemeProvider';

type ReaderDisplayMode = 'mushaf' | 'verses';

export default function QuranReaderScreen(): React.JSX.Element {
  const router = useRouter();
  const params = useLocalSearchParams<{
    surahId?: string;
    ayahNumber?: string;
    pageNumber?: string;
    juzNumber?: string;
  }>();

  const { theme, mode: themeMode, isRtl, rowDirection } = useTheme();
  const insets = useSafeAreaInsets();
  const { t, interpolate } = useI18n();

  const quranFontSize = useAppStore((s) => s.quranFontSize);
  const setQuranFontSize = useAppStore((s) => s.setQuranFontSize);
  const playAyah = useAudioStore((s) => s.playAyah);

  const selectedTranslationId = useQuranStore((s) => s.readingState.selectedTranslationId);
  const bookmarks = useQuranStore((s) => s.bookmarks);
  const toggleBookmark = useQuranStore((s) => s.toggleBookmark);
  const updateLastPosition = useQuranStore((s) => s.updateLastPosition);
  const logSession = useQuranStore((s) => s.logSession);

  const initialSurahId = params.surahId ? Number(params.surahId) : undefined;
  const initialPage = params.pageNumber ? Number(params.pageNumber) : undefined;
  const initialJuz = params.juzNumber ? Number(params.juzNumber) : undefined;
  const targetAyahParam = params.ayahNumber ? Number(params.ayahNumber) : undefined;

  const [displayMode, setDisplayMode] = useState<ReaderDisplayMode>(
    selectedTranslationId ? 'verses' : 'mushaf',
  );
  const [mode, setMode] = useState<'surah' | 'page' | 'juz'>(
    initialPage ? 'page' : initialJuz ? 'juz' : 'surah',
  );
  const [activeSurahId, setActiveSurahId] = useState<number>(initialSurahId ?? 1);
  const [activePageNumber, setActivePageNumber] = useState<number>(initialPage ?? 1);
  const [activeJuzNumber, setActiveJuzNumber] = useState<number>(initialJuz ?? 1);
  const [focusedAyahNumber, setFocusedAyahNumber] = useState<number | null>(
    targetAyahParam ?? null,
  );

  const [surahMeta, setSurahMeta] = useState<SurahSummary | null>(null);
  const [ayahs, setAyahs] = useState<AyahRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [selectedAyah, setSelectedAyah] = useState<AyahRecord | null>(null);
  const [jumpModalVisible, setJumpModalVisible] = useState(false);
  const [recitationsCount, setRecitationsCount] = useState<number>(0);

  const versesListRef = useRef<FlatList<AyahRecord>>(null);
  const mushafListRef = useRef<FlatList<MushafPageGroup>>(null);
  const surahMetaRef = useRef<SurahSummary | null>(null);
  const sessionStartMs = useRef<number>(Date.now());
  const sessionBoundsRef = useRef<{ start: number; end: number } | null>(null);

  useEffect(() => {
    surahMetaRef.current = surahMeta;
  }, [surahMeta]);

  const mushafPages = useMemo(
    () => groupAyahsIntoMushafPages(ayahs, surahMeta),
    [ayahs, surahMeta],
  );

  const bookmarkedAyahKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const b of bookmarks) {
      if (b.verseKey) {
        keys.add(b.verseKey);
      }
    }
    return keys;
  }, [bookmarks]);

  const focusedAyahKey = useMemo(() => {
    if (!focusedAyahNumber) return null;
    const match = ayahs.find((a) => a.ayahNumber === focusedAyahNumber);
    return match?.verseKey ?? null;
  }, [ayahs, focusedAyahNumber]);

  const loadContent = useCallback(async () => {
    setLoading(true);
    setErrorCode(null);
    try {
      if (mode === 'surah') {
        const [cachedMeta, result] = await Promise.all([
          getCachedSurahById(activeSurahId),
          loadSurahAyahsOfflineFirst(activeSurahId, {
            translationId: selectedTranslationId,
          }),
        ]);
        const resolvedMeta = cachedMeta ?? getTanzilSurahById(activeSurahId);
        setSurahMeta(resolvedMeta);
        setAyahs(result.data);
        setOffline(result.offline);
        setErrorCode(result.errorCode ?? null);
      } else if (mode === 'page') {
        const result = await loadPageAyahsOfflineFirst(
          activePageNumber,
          selectedTranslationId,
        );
        setSurahMeta(null);
        setAyahs(result.data);
        setOffline(result.offline);
        setErrorCode(result.errorCode ?? null);
      } else {
        const result = await loadJuzAyahsOfflineFirst(
          activeJuzNumber,
          selectedTranslationId,
        );
        setSurahMeta(null);
        setAyahs(result.data);
        setOffline(result.offline);
        setErrorCode(result.errorCode ?? null);
      }
    } finally {
      setLoading(false);
    }
  }, [mode, activeSurahId, activePageNumber, activeJuzNumber, selectedTranslationId]);

  useEffect(() => {
    void loadContent();
  }, [loadContent]);

  useEffect(() => {
    void loadRecitationsMetadata().then((list) => setRecitationsCount(list.length));
  }, []);

  // Scroll to target Ayah when requested (from Search, Bookmarks, or Continue Reading)
  useEffect(() => {
    if (!focusedAyahNumber || ayahs.length === 0) return;

    if (displayMode === 'mushaf') {
      const pageIdx = mushafPages.findIndex((p) =>
        p.segments.some((seg) =>
          seg.ayahs.some((a) => a.ayahNumber === focusedAyahNumber),
        ),
      );
      if (pageIdx >= 0) {
        setTimeout(() => {
          mushafListRef.current?.scrollToIndex({
            index: pageIdx,
            animated: true,
            viewPosition: 0.05,
          });
        }, 180);
      }
      return;
    }

    const idx = ayahs.findIndex((a) => a.ayahNumber === focusedAyahNumber);
    if (idx >= 0) {
      setTimeout(() => {
        versesListRef.current?.scrollToIndex({
          index: idx,
          animated: true,
          viewPosition: 0.2,
        });
      }, 180);
    }
  }, [focusedAyahNumber, ayahs, displayMode, mushafPages]);

  // Persist reading session on unmount if the user read real Ayahs
  useEffect(() => {
    const startMs = sessionStartMs.current;
    return () => {
      const bounds = sessionBoundsRef.current;
      if (bounds) {
        const durationSec = Math.max(1, Math.round((Date.now() - startMs) / 1000));
        void logSession(bounds.start, bounds.end, durationSec);
      }
    };
  }, [logSession]);

  const recordVisibleAyah = useCallback(
    (firstItem: AyahRecord) => {
      if (!sessionBoundsRef.current) {
        sessionBoundsRef.current = { start: firstItem.id, end: firstItem.id };
      } else {
        sessionBoundsRef.current = {
          start: Math.min(sessionBoundsRef.current.start, firstItem.id),
          end: Math.max(sessionBoundsRef.current.end, firstItem.id),
        };
      }

      const resolvedSurah =
        surahMetaRef.current?.id === firstItem.surahId
          ? surahMetaRef.current
          : getTanzilSurahById(firstItem.surahId);

      void updateLastPosition({
        surahId: firstItem.surahId,
        surahNameAr: resolvedSurah?.nameAr ?? null,
        surahNameEn: resolvedSurah?.nameSimple ?? null,
        ayahNumber: firstItem.ayahNumber,
        verseKey: firstItem.verseKey,
        pageNumber: firstItem.pageNumber ?? null,
        juzNumber: firstItem.juzNumber ?? null,
      });
    },
    [updateLastPosition],
  );

  const recordVisibleAyahRef = useRef(recordVisibleAyah);
  useEffect(() => {
    recordVisibleAyahRef.current = recordVisibleAyah;
  }, [recordVisibleAyah]);

  const onVersesViewableChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      const firstItem = viewableItems[0]?.item as AyahRecord | undefined;
      if (firstItem) {
        recordVisibleAyahRef.current(firstItem);
      }
    },
  ).current;

  const onMushafViewableChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      const firstPage = viewableItems[0]?.item as MushafPageGroup | undefined;
      if (firstPage?.firstAyah) {
        recordVisibleAyahRef.current(firstPage.firstAyah);
      }
    },
  ).current;

  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 30 }).current;

  const isAyahBookmarked = useCallback(
    (ayah: AyahRecord) =>
      bookmarks.some((b) => b.surahId === ayah.surahId && b.ayahId === ayah.id),
    [bookmarks],
  );

  const selectedBookmarkRecord = selectedAyah
    ? bookmarks.find(
        (b) => b.surahId === selectedAyah.surahId && b.ayahId === selectedAyah.id,
      )
    : undefined;

  const screenTitle =
    mode === 'surah'
      ? surahMeta
        ? `${t.quran.surahPrefix} ${surahMeta.nameAr}`
        : `${t.quran.readerTitle} (${activeSurahId})`
      : mode === 'page'
        ? interpolate(t.quran.pageLabel, { page: activePageNumber })
        : interpolate(t.quran.juzTitle, { number: activeJuzNumber });

  const isTanzilSource =
    ayahs[0]?.provenance?.sourceId?.startsWith('tanzil:') ?? false;

  const screenSubtitle =
    mode === 'surah' && surahMeta
      ? `${surahMeta.transliteration} • ${surahMeta.ayahCount} ${t.quran.ayahsUnit}`
      : offline
        ? t.quran.offlineBadge
        : isTanzilSource
          ? t.quran.tanzilAttribution
          : t.quran.sourceAttribution;

  const handleJumpAyah = (ayahNumber: number): void => {
    setFocusedAyahNumber(ayahNumber);
    if (displayMode === 'mushaf') {
      const pageIdx = mushafPages.findIndex((p) =>
        p.segments.some((seg) => seg.ayahs.some((a) => a.ayahNumber === ayahNumber)),
      );
      if (pageIdx >= 0) {
        mushafListRef.current?.scrollToIndex({
          index: pageIdx,
          animated: true,
          viewPosition: 0.05,
        });
      }
      return;
    }
    const idx = ayahs.findIndex((a) => a.ayahNumber === ayahNumber);
    if (idx >= 0) {
      versesListRef.current?.scrollToIndex({
        index: idx,
        animated: true,
        viewPosition: 0.15,
      });
    }
  };

  const handleJumpPage = (pageNum: number): void => {
    setMode('page');
    setActivePageNumber(pageNum);
    setFocusedAyahNumber(null);
  };

  const handleJumpJuz = (juzNum: number): void => {
    setMode('juz');
    setActiveJuzNumber(juzNum);
    setFocusedAyahNumber(null);
  };

  const handlePrev = (): void => {
    if (mode === 'surah' && activeSurahId > 1) {
      setActiveSurahId((prev) => prev - 1);
      setFocusedAyahNumber(null);
    } else if (mode === 'page' && activePageNumber > 1) {
      setActivePageNumber((prev) => prev - 1);
      setFocusedAyahNumber(null);
    } else if (mode === 'juz' && activeJuzNumber > 1) {
      setActiveJuzNumber((prev) => prev - 1);
      setFocusedAyahNumber(null);
    }
  };

  const handleNext = (): void => {
    if (mode === 'surah' && activeSurahId < 114) {
      setActiveSurahId((prev) => prev + 1);
      setFocusedAyahNumber(null);
    } else if (mode === 'page' && activePageNumber < 604) {
      setActivePageNumber((prev) => prev + 1);
      setFocusedAyahNumber(null);
    } else if (mode === 'juz' && activeJuzNumber < 30) {
      setActiveJuzNumber((prev) => prev + 1);
      setFocusedAyahNumber(null);
    }
  };

  const prevLabel =
    mode === 'surah'
      ? t.quran.previousSurah
      : mode === 'page'
        ? t.quran.previousPage
        : t.quran.previousJuz;

  const nextLabel =
    mode === 'surah'
      ? t.quran.nextSurah
      : mode === 'page'
        ? t.quran.nextPage
        : t.quran.nextJuz;

  const isPrevDisabled =
    (mode === 'surah' && activeSurahId <= 1) ||
    (mode === 'page' && activePageNumber <= 1) ||
    (mode === 'juz' && activeJuzNumber <= 1);

  const isNextDisabled =
    (mode === 'surah' && activeSurahId >= 114) ||
    (mode === 'page' && activePageNumber >= 604) ||
    (mode === 'juz' && activeJuzNumber >= 30);

  const isAwaitingCredentials = errorCode === 'QURAN_FOUNDATION_NOT_CONFIGURED';

  const isDarkTheme = themeMode === 'dark';
  const mushafPaperBg = isDarkTheme ? '#0B211B' : '#FAF5E6';
  const mushafToolbarBg = isDarkTheme ? '#0E261F' : '#F4ECDA';
  const mushafToolbarBorder = isDarkTheme
    ? 'rgba(199, 164, 91, 0.28)'
    : 'rgba(166, 128, 54, 0.28)';
  const mushafToolbarIcon = isDarkTheme ? '#D8BE83' : '#153B30';

  const footerElement = (
    <View
      style={[
        styles.footerWrap,
        displayMode === 'mushaf' ? styles.mushafFooterPad : undefined,
      ]}
    >
      <View style={[styles.surahNavRow, { flexDirection: rowDirection }]}>
        <AppButton
          label={prevLabel}
          onPress={handlePrev}
          variant="outline"
          size="sm"
          disabled={isPrevDisabled}
          style={styles.flex1}
        />
        <AppButton
          label={nextLabel}
          onPress={handleNext}
          variant="primary"
          size="sm"
          disabled={isNextDisabled}
          style={styles.flex1}
        />
      </View>
      {isTanzilSource ? (
        <Pressable
          accessibilityRole="link"
          onPress={() => void Linking.openURL('https://tanzil.net')}
        >
          <AppText variant="caption" tone="muted" align="center">
            {t.quran.tanzilAttribution}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );

  const sharedModals = (
    <>
      <AyahActionSheet
        ayah={selectedAyah}
        surahNameAr={
          selectedAyah
            ? surahMeta?.id === selectedAyah.surahId
              ? surahMeta.nameAr
              : getTanzilSurahById(selectedAyah.surahId)?.nameAr
            : surahMeta?.nameAr
        }
        surahNameEn={
          selectedAyah
            ? surahMeta?.id === selectedAyah.surahId
              ? surahMeta.nameSimple
              : getTanzilSurahById(selectedAyah.surahId)?.nameSimple
            : surahMeta?.nameSimple
        }
        bookmarked={selectedAyah ? isAyahBookmarked(selectedAyah) : false}
        existingNote={selectedBookmarkRecord?.note}
        onClose={() => setSelectedAyah(null)}
        onToggleBookmark={async (note) => {
          if (!selectedAyah) return;
          const resolvedSurah =
            surahMeta?.id === selectedAyah.surahId
              ? surahMeta
              : getTanzilSurahById(selectedAyah.surahId);
          await toggleBookmark({
            surahId: selectedAyah.surahId,
            ayahId: selectedAyah.id,
            verseKey: selectedAyah.verseKey,
            surahNameAr: resolvedSurah?.nameAr ?? null,
            pageNumber: selectedAyah.pageNumber ?? 1,
            note,
          });
        }}
        onOpenTranslation={() => router.push('/quran/translation')}
        onOpenTafsir={(verseKey) =>
          router.push({ pathname: '/quran/tafsir', params: { verseKey } })
        }
        onPlayAyah={async (ayah, repeat) => {
          await playAyah(ayah.surahId, ayah.ayahNumber, { repeat });
        }}
        onSaveReadingPosition={async (ayah) => {
          const resolvedSurah =
            surahMeta?.id === ayah.surahId
              ? surahMeta
              : getTanzilSurahById(ayah.surahId);
          await updateLastPosition({
            surahId: ayah.surahId,
            surahNameAr: resolvedSurah?.nameAr ?? null,
            surahNameEn: resolvedSurah?.nameSimple ?? null,
            ayahNumber: ayah.ayahNumber,
            verseKey: ayah.verseKey,
            pageNumber: ayah.pageNumber ?? null,
            juzNumber: ayah.juzNumber ?? null,
          });
        }}
      />

      <JumpToModal
        visible={jumpModalVisible}
        maxAyahInSurah={surahMeta?.ayahCount}
        onClose={() => setJumpModalVisible(false)}
        onJumpAyah={handleJumpAyah}
        onJumpPage={handleJumpPage}
        onJumpJuz={handleJumpJuz}
      />
    </>
  );

  if (displayMode === 'mushaf') {
    return (
      <View
        style={[
          styles.mushafScreen,
          {
            backgroundColor: mushafPaperBg,
            paddingTop: insets.top,
          },
        ]}
      >
        {/* Sleek Minimal WIRD Mushaf Toolbar */}
        <View
          style={[
            styles.mushafToolbar,
            {
              flexDirection: rowDirection,
              backgroundColor: mushafToolbarBg,
              borderBottomColor: mushafToolbarBorder,
            },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.common.back}
            onPress={() => router.back()}
            style={styles.mushafToolBtn}
          >
            <Ionicons
              name={isRtl ? 'chevron-forward' : 'chevron-back'}
              size={22}
              color={mushafToolbarIcon}
            />
          </Pressable>

          <View style={styles.flex1}>
            <AppText
              variant="label"
              weight="bold"
              tone={isDarkTheme ? 'accent' : 'primary'}
              numberOfLines={1}
            >
              {screenTitle}
            </AppText>
          </View>

          <View style={[styles.mushafToolActions, { flexDirection: rowDirection }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Decrease Quran font size"
              onPress={() => void setQuranFontSize(quranFontSize - 2)}
              style={styles.mushafToolBtn}
            >
              <Ionicons name="remove" size={18} color={mushafToolbarIcon} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Increase Quran font size"
              onPress={() => void setQuranFontSize(quranFontSize + 2)}
              style={styles.mushafToolBtn}
            >
              <Ionicons name="add" size={18} color={mushafToolbarIcon} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.audio.listenSurahTooltip}
              onPress={() =>
                router.push({
                  pathname: '/audio/player',
                  params: {
                    surahId: String(ayahs[0]?.surahId ?? activeSurahId),
                    autoPlay: '1',
                  },
                })
              }
              style={styles.mushafToolBtn}
            >
              <Ionicons name="headset-outline" size={19} color={mushafToolbarIcon} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.quran.jumpTo}
              onPress={() => setJumpModalVisible(true)}
              style={styles.mushafToolBtn}
            >
              <Ionicons name="navigate-outline" size={19} color={mushafToolbarIcon} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.quran.viewModeVerses}
              onPress={() => setDisplayMode('verses')}
              style={styles.mushafToolBtn}
            >
              <Ionicons name="list-outline" size={20} color={mushafToolbarIcon} />
            </Pressable>
          </View>
        </View>

        {loading ? (
          <LoadingState message={t.common.loading} fullScreen />
        ) : ayahs.length === 0 ? (
          <View style={styles.mushafEmptyWrap}>
            <AppCard variant="elevated" accentBorder>
              <EmptyState
                icon={isAwaitingCredentials ? 'key-outline' : 'book-outline'}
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
                actionLabel={t.common.retry}
                onActionPress={() => void loadContent()}
              />
            </AppCard>
          </View>
        ) : (
          <FlatList
            ref={mushafListRef}
            data={mushafPages}
            keyExtractor={(item) => `mushaf_page_${item.pageNumber}`}
            initialNumToRender={3}
            maxToRenderPerBatch={4}
            windowSize={5}
            onViewableItemsChanged={onMushafViewableChanged}
            viewabilityConfig={viewabilityConfig}
            onScrollToIndexFailed={(info) => {
              setTimeout(() => {
                mushafListRef.current?.scrollToIndex({
                  index: Math.min(info.index, Math.max(0, mushafPages.length - 1)),
                  animated: false,
                });
              }, 250);
            }}
            ItemSeparatorComponent={() => (
              <View
                style={[
                  styles.mushafPageDivider,
                  { backgroundColor: mushafToolbarBorder },
                ]}
              />
            )}
            contentContainerStyle={{ paddingBottom: Math.max(28, insets.bottom + 16) }}
            showsVerticalScrollIndicator={false}
            renderItem={({ item }) => (
              <MushafPageView
                page={item}
                bookmarkedAyahKeys={bookmarkedAyahKeys}
                focusedAyahKey={focusedAyahKey}
                onPressAyah={setSelectedAyah}
              />
            )}
            ListFooterComponent={footerElement}
          />
        )}

        {sharedModals}
      </View>
    );
  }

  return (
    <ScreenContainer scrollable={false}>
      <AppHeader
        title={screenTitle}
        subtitle={screenSubtitle}
        showBack
        rightSlot={
          <View style={[styles.headerControls, { flexDirection: rowDirection }]}>
            <IconButton
              icon="remove-outline"
              accessibilityLabel="Decrease Quran font size"
              onPress={() => void setQuranFontSize(quranFontSize - 2)}
              variant="subtle"
            />
            <IconButton
              icon="add-outline"
              accessibilityLabel="Increase Quran font size"
              onPress={() => void setQuranFontSize(quranFontSize + 2)}
              variant="subtle"
            />
            <IconButton
              icon="headset-outline"
              accessibilityLabel={t.audio.listenSurahTooltip}
              onPress={() =>
                router.push({
                  pathname: '/audio/player',
                  params: {
                    surahId: String(ayahs[0]?.surahId ?? activeSurahId),
                    autoPlay: '1',
                  },
                })
              }
              variant="surface"
            />
            <IconButton
              icon="navigate-outline"
              accessibilityLabel={t.quran.jumpTo}
              onPress={() => setJumpModalVisible(true)}
              variant="surface"
            />
          </View>
        }
      />

      {/* Reader Display Mode Switch: Mushaf Page View vs Verse-by-Verse */}
      <View
        style={[
          styles.modeSwitcher,
          {
            flexDirection: rowDirection,
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
            borderRadius: theme.radii.md,
          },
        ]}
      >
        {(
          [
            { key: 'mushaf', label: t.quran.viewModeMushaf, icon: 'book-outline' },
            { key: 'verses', label: t.quran.viewModeVerses, icon: 'list-outline' },
          ] as const
        ).map((opt) => {
          const active = displayMode === opt.key;
          return (
            <Pressable
              key={opt.key}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => setDisplayMode(opt.key)}
              style={[
                styles.modeOption,
                {
                  flexDirection: rowDirection,
                  backgroundColor: active ? theme.colors.accentSubtle : 'transparent',
                  borderColor: active ? theme.colors.goldBorder : 'transparent',
                  borderRadius: theme.radii.sm,
                },
              ]}
            >
              <Ionicons
                name={opt.icon}
                size={15}
                color={active ? theme.colors.accent : theme.colors.textSecondary}
              />
              <AppText
                variant="caption"
                weight={active ? 'bold' : 'medium'}
                tone={active ? 'accent' : 'secondary'}
              >
                {opt.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {loading ? (
        <LoadingState message={t.common.loading} fullScreen />
      ) : ayahs.length === 0 ? (
        <AppCard variant="elevated" accentBorder>
          <EmptyState
            icon={isAwaitingCredentials ? 'key-outline' : 'book-outline'}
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
            actionLabel={t.common.retry}
            onActionPress={() => void loadContent()}
          />
        </AppCard>
      ) : (
        <FlatList
          ref={versesListRef}
          data={ayahs}
          keyExtractor={(item) => item.verseKey}
          initialNumToRender={12}
          maxToRenderPerBatch={15}
          windowSize={9}
          removeClippedSubviews
          onViewableItemsChanged={onVersesViewableChanged}
          viewabilityConfig={viewabilityConfig}
          onScrollToIndexFailed={(info) => {
            setTimeout(() => {
              versesListRef.current?.scrollToIndex({
                index: Math.min(info.index, Math.max(0, ayahs.length - 1)),
                animated: false,
              });
            }, 250);
          }}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <View style={styles.listHeader}>
              {mode === 'surah' && surahMeta?.bismillahPre ? (
                <AppCard variant="subtle" accentBorder padding={16}>
                  <QuranText
                    text={TANZIL_METADATA.bismillahText}
                    align="center"
                    fontSizeOverride={Math.max(22, Math.min(30, quranFontSize))}
                  />
                </AppCard>
              ) : null}
              {recitationsCount > 0 ? (
                <AppText variant="caption" tone="muted" align="center">
                  {interpolate(t.quran.recitationsAvailableHint, {
                    count: recitationsCount,
                  })}
                </AppText>
              ) : null}
            </View>
          }
          renderItem={({ item }) => (
            <AyahRow
              ayah={item}
              bookmarked={isAyahBookmarked(item)}
              highlighted={focusedAyahNumber === item.ayahNumber}
              showTranslation={Boolean(selectedTranslationId)}
              onPress={setSelectedAyah}
            />
          )}
          ListFooterComponent={footerElement}
        />
      )}

      {sharedModals}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  mushafScreen: {
    flex: 1,
  },
  mushafToolbar: {
    height: 48,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 6,
  },
  mushafToolActions: {
    alignItems: 'center',
    gap: 2,
  },
  mushafToolBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mushafPageDivider: {
    height: 1,
    width: '100%',
  },
  mushafFooterPad: {
    paddingHorizontal: 18,
  },
  mushafEmptyWrap: {
    padding: 16,
  },
  headerControls: {
    gap: 6,
  },
  modeSwitcher: {
    borderWidth: 1,
    padding: 3,
    gap: 4,
  },
  modeOption: {
    flex: 1,
    minHeight: 36,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  mushafHintWrap: {
    paddingBottom: 8,
  },
  pageSeparator: {
    height: 16,
  },
  separator: {
    height: 12,
  },
  listHeader: {
    paddingBottom: 12,
    gap: 10,
  },
  listContent: {
    paddingBottom: 32,
  },
  footerWrap: {
    gap: 14,
    paddingTop: 20,
  },
  surahNavRow: {
    gap: 12,
  },
  flex1: {
    flex: 1,
  },
});
