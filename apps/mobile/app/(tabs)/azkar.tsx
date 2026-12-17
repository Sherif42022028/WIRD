import React, { useEffect } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  AppCard,
  AppHeader,
  AppText,
  IconButton,
  LoadingState,
  ScreenContainer,
} from '../../src/components';
import { useI18n } from '../../src/i18n/useI18n';
import { useAzkarTasbeehStore } from '../../src/store/useAzkarTasbeehStore';
import { useTheme } from '../../src/theme/ThemeProvider';

export default function AzkarLibraryScreen(): React.JSX.Element {
  const router = useRouter();
  const { theme, isRtl, rowDirection } = useTheme();
  const { t, interpolate } = useI18n();

  const hydrated = useAzkarTasbeehStore((s) => s.hydrated);
  const categories = useAzkarTasbeehStore((s) => s.categories);
  const favorites = useAzkarTasbeehStore((s) => s.favorites);
  const hydrate = useAzkarTasbeehStore((s) => s.hydrate);

  useEffect(() => {
    if (!hydrated) {
      void hydrate();
    }
  }, [hydrated, hydrate]);

  const totalAll = categories.reduce((sum, c) => sum + c.totalCount, 0);
  const doneAll = categories.reduce((sum, c) => sum + c.completedCount, 0);

  return (
    <ScreenContainer scrollable={false}>
      <AppHeader
        title={t.azkar.libraryTitle}
        subtitle={t.azkar.librarySubtitle}
        rightSlot={
          <IconButton
            icon={favorites.length > 0 ? 'heart' : 'heart-outline'}
            accessibilityLabel={t.azkar.favoritesButton}
            onPress={() => router.push('/azkar/favorites')}
            variant="accent"
            badge={favorites.length > 0}
          />
        }
      />

      {/* Verified Source & Daily Progress Hero Strip */}
      <AppCard variant="hero" accentBorder padding={14}>
        <View style={[styles.heroRow, { flexDirection: rowDirection }]}>
          <View style={styles.flex1}>
            <AppText variant="label" weight="bold" tone="heroAccent">
              {interpolate(t.azkar.progressFormat, { done: doneAll, total: totalAll })}
            </AppText>
            <AppText variant="caption" tone="heroSecondary">
              {t.azkar.sourceBanner}
            </AppText>
          </View>
          <View style={styles.offlineChip}>
            <AppText variant="caption" weight="semibold" tone="heroAccent">
              {t.common.offlineReady}
            </AppText>
          </View>
        </View>
      </AppCard>

      {!hydrated ? (
        <LoadingState message={t.common.loading} />
      ) : (
        <FlatList
          data={categories}
          keyExtractor={(item) => String(item.id)}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => {
            const pct =
              item.totalCount > 0
                ? Math.min(100, Math.round((item.completedCount / item.totalCount) * 100))
                : 0;
            const iconName = (item.icon || 'sparkles-outline') as keyof typeof Ionicons.glyphMap;

            return (
              <AppCard
                variant="elevated"
                accentBorder={pct === 100 && item.totalCount > 0}
                onPress={() =>
                  router.push({
                    pathname: '/azkar/[categoryId]',
                    params: { categoryId: item.slug },
                  })
                }
                padding={14}
              >
                <View style={[styles.catRow, { flexDirection: rowDirection }]}>
                  <View
                    style={[
                      styles.iconCircle,
                      {
                        backgroundColor: theme.colors.accentSubtle,
                        borderColor: theme.colors.goldBorder,
                      },
                    ]}
                  >
                    <Ionicons name={iconName} size={20} color={theme.colors.accent} />
                  </View>

                  <View style={styles.catMeta}>
                    <AppText variant="h4" weight="bold" tone="primary">
                      {isRtl ? item.titleAr : item.titleEn}
                    </AppText>
                    <AppText variant="caption" tone="secondary">
                      {interpolate(t.azkar.progressFormat, {
                        done: item.completedCount,
                        total: item.totalCount,
                      })}
                    </AppText>

                    <View
                      style={[
                        styles.progressTrack,
                        { backgroundColor: theme.colors.backgroundElevated },
                      ]}
                    >
                      <View
                        style={[
                          styles.progressFill,
                          {
                            width: `${pct}%`,
                            backgroundColor:
                              pct === 100 ? theme.colors.statusSuccess : theme.colors.accent,
                          },
                        ]}
                      />
                    </View>
                  </View>

                  <Ionicons
                    name={isRtl ? 'chevron-back' : 'chevron-forward'}
                    size={18}
                    color={theme.colors.textMuted}
                  />
                </View>
              </AppCard>
            );
          }}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  heroRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  offlineChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(199, 164, 91, 0.35)',
    backgroundColor: 'rgba(11, 33, 27, 0.45)',
  },
  separator: {
    height: 10,
  },
  listContent: {
    paddingBottom: 32,
  },
  catRow: {
    alignItems: 'center',
    gap: 12,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catMeta: {
    flex: 1,
    gap: 4,
  },
  progressTrack: {
    height: 5,
    borderRadius: 3,
    overflow: 'hidden',
    marginTop: 2,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  flex1: {
    flex: 1,
    gap: 2,
  },
});
