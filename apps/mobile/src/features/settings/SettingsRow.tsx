import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '../../components';
import { useTheme } from '../../theme/ThemeProvider';

export interface SettingsRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  valueLabel?: string;
  onPress?: () => void;
  rightSlot?: React.ReactNode;
  showDivider?: boolean;
}

export function SettingsRow({
  icon,
  title,
  subtitle,
  valueLabel,
  onPress,
  rightSlot,
  showDivider = true,
}: SettingsRowProps): React.JSX.Element {
  const { theme, isRtl, rowDirection } = useTheme();

  const content = (
    <View
      style={[
        styles.row,
        {
          flexDirection: rowDirection,
          borderBottomColor: theme.colors.borderSubtle,
          borderBottomWidth: showDivider ? StyleSheet.hairlineWidth : 0,
        },
      ]}
    >
      <View
        style={[
          styles.iconBox,
          {
            backgroundColor: theme.colors.accentSubtle,
            borderColor: theme.colors.goldBorder,
          },
        ]}
      >
        <Ionicons name={icon} size={18} color={theme.colors.accent} />
      </View>

      <View style={styles.textBlock}>
        <AppText variant="body" weight="semibold" tone="primary">
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" tone="secondary" numberOfLines={2}>
            {subtitle}
          </AppText>
        ) : null}
      </View>

      {rightSlot ? (
        rightSlot
      ) : (
        <View style={[styles.trailing, { flexDirection: rowDirection }]}>
          {valueLabel ? (
            <AppText variant="caption" weight="semibold" tone="accent">
              {valueLabel}
            </AppText>
          ) : null}
          {onPress ? (
            <Ionicons
              name={isRtl ? 'chevron-back' : 'chevron-forward'}
              size={17}
              color={theme.colors.textMuted}
            />
          ) : null}
        </View>
      )}
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={title}
        onPress={onPress}
        style={({ pressed }) => ({ opacity: pressed ? 0.72 : 1 })}
      >
        {content}
      </Pressable>
    );
  }

  return content;
}

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 13,
    minHeight: 56,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBlock: {
    flex: 1,
    gap: 2,
  },
  trailing: {
    alignItems: 'center',
    gap: 6,
  },
});
