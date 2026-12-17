import React, { useCallback, useEffect, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack, useRouter } from 'expo-router';
import * as Notifications from 'expo-notifications';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AnimatedSplash } from '../src/components/AnimatedSplash';
import { AppText } from '../src/components/AppText';
import { MiniAudioBar } from '../src/features/audio/MiniAudioBar';
import {
  configureNotificationRuntime,
  getRouteForNotificationCategory,
  syncScheduledNotifications,
} from '../src/services/notificationScheduler';
import { useAppStore } from '../src/store/useAppStore';
import { useAudioStore } from '../src/store/useAudioStore';
import { useAuthStore } from '../src/store/useAuthStore';
import { useAzkarTasbeehStore } from '../src/store/useAzkarTasbeehStore';
import { useQuranStore } from '../src/store/useQuranStore';
import { useWorshipStore } from '../src/store/useWorshipStore';
import { ThemeProvider, useTheme } from '../src/theme/ThemeProvider';
import { useAppFonts } from '../src/theme/useAppFonts';

void SplashScreen.preventAutoHideAsync();
configureNotificationRuntime();

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 60_000,
    },
  },
});

function RootNavigator(): React.JSX.Element {
  const router = useRouter();
  const { theme, mode, isRtl } = useTheme();
  const { fontsLoaded } = useAppFonts();
  const initialized = useAppStore((s) => s.initialized);
  const initError = useAppStore((s) => s.initError);
  const bootstrap = useAppStore((s) => s.bootstrap);
  const hydrateQuran = useQuranStore((s) => s.hydrate);
  const hydrateAzkarTasbeeh = useAzkarTasbeehStore((s) => s.hydrate);
  const hydrateAudio = useAudioStore((s) => s.hydrate);
  const hydrateAuth = useAuthStore((s) => s.hydrate);
  const hydrateWorship = useWorshipStore((s) => s.hydrate);
  const refreshHomeSummary = useAppStore((s) => s.refreshHomeSummary);
  const [splashDone, setSplashDone] = useState(false);

  useEffect(() => {
    void bootstrap()
      .then(() =>
        Promise.all([
          hydrateQuran(),
          hydrateAzkarTasbeeh(),
          hydrateAudio(),
          hydrateAuth(),
          hydrateWorship(),
        ]),
      )
      .then(() => refreshHomeSummary())
      .then(() => {
        const appState = useAppStore.getState();
        if (appState.notificationPreferences) {
          void syncScheduledNotifications({
            preferences: appState.notificationPreferences,
            prayerPreferences: appState.prayerPreferences,
            language: appState.language,
          });
        }
      });
  }, [
    bootstrap,
    hydrateQuran,
    hydrateAzkarTasbeeh,
    hydrateAudio,
    hydrateAuth,
    hydrateWorship,
    refreshHomeSummary,
  ]);

  // Refresh upcoming 7-day prayer alerts whenever the user returns to the app
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        const appState = useAppStore.getState();
        if (appState.initialized && appState.notificationPreferences) {
          void syncScheduledNotifications({
            preferences: appState.notificationPreferences,
            prayerPreferences: appState.prayerPreferences,
            language: appState.language,
          });
        }
      }
    });
    return () => sub.remove();
  }, []);

  // Native notification tap routing (foreground, background, and cold start)
  useEffect(() => {
    const handleResponse = (response: Notifications.NotificationResponse | null): void => {
      if (!response) return;
      const data = response.notification.request.content.data as
        | { route?: string; category?: string }
        | undefined;
      const target =
        typeof data?.route === 'string' && data.route.startsWith('/')
          ? data.route
          : getRouteForNotificationCategory(data?.category);
      if (target) {
        router.push(target as never);
      }
    };

    void Notifications.getLastNotificationResponseAsync().then(handleResponse);
    const sub = Notifications.addNotificationResponseReceivedListener(handleResponse);
    return () => sub.remove();
  }, [router]);

  const appReady = fontsLoaded && (initialized || Boolean(initError));

  useEffect(() => {
    if (appReady) {
      void SplashScreen.hideAsync();
    }
  }, [appReady]);

  const handleSplashFinished = useCallback(() => {
    setSplashDone(true);
  }, []);

  return (
    <View style={[styles.root, { backgroundColor: theme.colors.background }]}>
      <StatusBar style={mode === 'dark' ? 'light' : 'dark'} />

      {initError ? (
        <View style={[styles.center, { backgroundColor: theme.colors.background }]}>
          <AppText variant="h3" weight="bold" tone="error" align="center">
            {isRtl ? 'تعذّر تهيئة قاعدة البيانات المحلية' : 'Local Database Initialization Failed'}
          </AppText>
          <AppText variant="body" tone="secondary" align="center">
            {initError}
          </AppText>
        </View>
      ) : appReady ? (
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: theme.colors.background },
            animation: 'fade',
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="onboarding/index" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="(auth)/login" />
          <Stack.Screen name="(auth)/register" />
          <Stack.Screen name="quran/reader" />
          <Stack.Screen name="quran/translation" />
          <Stack.Screen name="quran/tafsir" />
          <Stack.Screen name="quran/search" />
          <Stack.Screen name="quran/bookmarks" />
          <Stack.Screen name="azkar/[categoryId]" />
          <Stack.Screen name="azkar/favorites" />
          <Stack.Screen name="audio/player" />
          <Stack.Screen name="audio/reciters" />
          <Stack.Screen name="audio/downloads" />
          <Stack.Screen name="prayer/times" />
          <Stack.Screen name="prayer/settings" />
          <Stack.Screen name="prayer/qibla" />
          <Stack.Screen name="khatmah/overview" />
          <Stack.Screen name="khatmah/create" />
          <Stack.Screen name="khatmah/progress" />
          <Stack.Screen name="settings/index" />
          <Stack.Screen name="settings/appearance" />
          <Stack.Screen name="settings/language" />
          <Stack.Screen name="settings/notifications" />
          <Stack.Screen name="settings/privacy" />
          <Stack.Screen name="settings/about" />
        </Stack>
      ) : null}

      {appReady ? <MiniAudioBar /> : null}

      {!splashDone ? (
        <AnimatedSplash ready={appReady} onFinished={handleSplashFinished} />
      ) : null}
    </View>
  );
}

export default function RootLayout(): React.JSX.Element {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <RootNavigator />
        </ThemeProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 12,
  },
});
