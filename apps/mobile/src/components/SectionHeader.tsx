import React from 'react';
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { AppText } from './AppText';

export interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  actionLabel?: string;
  onActionPress?: () => void;
  style?: ViewStyle;
}

export function SectionHeader({
  title,
  subtitle,
  actionLabel,
  onActionPress,
  style,
}: SectionHeaderProps): React.JSX.Element {
  const { theme, isRtl, rowDirection } = useTheme();

  return (
    <View style={[styles.container, { flexDirection: rowDirection }, style]}>
      <View style={styles.titleBlock}>
        <AppText variant="h3" weight="bold" tone="primary">
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" tone="muted">
            {subtitle}
          </AppText>
        ) : null}
      </View>

      {actionLabel && onActionPress ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onActionPress}
          style={({ pressed }) => [
            styles.actionButton,
            { flexDirection: rowDirection, opacity: pressed ? 0.72 : 1 },
          ]}
        >
          <AppText variant="label" weight="semibold" tone="accent">
            {actionLabel}
          </AppText>
          <Ionicons
            name={isRtl ? 'chevron-back' : 'chevron-forward'}
            size={15}
            color={theme.colors.accent}
          />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
  actionButton: {
    alignItems: 'center',
    gap: 2,
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
});
