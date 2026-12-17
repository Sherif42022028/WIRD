import React from 'react';
import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';

export interface IconButtonProps {
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  accessibilityLabel: string;
  size?: number;
  variant?: 'surface' | 'subtle' | 'ghost' | 'accent';
  badge?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  size = 20,
  variant = 'surface',
  badge = false,
  style,
}: IconButtonProps): React.JSX.Element {
  const { theme } = useTheme();

  const backgroundColor =
    variant === 'accent'
      ? theme.colors.accentSubtle
      : variant === 'subtle'
        ? theme.colors.surfaceSecondary
        : variant === 'ghost'
          ? 'transparent'
          : theme.colors.surface;

  const borderColor =
    variant === 'accent'
      ? theme.colors.goldBorder
      : variant === 'ghost'
        ? 'transparent'
        : theme.colors.border;

  const iconColor =
    variant === 'accent' ? theme.colors.accent : theme.colors.textPrimary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          minWidth: theme.layout.minTouchTarget,
          minHeight: theme.layout.minTouchTarget,
          borderRadius: theme.radii.md,
          backgroundColor,
          borderColor,
          borderWidth: variant === 'ghost' ? 0 : 1,
          opacity: pressed ? 0.78 : 1,
        },
        style,
      ]}
    >
      <Ionicons name={icon} size={size} color={iconColor} />
      {badge ? (
        <Pressable
          pointerEvents="none"
          style={[styles.badgeDot, { backgroundColor: theme.colors.accent }]}
        />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badgeDot: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 7,
    height: 7,
    borderRadius: 4,
  },
});
