import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import type { AyahRecord } from '@wird/shared-types';
import { AppText } from '../../components';
import { isHizbStartAyahId, TANZIL_METADATA } from '../../data/tanzilDataset';
import { useI18n } from '../../i18n/useI18n';
import { useAppStore } from '../../store/useAppStore';
import { useTheme } from '../../theme/ThemeProvider';
import { toArabicIndicDigits, type MushafPageGroup } from './mushafLayout';

export {
  groupAyahsIntoMushafPages,
  toArabicIndicDigits,
  type MushafPageGroup,
  type MushafPageSegment,
} from './mushafLayout';

interface MushafPageViewProps {
  page: MushafPageGroup;
  bookmarkedAyahKeys: ReadonlySet<string>;
  focusedAyahKey: string | null;
  onPressAyah: (ayah: AyahRecord) => void;
}

export const MushafPageView = React.memo(function MushafPageView({
  page,
  bookmarkedAyahKeys,
  focusedAyahKey,
  onPressAyah,
}: MushafPageViewProps): React.JSX.Element {
  const { theme, mode, rowDirection } = useTheme();
  const { t, interpolate } = useI18n();
  const quranFontSize = useAppStore((s) => s.quranFontSize);
  const isDark = mode === 'dark';

  // Authentic Madani Mushaf rhythm: balanced ~1.92x line height for KFGQPC HAFS
  const lineHeight = Math.round(quranFontSize * 1.92);
  const isLeftSpine = page.pageNumber % 2 === 0;

  // WIRD Emerald & Gold Book Palette (Ivory Parchment in Light / Deep Emerald in Dark)
  const paperBg = isDark ? '#0B211B' : '#FAF5E6';
  const spineSolid = isDark ? '#05110E' : '#0B211B';
  const spineEdgeGold = isDark ? 'rgba(199, 164, 91, 0.34)' : 'rgba(199, 164, 91, 0.60)';
  const spineShadowColors: readonly [string, string, string] = isDark
    ? ['rgba(0, 0, 0, 0.42)', 'rgba(0, 0, 0, 0.14)', 'rgba(11, 33, 27, 0)']
    : ['rgba(11, 33, 27, 0.22)', 'rgba(11, 33, 27, 0.06)', 'rgba(250, 245, 230, 0)'];

  const inkColor = isDark ? '#F5F0E5' : '#0E1F18';
  const ayahRosetteColor = isDark ? '#C7A45B' : '#2A6B54';
  const hizbStarColor = isDark ? '#D8BE83' : '#A68036';
  const cartoucheBg = isDark ? '#102A22' : '#F2E7CE';
  const cartoucheBorder = isDark ? 'rgba(199, 164, 91, 0.46)' : 'rgba(166, 128, 54, 0.52)';
  const cartoucheInner = isDark ? 'rgba(199, 164, 91, 0.24)' : 'rgba(21, 59, 48, 0.22)';
  const hairline = isDark ? 'rgba(199, 164, 91, 0.20)' : 'rgba(166, 128, 54, 0.22)';
  const highlightBg = isDark ? 'rgba(216, 190, 131, 0.26)' : 'rgba(199, 164, 91, 0.28)';
  const bookmarkBg = isDark ? 'rgba(199, 164, 91, 0.13)' : 'rgba(42, 107, 84, 0.11)';

  const headerSurahNames = Array.from(
    new Set(
      page.segments
        .map((seg) => seg.surah?.nameAr)
        .filter((name): name is string => Boolean(name)),
    ),
  ).join(' • ');

  return (
    <View style={[styles.pageCanvas, { backgroundColor: paperBg }]}>
      {/* Realistic 3D Book Spine & Gutter Fold Shadow (Even = Left, Odd = Right) */}
      <View
        pointerEvents="none"
        style={[
          styles.spineContainer,
          isLeftSpine ? styles.spineLeft : styles.spineRight,
          { flexDirection: isLeftSpine ? 'row' : 'row-reverse' },
        ]}
      >
        <View style={[styles.spineEdgeBand, { backgroundColor: spineSolid }]} />
        <View style={[styles.spineGoldFilament, { backgroundColor: spineEdgeGold }]} />
        <LinearGradient
          colors={spineShadowColors}
          start={{ x: isLeftSpine ? 0 : 1, y: 0.5 }}
          end={{ x: isLeftSpine ? 1 : 0, y: 0.5 }}
          style={styles.spineShadowGrad}
        />
      </View>

      {/* Main Page Content Column with Asymmetric Book Margins */}
      <View
        style={[
          styles.pageBody,
          {
            paddingLeft: isLeftSpine ? 26 : 16,
            paddingRight: isLeftSpine ? 16 : 26,
          },
        ]}
      >
        {/* Whisper-Thin Traditional Running Margin Header */}
        <View style={[styles.runningHeader, { flexDirection: rowDirection }]}>
          <AppText
            variant="caption"
            weight="semibold"
            tone={isDark ? 'accent' : 'secondary'}
            numberOfLines={1}
            style={styles.headerText}
          >
            {headerSurahNames ? `${t.quran.surahPrefix} ${headerSurahNames}` : ''}
          </AppText>
          <AppText
            variant="caption"
            tone="muted"
            numberOfLines={1}
            style={styles.headerText}
          >
            {[
              page.juzNumber
                ? interpolate(t.quran.juzLabel, {
                    juz: toArabicIndicDigits(page.juzNumber),
                  })
                : null,
              page.hizbNumber
                ? interpolate(t.quran.hizbLabel, {
                    hizb: toArabicIndicDigits(page.hizbNumber),
                  })
                : null,
            ]
              .filter(Boolean)
              .join('  •  ')}
          </AppText>
        </View>

        {/* Surah Segments on this Madani Mushaf Page */}
        <View style={styles.segmentsWrap}>
          {page.segments.map((segment) => {
            const isFatiha = segment.surahId === 1;
            const showBismillah =
              segment.startsAtAyahOne && Boolean(segment.surah?.bismillahPre);

            return (
              <View
                key={`${page.pageNumber}_${segment.surahId}_${segment.ayahs[0]?.ayahNumber ?? 0}`}
                style={styles.segmentBlock}
              >
                {/* Classical Madani Surah Cartouche Banner (WIRD Emerald & Gold) */}
                {segment.startsAtAyahOne && segment.surah ? (
                  <View
                    style={[
                      styles.surahCartoucheOuter,
                      {
                        borderColor: cartoucheBorder,
                        backgroundColor: cartoucheBg,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.surahCartoucheInner,
                        {
                          flexDirection: rowDirection,
                          borderColor: cartoucheInner,
                        },
                      ]}
                    >
                      <View style={styles.bannerWing}>
                        <AppText variant="caption" tone="muted" align="center">
                          {segment.surah.revelationType === 'medinan'
                            ? t.quran.medinan
                            : t.quran.meccan}
                        </AppText>
                      </View>

                      <Text style={[styles.ornament, { color: hizbStarColor }]}>✦</Text>

                      <View style={styles.bannerCenter}>
                        <Text
                          style={[
                            styles.surahBannerTitle,
                            {
                              fontFamily: theme.fontFamilies.quranBold,
                              color: isDark ? '#F7F4EB' : '#153B30',
                            },
                          ]}
                        >
                          {`${t.quran.surahPrefix} ${segment.surah.nameAr}`}
                        </Text>
                      </View>

                      <Text style={[styles.ornament, { color: hizbStarColor }]}>✦</Text>

                      <View style={styles.bannerWing}>
                        <AppText variant="caption" tone="muted" align="center">
                          {`${toArabicIndicDigits(segment.surah.ayahCount)} ${t.quran.ayahsUnit}`}
                        </AppText>
                      </View>
                    </View>
                  </View>
                ) : null}

                {/* Verbatim Bismillah in Authentic KFGQPC HAFS Calligraphy */}
                {showBismillah ? (
                  <Text
                    allowFontScaling={false}
                    style={{
                      fontFamily: theme.fontFamilies.quranMushaf,
                      fontSize: Math.max(22, Math.min(30, quranFontSize)),
                      lineHeight: Math.round(
                        Math.max(22, Math.min(30, quranFontSize)) * 1.9,
                      ),
                      color: inkColor,
                      textAlign: 'center',
                      writingDirection: 'rtl',
                      paddingVertical: 2,
                    }}
                  >
                    {TANZIL_METADATA.bismillahText}
                  </Text>
                ) : null}

                {/* Justified Continuous Verbatim Madani Mushaf Calligraphy Block */}
                <Text
                  allowFontScaling={false}
                  selectable
                  style={{
                    fontFamily: theme.fontFamilies.quranMushaf,
                    fontSize: quranFontSize,
                    lineHeight,
                    color: inkColor,
                    textAlign: isFatiha ? 'center' : 'justify',
                    writingDirection: 'rtl',
                    includeFontPadding: true,
                  }}
                >
                  {segment.ayahs.map((ayah, idx) => {
                    const isFocused = focusedAyahKey === ayah.verseKey;
                    const isBookmarked = bookmarkedAyahKeys.has(ayah.verseKey);
                    const isLast = idx === segment.ayahs.length - 1;
                    const showHizbStar = isHizbStartAyahId(ayah.id);

                    return (
                      <Text
                        key={ayah.verseKey}
                        onPress={() => onPressAyah(ayah)}
                        style={
                          isFocused
                            ? { backgroundColor: highlightBg }
                            : isBookmarked
                              ? { backgroundColor: bookmarkBg }
                              : undefined
                        }
                      >
                        {showHizbStar ? (
                          <Text
                            style={{
                              color: hizbStarColor,
                              fontFamily: theme.fontFamilies.quranMushaf,
                            }}
                          >
                            {'۞ '}
                          </Text>
                        ) : null}
                        {ayah.textUthmani}
                        <Text
                          style={{
                            color: ayahRosetteColor,
                            fontFamily: theme.fontFamilies.quranMushaf,
                            fontSize: Math.round(quranFontSize * 0.96),
                          }}
                        >
                          {`\u00A0\u06DD${toArabicIndicDigits(ayah.ayahNumber)}${
                            isLast ? '' : ' '
                          }`}
                        </Text>
                      </Text>
                    );
                  })}
                </Text>
              </View>
            );
          })}
        </View>

        {/* Bottom Printed Mushaf Page Number Emblem */}
        <View style={styles.pageFooter}>
          <View style={[styles.footerRule, { backgroundColor: hairline }]} />
          <View
            style={[
              styles.pageBadge,
              {
                borderColor: cartoucheBorder,
                backgroundColor: cartoucheBg,
              },
            ]}
          >
            <AppText
              variant="caption"
              weight="bold"
              tone={isDark ? 'accent' : 'primary'}
            >
              {toArabicIndicDigits(page.pageNumber)}
            </AppText>
          </View>
          <View style={[styles.footerRule, { backgroundColor: hairline }]} />
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  pageCanvas: {
    width: '100%',
    position: 'relative',
  },
  spineContainer: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 24,
    zIndex: 2,
  },
  spineLeft: {
    left: 0,
  },
  spineRight: {
    right: 0,
  },
  spineEdgeBand: {
    width: 6,
    height: '100%',
  },
  spineGoldFilament: {
    width: 1,
    height: '100%',
  },
  spineShadowGrad: {
    width: 17,
    height: '100%',
  },
  pageBody: {
    paddingTop: 10,
    paddingBottom: 14,
    gap: 10,
  },
  runningHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 4,
    gap: 8,
  },
  headerText: {
    flexShrink: 1,
    opacity: 0.85,
  },
  segmentsWrap: {
    gap: 16,
    paddingVertical: 4,
  },
  segmentBlock: {
    gap: 8,
  },
  surahCartoucheOuter: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 3,
    marginVertical: 2,
  },
  surahCartoucheInner: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 5,
    paddingHorizontal: 10,
    gap: 6,
  },
  bannerWing: {
    minWidth: 52,
    alignItems: 'center',
  },
  bannerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  surahBannerTitle: {
    fontSize: 21,
    lineHeight: 32,
    textAlign: 'center',
  },
  ornament: {
    fontSize: 12,
  },
  pageFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingTop: 8,
  },
  footerRule: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  pageBadge: {
    minWidth: 42,
    paddingHorizontal: 12,
    paddingVertical: 2,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
  },
});
