import React from 'react';
import {
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useTheme } from '../theme/ThemeProvider';

export type AppCardVariant = 'default' | 'elevated' | 'hero' | 'subtle';

export interface AppCardProps {
  children: React.ReactNode;
  variant?: AppCardVariant;
  accentBorder?: boolean;
  padding?: number;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function AppCard({
  children,
  variant = 'default',
  accentBorder = false,
  padding,
  onPress,
  accessibilityLabel,
  style,
}: AppCardProps): React.JSX.Element {
  const { theme } = useTheme();
  const cardPadding = padding ?? theme.layout.cardPadding;

  const borderColor = accentBorder
    ? theme.colors.goldBorder
    : variant === 'hero'
      ? theme.colors.goldBorder
      : theme.colors.border;

  const baseContainerStyle: StyleProp<ViewStyle> = [
    styles.card,
    {
      borderRadius: theme.radii.lg,
      borderColor,
    },
    variant === 'elevated' ? theme.elevation.card : theme.elevation.none,
    variant === 'subtle'
      ? { backgroundColor: theme.colors.surfaceSecondary }
      : variant !== 'hero'
        ? { backgroundColor: theme.colors.surface }
        : null,
    style,
  ];

  const content =
    variant === 'hero' ? (
      <LinearGradient
        colors={[theme.colors.heroGradient[0], theme.colors.heroGradient[1]]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[
          styles.heroGradient,
          {
            borderRadius: theme.radii.lg - 1,
            padding: cardPadding,
          },
        ]}
      >
        {children}
      </LinearGradient>
    ) : (
      <View style={[styles.inner, { padding: cardPadding }]}>{children}</View>
    );

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        onPress={onPress}
        style={({ pressed }) => [
          baseContainerStyle,
          pressed ? styles.pressed : null,
        ]}
      >
        {content}
      </Pressable>
    );
  }

  return <View style={baseContainerStyle}>{content}</View>;
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    overflow: 'hidden',
  },
  inner: {
    gap: 10,
  },
  heroGradient: {
    gap: 12,
  },
  pressed: {
    opacity: 0.9,
    transform: [{ scale: 0.992 }],
  },
});
