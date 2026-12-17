import React from 'react';
import { StyleSheet, View, type ViewStyle } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

interface FoundationCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  accentBorder?: boolean;
}

export function FoundationCard({
  children,
  style,
  accentBorder = false,
}: FoundationCardProps): React.JSX.Element {
  const { theme } = useTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: accentBorder ? theme.colors.accent : theme.colors.border,
          borderRadius: theme.radii.lg,
          padding: theme.layout.cardPadding,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    gap: 8,
  },
});
