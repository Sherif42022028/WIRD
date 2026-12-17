import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, Share, StyleSheet, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import type { AzkarCategoryDTO } from '@wird/shared-types';
import {
  AppButton,
  AppCard,
  AppDivider,
  AppHeader,
  AppText,
  EmptyState,
  IconButton,
  LoadingState,
  ScreenContainer,
} from '../../src/components';
import {
  getAzkarCategoryBySlugOrId,
  getAzkarItemsByCategory,
  type AzkarItemWithState,
} from '../../src/database/azkarRepository';
import { useI18n } from '../../src/i18n/useI18n';
import { useAzkarTasbeehStore } from '../../src/store/useAzkarTasbeehStore';
import { useTheme } from '../../src/theme/ThemeProvider';

export default function AzkarReaderScreen(): React.JSX.Element {
  const params = useLocalSearchParams<{ categoryId?: string }>();
  const categoryKey = params.categoryId ?? 'morning';

  const { theme, isRtl, rowDirection } = useTheme();
  const { t, interpolate } = useI18n();

  const recordAzkarTap = useAzkarTasbeehStore((s) => s.recordAzkarTap);
  const resetCategoryToday = useAzkarTasbeehStore((s) => s.resetCategoryToday);
  const toggleFavorite = useAzkarTasbeehStore((s) => s.toggleFavorite);
  const hapticsEnabled = useAzkarTasbeehStore((s) => s.activeTasbeeh.hapticsEnabled);

  const [category, setCategory] = useState<AzkarCategoryDTO | null>(null);
  const [items, setItems] = useState<AzkarItemWithState[]>([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [showTranslation, setShowTranslation] = useState(!isRtl);
  const [showRefDetails, setShowRefDetails] = useState(false);
  const [copiedToast, setCopiedToast] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadCategory = useCallback(async () => {
    setLoading(true);
    try {
      const [cat, list] = await Promise.all([
        getAzkarCategoryBySlugOrId(categoryKey),
        getAzkarItemsByCategory(categoryKey),
      ]);
      setCategory(cat);
      setItems(list);
      setActiveIndex((prev) => Math.min(prev, Math.max(0, list.length - 1)));
    } finally {
      setLoading(false);
    }
  }, [categoryKey]);

  useEffect(() => {
    void loadCategory();
  }, [loadCategory]);

  const currentItem = items[activeIndex] ?? null;
  const completedInCat = items.filter((i) => i.isCompleted).length;
  const allCompleted = items.length > 0 && completedInCat === items.length;

  const handleCountTap = async (): Promise<void> => {
    if (!currentItem || currentItem.isCompleted) return;

    const result = await recordAzkarTap(currentItem.id, currentItem.repetitions);
    setItems((prev) =>
      prev.map((it) =>
        it.id === currentItem.id
          ? {
              ...it,
              completedCount: result.completedCount,
              isCompleted: result.isCompleted,
            }
          : it,
      ),
    );

    if (hapticsEnabled) {
      if (result.isCompleted) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    }

    // Automatically advance smoothly to the next incomplete dhikr after completing
    if (result.isCompleted && activeIndex < items.length - 1) {
      setTimeout(() => {
        setActiveIndex((idx) => Math.min(items.length - 1, idx + 1));
      }, 420);
    }
  };

  const handleToggleFavorite = async (): Promise<void> => {
    if (!currentItem) return;
    const isNowFav = await toggleFavorite(currentItem.id);
    setItems((prev) =>
      prev.map((it) => (it.id === currentItem.id ? { ...it, isFavorite: isNowFav } : it)),
    );
  };

  const handleCopy = async (): Promise<void> => {
    if (!currentItem) return;
    const text = `${currentItem.textAr}\n\n— ${currentItem.reference} (${currentItem.sourceBook})`;
    await Clipboard.setStringAsync(text);
    setCopiedToast(true);
    setTimeout(() => setCopiedToast(false), 2000);
  };

  const handleShare = async (): Promise<void> => {
    if (!currentItem) return;
    const text = `${currentItem.textAr}\n\n— ${currentItem.reference} (${currentItem.sourceBook})`;
    await Share.share({ message: text });
  };

  const handleReset = async (): Promise<void> => {
    if (!category) return;
    await resetCategoryToday(category.id);
    await loadCategory();
    setActiveIndex(0);
  };

  const title = category
    ? isRtl
      ? category.titleAr
      : category.titleEn
    : t.azkar.libraryTitle;

  return (
    <ScreenContainer>
      <AppHeader
        title={title}
        subtitle={
          items.length > 0
            ? interpolate(t.azkar.progressFormat, {
                done: completedInCat,
                total: items.length,
              })
            : undefined
        }
        showBack
        rightSlot={
          <IconButton
            icon="refresh-outline"
            accessibilityLabel={t.azkar.resetToday}
            onPress={() => void handleReset()}
            variant="surface"
          />
        }
      />

      {loading ? (
        <LoadingState message={t.common.loading} fullScreen />
      ) : !currentItem ? (
        <AppCard variant="elevated">
          <EmptyState
            icon="sparkles-outline"
            title={t.azkar.libraryTitle}
            description={t.azkar.sourceBanner}
          />
        </AppCard>
      ) : (
        <>
          {/* Progress Bar + Item Index */}
          <View style={styles.progressSection}>
            <View style={[styles.progressMetaRow, { flexDirection: rowDirection }]}>
              <AppText variant="caption" weight="semibold" tone="accent">
                {interpolate(t.azkar.itemCounter, {
                  current: activeIndex + 1,
                  total: items.length,
                })}
              </AppText>
              <AppText variant="caption" tone="muted">
                {interpolate(t.azkar.repeatLabel, { count: currentItem.repetitions })}
              </AppText>
            </View>
            <View
              style={[
                styles.progressTrack,
                { backgroundColor: theme.colors.surfaceSecondary },
              ]}
            >
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${Math.round((completedInCat / Math.max(1, items.length)) * 100)}%`,
                    backgroundColor: allCompleted
                      ? theme.colors.statusSuccess
                      : theme.colors.accent,
                  },
                ]}
              />
            </View>
          </View>

          {allCompleted ? (
            <AppCard variant="hero" accentBorder padding={14}>
              <AppText variant="h4" weight="bold" tone="heroAccent" align="center">
                {t.azkar.categoryCompletedTitle}
              </AppText>
              <AppText variant="caption" tone="heroSecondary" align="center">
                {t.azkar.categoryCompletedBody}
              </AppText>
            </AppCard>
          ) : null}

          {/* Main Dhikr Card */}
          <AppCard
            variant="elevated"
            accentBorder={currentItem.isCompleted}
            padding={20}
          >
            {/* Card Action Row: Favorite, Copy, Share, Translation Toggle */}
            <View style={[styles.cardToolsRow, { flexDirection: rowDirection }]}>
              <View style={[styles.toolGroup, { flexDirection: rowDirection }]}>
                <IconButton
                  icon={currentItem.isFavorite ? 'heart' : 'heart-outline'}
                  accessibilityLabel={t.azkar.favoritesButton}
                  onPress={() => void handleToggleFavorite()}
                  variant={currentItem.isFavorite ? 'accent' : 'subtle'}
                />
                <IconButton
                  icon="copy-outline"
                  accessibilityLabel="Copy dhikr"
                  onPress={() => void handleCopy()}
                  variant="subtle"
                />
                <IconButton
                  icon="share-social-outline"
                  accessibilityLabel="Share dhikr"
                  onPress={() => void handleShare()}
                  variant="subtle"
                />
              </View>

              {currentItem.translationEn ? (
                <AppButton
                  label={t.azkar.showTranslation}
                  onPress={() => setShowTranslation((v) => !v)}
                  variant={showTranslation ? 'outline' : 'ghost'}
                  size="sm"
                />
              ) : null}
            </View>

            {copiedToast ? (
              <AppText variant="caption" tone="success" weight="semibold" align="center">
                {t.azkar.copiedToast}
              </AppText>
            ) : null}

            {/* Authentic Arabic Text */}
            <View style={styles.arabicWrap}>
              <AppText variant="quran" quranFontSize={24} align="right" tone="primary">
                {currentItem.textAr}
              </AppText>
            </View>

            {/* Optional Translation */}
            {showTranslation && currentItem.translationEn ? (
              <View
                style={[
                  styles.translationBox,
                  {
                    backgroundColor: theme.colors.backgroundElevated,
                    borderRadius: theme.radii.md,
                  },
                ]}
              >
                <AppText variant="body" tone="secondary" align="left">
                  {currentItem.translationEn}
                </AppText>
              </View>
            ) : null}

            <AppDivider ornamental spacing={4} />

            {/* Interactive Repetition / Completion Button */}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${t.azkar.tapToCount} ${currentItem.completedCount} / ${currentItem.repetitions}`}
              onPress={() => void handleCountTap()}
              disabled={currentItem.isCompleted}
              style={({ pressed }) => [
                styles.countButton,
                {
                  backgroundColor: currentItem.isCompleted
                    ? theme.colors.accentSubtle
                    : theme.colors.accent,
                  borderColor: currentItem.isCompleted
                    ? theme.colors.statusSuccess
                    : theme.colors.accent,
                  borderRadius: theme.radii.lg,
                  opacity: pressed ? 0.88 : 1,
                  transform: pressed ? [{ scale: 0.985 }] : [],
                },
              ]}
            >
              <View style={[styles.countInner, { flexDirection: rowDirection }]}>
                <Ionicons
                  name={
                    currentItem.isCompleted
                      ? 'checkmark-circle'
                      : 'finger-print-outline'
                  }
                  size={24}
                  color={
                    currentItem.isCompleted
                      ? theme.colors.statusSuccess
                      : theme.colors.accentOnPrimary
                  }
                />
                <AppText
                  variant="h4"
                  weight="bold"
                  tone={currentItem.isCompleted ? 'success' : 'onAccent'}
                >
                  {currentItem.isCompleted
                    ? t.azkar.completedLabel
                    : `${t.azkar.tapToCount}  •  ${currentItem.completedCount} / ${currentItem.repetitions}`}
                </AppText>
              </View>
            </Pressable>

            {/* Expandable Reference & Source Verification Card */}
            <Pressable
              accessibilityRole="button"
              onPress={() => setShowRefDetails((v) => !v)}
              style={[styles.refToggleRow, { flexDirection: rowDirection }]}
            >
              <AppText variant="caption" weight="semibold" tone="accent">
                {t.azkar.referenceDetails}
              </AppText>
              <Ionicons
                name={showRefDetails ? 'chevron-up' : 'chevron-down'}
                size={16}
                color={theme.colors.accent}
              />
            </Pressable>

            {showRefDetails ? (
              <View
                style={[
                  styles.refBox,
                  {
                    backgroundColor: theme.colors.backgroundElevated,
                    borderColor: theme.colors.borderSubtle,
                    borderRadius: theme.radii.md,
                  },
                ]}
              >
                <AppText variant="caption" tone="secondary">
                  {`${t.azkar.referenceLabel}: ${currentItem.reference}`}
                </AppText>
                <AppText variant="caption" tone="secondary">
                  {`${t.azkar.sourceBookLabel}: ${currentItem.sourceBook}`}
                </AppText>
                {currentItem.grading ? (
                  <AppText variant="caption" tone="accent" weight="semibold">
                    {`${t.azkar.gradingLabel}: ${currentItem.grading}`}
                  </AppText>
                ) : null}
              </View>
            ) : null}
          </AppCard>

          {/* Next / Previous Navigation */}
          <View style={[styles.navRow, { flexDirection: rowDirection }]}>
            <AppButton
              label={t.azkar.previous}
              onPress={() => setActiveIndex((i) => Math.max(0, i - 1))}
              variant="secondary"
              disabled={activeIndex === 0}
              style={styles.flex1}
            />
            <AppButton
              label={t.azkar.next}
              onPress={() => setActiveIndex((i) => Math.min(items.length - 1, i + 1))}
              variant="outline"
              disabled={activeIndex >= items.length - 1}
              style={styles.flex1}
            />
          </View>
        </>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  progressSection: {
    gap: 6,
  },
  progressMetaRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  cardToolsRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  toolGroup: {
    gap: 8,
  },
  arabicWrap: {
    paddingVertical: 10,
  },
  translationBox: {
    padding: 12,
  },
  countButton: {
    minHeight: 58,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  countInner: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  refToggleRow: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 4,
  },
  refBox: {
    borderWidth: 1,
    padding: 12,
    gap: 4,
  },
  navRow: {
    gap: 12,
  },
  flex1: {
    flex: 1,
  },
});
