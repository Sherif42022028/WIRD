import React, { useState } from 'react';
import {
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { AppText } from './AppText';

export interface AppInputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  helperText?: string;
  errorText?: string | null;
  containerStyle?: ViewStyle;
}

export function AppInput({
  label,
  helperText,
  errorText,
  containerStyle,
  ...inputProps
}: AppInputProps): React.JSX.Element {
  const { theme, isRtl, textAlign, writingDirection } = useTheme();
  const [focused, setFocused] = useState(false);

  const borderColor = errorText
    ? theme.colors.statusError
    : focused
      ? theme.colors.accent
      : theme.colors.border;

  return (
    <View style={[styles.container, containerStyle]}>
      {label ? (
        <AppText variant="label" weight="semibold" tone="secondary">
          {label}
        </AppText>
      ) : null}
      <TextInput
        placeholderTextColor={theme.colors.textMuted}
        onFocus={(e) => {
          setFocused(true);
          inputProps.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          inputProps.onBlur?.(e);
        }}
        style={[
          styles.input,
          {
            minHeight: theme.layout.minTouchTarget,
            borderRadius: theme.radii.md,
            borderColor,
            backgroundColor: theme.colors.backgroundElevated,
            color: theme.colors.textPrimary,
            fontFamily: isRtl
              ? theme.fontFamilies.arabicUiRegular
              : theme.fontFamilies.englishRegular,
            textAlign,
            writingDirection,
          },
        ]}
        {...inputProps}
      />
      {errorText ? (
        <AppText variant="caption" tone="error">
          {errorText}
        </AppText>
      ) : helperText ? (
        <AppText variant="caption" tone="muted">
          {helperText}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 6,
  },
  input: {
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
  },
});
