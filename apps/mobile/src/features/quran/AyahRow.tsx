import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { AyahRecord } from '@wird/shared-types';
import { AppText } from '../../components';
import { useI18n } from '../../i18n/useI18n';
import { useTheme } from '../../theme/ThemeProvider';
import { QuranText } from './QuranText';

interface AyahRowProps {
  ayah: AyahRecord;
  bookmarked: boolean;
  highlighted?: boolean;
  showTranslation: boolean;
  onPress: (ayah: AyahRecord) => void;
}

function toArabicIndicDigits(num: number): string {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return String(num)
    .split('')
    .map((ch) => digits[Number(ch)] ?? ch)
    .join('');
}

export const AyahRow = React.memo(function AyahRow({
  ayah,
  bookmarked,
  highlighted = false,
  showTranslation,
  onPress,
}: AyahRowProps): React.JSX.Element {
  const { theme, rowDirection } = useTheme();
  const { t, interpolate } = useI18n();
  const translation = showTranslation ? ayah.translations?.[0] : undefined;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Ayah ${ayah.verseKey}`}
      onPress={() => onPress(ayah)}
      style={({ pressed }) => [
        styles.container,
        {
          backgroundColor: highlighted
            ? theme.colors.accentSubtle
            : theme.colors.surface,
          borderColor: highlighted
            ? theme.colors.accent
            : bookmarked
              ? theme.colors.goldBorder
              : theme.colors.borderSubtle,
          borderRadius: theme.radii.lg,
          opacity: pressed ? 0.9 : 1,
        },
      ]}
    >
      {/* Top Meta Strip: Verse Key, Page/Juz, Bookmark indicator */}
      <View style={[styles.metaRow, { flexDirection: rowDirection }]}>
        <View
          style={[
            styles.ayahBadge,
            {
              backgroundColor: theme.colors.accentSubtle,
              borderColor: theme.colors.goldBorder,
            },
          ]}
        >
          <AppText variant="caption" weight="bold" tone="accent">
            {`﴿${toArabicIndicDigits(ayah.ayahNumber)}﴾  ${ayah.verseKey}`}
          </AppText>
        </View>

        <View style={[styles.rightMeta, { flexDirection: rowDirection }]}>
          {ayah.pageNumber ? (
            <AppText variant="caption" tone="muted">
              {interpolate(t.quran.pageLabel, { page: ayah.pageNumber })}
            </AppText>
          ) : null}
          {ayah.juzNumber ? (
            <AppText variant="caption" tone="muted">
              {`• ${interpolate(t.quran.juzLabel, { juz: ayah.juzNumber })}`}
            </AppText>
          ) : null}
          {bookmarked ? (
            <Ionicons name="bookmark" size={16} color={theme.colors.accent} />
          ) : (
            <Ionicons
              name="ellipsis-horizontal"
              size={16}
              color={theme.colors.textMuted}
            />
          )}
        </View>
      </View>

      {/* Verbatim Arabic Quranic Text (Strictly separated from translations) */}
      <View style={styles.arabicBlock}>
        <QuranText text={ayah.textUthmani} />
      </View>

      {/* Separate Translation Block with Source Attribution & Footnotes */}
      {translation ? (
        <View
          style={[
            styles.translationBlock,
            {
              borderTopColor: theme.colors.borderSubtle,
              backgroundColor: theme.colors.backgroundElevated,
              borderRadius: theme.radii.md,
            },
          ]}
        >
          <AppText variant="body" tone="primary" align="left">
            {translation.text}
          </AppText>
          <AppText variant="caption" tone="muted" align="left">
            {translation.resourceName}
          </AppText>
          {translation.footnotes && translation.footnotes.length > 0 ? (
            <View style={styles.footnotesWrap}>
              {translation.footnotes.map((fn) => (
                <AppText key={fn.id} variant="caption" tone="muted" align="left">
                  {`[${fn.number ?? fn.id}] ${fn.text || `Footnote #${fn.id}`}`}
                </AppText>
              ))}
            </View>
          ) : null}
        </View>
      ) : null}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    padding: 16,
    gap: 14,
  },
  metaRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  ayahBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  rightMeta: {
    alignItems: 'center',
    gap: 6,
  },
  arabicBlock: {
    paddingVertical: 4,
  },
  translationBlock: {
    borderTopWidth: StyleSheet.hairlineWidth,
    padding: 12,
    gap: 6,
  },
  footnotesWrap: {
    marginTop: 4,
    gap: 2,
  },
});
