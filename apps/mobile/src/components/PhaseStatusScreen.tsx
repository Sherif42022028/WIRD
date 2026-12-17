import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { AppButton } from './AppButton';
import { AppCard } from './AppCard';
import { AppHeader } from './AppHeader';
import { AppText } from './AppText';
import { ScreenContainer } from './ScreenContainer';

export interface PhaseStatusScreenProps {
  titleAr: string;
  titleEn: string;
  phaseLabelAr: string;
  phaseLabelEn: string;
  summaryAr: string;
  summaryEn: string;
  icon?: keyof typeof Ionicons.glyphMap;
  showBack?: boolean;
  actionLabelAr?: string;
  actionLabelEn?: string;
  onActionPress?: () => void;
}

export function PhaseStatusScreen({
  titleAr,
  titleEn,
  phaseLabelAr,
  phaseLabelEn,
  summaryAr,
  summaryEn,
  icon = 'sparkles-outline',
  showBack = false,
  actionLabelAr,
  actionLabelEn,
  onActionPress,
}: PhaseStatusScreenProps): React.JSX.Element {
  const { theme, isRtl } = useTheme();

  return (
    <ScreenContainer>
      <AppHeader
        title={isRtl ? titleAr : titleEn}
        subtitle={isRtl ? phaseLabelAr : phaseLabelEn}
        showBack={showBack}
      />

      <AppCard variant="elevated" accentBorder>
        <View style={styles.content}>
          <View
            style={[
              styles.iconBadge,
              {
                backgroundColor: theme.colors.accentSubtle,
                borderColor: theme.colors.goldBorder,
              },
            ]}
          >
            <Ionicons name={icon} size={28} color={theme.colors.accent} />
          </View>
          <View style={styles.pill}>
            <AppText variant="overline" weight="semibold" tone="accent" align="center">
              {isRtl ? phaseLabelAr : phaseLabelEn}
            </AppText>
          </View>
          <AppText variant="body" tone="secondary" align="center">
            {isRtl ? summaryAr : summaryEn}
          </AppText>
          {onActionPress && (actionLabelAr || actionLabelEn) ? (
            <AppButton
              label={isRtl ? (actionLabelAr ?? '') : (actionLabelEn ?? '')}
              onPress={onActionPress}
              variant="outline"
              size="sm"
            />
          ) : null}
        </View>
      </AppCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 8,
    gap: 12,
  },
  iconBadge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
});
