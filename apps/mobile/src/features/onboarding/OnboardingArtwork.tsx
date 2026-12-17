import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../theme/ThemeProvider';
import { WirdLogo } from '../../components/WirdLogo';

interface OnboardingArtworkProps {
  step: number;
}

/**
 * Restrained architectural Islamic arch medallion for each onboarding slide.
 */
export function OnboardingArtwork({ step }: OnboardingArtworkProps): React.JSX.Element {
  const { theme } = useTheme();
  const gold = theme.colors.accent;
  const softGold = theme.colors.accentSoft;

  const iconName: keyof typeof Ionicons.glyphMap =
    step === 1
      ? 'book-outline'
      : step === 2
        ? 'calendar-outline'
        : step === 3
          ? 'shield-checkmark-outline'
          : 'color-palette-outline';

  return (
    <View style={styles.wrapper}>
      <Svg width={172} height={172} viewBox="0 0 172 172" fill="none">
        {/* Subtle outer geometric halo */}
        <Circle
          cx="86"
          cy="86"
          r="78"
          stroke={gold}
          strokeOpacity="0.22"
          strokeWidth="1"
        />
        <Circle
          cx="86"
          cy="86"
          r="64"
          stroke={softGold}
          strokeOpacity="0.18"
          strokeWidth="1"
          strokeDasharray="4 6"
        />
        {/* Minimal pointed Islamic arch silhouette */}
        <Path
          d="M46 132V82C46 58 64 42 86 30C108 42 126 58 126 82V132H46Z"
          fill={theme.colors.surface}
          stroke={gold}
          strokeWidth="1.5"
          strokeOpacity="0.65"
        />
        <Rect
          x="54"
          y="132"
          width="64"
          height="3"
          rx="1.5"
          fill={gold}
          fillOpacity="0.45"
        />
      </Svg>

      <View style={styles.centerOverlay}>
        {step === 0 ? (
          <WirdLogo size={56} color={gold} accentColor={softGold} />
        ) : (
          <View
            style={[
              styles.iconBubble,
              {
                backgroundColor: theme.colors.accentSubtle,
                borderColor: theme.colors.goldBorder,
              },
            ]}
          >
            <Ionicons name={iconName} size={30} color={gold} />
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    height: 180,
  },
  centerOverlay: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 12,
  },
  iconBubble: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
