import React from 'react';
import { Text, type StyleProp, type TextProps, type TextStyle } from 'react-native';
import { getQuranLineHeight } from '@wird/design-tokens';
import { useTheme } from '../theme/ThemeProvider';

export type AppTextVariant =
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'bodyLarge'
  | 'body'
  | 'label'
  | 'caption'
  | 'overline'
  | 'quran';

export type AppTextWeight = 'regular' | 'medium' | 'semibold' | 'bold';

export type AppTextTone =
  | 'primary'
  | 'secondary'
  | 'muted'
  | 'accent'
  | 'onAccent'
  | 'heroPrimary'
  | 'heroSecondary'
  | 'heroAccent'
  | 'success'
  | 'warning'
  | 'error'
  | 'info';

export interface AppTextProps extends TextProps {
  variant?: AppTextVariant;
  weight?: AppTextWeight;
  tone?: AppTextTone;
  align?: 'auto' | 'center' | 'left' | 'right';
  quranFontSize?: number;
  style?: StyleProp<TextStyle>;
}

export function AppText({
  variant = 'body',
  weight,
  tone = 'primary',
  align = 'auto',
  quranFontSize,
  style,
  children,
  ...rest
}: AppTextProps): React.JSX.Element {
  const { theme, isRtl, textAlign, writingDirection, fontScaleFactor } = useTheme();

  const effectiveWeight: AppTextWeight =
    weight ??
    (variant === 'h1' || variant === 'h2'
      ? 'bold'
      : variant === 'h3' || variant === 'h4' || variant === 'label'
        ? 'semibold'
        : 'regular');

  const fontFamily = (() => {
    if (variant === 'quran') {
      if (effectiveWeight === 'bold') return theme.fontFamilies.quranBold;
      if (effectiveWeight === 'medium' || effectiveWeight === 'semibold') {
        return theme.fontFamilies.quranMedium;
      }
      return theme.fontFamilies.quranRegular;
    }

    if (isRtl) {
      if (effectiveWeight === 'bold') return theme.fontFamilies.arabicUiBold;
      if (effectiveWeight === 'semibold') return theme.fontFamilies.arabicUiSemiBold;
      if (effectiveWeight === 'medium') return theme.fontFamilies.arabicUiMedium;
      return theme.fontFamilies.arabicUiRegular;
    }

    if (effectiveWeight === 'bold') return theme.fontFamilies.englishBold;
    if (effectiveWeight === 'semibold') return theme.fontFamilies.englishSemiBold;
    if (effectiveWeight === 'medium') return theme.fontFamilies.englishMedium;
    return theme.fontFamilies.englishRegular;
  })();

  const metrics = (() => {
    if (variant === 'quran') {
      const size = quranFontSize ?? theme.typography.quran.defaultFontSize;
      return {
        fontSize: size,
        lineHeight: getQuranLineHeight(size),
        letterSpacing: 0,
      };
    }

    const base =
      variant === 'h1'
        ? theme.typography.headings.h1
        : variant === 'h2'
          ? theme.typography.headings.h2
          : variant === 'h3'
            ? theme.typography.headings.h3
            : variant === 'h4'
              ? theme.typography.headings.h4
              : variant === 'bodyLarge'
                ? isRtl
                  ? theme.typography.arabicUi.bodyLarge
                  : theme.typography.englishUi.bodyLarge
                : variant === 'label'
                  ? isRtl
                    ? theme.typography.arabicUi.label
                    : theme.typography.englishUi.label
                  : variant === 'caption'
                    ? theme.typography.supporting.caption
                    : variant === 'overline'
                      ? theme.typography.supporting.overline
                      : isRtl
                        ? theme.typography.arabicUi.body
                        : theme.typography.englishUi.body;

    return {
      fontSize: Math.round(base.fontSize * fontScaleFactor),
      lineHeight: Math.round(base.lineHeight * fontScaleFactor),
      letterSpacing: base.letterSpacing,
    };
  })();

  const color = (() => {
    switch (tone) {
      case 'secondary':
        return theme.colors.textSecondary;
      case 'muted':
        return theme.colors.textMuted;
      case 'accent':
        return theme.colors.accent;
      case 'onAccent':
        return theme.colors.accentOnPrimary;
      case 'heroPrimary':
        return theme.colors.heroTextPrimary;
      case 'heroSecondary':
        return theme.colors.heroTextSecondary;
      case 'heroAccent':
        return theme.colors.heroAccent;
      case 'success':
        return theme.colors.statusSuccess;
      case 'warning':
        return theme.colors.statusWarning;
      case 'error':
        return theme.colors.statusError;
      case 'info':
        return theme.colors.statusInfo;
      default:
        return theme.colors.textPrimary;
    }
  })();

  const resolvedAlign = align === 'auto' ? (variant === 'quran' ? 'right' : textAlign) : align;
  const resolvedDirection = variant === 'quran' ? 'rtl' : writingDirection;

  return (
    <Text
      style={[
        {
          fontFamily,
          fontSize: metrics.fontSize,
          lineHeight: metrics.lineHeight,
          letterSpacing: metrics.letterSpacing,
          color,
          textAlign: resolvedAlign,
          writingDirection: resolvedDirection,
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </Text>
  );
}
