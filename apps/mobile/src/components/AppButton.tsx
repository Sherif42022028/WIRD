import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { AppText } from './AppText';

export type AppButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost';
export type AppButtonSize = 'sm' | 'md' | 'lg';

export interface AppButtonProps {
  label: string;
  onPress: () => void;
  variant?: AppButtonVariant;
  size?: AppButtonSize;
  icon?: keyof typeof Ionicons.glyphMap;
  iconPosition?: 'start' | 'end';
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function AppButton({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  iconPosition = 'start',
  loading = false,
  disabled = false,
  fullWidth = false,
  accessibilityLabel,
  style,
}: AppButtonProps): React.JSX.Element {
  const { theme, rowDirection } = useTheme();
  const isDisabled = disabled || loading;

  const minHeight =
    size === 'sm' ? 42 : size === 'lg' ? 54 : theme.layout.minTouchTarget;
  const horizontalPadding = size === 'sm' ? 14 : size === 'lg' ? 22 : 18;

  const bgColor = (() => {
    switch (variant) {
      case 'primary':
        return theme.colors.accent;
      case 'secondary':
        return theme.colors.surfaceSecondary;
      case 'outline':
      case 'ghost':
        return 'transparent';
    }
  })();

  const borderColor = (() => {
    switch (variant) {
      case 'primary':
        return theme.colors.accent;
      case 'secondary':
        return theme.colors.border;
      case 'outline':
        return theme.colors.goldBorder;
      case 'ghost':
        return 'transparent';
    }
  })();

  const textTone =
    variant === 'primary'
      ? 'onAccent'
      : variant === 'outline' || variant === 'ghost'
        ? 'accent'
        : 'primary';

  const iconColor =
    variant === 'primary'
      ? theme.colors.accentOnPrimary
      : variant === 'outline' || variant === 'ghost'
        ? theme.colors.accent
        : theme.colors.textPrimary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight,
          paddingHorizontal: horizontalPadding,
          borderRadius: theme.radii.md,
          backgroundColor: bgColor,
          borderColor,
          borderWidth: variant === 'ghost' ? 0 : 1,
          opacity: isDisabled ? 0.5 : pressed ? 0.86 : 1,
          transform: pressed && !isDisabled ? [{ scale: 0.985 }] : [],
        },
        fullWidth ? styles.fullWidth : null,
        style,
      ]}
    >
      <View
        style={[
          styles.contentRow,
          {
            flexDirection:
              iconPosition === 'end'
                ? rowDirection === 'row'
                  ? 'row-reverse'
                  : 'row'
                : rowDirection,
          },
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={iconColor} />
        ) : icon ? (
          <Ionicons name={icon} size={size === 'sm' ? 16 : 18} color={iconColor} />
        ) : null}
        <AppText
          variant={size === 'sm' ? 'label' : 'body'}
          weight="semibold"
          tone={textTone}
          align="center"
          numberOfLines={1}
        >
          {label}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  fullWidth: {
    width: '100%',
  },
  contentRow: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
});
