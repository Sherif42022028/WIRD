import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  AppButton,
  AppCard,
  AppHeader,
  AppInput,
  AppText,
  IconButton,
  ScreenContainer,
  SectionHeader,
} from '../../src/components';
import { getReciterById } from '../../src/data/recitersDataset';
import { getTanzilSurahById, getTanzilSurahs } from '../../src/data/tanzilDataset';
import { toArabicIndicDigits } from '../../src/features/quran/mushafLayout';
import { useI18n } from '../../src/i18n/useI18n';
import { makeDownloadId } from '../../src/services/audioDownloadService';
import { useAudioStore, type PlaybackSpeed } from '../../src/store/useAudioStore';
import { useTheme } from '../../src/theme/ThemeProvider';

function formatTime(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) return '00:00';
  const mins = Math.floor(totalSeconds / 60);
  const secs = Math.floor(totalSeconds % 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const SPEEDS: readonly PlaybackSpeed[] = [0.75, 1, 1.25, 1.5];

export default function AudioPlayerScreen(): React.JSX.Element {
  const router = useRouter();
  const params = useLocalSearchParams<{ surahId?: string; autoPlay?: string }>();
  const { theme, isRtl, rowDirection } = useTheme();
  const { t, interpolate } = useI18n();

  const activeReciterId = useAudioStore((s) => s.activeReciterId);
  const activeSurahId = useAudioStore((s) => s.activeSurahId);
  const activeAyahNumber = useAudioStore((s) => s.activeAyahNumber);
  const playingFromOfflineFile = useAudioStore((s) => s.playingFromOfflineFile);
  const isPlaying = useAudioStore((s) => s.isPlaying);
  const isBuffering = useAudioStore((s) => s.isBuffering);
  const currentTime = useAudioStore((s) => s.currentTime);
  const duration = useAudioStore((s) => s.duration);
  const playbackRate = useAudioStore((s) => s.playbackRate);
  const repeatMode = useAudioStore((s) => s.repeatMode);
  const errorMessage = useAudioStore((s) => s.errorMessage);
  const downloads = useAudioStore((s) => s.downloads);
  const downloadProgress = useAudioStore((s) => s.downloadProgress);
  const downloadQueue = useAudioStore((s) => s.downloadQueue);
  const failedDownloads = useAudioStore((s) => s.failedDownloads);

  const playSurah = useAudioStore((s) => s.playSurah);
  const togglePlayPause = useAudioStore((s) => s.togglePlayPause);
  const seekTo = useAudioStore((s) => s.seekTo);
  const nextSurah = useAudioStore((s) => s.nextSurah);
  const previousSurah = useAudioStore((s) => s.previousSurah);
  const setPlaybackRate = useAudioStore((s) => s.setPlaybackRate);
  const cycleRepeatMode = useAudioStore((s) => s.cycleRepeatMode);
  const downloadSurah = useAudioStore((s) => s.downloadSurah);
  const cancelDownload = useAudioStore((s) => s.cancelDownload);

  const [surahFilter, setSurahFilter] = useState('');
  const [barWidth, setBarWidth] = useState(1);

  useEffect(() => {
    const requestedSurah = params.surahId ? Number(params.surahId) : null;
    if (
      requestedSurah &&
      Number.isInteger(requestedSurah) &&
      requestedSurah >= 1 &&
      requestedSurah <= 114
    ) {
      if (params.autoPlay === '1' || requestedSurah !== activeSurahId) {
        void playSurah(requestedSurah, { startPositionSeconds: 0 });
      }
    }
    // Only trigger when route params explicitly request a Surah
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.surahId, params.autoPlay]);

  const reciter = useMemo(() => getReciterById(activeReciterId), [activeReciterId]);
  const activeSurah = useMemo(() => getTanzilSurahById(activeSurahId), [activeSurahId]);
  const allSurahs = useMemo(() => getTanzilSurahs(), []);

  const filteredSurahs = useMemo(() => {
    const q = surahFilter.trim().toLowerCase();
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
  }, [allSurahs, surahFilter]);

  const activeDownloadKey = makeDownloadId(reciter.id, activeSurahId);
  const isCurrentDownloaded = downloads.some((d) => d.id === activeDownloadKey);
  const activeDownloadRatio = downloadProgress[activeDownloadKey];
  const isCurrentQueued = downloadQueue.includes(activeDownloadKey);
  const progressRatio = duration > 0 ? Math.min(1, Math.max(0, currentTime / duration)) : 0;

  const repeatLabel =
    repeatMode === 'surah'
      ? t.audio.repeatSurah
      : repeatMode === 'ayah'
        ? t.audio.repeatAyah
        : t.audio.repeatOff;

  const handleSeekBarPress = (event: GestureResponderEvent): void => {
    if (duration <= 0 || barWidth <= 0) return;
    const ratio = Math.min(1, Math.max(0, event.nativeEvent.locationX / barWidth));
    void seekTo(ratio * duration);
  };

  return (
    <ScreenContainer scrollable={false}>
      <AppHeader
        title={t.audio.playerTitle}
        subtitle={t.audio.playerSubtitle}
        showBack
        rightSlot={
          <View style={[styles.headerActions, { flexDirection: rowDirection }]}>
            <IconButton
              icon="people-outline"
              accessibilityLabel={t.audio.recitersTitle}
              onPress={() => router.push('/audio/reciters')}
              variant="surface"
            />
            <IconButton
              icon="cloud-download-outline"
              accessibilityLabel={t.audio.downloadsTitle}
              onPress={() => router.push('/audio/downloads')}
              variant="surface"
            />
          </View>
        }
      />

      {/* Luxury Emerald & Gold Player Card */}
      <AppCard variant="hero" accentBorder padding={16}>
        {/* Top Mode & Offline Status Pill */}
        <View style={[styles.topMetaRow, { flexDirection: rowDirection }]}>
          <View
            style={[
              styles.statusPill,
              {
                flexDirection: rowDirection,
                backgroundColor: 'rgba(199, 164, 91, 0.16)',
                borderColor: 'rgba(199, 164, 91, 0.45)',
              },
            ]}
          >
            <Ionicons
              name={playingFromOfflineFile || isCurrentDownloaded ? 'cloud-done' : 'radio-outline'}
              size={14}
              color="#D8BE83"
            />
            <AppText variant="caption" weight="semibold" tone="heroAccent">
              {activeAyahNumber
                ? interpolate(t.audio.playingAyahMode, {
                    verseKey: `${activeSurahId}:${activeAyahNumber}`,
                  })
                : playingFromOfflineFile || isCurrentDownloaded
                  ? t.audio.playingOffline
                  : t.audio.streamingOnline}
            </AppText>
          </View>

          <Pressable
            onPress={() => router.push('/audio/reciters')}
            style={[styles.reciterPill, { flexDirection: rowDirection }]}
          >
            <Ionicons name="mic-outline" size={14} color="#D8BE83" />
            <AppText variant="caption" weight="semibold" tone="heroAccent">
              {t.audio.changeReciter}
            </AppText>
          </Pressable>
        </View>

        {/* Active Surah Calligraphy Title & Reciter */}
        <View style={styles.titleBlock}>
          <Text
            style={[
              styles.surahCalligraphy,
              { fontFamily: theme.fontFamilies.quranBold },
            ]}
          >
            {activeSurah
              ? `${t.quran.surahPrefix} ${activeSurah.nameAr}`
              : `${t.quran.surahPrefix} ${activeSurahId}`}
          </Text>
          <AppText variant="body" weight="semibold" tone="heroAccent" align="center">
            {isRtl ? reciter.nameAr : reciter.nameEn}
          </AppText>
          <AppText variant="caption" tone="heroSecondary" align="center">
            {`${isRtl ? reciter.styleAr : reciter.styleEn}  •  ${
              isRtl ? reciter.narrationAr : reciter.narrationEn
            }`}
          </AppText>
        </View>

        {/* Interactive Progress Scrubber */}
        <View style={styles.progressSection}>
          <Pressable
            onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
            onPress={handleSeekBarPress}
            style={styles.progressHitArea}
          >
            <View style={styles.progressTrack}>
              <View
                style={[
                  styles.progressFill,
                  { width: `${Math.round(progressRatio * 100)}%` },
                ]}
              />
            </View>
          </Pressable>
          <View style={[styles.timeRow, { flexDirection: rowDirection }]}>
            <AppText variant="caption" tone="heroSecondary">
              {formatTime(currentTime)}
            </AppText>
            <AppText variant="caption" tone="heroSecondary">
              {formatTime(duration)}
            </AppText>
          </View>
        </View>

        {/* Main Transport Controls */}
        <View style={styles.transportRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Seek back 15 seconds"
            onPress={() => void seekTo(Math.max(0, currentTime - 15))}
            style={styles.secondaryBtn}
          >
            <Ionicons name="play-back" size={20} color="#F7F4EB" />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.quran.previousSurah}
            onPress={() => void previousSurah()}
            disabled={activeSurahId <= 1}
            style={[styles.secondaryBtn, { opacity: activeSurahId <= 1 ? 0.35 : 1 }]}
          >
            <Ionicons name="play-skip-back" size={22} color="#F7F4EB" />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
            onPress={() => void togglePlayPause()}
            style={styles.playButton}
          >
            {isBuffering ? (
              <ActivityIndicator size="small" color="#0B211B" />
            ) : (
              <Ionicons
                name={isPlaying ? 'pause' : 'play'}
                size={28}
                color="#0B211B"
              />
            )}
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.quran.nextSurah}
            onPress={() => void nextSurah()}
            disabled={activeSurahId >= 114}
            style={[styles.secondaryBtn, { opacity: activeSurahId >= 114 ? 0.35 : 1 }]}
          >
            <Ionicons name="play-skip-forward" size={22} color="#F7F4EB" />
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Seek forward 15 seconds"
            onPress={() => void seekTo(currentTime + 15)}
            style={styles.secondaryBtn}
          >
            <Ionicons name="play-forward" size={20} color="#F7F4EB" />
          </Pressable>
        </View>

        {/* Secondary Controls: Repeat, Speed, Offline Download */}
        <View style={[styles.utilityRow, { flexDirection: rowDirection }]}>
          <Pressable onPress={() => void cycleRepeatMode()} style={styles.utilityChip}>
            <Ionicons
              name="repeat"
              size={15}
              color={repeatMode !== 'off' ? '#D8BE83' : '#B9C5BD'}
            />
            <AppText
              variant="caption"
              weight={repeatMode !== 'off' ? 'bold' : 'medium'}
              tone={repeatMode !== 'off' ? 'heroAccent' : 'heroSecondary'}
            >
              {repeatLabel}
            </AppText>
          </Pressable>

          <Pressable
            onPress={() => {
              const idx = SPEEDS.indexOf(playbackRate);
              const nextRate = SPEEDS[(idx + 1) % SPEEDS.length]!;
              void setPlaybackRate(nextRate);
            }}
            style={styles.utilityChip}
          >
            <Ionicons name="speedometer-outline" size={15} color="#D8BE83" />
            <AppText variant="caption" weight="bold" tone="heroAccent">
              {`${playbackRate}×`}
            </AppText>
          </Pressable>

          <Pressable
            onPress={() => {
              if (activeDownloadRatio !== undefined || isCurrentQueued) {
                void cancelDownload(activeSurahId, reciter.id);
              } else if (!isCurrentDownloaded) {
                void downloadSurah(activeSurahId, reciter.id);
              } else {
                router.push('/audio/downloads');
              }
            }}
            style={styles.utilityChip}
          >
            <Ionicons
              name={
                activeDownloadRatio !== undefined || isCurrentQueued
                  ? 'close-circle-outline'
                  : isCurrentDownloaded
                    ? 'checkmark-circle'
                    : 'download-outline'
              }
              size={15}
              color="#D8BE83"
            />
            <AppText variant="caption" weight="semibold" tone="heroAccent">
              {activeDownloadRatio !== undefined
                ? interpolate(t.audio.downloadingPct, {
                    pct: Math.round(activeDownloadRatio * 100),
                  })
                : isCurrentQueued
                  ? t.audio.queuedBadge
                  : isCurrentDownloaded
                    ? t.audio.downloadedBadge
                    : t.audio.downloadSurah}
            </AppText>
          </Pressable>
        </View>

        {errorMessage ? (
          <AppText variant="caption" tone="error" align="center">
            {t.audio.audioErrorHint}
          </AppText>
        ) : null}
      </AppCard>

      {/* Surah Playlist (Canonical 1..114 Order) */}
      <View style={styles.playlistHeader}>
        <SectionHeader
          title={t.audio.chooseSurahTitle}
          actionLabel={t.audio.manageDownloads}
          onActionPress={() => router.push('/audio/downloads')}
        />
        <AppInput
          placeholder={t.quran.searchSurahPlaceholder}
          value={surahFilter}
          onChangeText={setSurahFilter}
        />
      </View>

      <FlatList
        data={filteredSurahs}
        keyExtractor={(item) => `audio_surah_${item.id}`}
        initialNumToRender={12}
        maxToRenderPerBatch={15}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const isActive = item.id === activeSurahId;
          const dlKey = makeDownloadId(reciter.id, item.id);
          const isSaved = downloads.some((d) => d.id === dlKey);
          const dlPct = downloadProgress[dlKey];
          const isQueued = downloadQueue.includes(dlKey);
          const isFailed = Boolean(failedDownloads[dlKey]);

          return (
            <AppCard
              variant="elevated"
              accentBorder={isActive}
              padding={12}
              onPress={() => void playSurah(item.id, { startPositionSeconds: 0 })}
            >
              <View style={[styles.surahRow, { flexDirection: rowDirection }]}>
                <View
                  style={[
                    styles.surahNumBadge,
                    {
                      backgroundColor: isActive
                        ? theme.colors.accent
                        : theme.colors.accentSubtle,
                      borderColor: theme.colors.goldBorder,
                    },
                  ]}
                >
                  <AppText
                    variant="caption"
                    weight="bold"
                    tone={isActive ? 'onAccent' : 'accent'}
                  >
                    {isRtl ? toArabicIndicDigits(item.id) : String(item.id)}
                  </AppText>
                </View>

                <View style={styles.flex1}>
                  <AppText
                    variant="label"
                    weight="bold"
                    tone={isActive ? 'accent' : 'primary'}
                    numberOfLines={1}
                  >
                    {isRtl
                      ? `${t.quran.surahPrefix} ${item.nameAr}`
                      : item.nameSimple}
                  </AppText>
                  <AppText variant="caption" tone="muted" numberOfLines={1}>
                    {`${item.ayahCount} ${t.quran.ayahsUnit}${
                      isSaved ? `  •  ${t.audio.downloadedBadge}` : ''
                    }`}
                  </AppText>
                </View>

                {dlPct !== undefined || isQueued ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t.audio.cancelSingle}
                    onPress={(e) => {
                      e.stopPropagation();
                      void cancelDownload(item.id, reciter.id);
                    }}
                    style={styles.rowIconBtn}
                  >
                    <AppText variant="caption" weight="bold" tone="accent">
                      {dlPct !== undefined
                        ? `${Math.round(dlPct * 100)}%`
                        : t.audio.queuedBadge}
                    </AppText>
                  </Pressable>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t.audio.downloadSurah}
                    onPress={(e) => {
                      e.stopPropagation();
                      if (!isSaved) {
                        void downloadSurah(item.id, reciter.id);
                      }
                    }}
                    style={styles.rowIconBtn}
                  >
                    <Ionicons
                      name={
                        isSaved
                          ? 'cloud-done'
                          : isFailed
                            ? 'refresh-circle-outline'
                            : 'download-outline'
                      }
                      size={19}
                      color={
                        isSaved
                          ? theme.colors.statusSuccess
                          : isFailed
                            ? theme.colors.statusError
                            : theme.colors.accent
                      }
                    />
                  </Pressable>
                )}

                <Ionicons
                  name={isActive && isPlaying ? 'volume-high' : 'play-circle-outline'}
                  size={24}
                  color={theme.colors.accent}
                />
              </View>
            </AppCard>
          );
        }}
        ListFooterComponent={
          <View style={styles.footerAttribution}>
            <AppButton
              label={t.audio.changeReciter}
              onPress={() => router.push('/audio/reciters')}
              variant="outline"
              size="sm"
            />
            <AppText variant="caption" tone="muted" align="center">
              {t.audio.sourceAttribution}
            </AppText>
          </View>
        }
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerActions: {
    gap: 6,
  },
  topMetaRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  statusPill: {
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  reciterPill: {
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  titleBlock: {
    alignItems: 'center',
    gap: 2,
    paddingVertical: 6,
  },
  surahCalligraphy: {
    fontSize: 28,
    lineHeight: 42,
    color: '#F7F4EB',
    textAlign: 'center',
  },
  progressSection: {
    gap: 4,
  },
  progressHitArea: {
    paddingVertical: 8,
  },
  progressTrack: {
    height: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(245, 240, 229, 0.2)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#C7A45B',
  },
  timeRow: {
    justifyContent: 'space-between',
  },
  transportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 18,
    paddingVertical: 4,
  },
  secondaryBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  playButton: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#C7A45B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  utilityRow: {
    justifyContent: 'space-between',
    gap: 8,
    paddingTop: 4,
  },
  utilityChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 8,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.07)',
  },
  playlistHeader: {
    gap: 8,
  },
  separator: {
    height: 8,
  },
  listContent: {
    paddingBottom: 32,
  },
  surahRow: {
    alignItems: 'center',
    gap: 10,
  },
  surahNumBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowIconBtn: {
    padding: 6,
  },
  footerAttribution: {
    alignItems: 'center',
    gap: 10,
    paddingTop: 16,
  },
  flex1: {
    flex: 1,
  },
});
