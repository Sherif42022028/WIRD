import React, { createContext, useContext, useMemo } from 'react';
import { I18nManager, useColorScheme } from 'react-native';
import { getTheme, type ThemeMode, type WirdTheme } from '@wird/design-tokens';
import type { AppLanguage } from '@wird/shared-types';
import { useAppStore } from '../store/useAppStore';
import { getTextAlign, getWritingDirection, isRtlLanguage } from '../utils/rtl';

interface ThemeContextValue {
  theme: WirdTheme;
  mode: ThemeMode;
  language: AppLanguage;
  isRtl: boolean;
  textAlign: 'right' | 'left';
  writingDirection: 'rtl' | 'ltr';
  /**
   * Logical row direction that immediately mirrors layout when switching
   * Arabic (RTL) <-> English (LTR) at runtime, even before native app restart.
   */
  rowDirection: 'row' | 'row-reverse';
  alignStart: 'flex-start' | 'flex-end';
  alignEnd: 'flex-start' | 'flex-end';
  fontScaleFactor: number;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const systemScheme = useColorScheme();
  const themePreference = useAppStore((s) => s.themePreference);
  const language = useAppStore((s) => s.language);
  const fontSize = useAppStore((s) => s.fontSize);

  const value = useMemo<ThemeContextValue>(() => {
    const resolvedMode: ThemeMode =
      themePreference === 'system'
        ? systemScheme === 'light'
          ? 'light'
          : 'dark'
        : themePreference;

    const isRtl = isRtlLanguage(language);
    const nativeMatchesDesired = I18nManager.isRTL === isRtl;
    const rowDirection: 'row' | 'row-reverse' = nativeMatchesDesired ? 'row' : 'row-reverse';
    const alignStart: 'flex-start' | 'flex-end' = nativeMatchesDesired ? 'flex-start' : 'flex-end';
    const alignEnd: 'flex-start' | 'flex-end' = nativeMatchesDesired ? 'flex-end' : 'flex-start';

    return {
      theme: getTheme(resolvedMode),
      mode: resolvedMode,
      language,
      isRtl,
      textAlign: getTextAlign(language),
      writingDirection: getWritingDirection(language),
      rowDirection,
      alignStart,
      alignEnd,
      fontScaleFactor: Math.max(0.85, Math.min(1.35, fontSize / 16)),
    };
  }, [themePreference, systemScheme, language, fontSize]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
