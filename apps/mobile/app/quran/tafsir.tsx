import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import type { AyahTafsirDTO, TafsirEditionDTO } from '@wird/shared-types';
import {
  AppButton,
  AppCard,
  AppDivider,
  AppHeader,
  AppText,
  EmptyState,
  LoadingState,
  ScreenContainer,
} from '../../src/components';
import { getTanzilSurahAyahs, getTanzilSurahById } from '../../src/data/tanzilDataset';
import { QuranText } from '../../src/features/quran/QuranText';
import { useI18n } from '../../src/i18n/useI18n';
import {
  loadAyahTafsirOfflineFirst,
  loadTafsirsOfflineFirst,
} from '../../src/services/quranService';
import { useQuranStore } from '../../src/store/useQuranStore';
import { useTheme } from '../../src/theme/ThemeProvider';

function parseVerseKey(raw?: string): { surahId: number; ayahNumber: number } {
  if (!raw || !raw.includes(':')) return { surahId: 1, ayahNumber: 1 };
  const [s, a] = raw.split(':');
  const surahId = Math.max(1, Math.min(114, Number(s) || 1));
  const maxAyah = getTanzilSurahById(surahId)?.ayahCount ?? 7;
  const ayahNumber = Math.max(1, Math.min(maxAyah, Number(a) || 1));
  return { surahId, ayahNumber };
}

export default function QuranTafsirScreen(): React.JSX.Element {
  const params = useLocalSearchParams<{ verseKey?: string }>();
  const initial = useMemo(() => parseVerseKey(params.verseKey), [params.verseKey]);

  const [surahId, setSurahId] = useState(initial.surahId);
  const [ayahNumber, setAyahNumber] = useState(initial.ayahNumber);

  useEffect(() => {
    setSurahId(initial.surahId);
    setAyahNumber(initial.ayahNumber);
  }, [initial.surahId, initial.ayahNumber]);

  const verseKey = `${surahId}:${ayahNumber}`;
  const surahMeta = useMemo(() => getTanzilSurahById(surahId), [surahId]);
  const ayahRecord = useMemo(
    () => getTanzilSurahAyahs(surahId).find((a) => a.ayahNumber === ayahNumber) ?? null,
    [surahId, ayahNumber],
  );

  const { theme, isRtl, rowDirection } = useTheme();
  const { t } = useI18n();

  const selectedTafsirId = useQuranStore((s) => s.readingState.selectedTafsirId);
  const selectTafsir = useQuranStore((s) => s.selectTafsir);

  const [editions, setEditions] = useState<TafsirEditionDTO[]>([]);
  const [tafsir, setTafsir] = useState<AyahTafsirDTO | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    void (async () => {
      setLoading(true);
      try {
        const res = await loadTafsirsOfflineFirst();
        setEditions(res.data);
        const activeId = selectedTafsirId ?? res.data[0]?.id ?? null;
        if (activeId) {
          if (!selectedTafsirId) {
            await selectTafsir(activeId);
          }
          const contentRes = await loadAyahTafsirOfflineFirst(activeId, verseKey);
          setTafsir(contentRes.data);
        }
      } finally {
        setLoading(false);
      }
    })();
  }, [verseKey, selectedTafsirId, selectTafsir]);

  const handleSelectEdition = async (id: number): Promise<void> => {
    setLoading(true);
    try {
      await selectTafsir(id);
      const res = await loadAyahTafsirOfflineFirst(id, verseKey);
      setTafsir(res.data);
    } finally {
      setLoading(false);
    }
  };

  const maxAyah = surahMeta?.ayahCount ?? 7;

  return (
    <ScreenContainer>
      <AppHeader
        title={`${t.quran.tafsirTitle} (${verseKey})`}
        subtitle={
          surahMeta
            ? `${isRtl ? `${t.quran.surahPrefix} ${surahMeta.nameAr}` : surahMeta.nameSimple} • ${t.quran.tafsirSubtitle}`
            : t.quran.tafsirSubtitle
        }
        showBack
      />

      {/* Verbatim Quranic Ayah Card */}
      {ayahRecord ? (
        <AppCard variant="subtle" accentBorder padding={16}>
          <QuranText text={ayahRecord.textUthmani} fontSizeOverride={24} />
        </AppCard>
      ) : null}

      {/* Tafsir Source Edition Selector */}
      {editions.length > 0 ? (
        <View style={styles.editionsSection}>
          <AppText variant="label" weight="semibold" tone="secondary">
            {t.quran.tafsirSelectEdition}
          </AppText>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            {editions.slice(0, 12).map((ed) => {
              const active = selectedTafsirId === ed.id;
              return (
                <Pressable
                  key={ed.id}
                  onPress={() => void handleSelectEdition(ed.id)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active
                        ? theme.colors.accentSubtle
                        : theme.colors.surface,
                      borderColor: active ? theme.colors.accent : theme.colors.border,
                    },
                  ]}
                >
                  <AppText
                    variant="caption"
                    weight={active ? 'bold' : 'medium'}
                    tone={active ? 'accent' : 'secondary'}
                  >
                    {ed.name}
                  </AppText>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      ) : null}

      {loading ? (
        <LoadingState message={t.common.loading} />
      ) : tafsir ? (
        <AppCard variant="elevated" accentBorder>
          <AppText variant="h4" weight="bold" tone="accent">
            {tafsir.tafsirName}
          </AppText>
          {tafsir.authorName ? (
            <AppText variant="caption" tone="secondary">
              {tafsir.authorName}
            </AppText>
          ) : null}
          <AppDivider />
          <AppText variant="bodyLarge" tone="primary">
            {tafsir.text}
          </AppText>
          <AppDivider />
          <AppText variant="caption" tone="muted">
            {tafsir.attribution}
          </AppText>
        </AppCard>
      ) : (
        <AppCard variant="elevated">
          <EmptyState
            icon="book-outline"
            title={t.quran.tafsirTitle}
            description={t.quran.tafsirUnavailable}
          />
        </AppCard>
      )}

      {/* Ayah-to-Ayah Navigation inside Tafsir */}
      <View style={[styles.navRow, { flexDirection: rowDirection }]}>
        <AppButton
          label={t.azkar.previous}
          onPress={() => setAyahNumber((prev) => Math.max(1, prev - 1))}
          variant="outline"
          size="sm"
          disabled={ayahNumber <= 1}
          style={styles.flex1}
        />
        <AppButton
          label={t.azkar.next}
          onPress={() => setAyahNumber((prev) => Math.min(maxAyah, prev + 1))}
          variant="primary"
          size="sm"
          disabled={ayahNumber >= maxAyah}
          style={styles.flex1}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  editionsSection: {
    gap: 8,
  },
  chipsRow: {
    gap: 8,
  },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  navRow: {
    gap: 12,
    paddingTop: 6,
  },
  flex1: {
    flex: 1,
  },
});
