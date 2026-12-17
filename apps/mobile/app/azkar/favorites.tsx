import React from 'react';
import { FlatList, Share, StyleSheet, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useRouter } from 'expo-router';
import {
  AppButton,
  AppCard,
  AppHeader,
  AppText,
  EmptyState,
  IconButton,
  ScreenContainer,
} from '../../src/components';
import { useI18n } from '../../src/i18n/useI18n';
import { useAzkarTasbeehStore } from '../../src/store/useAzkarTasbeehStore';
import { useTheme } from '../../src/theme/ThemeProvider';

export default function AzkarFavoritesScreen(): React.JSX.Element {
  const router = useRouter();
  const { rowDirection } = useTheme();
  const { t } = useI18n();

  const favorites = useAzkarTasbeehStore((s) => s.favorites);
  const toggleFavorite = useAzkarTasbeehStore((s) => s.toggleFavorite);

  return (
    <ScreenContainer scrollable={false}>
      <AppHeader title={t.azkar.favoritesTitle} showBack />

      {favorites.length === 0 ? (
        <AppCard variant="elevated">
          <EmptyState
            icon="heart-outline"
            title={t.azkar.favoritesEmptyTitle}
            description={t.azkar.favoritesEmptyBody}
          />
        </AppCard>
      ) : (
        <FlatList
          data={favorites}
          keyExtractor={(item) => String(item.id)}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => (
            <AppCard variant="elevated" accentBorder padding={16}>
              <AppText variant="quran" quranFontSize={21} align="right">
                {item.textAr}
              </AppText>
              <AppText variant="caption" tone="muted">
                {`${item.reference} • ${item.sourceBook}`}
              </AppText>
              <View style={[styles.actionsRow, { flexDirection: rowDirection }]}>
                <View style={[styles.iconGroup, { flexDirection: rowDirection }]}>
                  <IconButton
                    icon="heart"
                    accessibilityLabel="Remove favorite"
                    onPress={() => void toggleFavorite(item.id)}
                    variant="accent"
                  />
                  <IconButton
                    icon="copy-outline"
                    accessibilityLabel="Copy dhikr"
                    onPress={() =>
                      void Clipboard.setStringAsync(`${item.textAr}\n— ${item.reference}`)
                    }
                    variant="subtle"
                  />
                  <IconButton
                    icon="share-social-outline"
                    accessibilityLabel="Share dhikr"
                    onPress={() =>
                      void Share.share({ message: `${item.textAr}\n— ${item.reference}` })
                    }
                    variant="subtle"
                  />
                </View>

                <AppButton
                  label={t.azkar.openCategory}
                  onPress={() =>
                    router.push({
                      pathname: '/azkar/[categoryId]',
                      params: { categoryId: item.categorySlug },
                    })
                  }
                  variant="outline"
                  size="sm"
                />
              </View>
            </AppCard>
          )}
        />
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  separator: {
    height: 12,
  },
  listContent: {
    paddingBottom: 32,
  },
  actionsRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 6,
  },
  iconGroup: {
    gap: 8,
  },
});
