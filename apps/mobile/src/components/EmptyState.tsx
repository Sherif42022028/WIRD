import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { AppButton } from './AppButton';
import { AppText } from './AppText';

export interface EmptyStateProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  actionLabel?: string;
  onActionPress?: () => void;
  compact?: boolean;
}

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onActionPress,
  compact = false,
}: EmptyStateProps): React.JSX.Element {
  const { theme } = useTheme();

  return (
    <View style={[styles.container, compact ? styles.compact : null]}>
      <View
        style={[
          styles.iconCircle,
          {
            backgroundColor: theme.colors.accentSubtle,
            borderColor: theme.colors.goldBorder,
          },
        ]}
      >
        <Ionicons name={icon} size={compact ? 22 : 28} color={theme.colors.accent} />
      </View>
      <View style={styles.textBlock}>
        <AppText variant={compact ? 'h4' : 'h3'} weight="semibold" tone="primary" align="center">
          {title}
        </AppText>
        <AppText variant="body" tone="secondary" align="center">
          {description}
        </AppText>
      </View>
      {actionLabel && onActionPress ? (
        <AppButton
          label={actionLabel}
          onPress={onActionPress}
          variant="outline"
          size="sm"
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    paddingHorizontal: 12,
    gap: 12,
  },
  compact: {
    paddingVertical: 10,
    gap: 10,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBlock: {
    gap: 6,
    maxWidth: 320,
  },
});
