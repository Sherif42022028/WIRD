import React from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

interface AppDividerProps {
  ornamental?: boolean;
  spacing?: number;
  style?: ViewStyle;
}

export function AppDivider({
  ornamental = false,
  spacing = 0,
  style,
}: AppDividerProps): React.JSX.Element {
  const { theme } = useTheme();

  if (ornamental) {
    return (
      <View style={[styles.ornamentalRow, { marginVertical: spacing }, style]}>
        <View style={[styles.line, { backgroundColor: theme.colors.borderSubtle }]} />
        <View
          style={[
            styles.diamond,
            {
              backgroundColor: theme.colors.accent,
            },
          ]}
        />
        <View style={[styles.line, { backgroundColor: theme.colors.borderSubtle }]} />
      </View>
    );
  }

  return (
    <View
      style={[
        styles.simpleLine,
        {
          backgroundColor: theme.colors.borderSubtle,
          marginVertical: spacing,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  simpleLine: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
  },
  ornamentalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    width: '100%',
  },
  line: {
    flex: 1,
    height: StyleSheet.hairlineWidth,
  },
  diamond: {
    width: 6,
    height: 6,
    transform: [{ rotate: '45deg' }],
    opacity: 0.85,
  },
});
