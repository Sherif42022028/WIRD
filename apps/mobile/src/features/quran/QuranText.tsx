import React from 'react';
import { Text, type StyleProp, type TextStyle } from 'react-native';
import { getQuranLineHeight } from '@wird/design-tokens';
import { useAppStore } from '../../store/useAppStore';
import { useTheme } from '../../theme/ThemeProvider';

export interface QuranTextProps {
  /**
   * Verbatim Arabic Quranic text (Uthmani script).
   * Rendered without normalization, spellcheck, or modification.
   */
  text: string;
  fontSizeOverride?: number;
  align?: 'right' | 'center';
  style?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
}

/**
 * Dedicated Quranic typography renderer.
 * Always uses the licensed Quran font (Noto Naskh Arabic), generous 2.0x line height
 * to preserve all diacritics (tashkeel), RTL writing direction, and exact verbatim text.
 */
export function QuranText({
  text,
  fontSizeOverride,
  align = 'right',
  style,
  accessibilityLabel,
}: QuranTextProps): React.JSX.Element {
  const { theme } = useTheme();
  const quranFontSize = useAppStore((s) => s.quranFontSize);
  const resolvedSize = fontSizeOverride ?? quranFontSize;
  const lineHeight = getQuranLineHeight(resolvedSize);

  return (
    <Text
      accessible
      accessibilityLabel={accessibilityLabel ?? text}
      allowFontScaling={false}
      selectable
      style={[
        {
          fontFamily: theme.fontFamilies.quranRegular,
          fontSize: resolvedSize,
          lineHeight,
          color: theme.colors.textPrimary,
          textAlign: align,
          writingDirection: 'rtl',
          includeFontPadding: true,
        },
        style,
      ]}
    >
      {text}
    </Text>
  );
}
