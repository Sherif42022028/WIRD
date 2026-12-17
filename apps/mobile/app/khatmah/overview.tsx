import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import {
  AppButton,
  AppCard,
  AppHeader,
  AppText,
  EmptyState,
  IconButton,
  ScreenContainer,
  SectionHeader,
} from '../../src/components';
import { useI18n } from '../../src/i18n/useI18n';
import { useWorshipStore } from '../../src/store/useWorshipStore';
import { useTheme } from '../../src/theme/ThemeProvider';

export default function KhatmahOverviewScreen(): React.JSX.Element {
  const router = useRouter();
  const { theme, rowDirection } = useTheme();
  const { t, interpolate } = useI18n();

  const activeKhatmah = useWorshipStore((s) => s.activeKhatmah);
  const khatmahPlans = useWorshipStore((s) => s.khatmahPlans);
  const worshipStats = useWorshipStore((s) => s.worshipStats);
  const refresh = useWorshipStore((s) => s.refresh);
  const incrementPages = useWorshipStore((s) => s.incrementPages);
  const setPlanStatus = useWorshipStore((s) => s.setPlanStatus);
  const removePlan = useWorshipStore((s) => s.removePlan);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const progressPct = activeKhatmah
    ? Math.min(100, Math.round((activeKhatmah.completedPages / activeKhatmah.totalPages) * 100))
    : 0;

  return (
    <ScreenContainer>
      <AppHeader
        title={t.khatmah.overviewTitle}
        subtitle={t.khatmah.overviewSubtitle}
        showBack
        rightSlot={
          <IconButton
            icon="add-outline"
            accessibilityLabel={t.khatmah.createCta}
            onPress={() => router.push('/khatmah/create')}
            variant="surface"
          />
        }
      />

      {/* Active Khatmah Hero Card */}
      {!activeKhatmah ? (
        <AppCard variant="elevated" accentBorder>
          <EmptyState
            icon="calendar-outline"
            title={t.khatmah.emptyTitle}
            description={t.khatmah.emptyBody}
            actionLabel={t.khatmah.createCta}
            onActionPress={() => router.push('/khatmah/create')}
          />
        </AppCard>
      ) : (
        <AppCard variant="hero" accentBorder padding={16}>
          <View style={[styles.rowBetween, { flexDirection: rowDirection }]}>
            <View style={styles.flex1}>
              <AppText variant="caption" weight="semibold" tone="heroAccent">
                {activeKhatmah.status === 'PAUSED'
                  ? t.khatmah.statusPaused
                  : activeKhatmah.status === 'COMPLETED'
                    ? t.khatmah.statusCompleted
                    : t.khatmah.statusActive}
              </AppText>
              <AppText variant="h3" weight="bold" tone="heroPrimary">
                {activeKhatmah.title}
              </AppText>
            </View>
            <AppText variant="h2" weight="bold" tone="heroAccent">
              {`${progressPct}%`}
            </AppText>
          </View>

          {/* Progress Bar */}
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
          </View>

          <View style={[styles.rowBetween, { flexDirection: rowDirection }]}>
            <AppText variant="caption" tone="heroPrimary">
              {interpolate(t.khatmah.completedPagesLabel, {
                done: activeKhatmah.completedPages,
              })}
            </AppText>
            <AppText variant="caption" tone="heroAccent">
              {interpolate(t.khatmah.completedJuzLabel, {
                juz: activeKhatmah.completedJuz,
              })}
            </AppText>
          </View>

          <AppText variant="caption" tone="heroSecondary">
            {interpolate(t.khatmah.remainingPagesLabel, {
              remaining: activeKhatmah.remainingPages,
              days: activeKhatmah.daysRemaining,
            })}
            {activeKhatmah.dailyTargetPages > 0
              ? `  •  ${interpolate(t.khatmah.pagesPerDay, {
                  pages: activeKhatmah.dailyTargetPages,
                })}`
              : ''}
          </AppText>

          <View style={[styles.actionsRow, { flexDirection: rowDirection }]}>
            <AppButton
              label={interpolate(t.khatmah.openNextPageCta, {
                page: activeKhatmah.currentPage,
              })}
              icon="book-outline"
              variant="primary"
              size="sm"
              onPress={() =>
                router.push({
                  pathname: '/quran/reader',
                  params: { pageNumber: String(activeKhatmah.currentPage) },
                })
              }
              style={styles.flex1}
            />
            {activeKhatmah.remainingPages > 0 ? (
              <AppButton
                label={interpolate(t.khatmah.logDailyWirdCta, {
                  pages: Math.min(
                    activeKhatmah.dailyTargetPages || 1,
                    activeKhatmah.remainingPages,
                  ),
                })}
                variant="outline"
                size="sm"
                onPress={() =>
                  void incrementPages(
                    activeKhatmah.id,
                    Math.min(
                      activeKhatmah.dailyTargetPages || 1,
                      activeKhatmah.remainingPages,
                    ),
                  )
                }
                style={styles.flex1}
              />
            ) : null}
          </View>

          <View style={[styles.actionsRow, { flexDirection: rowDirection }]}>
            <AppButton
              label={t.khatmah.viewJuzProgressCta}
              variant="ghost"
              size="sm"
              onPress={() => router.push('/khatmah/progress')}
              style={styles.flex1}
            />
            <AppButton
              label={
                activeKhatmah.status === 'PAUSED'
                  ? t.khatmah.resumeCta
                  : t.khatmah.pauseCta
              }
              variant="ghost"
              size="sm"
              onPress={() =>
                void setPlanStatus(
                  activeKhatmah.id,
                  activeKhatmah.status === 'PAUSED' ? 'ACTIVE' : 'PAUSED',
                )
              }
              style={styles.flex1}
            />
          </View>
        </AppCard>
      )}

      {/* Daily Worship & Positive Streak Card (Real SQLite Data) */}
      {worshipStats ? (
        <View style={styles.section}>
          <SectionHeader title={t.home.dailyOverviewTitle} />
          <AppCard variant="elevated" padding={14}>
            <View style={[styles.rowBetween, { flexDirection: rowDirection }]}>
              <AppText variant="label" weight="bold" tone="accent">
                {interpolate(t.khatmah.worshipStreakLabel, {
                  days: worshipStats.currentStreakDays,
                })}
              </AppText>
              <AppText variant="caption" tone="secondary">
                {interpolate(t.khatmah.worshipMonthlyLabel, {
                  days: worshipStats.monthlyActiveDays,
                })}
              </AppText>
            </View>

            {/* 7-Day Real Activity Bars */}
            <View style={styles.weekRow}>
              {worshipStats.weeklyDays.map((day) => {
                const ratio = day.totalTasks > 0 ? day.completedTasks / day.totalTasks : 0;
                const heightPct = Math.max(12, Math.round(ratio * 100));
                return (
                  <View key={day.dateKey} style={styles.dayCol}>
                    <View
                      style={[
                        styles.dayBarTrack,
                        { backgroundColor: theme.colors.backgroundElevated },
                      ]}
                    >
                      <View
                        style={[
                          styles.dayBarFill,
                          {
                            height: `${heightPct}%`,
                            backgroundColor:
                              day.completedTasks > 0
                                ? theme.colors.accent
                                : theme.colors.border,
                          },
                        ]}
                      />
                    </View>
                    <AppText variant="caption" tone="muted">
                      {day.dateKey.slice(8)}
                    </AppText>
                  </View>
                );
              })}
            </View>

            <AppText variant="caption" tone="secondary">
              {t.khatmah.worshipEncouragement}
            </AppText>
          </AppCard>
        </View>
      ) : null}

      {/* All Plans & History */}
      {khatmahPlans.length > 0 ? (
        <View style={styles.section}>
          <SectionHeader
            title={t.khatmah.historyTitle}
            actionLabel={t.khatmah.createCta}
            onActionPress={() => router.push('/khatmah/create')}
          />
          {khatmahPlans.map((plan) => (
            <AppCard key={plan.id} variant="elevated" padding={14}>
              <View style={[styles.rowBetween, { flexDirection: rowDirection }]}>
                <View style={styles.flex1}>
                  <AppText variant="label" weight="bold">
                    {plan.title}
                  </AppText>
                  <AppText variant="caption" tone="secondary">
                    {`${interpolate(t.khatmah.completedPagesLabel, {
                      done: plan.completedPages,
                    })}  •  ${plan.startDate} → ${plan.targetDate}`}
                  </AppText>
                </View>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.khatmah.deleteCta}
                  onPress={() => void removePlan(plan.id)}
                  style={styles.deleteBtn}
                >
                  <Ionicons
                    name="trash-outline"
                    size={18}
                    color={theme.colors.statusError}
                  />
                </Pressable>
              </View>
            </AppCard>
          ))}
        </View>
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  rowBetween: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  progressTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(245, 240, 229, 0.2)',
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#C7A45B',
  },
  actionsRow: {
    gap: 8,
    paddingTop: 4,
  },
  section: {
    gap: 10,
  },
  weekRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 76,
    gap: 8,
    paddingVertical: 6,
  },
  dayCol: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
    height: '100%',
  },
  dayBarTrack: {
    flex: 1,
    width: 14,
    borderRadius: 999,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  dayBarFill: {
    width: '100%',
    borderRadius: 999,
  },
  deleteBtn: {
    padding: 6,
  },
  flex1: {
    flex: 1,
  },
});
