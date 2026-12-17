import { palette } from './colors';
import { fontFamilies, typography } from './typography';
import { layout, radii, spacing } from './spacing';

export type ThemeMode = 'dark' | 'light';

export interface ElevationToken {
  readonly shadowColor: string;
  readonly shadowOffset: { readonly width: number; readonly height: number };
  readonly shadowOpacity: number;
  readonly shadowRadius: number;
  readonly elevation: number;
}

export interface WirdTheme {
  readonly mode: ThemeMode;
  readonly colors: {
    readonly background: string;
    readonly backgroundElevated: string;
    readonly surface: string;
    readonly surfaceSecondary: string;
    readonly border: string;
    readonly borderSubtle: string;
    readonly goldBorder: string;
    readonly textPrimary: string;
    readonly textSecondary: string;
    readonly textMuted: string;
    readonly accent: string;
    readonly accentSoft: string;
    readonly accentSubtle: string;
    readonly accentOnPrimary: string;
    readonly emeraldSubtle: string;
    readonly overlay: string;
    readonly heroGradient: readonly [string, string];
    readonly heroTextPrimary: string;
    readonly heroTextSecondary: string;
    readonly heroAccent: string;
    readonly tabBarBackground: string;
    readonly tabBarActive: string;
    readonly tabBarInactive: string;
    readonly statusSuccess: string;
    readonly statusWarning: string;
    readonly statusError: string;
    readonly statusInfo: string;
  };
  readonly elevation: {
    readonly none: ElevationToken;
    readonly card: ElevationToken;
    readonly floating: ElevationToken;
  };
  readonly fontFamilies: typeof fontFamilies;
  readonly typography: typeof typography;
  readonly spacing: typeof spacing;
  readonly radii: typeof radii;
  readonly layout: typeof layout;
}

export const darkTheme: WirdTheme = {
  mode: 'dark',
  colors: {
    background: palette.primaryBackground,
    backgroundElevated: palette.deepEmerald,
    surface: palette.darkSurface,
    surfaceSecondary: palette.secondaryEmerald,
    border: palette.darkBorder,
    borderSubtle: palette.darkBorderSubtle,
    goldBorder: 'rgba(199, 164, 91, 0.34)',
    textPrimary: palette.primaryTextDark,
    textSecondary: palette.secondaryTextDark,
    textMuted: palette.mutedTextDark,
    accent: palette.mutedGold,
    accentSoft: palette.softGold,
    accentSubtle: 'rgba(199, 164, 91, 0.14)',
    accentOnPrimary: palette.primaryBackground,
    emeraldSubtle: 'rgba(21, 59, 48, 0.65)',
    overlay: 'rgba(5, 16, 13, 0.76)',
    heroGradient: [palette.secondaryEmerald, palette.deepEmerald],
    heroTextPrimary: palette.primaryTextDark,
    heroTextSecondary: palette.secondaryTextDark,
    heroAccent: palette.softGold,
    tabBarBackground: palette.deepEmerald,
    tabBarActive: palette.mutedGold,
    tabBarInactive: palette.secondaryTextDark,
    statusSuccess: palette.successDark,
    statusWarning: palette.warningDark,
    statusError: palette.errorDark,
    statusInfo: palette.infoDark,
  },
  elevation: {
    none: {
      shadowColor: '#000000',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0,
      shadowRadius: 0,
      elevation: 0,
    },
    card: {
      shadowColor: '#030C0A',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.22,
      shadowRadius: 10,
      elevation: 2,
    },
    floating: {
      shadowColor: '#030C0A',
      shadowOffset: { width: 0, height: 8 },
      shadowOpacity: 0.3,
      shadowRadius: 16,
      elevation: 6,
    },
  },
  fontFamilies,
  typography,
  spacing,
  radii,
  layout,
};

export const lightTheme: WirdTheme = {
  mode: 'light',
  colors: {
    background: palette.lightBackground,
    backgroundElevated: palette.ivory,
    surface: palette.lightSurface,
    surfaceSecondary: '#EFE9DB',
    border: palette.lightBorder,
    borderSubtle: palette.lightBorderSubtle,
    goldBorder: 'rgba(158, 125, 56, 0.30)',
    textPrimary: palette.primaryTextLight,
    textSecondary: palette.secondaryTextLight,
    textMuted: palette.mutedTextLight,
    accent: palette.goldDarkAccent,
    accentSoft: palette.mutedGold,
    accentSubtle: 'rgba(158, 125, 56, 0.12)',
    accentOnPrimary: palette.lightSurface,
    emeraldSubtle: 'rgba(21, 59, 48, 0.08)',
    overlay: 'rgba(11, 33, 27, 0.48)',
    heroGradient: [palette.secondaryEmerald, palette.deepEmerald],
    heroTextPrimary: palette.primaryTextDark,
    heroTextSecondary: palette.secondaryTextDark,
    heroAccent: palette.softGold,
    tabBarBackground: palette.lightSurface,
    tabBarActive: palette.goldDarkAccent,
    tabBarInactive: palette.secondaryTextLight,
    statusSuccess: palette.successLight,
    statusWarning: palette.warningLight,
    statusError: palette.errorLight,
    statusInfo: palette.infoLight,
  },
  elevation: {
    none: {
      shadowColor: '#0B211B',
      shadowOffset: { width: 0, height: 0 },
      shadowOpacity: 0,
      shadowRadius: 0,
      elevation: 0,
    },
    card: {
      shadowColor: '#102A22',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
      elevation: 2,
    },
    floating: {
      shadowColor: '#102A22',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.1,
      shadowRadius: 14,
      elevation: 5,
    },
  },
  fontFamilies,
  typography,
  spacing,
  radii,
  layout,
};

export function getTheme(mode: ThemeMode): WirdTheme {
  return mode === 'light' ? lightTheme : darkTheme;
}
