import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useTheme } from '../theme/ThemeProvider';
import { useI18n } from '../i18n/useI18n';
import { AppText } from './AppText';
import { IconButton } from './IconButton';

export interface AppHeaderProps {
  title: string;
  subtitle?: string;
  showBack?: boolean;
  onBackPress?: () => void;
  rightSlot?: React.ReactNode;
}

export function AppHeader({
  title,
  subtitle,
  showBack = false,
  onBackPress,
  rightSlot,
}: AppHeaderProps): React.JSX.Element {
  const router = useRouter();
  const { isRtl, rowDirection } = useTheme();
  const { t } = useI18n();

  const handleBack = (): void => {
    if (onBackPress) {
      onBackPress();
    } else if (router.canGoBack()) {
      router.back();
    }
  };

  return (
    <View style={[styles.header, { flexDirection: rowDirection }]}>
      {showBack ? (
        <IconButton
          icon={isRtl ? 'arrow-forward' : 'arrow-back'}
          onPress={handleBack}
          accessibilityLabel={t.common.back}
          variant="surface"
        />
      ) : null}
      <View style={styles.titleContainer}>
        <AppText variant="h2" weight="bold" tone="primary" numberOfLines={1}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" tone="secondary" numberOfLines={2}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {rightSlot ? <View style={styles.rightSlot}>{rightSlot}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    gap: 12,
    marginBottom: 4,
  },
  titleContainer: {
    flex: 1,
    gap: 2,
  },
  rightSlot: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
