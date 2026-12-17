/**
 * WIRD | وِرد — Typography Tokens
 * Separate configurations for Quranic text, Arabic UI, English UI, Headings, and Supporting descriptions.
 */
export const fontFamilies = {
  arabicUiRegular: 'Cairo_400Regular',
  arabicUiMedium: 'Cairo_500Medium',
  arabicUiSemiBold: 'Cairo_600SemiBold',
  arabicUiBold: 'Cairo_700Bold',
  arabicUiFallback: 'IBM Plex Sans Arabic',

  quranMushaf: 'KFGQPCUthmanicScriptHAFS',
  quranRegular: 'KFGQPCUthmanicScriptHAFS',
  quranMedium: 'NotoNaskhArabic_500Medium',
  quranBold: 'NotoNaskhArabic_700Bold',

  englishRegular: 'Inter_400Regular',
  englishMedium: 'Inter_500Medium',
  englishSemiBold: 'Inter_600SemiBold',
  englishBold: 'Inter_700Bold',
} as const;

export interface TypographyScaleToken {
  readonly fontSize: number;
  readonly lineHeight: number;
  readonly letterSpacing: number;
}

export const typography = {
  headings: {
    h1: { fontSize: 28, lineHeight: 40, letterSpacing: 0 },
    h2: { fontSize: 22, lineHeight: 32, letterSpacing: 0 },
    h3: { fontSize: 18, lineHeight: 28, letterSpacing: 0 },
    h4: { fontSize: 16, lineHeight: 24, letterSpacing: 0 },
  },
  arabicUi: {
    bodyLarge: { fontSize: 17, lineHeight: 28, letterSpacing: 0 },
    body: { fontSize: 15, lineHeight: 25, letterSpacing: 0 },
    label: { fontSize: 13, lineHeight: 20, letterSpacing: 0 },
  },
  englishUi: {
    bodyLarge: { fontSize: 16, lineHeight: 24, letterSpacing: 0.1 },
    body: { fontSize: 14, lineHeight: 21, letterSpacing: 0.1 },
    label: { fontSize: 12, lineHeight: 18, letterSpacing: 0.25 },
  },
  supporting: {
    caption: { fontSize: 12, lineHeight: 18, letterSpacing: 0.1 },
    overline: { fontSize: 11, lineHeight: 16, letterSpacing: 0.6 },
  },
  /**
   * Quranic text requires generous line-height ratios (approx 1.9x–2.1x)
   * so Arabic diacritics (tashkeel) and pause marks are never clipped.
   */
  quran: {
    minFontSize: 18,
    defaultFontSize: 26,
    maxFontSize: 42,
    step: 2,
    lineHeightMultiplier: 2.0,
  },
} as const;

export function getQuranLineHeight(fontSize: number): number {
  const clamped = Math.min(
    typography.quran.maxFontSize,
    Math.max(typography.quran.minFontSize, fontSize),
  );
  return Math.round(clamped * typography.quran.lineHeightMultiplier);
}
