import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  AppButton,
  AppCard,
  AppText,
  EmptyState,
  SectionHeader,
} from '../../components';
import { useI18n } from '../../i18n/useI18n';
import { useAppStore } from '../../store/useAppStore';
import { useTheme } from '../../theme/ThemeProvider';

export function ContinueReadingCard(): React.JSX.Element {
  const router = useRouter();
  const { theme, isRtl, rowDirection } = useTheme();
  const { t, interpolate } = useI18n();

  const lastPosition = useAppStore((s) => s.homeSummary.lastReadingPosition);
  const lastBookmark = useAppStore((s) => s.homeSummary.lastSavedBookmark);

  const hasSavedPosition = Boolean(lastPosition || lastBookmark);

  const handleContinue = (): void => {
    if (lastPosition) {
      router.push({
        pathname: '/quran/reader',
        params: {
          surahId: String(lastPosition.surahId),
          ayahNumber: String(lastPosition.ayahNumber),
        },
      });
      return;
    }
    if (lastBookmark) {
      router.push({
        pathname: '/quran/reader',
        params: { surahId: String(lastBookmark.surahId) },
      });
      return;
    }
    router.push('/(tabs)/quran');
  };

  const titleText = lastPosition
    ? isRtl
      ? lastPosition.surahNameAr ?? `السورة ${lastPosition.surahId}`
      : lastPosition.surahNameEn ?? `Surah ${lastPosition.surahId}`
    : lastBookmark?.surahNameAr ?? t.home.quranContinueTitle;

  const detailText = lastPosition
    ? [
        lastPosition.verseKey,
        lastPosition.pageNumber
          ? interpolate(t.quran.pageLabel, { page: lastPosition.pageNumber })
          : null,
        lastPosition.juzNumber
          ? interpolate(t.quran.juzLabel, { juz: lastPosition.juzNumber })
          : null,
      ]
        .filter(Boolean)
        .join('  •  ')
    : lastBookmark
      ? interpolate(t.home.quranContinueBody, {
          surah: lastBookmark.surahId,
          ayah: lastBookmark.ayahId,
          page: lastBookmark.pageNumber,
        })
      : '';

  return (
    <View style={styles.section}>
      <SectionHeader
        title={t.home.quranSectionTitle}
        actionLabel={t.home.quranSectionAction}
        onActionPress={() => router.push('/(tabs)/quran')}
      />
      <AppCard variant="elevated" accentBorder={hasSavedPosition}>
        {hasSavedPosition ? (
          <View style={styles.resumeContent}>
            <View style={[styles.row, { flexDirection: rowDirection }]}>
              <View
                style={[
                  styles.iconBox,
                  {
                    backgroundColor: theme.colors.accentSubtle,
                    borderColor: theme.colors.goldBorder,
                  },
                ]}
              >
                <Ionicons name="book-outline" size={22} color={theme.colors.accent} />
              </View>
              <View style={styles.textBlock}>
                <AppText variant="caption" weight="semibold" tone="accent">
                  {t.home.quranContinueTitle}
                </AppText>
                <AppText variant="h4" weight="bold">
                  {titleText}
                </AppText>
                <AppText variant="caption" tone="secondary">
                  {detailText}
                </AppText>
              </View>
            </View>
            <AppButton
              label={t.quran.continueReadingCta}
              onPress={handleContinue}
              variant="primary"
              size="sm"
              icon="book-outline"
            />
          </View>
        ) : (
          <EmptyState
            compact
            icon="book-outline"
            title={t.home.quranEmptyTitle}
            description={t.home.quranEmptyBody}
            actionLabel={t.home.quranEmptyCta}
            onActionPress={() => router.push('/(tabs)/quran')}
          />
        )}
      </AppCard>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  resumeContent: {
    gap: 12,
  },
  row: {
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBlock: {
    flex: 1,
    gap: 2,
  },
});
