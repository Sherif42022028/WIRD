import React, { useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  AppButton,
  AppCard,
  AppHeader,
  AppText,
  EmptyState,
  ScreenContainer,
} from '../../src/components';
import { useI18n } from '../../src/i18n/useI18n';
import { useQuranStore } from '../../src/store/useQuranStore';
import { useTheme } from '../../src/theme/ThemeProvider';

export default function QuranBookmarksScreen(): React.JSX.Element {
  const router = useRouter();
  const { theme, rowDirection } = useTheme();
  const { t, interpolate } = useI18n();

  const bookmarks = useQuranStore((s) => s.bookmarks);
  const readingHistory = useQuranStore((s) => s.readingHistory);
  const removeBookmark = useQuranStore((s) => s.removeBookmark);

  const [activeTab, setActiveTab] = useState<'bookmarks' | 'history'>('bookmarks');

  return (
    <ScreenContainer scrollable={false}>
      <AppHeader title={t.quran.bookmarksTitle} showBack />

      <View
        style={[
          styles.segmented,
          {
            flexDirection: rowDirection,
            backgroundColor: theme.colors.surface,
            borderColor: theme.colors.border,
            borderRadius: theme.radii.md,
          },
        ]}
      >
        {(['bookmarks', 'history'] as const).map((tabKey) => {
          const active = activeTab === tabKey;
          return (
            <Pressable
              key={tabKey}
              onPress={() => setActiveTab(tabKey)}
              style={[
                styles.segmentItem,
                {
                  backgroundColor: active ? theme.colors.accentSubtle : 'transparent',
                  borderColor: active ? theme.colors.goldBorder : 'transparent',
                  borderRadius: theme.radii.sm,
                },
              ]}
            >
              <AppText
                variant="label"
                weight={active ? 'bold' : 'medium'}
                tone={active ? 'accent' : 'secondary'}
                align="center"
              >
                {tabKey === 'bookmarks'
                  ? `${t.quran.bookmarksTab} (${bookmarks.length})`
                  : `${t.quran.historyTab} (${readingHistory.length})`}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {activeTab === 'bookmarks' ? (
        bookmarks.length === 0 ? (
          <AppCard variant="elevated">
            <EmptyState
              icon="bookmark-outline"
              title={t.quran.bookmarksEmptyTitle}
              description={t.quran.bookmarksEmptyBody}
            />
          </AppCard>
        ) : (
          <FlatList
            data={bookmarks}
            keyExtractor={(item) => item.id}
            ItemSeparatorComponent={() => <View style={styles.separator} />}
            contentContainerStyle={styles.listContent}
            renderItem={({ item }) => {
              const ayahNumFromKey = item.verseKey?.split(':')[1];
              return (
                <AppCard
                  variant="elevated"
                  accentBorder
                  onPress={() =>
                    router.push({
                      pathname: '/quran/reader',
                      params: {
                        surahId: String(item.surahId),
                        ...(ayahNumFromKey ? { ayahNumber: ayahNumFromKey } : {}),
                      },
                    })
                  }
                  padding={14}
                >
                  <View style={[styles.row, { flexDirection: rowDirection }]}>
                    <View style={styles.flex1}>
                      <AppText variant="h4" weight="bold" tone="accent">
                        {`${item.surahNameAr ?? `Surah ${item.surahId}`} (${
                          item.verseKey ?? `${item.surahId}:${item.ayahId}`
                        })`}
                      </AppText>
                      <AppText variant="caption" tone="muted">
                        {interpolate(t.quran.pageLabel, { page: item.pageNumber })}
                      </AppText>
                      {item.note ? (
                        <AppText variant="body" tone="secondary">
                          {item.note}
                        </AppText>
                      ) : null}
                    </View>
                    <AppButton
                      label={t.quran.deleteBookmark}
                      onPress={() => void removeBookmark(item.id)}
                      variant="ghost"
                      size="sm"
                    />
                  </View>
                </AppCard>
              );
            }}
          />
        )
      ) : readingHistory.length === 0 ? (
        <AppCard variant="elevated">
          <EmptyState
            icon="time-outline"
            title={t.quran.historyEmptyTitle}
            description={t.quran.historyEmptyBody}
          />
        </AppCard>
      ) : (
        <FlatList
          data={readingHistory}
          keyExtractor={(item) => item.id}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <AppCard variant="elevated" padding={14}>
              <AppText variant="h4" weight="semibold">
                {interpolate(t.quran.historySessionLabel, {
                  start: item.startAyah,
                  end: item.endAyah,
                })}
              </AppText>
              <AppText variant="caption" tone="muted">
                {`${interpolate(t.quran.historyDurationSeconds, {
                  seconds: item.duration,
                })}  •  ${item.createdAt.slice(0, 16).replace('T', ' ')}`}
              </AppText>
            </AppCard>
          )}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  segmented: {
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  segmentItem: {
    flex: 1,
    minHeight: 40,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  separator: {
    height: 10,
  },
  listContent: {
    paddingBottom: 32,
  },
  row: {
    alignItems: 'center',
    gap: 10,
  },
  flex1: {
    flex: 1,
    gap: 3,
  },
});
