import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { usePathname, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText } from '../../components';
import { getReciterById } from '../../data/recitersDataset';
import { getTanzilSurahById } from '../../data/tanzilDataset';
import { useI18n } from '../../i18n/useI18n';
import { useAudioStore } from '../../store/useAudioStore';
import { useTheme } from '../../theme/ThemeProvider';

export function MiniAudioBar(): React.JSX.Element | null {
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { theme, isRtl, rowDirection } = useTheme();
  const { t } = useI18n();

  const isPlaying = useAudioStore((s) => s.isPlaying);
  const isLoaded = useAudioStore((s) => s.isLoaded);
  const activeSurahId = useAudioStore((s) => s.activeSurahId);
  const activeAyahNumber = useAudioStore((s) => s.activeAyahNumber);
  const activeReciterId = useAudioStore((s) => s.activeReciterId);
  const togglePlayPause = useAudioStore((s) => s.togglePlayPause);
  const stop = useAudioStore((s) => s.stop);

  // Only show floating bar when audio is active and user is outside the Audio Player screen
  if ((!isPlaying && !isLoaded) || pathname.startsWith('/audio/player')) {
    return null;
  }

  const surah = getTanzilSurahById(activeSurahId);
  const reciter = getReciterById(activeReciterId);
  const title = surah
    ? isRtl
      ? `${t.quran.surahPrefix} ${surah.nameAr}${activeAyahNumber ? ` (${activeAyahNumber})` : ''}`
      : `${surah.nameSimple}${activeAyahNumber ? ` (${activeAyahNumber})` : ''}`
    : `${t.quran.surahPrefix} ${activeSurahId}`;

  const isOnTabs =
    pathname === '/' ||
    pathname.startsWith('/home') ||
    pathname.startsWith('/quran') ||
    pathname.startsWith('/azkar') ||
    pathname.startsWith('/tasbeeh') ||
    pathname.startsWith('/more');

  const bottomOffset = (isOnTabs && !pathname.startsWith('/quran/') && !pathname.startsWith('/azkar/') ? 76 : 12) + insets.bottom;

  return (
    <Pressable
      onPress={() => router.push('/audio/player')}
      style={[
        styles.bar,
        {
          bottom: bottomOffset,
          flexDirection: rowDirection,
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.goldBorder,
          borderRadius: theme.radii.lg,
        },
      ]}
    >
      <View
        style={[
          styles.iconCircle,
          {
            backgroundColor: theme.colors.accentSubtle,
            borderColor: theme.colors.goldBorder,
          },
        ]}
      >
        <Ionicons name="headset" size={18} color={theme.colors.accent} />
      </View>

      <View style={styles.textBlock}>
        <AppText variant="label" weight="bold" numberOfLines={1}>
          {title}
        </AppText>
        <AppText variant="caption" tone="secondary" numberOfLines={1}>
          {isRtl ? reciter.nameAr : reciter.nameEn}
        </AppText>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
        onPress={(e) => {
          e.stopPropagation();
          void togglePlayPause();
        }}
        style={[styles.controlBtn, { backgroundColor: theme.colors.accent }]}
      >
        <Ionicons
          name={isPlaying ? 'pause' : 'play'}
          size={18}
          color={theme.colors.accentOnPrimary}
        />
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Stop"
        onPress={(e) => {
          e.stopPropagation();
          stop();
        }}
        style={styles.closeBtn}
      >
        <Ionicons name="close" size={18} color={theme.colors.textMuted} />
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: 14,
    right: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    alignItems: 'center',
    gap: 10,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBlock: {
    flex: 1,
    gap: 1,
  },
  controlBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtn: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
