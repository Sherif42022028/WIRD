import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  AppButton,
  AppCard,
  AppHeader,
  AppInput,
  AppText,
  EmptyState,
  ScreenContainer,
  SectionHeader,
} from '../../src/components';
import { useI18n } from '../../src/i18n/useI18n';
import { useWorshipStore } from '../../src/store/useWorshipStore';
import { useTheme } from '../../src/theme/ThemeProvider';

const JUZ_NUMBERS = Array.from({ length: 30 }, (_, i) => i + 1);

export default function KhatmahProgressScreen(): React.JSX.Element {
  const router = useRouter();
  const { theme, rowDirection } = useTheme();
  const { t, interpolate } = useI18n();

  const activeKhatmah = useWorshipStore((s) => s.activeKhatmah);
  const updateCompletedPages = useWorshipStore((s) => s.updateCompletedPages);

  const [pageDraft, setPageDraft] = useState(
    activeKhatmah ? String(activeKhatmah.completedPages) : '0',
  );

  if (!activeKhatmah) {
    return (
      <ScreenContainer>
        <AppHeader
          title={t.khatmah.progressTitle}
          subtitle={t.khatmah.progressSubtitle}
          showBack
        />
        <AppCard variant="elevated">
          <EmptyState
            icon="calendar-outline"
            title={t.khatmah.emptyTitle}
            description={t.khatmah.emptyBody}
            actionLabel={t.khatmah.createCta}
            onActionPress={() => router.replace('/khatmah/create')}
          />
        </AppCard>
      </ScreenContainer>
    );
  }

  const handleSaveManualPage = async (): Promise<void> => {
    const num = Number(pageDraft);
    if (!Number.isFinite(num)) return;
    const clamped = Math.max(0, Math.min(604, Math.floor(num)));
    await updateCompletedPages(activeKhatmah.id, clamped);
    setPageDraft(String(clamped));
  };

  const handleSelectJuz = async (juzNum: number): Promise<void> => {
    const pagesForJuz = juzNum === 30 ? 604 : Math.round((juzNum / 30) * 604);
    await updateCompletedPages(activeKhatmah.id, pagesForJuz);
    setPageDraft(String(pagesForJuz));
  };

  return (
    <ScreenContainer>
      <AppHeader
        title={t.khatmah.progressTitle}
        subtitle={interpolate(t.khatmah.completedPagesLabel, {
          done: activeKhatmah.completedPages,
        })}
        showBack
      />

      {/* Exact Page Updater */}
      <AppCard variant="elevated" padding={14}>
        <View style={[styles.manualRow, { flexDirection: rowDirection }]}>
          <AppInput
            label={t.quran.jumpPageLabel}
            value={pageDraft}
            onChangeText={setPageDraft}
            keyboardType="number-pad"
            containerStyle={styles.flex1}
          />
          <AppButton
            label={t.common.save}
            onPress={() => void handleSaveManualPage()}
            variant="primary"
            size="sm"
          />
        </View>
      </AppCard>

      {/* 30-Juz Visual Checklist Grid */}
      <View style={styles.section}>
        <SectionHeader title={t.khatmah.juzGridTitle} />
        <View style={styles.juzGrid}>
          {JUZ_NUMBERS.map((juz) => {
            const done = juz <= activeKhatmah.completedJuz;
            return (
              <Pressable
                key={juz}
                onPress={() => void handleSelectJuz(juz)}
                style={[
                  styles.juzTile,
                  {
                    backgroundColor: done
                      ? theme.colors.accent
                      : theme.colors.surface,
                    borderColor: done
                      ? theme.colors.accent
                      : theme.colors.border,
                    borderRadius: theme.radii.md,
                  },
                ]}
              >
                <AppText
                  variant="label"
                  weight="bold"
                  tone={done ? 'onAccent' : 'primary'}
                  align="center"
                >
                  {String(juz)}
                </AppText>
              </Pressable>
            );
          })}
        </View>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  manualRow: {
    alignItems: 'flex-end',
    gap: 10,
  },
  section: {
    gap: 10,
  },
  juzGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  juzTile: {
    width: '18%',
    minHeight: 46,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex1: {
    flex: 1,
  },
});
