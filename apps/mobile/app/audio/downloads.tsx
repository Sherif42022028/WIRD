import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  AppButton,
  AppCard,
  AppHeader,
  AppInput,
  AppText,
  EmptyState,
  ScreenContainer,
} from '../../src/components';
import { getReciterById } from '../../src/data/recitersDataset';
import { getTanzilSurahs } from '../../src/data/tanzilDataset';
import { toArabicIndicDigits } from '../../src/features/quran/mushafLayout';
import { useI18n } from '../../src/i18n/useI18n';
import {
  formatBytes,
  makeDownloadId,
} from '../../src/services/audioDownloadService';
import {
  downloadFullTafsirOffline,
  getOfflineTafsirCachedCount,
  OPEN_SCHOLARLY_TAFSIRS,
} from '../../src/services/quranService';
import { useAudioStore } from '../../src/store/useAudioStore';
import { useTheme } from '../../src/theme/ThemeProvider';

type DownloadsTab = 'browse' | 'saved';

export default function AudioDownloadsScreen(): React.JSX.Element {
  const router = useRouter();
  const { theme, isRtl, rowDirection } = useTheme();
  const { t, interpolate } = useI18n();

  const reciters = useAudioStore((s) => s.reciters);
  const activeReciterId = useAudioStore((s) => s.activeReciterId);
  const downloads = useAudioStore((s) => s.downloads);
  const downloadProgress = useAudioStore((s) => s.downloadProgress);
  const downloadDetails = useAudioStore((s) => s.downloadDetails);
  const downloadQueue = useAudioStore((s) => s.downloadQueue);
  const activeDownloadKeys = useAudioStore((s) => s.activeDownloadKeys);
  const failedDownloads = useAudioStore((s) => s.failedDownloads);
  const batchTotal = useAudioStore((s) => s.batchTotal);
  const batchCompleted = useAudioStore((s) => s.batchCompleted);

  const playSurah = useAudioStore((s) => s.playSurah);
  const downloadSurah = useAudioStore((s) => s.downloadSurah);
  const downloadFullQuran = useAudioStore((s) => s.downloadFullQuran);
  const downloadJuz = useAudioStore((s) => s.downloadJuz);
  const cancelDownload = useAudioStore((s) => s.cancelDownload);
  const cancelAllDownloads = useAudioStore((s) => s.cancelAllDownloads);
  const retryFailedDownloads = useAudioStore((s) => s.retryFailedDownloads);
  const removeDownload = useAudioStore((s) => s.removeDownload);
  const clearReciterDownloads = useAudioStore((s) => s.clearReciterDownloads);
  const clearAllDownloads = useAudioStore((s) => s.clearAllDownloads);

  const [selectedReciterId, setSelectedReciterId] = useState<string>(activeReciterId);
  const [activeTab, setActiveTab] = useState<DownloadsTab>('browse');
  const [searchQuery, setSearchQuery] = useState('');

  // Offline Tafsir (Al-Muyassar) state
  const defaultTafsirId = OPEN_SCHOLARLY_TAFSIRS[0]?.id ?? 901;
  const [tafsirCachedCount, setTafsirCachedCount] = useState<number>(0);
  const [tafsirDownloadingPct, setTafsirDownloadingPct] = useState<number | null>(null);
  const [tafsirError, setTafsirError] = useState<string | null>(null);

  useEffect(() => {
    void getOfflineTafsirCachedCount(defaultTafsirId).then(setTafsirCachedCount);
  }, [defaultTafsirId]);

  const selectedReciter = useMemo(
    () => getReciterById(selectedReciterId),
    [selectedReciterId],
  );
  const allSurahs = useMemo(() => getTanzilSurahs(), []);

  const reciterDownloads = useMemo(
    () =>
      downloads
        .filter((d) => d.reciterId === selectedReciter.id)
        .sort((a, b) => a.surahId - b.surahId),
    [downloads, selectedReciter.id],
  );

  const reciterDownloadedMap = useMemo(() => {
    const map = new Map<number, (typeof downloads)[number]>();
    for (const d of reciterDownloads) {
      map.set(d.surahId, d);
    }
    return map;
  }, [reciterDownloads]);

  const totalBytes = useMemo(
    () => downloads.reduce((acc, item) => acc + item.sizeBytes, 0),
    [downloads],
  );

  const filteredSurahs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return allSurahs;
    const normAr = q.replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي');
    return allSurahs.filter((s) => {
      const sNorm = s.nameAr.replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي');
      return (
        s.nameAr.includes(q) ||
        sNorm.includes(normAr) ||
        s.nameSimple.toLowerCase().includes(q) ||
        String(s.id) === q
      );
    });
  }, [allSurahs, searchQuery]);

  const isQueueActive = activeDownloadKeys.length > 0 || downloadQueue.length > 0;
  const failedCount = Object.keys(failedDownloads).length;
  const allReciterSurahsSaved = reciterDownloads.length >= 114;

  const handleDownloadFullTafsir = async (): Promise<void> => {
    if (tafsirDownloadingPct !== null) return;
    setTafsirError(null);
    setTafsirDownloadingPct(5);
    try {
      const res = await downloadFullTafsirOffline(defaultTafsirId, (ratio) => {
        setTafsirDownloadingPct(Math.round(ratio * 100));
      });
      setTafsirCachedCount(res.savedCount);
    } catch {
      setTafsirError(t.audio.tafsirDownloadError);
    } finally {
      setTafsirDownloadingPct(null);
    }
  };

  const renderTopControls = (): React.JSX.Element => (
    <View style={styles.topSection}>
      {/* Bundled Mushaf Offline Confirmation + Storage Summary */}
      <AppCard variant="hero" accentBorder padding={14}>
        <View style={[styles.summaryRow, { flexDirection: rowDirection }]}>
          <View style={styles.flex1}>
            <View style={[styles.badgeRow, { flexDirection: rowDirection }]}>
              <Ionicons name="checkmark-circle" size={16} color="#D8BE83" />
              <AppText variant="label" weight="bold" tone="heroAccent">
                {t.audio.offlineTextReadyTitle}
              </AppText>
            </View>
            <AppText variant="caption" tone="heroSecondary">
              {t.audio.offlineTextReadyBody}
            </AppText>
          </View>
        </View>

        <View
          style={[
            styles.storageStrip,
            { flexDirection: rowDirection, borderTopColor: 'rgba(199, 164, 91, 0.25)' },
          ]}
        >
          <View style={styles.flex1}>
            <AppText variant="caption" tone="heroSecondary">
              {t.audio.totalStorageUsed}
            </AppText>
            <AppText variant="h4" weight="bold" tone="heroPrimary">
              {`${formatBytes(totalBytes)}  •  ${interpolate(t.audio.downloadedCount, {
                count: downloads.length,
              })}`}
            </AppText>
          </View>
          {downloads.length > 0 ? (
            <AppButton
              label={t.audio.clearAll}
              onPress={() => void clearAllDownloads()}
              variant="outline"
              size="sm"
            />
          ) : null}
        </View>
      </AppCard>

      {/* Offline Full Tafsir Card */}
      <AppCard variant="elevated" padding={12}>
        <View style={[styles.summaryRow, { flexDirection: rowDirection }]}>
          <View style={styles.flex1}>
            <AppText variant="label" weight="bold">
              {t.audio.downloadFullTafsir}
            </AppText>
            <AppText variant="caption" tone="secondary">
              {interpolate(t.audio.tafsirOfflineReady, { count: tafsirCachedCount })}
            </AppText>
            {tafsirError ? (
              <AppText variant="caption" tone="error">
                {tafsirError}
              </AppText>
            ) : null}
          </View>
          <AppButton
            label={
              tafsirDownloadingPct !== null
                ? interpolate(t.audio.downloadingTafsirPct, { pct: tafsirDownloadingPct })
                : tafsirCachedCount >= 6236
                  ? t.audio.downloadedBadge
                  : t.audio.downloadSurah
            }
            onPress={() => void handleDownloadFullTafsir()}
            variant={tafsirCachedCount >= 6236 ? 'outline' : 'primary'}
            size="sm"
            disabled={tafsirDownloadingPct !== null || tafsirCachedCount >= 6236}
          />
        </View>
      </AppCard>

      {/* Reciter Horizontal Selector */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.reciterChipsRow}
      >
        {reciters.map((r) => {
          const active = r.id === selectedReciter.id;
          const savedForReciter = downloads.filter((d) => d.reciterId === r.id).length;
          return (
            <Pressable
              key={r.id}
              onPress={() => setSelectedReciterId(r.id)}
              style={[
                styles.reciterChip,
                {
                  backgroundColor: active
                    ? theme.colors.accentSubtle
                    : theme.colors.surface,
                  borderColor: active ? theme.colors.goldBorder : theme.colors.border,
                },
              ]}
            >
              <AppText
                variant="caption"
                weight={active ? 'bold' : 'medium'}
                tone={active ? 'accent' : 'primary'}
              >
                {isRtl ? r.nameAr : r.nameEn}
              </AppText>
              <AppText variant="caption" tone="muted">
                {`${savedForReciter}/114`}
              </AppText>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Bulk Download Actions for Selected Reciter */}
      <AppCard variant="elevated" accentBorder padding={12}>
        <View style={styles.bulkBox}>
          <View style={[styles.summaryRow, { flexDirection: rowDirection }]}>
            <View style={styles.flex1}>
              <AppText variant="label" weight="bold">
                {isRtl ? selectedReciter.nameAr : selectedReciter.nameEn}
              </AppText>
              <AppText variant="caption" tone="secondary">
                {allReciterSurahsSaved
                  ? t.audio.allSurahsDownloaded
                  : interpolate(t.audio.reciterProgressCount, {
                      done: reciterDownloads.length,
                    })}
              </AppText>
            </View>
            {reciterDownloads.length > 0 ? (
              <AppButton
                label={t.audio.clearReciterDownloads}
                onPress={() => void clearReciterDownloads(selectedReciter.id)}
                variant="ghost"
                size="sm"
              />
            ) : null}
          </View>

          {!allReciterSurahsSaved ? (
            <View style={[styles.bulkBtnsRow, { flexDirection: rowDirection }]}>
              <View style={styles.flex1}>
                <AppButton
                  label={t.audio.downloadJuzAmma}
                  onPress={() => void downloadJuz(30, selectedReciter.id)}
                  variant="outline"
                  size="sm"
                />
              </View>
              <View style={styles.flex1}>
                <AppButton
                  label={t.audio.downloadFullQuran}
                  onPress={() => void downloadFullQuran(selectedReciter.id)}
                  variant="primary"
                  size="sm"
                />
              </View>
            </View>
          ) : null}
        </View>
      </AppCard>

      {/* Live Queue Progress Banner */}
      {isQueueActive ? (
        <AppCard variant="subtle" accentBorder padding={12}>
          <View style={styles.queueBanner}>
            <View style={[styles.summaryRow, { flexDirection: rowDirection }]}>
              <ActivityIndicator size="small" color={theme.colors.accent} />
              <View style={styles.flex1}>
                <AppText variant="label" weight="bold" tone="accent">
                  {t.audio.activeQueueTitle}
                </AppText>
                <AppText variant="caption" tone="secondary">
                  {interpolate(t.audio.activeQueueProgress, {
                    done: batchCompleted,
                    total: Math.max(batchTotal, activeDownloadKeys.length + downloadQueue.length),
                    pending: downloadQueue.length,
                  })}
                </AppText>
              </View>
              <AppButton
                label={t.audio.cancelAllDownloads}
                onPress={() => void cancelAllDownloads()}
                variant="outline"
                size="sm"
              />
            </View>
          </View>
        </AppCard>
      ) : null}

      {/* Retry Failed Banner */}
      {failedCount > 0 ? (
        <AppCard variant="subtle" padding={10}>
          <View style={[styles.summaryRow, { flexDirection: rowDirection }]}>
            <Ionicons name="alert-circle-outline" size={18} color={theme.colors.statusError} />
            <AppText variant="caption" tone="error" style={styles.flex1}>
              {interpolate(t.audio.retryFailedCta, { count: failedCount })}
            </AppText>
            <AppButton
              label={t.common.retry}
              onPress={() => void retryFailedDownloads()}
              variant="outline"
              size="sm"
            />
          </View>
        </AppCard>
      ) : null}

      {/* Segmented Tabs: Browse 114 Surahs vs Saved Offline */}
      <View
        style={[
          styles.segmented,
          {
            flexDirection: rowDirection,
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
          },
        ]}
      >
        {(
          [
            { key: 'browse', label: t.audio.tabBrowseDownload },
            {
              key: 'saved',
              label: interpolate(t.audio.tabSavedOffline, {
                count: reciterDownloads.length,
              }),
            },
          ] as const
        ).map((tab) => {
          const active = activeTab === tab.key;
          return (
            <Pressable
              key={tab.key}
              onPress={() => setActiveTab(tab.key)}
              style={[
                styles.segmentItem,
                {
                  backgroundColor: active ? theme.colors.accentSubtle : 'transparent',
                  borderColor: active ? theme.colors.goldBorder : 'transparent',
                },
              ]}
            >
              <AppText
                variant="caption"
                weight={active ? 'bold' : 'medium'}
                tone={active ? 'accent' : 'secondary'}
                align="center"
              >
                {tab.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {activeTab === 'browse' ? (
        <AppInput
          placeholder={t.quran.searchSurahPlaceholder}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      ) : null}
    </View>
  );

  return (
    <ScreenContainer scrollable={false}>
      <AppHeader
        title={t.audio.downloadsTitle}
        subtitle={t.audio.downloadsSubtitle}
        showBack
      />

      {activeTab === 'browse' ? (
        <FlatList
          data={filteredSurahs}
          keyExtractor={(item) => `dl_surah_${selectedReciter.id}_${item.id}`}
          ListHeaderComponent={renderTopControls}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          contentContainerStyle={styles.listContent}
          initialNumToRender={12}
          maxToRenderPerBatch={15}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            const key = makeDownloadId(selectedReciter.id, item.id);
            const savedRecord = reciterDownloadedMap.get(item.id);
            const ratio = downloadProgress[key];
            const details = downloadDetails[key];
            const isQueued = downloadQueue.includes(key);
            const isFailed = Boolean(failedDownloads[key]);

            return (
              <AppCard variant="elevated" padding={12}>
                <View style={[styles.itemRow, { flexDirection: rowDirection }]}>
                  <View
                    style={[
                      styles.surahNumBox,
                      {
                        backgroundColor: savedRecord
                          ? theme.colors.accentSubtle
                          : theme.colors.surfaceSecondary,
                        borderColor: theme.colors.goldBorder,
                      },
                    ]}
                  >
                    <AppText variant="caption" weight="bold" tone="accent">
                      {isRtl ? toArabicIndicDigits(item.id) : String(item.id)}
                    </AppText>
                  </View>

                  <View style={styles.flex1}>
                    <AppText variant="label" weight="bold" numberOfLines={1}>
                      {isRtl
                        ? `${t.quran.surahPrefix} ${item.nameAr}`
                        : item.nameSimple}
                    </AppText>
                    <AppText variant="caption" tone={isFailed ? 'error' : 'secondary'}>
                      {ratio !== undefined
                        ? details && details.totalBytes > 0
                          ? `${Math.round(ratio * 100)}%  •  ${formatBytes(
                              details.bytesWritten,
                            )} / ${formatBytes(details.totalBytes)}`
                          : interpolate(t.audio.downloadingPct, {
                              pct: Math.round(ratio * 100),
                            })
                        : isQueued
                          ? t.audio.queuedBadge
                          : isFailed
                            ? t.audio.failedBadge
                            : savedRecord
                              ? `${t.audio.downloadedBadge}  •  ${formatBytes(
                                  savedRecord.sizeBytes,
                                )}`
                              : `${item.ayahCount} ${t.quran.ayahsUnit}`}
                    </AppText>

                    {ratio !== undefined ? (
                      <View
                        style={[
                          styles.progressTrack,
                          { backgroundColor: theme.colors.border },
                        ]}
                      >
                        <View
                          style={[
                            styles.progressFill,
                            {
                              width: `${Math.round(ratio * 100)}%`,
                              backgroundColor: theme.colors.accent,
                            },
                          ]}
                        />
                      </View>
                    ) : null}
                  </View>

                  {ratio !== undefined || isQueued ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t.audio.cancelSingle}
                      onPress={() => void cancelDownload(item.id, selectedReciter.id)}
                      style={styles.actionIconBtn}
                    >
                      <Ionicons
                        name="close-circle-outline"
                        size={22}
                        color={theme.colors.statusError}
                      />
                    </Pressable>
                  ) : savedRecord ? (
                    <View style={[styles.savedActionsRow, { flexDirection: rowDirection }]}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={t.audio.playOffline}
                        onPress={() => {
                          void playSurah(item.id, {
                            reciterId: selectedReciter.id,
                            startPositionSeconds: 0,
                          });
                          router.push('/audio/player');
                        }}
                        style={styles.actionIconBtn}
                      >
                        <Ionicons
                          name="play-circle"
                          size={24}
                          color={theme.colors.statusSuccess}
                        />
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={t.audio.deleteDownload}
                        onPress={() => void removeDownload(savedRecord)}
                        style={styles.actionIconBtn}
                      >
                        <Ionicons
                          name="trash-outline"
                          size={19}
                          color={theme.colors.statusError}
                        />
                      </Pressable>
                    </View>
                  ) : (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={t.audio.downloadSurah}
                      onPress={() => void downloadSurah(item.id, selectedReciter.id)}
                      style={styles.actionIconBtn}
                    >
                      <Ionicons
                        name={isFailed ? 'refresh-circle-outline' : 'download-outline'}
                        size={22}
                        color={isFailed ? theme.colors.statusError : theme.colors.accent}
                      />
                    </Pressable>
                  )}
                </View>
              </AppCard>
            );
          }}
        />
      ) : (
        <FlatList
          data={reciterDownloads}
          keyExtractor={(item) => item.id}
          ListHeaderComponent={renderTopControls}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <AppCard variant="elevated">
              <EmptyState
                icon="cloud-download-outline"
                title={t.audio.downloadsEmptyTitle}
                description={t.audio.downloadsEmptyBody}
                actionLabel={t.audio.downloadJuzAmma}
                onActionPress={() => void downloadJuz(30, selectedReciter.id)}
              />
            </AppCard>
          }
          renderItem={({ item }) => (
            <AppCard variant="elevated" padding={14}>
              <View style={[styles.itemRow, { flexDirection: rowDirection }]}>
                <Pressable
                  onPress={() => {
                    void playSurah(item.surahId, {
                      reciterId: item.reciterId,
                      startPositionSeconds: 0,
                    });
                    router.push('/audio/player');
                  }}
                  style={[
                    styles.playIconBox,
                    {
                      backgroundColor: theme.colors.accentSubtle,
                      borderColor: theme.colors.goldBorder,
                    },
                  ]}
                >
                  <Ionicons name="play" size={18} color={theme.colors.accent} />
                </Pressable>

                <View style={styles.flex1}>
                  <AppText variant="h4" weight="bold">
                    {isRtl
                      ? `${t.quran.surahPrefix} ${item.surahNameAr}`
                      : item.surahNameEn}
                  </AppText>
                  <AppText variant="caption" tone="secondary" numberOfLines={1}>
                    {`${isRtl ? item.reciterNameAr : item.reciterNameEn}  •  ${formatBytes(
                      item.sizeBytes,
                    )}`}
                  </AppText>
                </View>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.audio.deleteDownload}
                  onPress={() => void removeDownload(item)}
                  style={styles.actionIconBtn}
                >
                  <Ionicons name="trash-outline" size={20} color={theme.colors.statusError} />
                </Pressable>
              </View>
            </AppCard>
          )}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topSection: {
    gap: 10,
    paddingBottom: 12,
  },
  summaryRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  badgeRow: {
    alignItems: 'center',
    gap: 6,
  },
  storageStrip: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  reciterChipsRow: {
    gap: 8,
    paddingVertical: 2,
  },
  reciterChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    gap: 2,
  },
  bulkBox: {
    gap: 10,
  },
  bulkBtnsRow: {
    gap: 8,
  },
  queueBanner: {
    gap: 8,
  },
  segmented: {
    borderWidth: 1,
    borderRadius: 12,
    padding: 4,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  separator: {
    height: 8,
  },
  listContent: {
    paddingBottom: 36,
  },
  itemRow: {
    alignItems: 'center',
    gap: 10,
  },
  surahNumBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playIconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  progressTrack: {
    height: 4,
    borderRadius: 999,
    marginTop: 6,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  savedActionsRow: {
    alignItems: 'center',
    gap: 4,
  },
  actionIconBtn: {
    padding: 6,
  },
  flex1: {
    flex: 1,
    gap: 2,
  },
});
