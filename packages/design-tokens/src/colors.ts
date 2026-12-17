/**
 * WIRD | وِرد — Brand Color Palette
 * Exact tokens specified in WIRD Master Project Plan (Part 02).
 */
export const palette = {
  primaryBackground: '#0B211B',
  secondaryEmerald: '#153B30',
  deepEmerald: '#102A22',
  mutedGold: '#C7A45B',
  softGold: '#D8BE83',
  ivory: '#F5F0E5',
  primaryTextDark: '#F7F4EB',
  secondaryTextDark: '#B9C5BD',
  lightBackground: '#F5F0E5',
  lightSurface: '#FFFFFF',
  darkSurface: '#142F27',

  // Subtle emerald & neutral variations for borders, text on light surfaces, and semantic states
  darkBorder: '#1E463A',
  darkBorderSubtle: '#17372D',
  lightBorder: '#E3DBC9',
  lightBorderSubtle: '#EDE7DA',
  primaryTextLight: '#102A22',
  secondaryTextLight: '#4A5F57',
  mutedTextDark: '#8EA297',
  mutedTextLight: '#6B7E76',
  goldDarkAccent: '#9E7D38',

  // Semantic colors tuned for accessibility in dark and light themes
  successDark: '#4CAF82',
  successLight: '#1F7A52',
  warningDark: '#E0B25B',
  warningLight: '#A8741A',
  errorDark: '#E07A7A',
  errorLight: '#B83B3B',
  infoDark: '#7BB6D9',
  infoLight: '#286A8F',
} as const;

export type PaletteColorKey = keyof typeof palette;
