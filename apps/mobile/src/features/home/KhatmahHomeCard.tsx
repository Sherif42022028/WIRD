import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppButton, AppCard, AppText, SectionHeader } from '../../components';
import { useI18n } from '../../i18n/useI18n';
import { useWorshipStore } from '../../store/useWorshipStore';
import { useTheme } from '../../theme/ThemeProvider';

export function KhatmahHomeCard(): React.JSX.Element {
  const router = useRouter();
  const { theme, rowDirection } = useTheme();
  const { t, interpolate } = useI18n();

  const activeKhatmah = useWorshipStore((s) => s.activeKhatmah);
  const worshipStats = useWorshipStore((s) => s.worshipStats);

  const pct = activeKhatmah
    ? Math.min(100, Math.round((activeKhatmah.completedPages / activeKhatmah.totalPages) * 100))
    : 0;

  return (
    <View style={styles.section}>
      <SectionHeader
        title={t.khatmah.overviewTitle}
        actionLabel={activeKhatmah ? t.khatmah.viewJuzProgressCta : t.khatmah.createCta}
        onActionPress={() =>
          router.push(activeKhatmah ? '/khatmah/overview' : '/khatmah/create')
        }
      />

      <AppCard
        variant="elevated"
        accentBorder={Boolean(activeKhatmah)}
        onPress={() => router.push('/khatmah/overview')}
      >
        {activeKhatmah ? (
          <View style={styles.content}>
            <View style={[styles.row, { flexDirection: rowDirection }]}>
              <View
                style={[
                  styles.iconBox,
                  {
                    backgroundColor: theme.colors.accentSubtle,
                    borderColor: theme.colors.goldBorder,
                  },
                ]}
              >
                <Ionicons name="calendar-outline" size={20} color={theme.colors.accent} />
              </View>
              <View style={styles.flex1}>
                <AppText variant="label" weight="bold">
                  {activeKhatmah.title}
                </AppText>
                <AppText variant="caption" tone="secondary">
                  {`${interpolate(t.khatmah.completedPagesLabel, {
                    done: activeKhatmah.completedPages,
                  })}  •  ${interpolate(t.khatmah.pagesPerDay, {
                    pages: activeKhatmah.dailyTargetPages,
                  })}`}
                </AppText>
              </View>
              <AppText variant="h4" weight="bold" tone="accent">
                {`${pct}%`}
              </AppText>
            </View>

            <View
              style={[
                styles.track,
                { backgroundColor: theme.colors.backgroundElevated },
              ]}
            >
              <View
                style={[
                  styles.fill,
                  {
                    width: `${pct}%`,
                    backgroundColor: theme.colors.accent,
                  },
                ]}
              />
            </View>
          </View>
        ) : (
          <View style={styles.content}>
            <AppText variant="body" tone="secondary">
              {t.khatmah.emptyBody}
            </AppText>
            <AppButton
              label={t.khatmah.createCta}
              variant="outline"
              size="sm"
              icon="calendar-outline"
              onPress={() => router.push('/khatmah/create')}
            />
          </View>
        )}

        {worshipStats && worshipStats.currentStreakDays > 0 ? (
          <AppText variant="caption" weight="semibold" tone="accent">
            {interpolate(t.khatmah.worshipStreakLabel, {
              days: worshipStats.currentStreakDays,
            })}
          </AppText>
        ) : null}
      </AppCard>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  content: {
    gap: 10,
  },
  row: {
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: {
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
  },
  flex1: {
    flex: 1,
    gap: 2,
  },
});
