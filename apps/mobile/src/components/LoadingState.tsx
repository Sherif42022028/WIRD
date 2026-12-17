import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { AppText } from './AppText';

export interface LoadingStateProps {
  message?: string;
  fullScreen?: boolean;
}

export function LoadingState({
  message,
  fullScreen = false,
}: LoadingStateProps): React.JSX.Element {
  const { theme } = useTheme();

  return (
    <View
      style={[
        styles.container,
        fullScreen ? [styles.fullScreen, { backgroundColor: theme.colors.background }] : null,
      ]}
    >
      <ActivityIndicator size={fullScreen ? 'large' : 'small'} color={theme.colors.accent} />
      {message ? (
        <AppText variant="label" tone="secondary" align="center">
          {message}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
    gap: 12,
  },
  fullScreen: {
    flex: 1,
    paddingHorizontal: 24,
  },
});
