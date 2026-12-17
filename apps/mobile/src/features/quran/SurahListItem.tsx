import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { SurahSummary } from '@wird/shared-types';
import { AppText } from '../../components';
import { useI18n } from '../../i18n/useI18n';
import { useTheme } from '../../theme/ThemeProvider';
import { toArabicIndicDigits } from './mushafLayout';

interface SurahListItemProps {
  surah: SurahSummary;
  onPress: (surah: SurahSummary) => void;
}

export const SurahListItem = React.memo(function SurahListItem({
  surah,
  onPress,
}: SurahListItemProps): React.JSX.Element {
  const { theme, isRtl, rowDirection } = useTheme();
  const { t, interpolate } = useI18n();

  const revLabel =
    surah.revelationType === 'medinan' ? t.quran.medinan : t.quran.meccan;
  const pagesLabel =
    surah.pageStart && surah.pageEnd
      ? surah.pageStart === surah.pageEnd
        ? interpolate(t.quran.pageLabel, {
            page: isRtl ? toArabicIndicDigits(surah.pageStart) : surah.pageStart,
          })
        : interpolate(t.quran.pageRange, {
            start: isRtl ? toArabicIndicDigits(surah.pageStart) : surah.pageStart,
            end: isRtl ? toArabicIndicDigits(surah.pageEnd) : surah.pageEnd,
          })
      : null;

  const ayahCountDisplay = isRtl
    ? `${toArabicIndicDigits(surah.ayahCount)} ${t.quran.ayahsUnit}`
    : `${surah.ayahCount} ${t.quran.ayahsUnit}`;

  const juzDisplay = surah.juzStart
    ? interpolate(t.quran.juzLabel, {
        juz: isRtl ? toArabicIndicDigits(surah.juzStart) : surah.juzStart,
      })
    : null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${surah.id}. ${surah.nameAr} - ${surah.nameSimple}`}
      onPress={() => onPress(surah)}
      style={({ pressed }) => [
        styles.container,
        {
          flexDirection: rowDirection,
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radii.lg,
          opacity: pressed ? 0.84 : 1,
        },
      ]}
    >
      {/* Ornamental Mushaf Surah Index Medallion */}
      <View
        style={[
          styles.numberMedallion,
          {
            backgroundColor: theme.colors.accentSubtle,
            borderColor: theme.colors.goldBorder,
          },
        ]}
      >
        <View
          style={[
            styles.numberDiamond,
            {
              borderColor: theme.colors.goldBorder,
            },
          ]}
        />
        <AppText variant="label" weight="bold" tone="accent" align="center">
          {isRtl ? toArabicIndicDigits(surah.id) : String(surah.id)}
        </AppText>
      </View>

      {/* Primary Surah Name & Canonical Mushaf Metadata */}
      <View style={styles.metaBlock}>
        {isRtl ? (
          <>
            <Text
              numberOfLines={1}
              style={{
                fontFamily: theme.fontFamilies.quranBold,
                fontSize: 20,
                lineHeight: 30,
                color: theme.colors.textPrimary,
                textAlign: 'right',
                writingDirection: 'rtl',
              }}
            >
              {`${t.quran.surahPrefix} ${surah.nameAr}`}
            </Text>
            <AppText variant="caption" tone="secondary" numberOfLines={1}>
              {[revLabel, ayahCountDisplay, juzDisplay].filter(Boolean).join('  •  ')}
            </AppText>
          </>
        ) : (
          <>
            <AppText variant="h4" weight="bold" tone="primary" numberOfLines={1}>
              {surah.transliteration || surah.nameSimple}
            </AppText>
            <AppText variant="caption" tone="secondary" numberOfLines={1}>
              {[surah.nameEnTranslation || surah.nameEn, revLabel, ayahCountDisplay]
                .filter(Boolean)
                .join('  •  ')}
            </AppText>
          </>
        )}
      </View>

      {/* Trailing Column: Page number (Arabic) or Arabic Calligraphy (English) */}
      <View style={[styles.trailingBlock, { alignItems: isRtl ? 'flex-start' : 'flex-end' }]}>
        {isRtl ? (
          <>
            {pagesLabel ? (
              <AppText variant="caption" weight="semibold" tone="accent">
                {pagesLabel}
              </AppText>
            ) : null}
            <AppText variant="caption" tone="muted" numberOfLines={1}>
              {surah.nameSimple}
            </AppText>
          </>
        ) : (
          <>
            <Text
              numberOfLines={1}
              style={{
                fontFamily: theme.fontFamilies.quranRegular,
                fontSize: 21,
                lineHeight: 30,
                color: theme.colors.accent,
                writingDirection: 'rtl',
              }}
            >
              {surah.nameAr}
            </Text>
            {pagesLabel ? (
              <AppText variant="caption" tone="muted">
                {pagesLabel}
              </AppText>
            ) : null}
          </>
        )}
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    minHeight: 74,
  },
  numberMedallion: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  numberDiamond: {
    position: 'absolute',
    width: 30,
    height: 30,
    borderRadius: 5,
    borderWidth: StyleSheet.hairlineWidth,
    transform: [{ rotate: '45deg' }],
    opacity: 0.45,
  },
  metaBlock: {
    flex: 1,
    gap: 2,
  },
  trailingBlock: {
    minWidth: 74,
    justifyContent: 'center',
    gap: 2,
  },
});
