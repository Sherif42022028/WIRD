import React from 'react';
import { StyleSheet, View } from 'react-native';
import { palette } from '@wird/design-tokens';
import { AppCard, AppText, WirdLogo } from '../../components';
import { useI18n } from '../../i18n/useI18n';
import { useAppStore } from '../../store/useAppStore';
import { useTheme } from '../../theme/ThemeProvider';

export function DailyOverviewCard(): React.JSX.Element {
  const { rowDirection } = useTheme();
  const { t } = useI18n();
  const summary = useAppStore((s) => s.homeSummary);

  const hasAnyActivity =
    summary.todayReadingSessions > 0 ||
    summary.totalBookmarks > 0 ||
    summary.todayTasbeehCount > 0;

  return (
    <AppCard variant="hero" accentBorder>
      <View style={[styles.topRow, { flexDirection: rowDirection }]}>
        <View style={styles.headerText}>
          <AppText variant="overline" weight="semibold" tone="heroAccent">
            {t.home.dailyOverviewTitle}
          </AppText>
          <AppText variant="h3" weight="bold" tone="heroPrimary">
            {hasAnyActivity ? t.brand.tagline : t.home.overviewEmptyTitle}
          </AppText>
          <AppText variant="caption" tone="heroSecondary">
            {hasAnyActivity ? t.home.dailyOverviewSubtitle : t.home.overviewEmptyBody}
          </AppText>
        </View>
        <View style={styles.logoWrap}>
          <WirdLogo size={46} color={palette.mutedGold} accentColor={palette.softGold} />
        </View>
      </View>

      <View style={[styles.metricsRow, { flexDirection: rowDirection }]}>
        <View style={styles.metricTile}>
          <AppText variant="h3" weight="bold" tone="heroAccent" align="center">
            {String(summary.todayReadingSessions)}
          </AppText>
          <AppText variant="caption" tone="heroSecondary" align="center" numberOfLines={1}>
            {t.home.metricSessions}
          </AppText>
        </View>

        <View style={styles.metricDivider} />

        <View style={styles.metricTile}>
          <AppText variant="h3" weight="bold" tone="heroAccent" align="center">
            {String(summary.totalBookmarks)}
          </AppText>
          <AppText variant="caption" tone="heroSecondary" align="center" numberOfLines={1}>
            {t.home.metricBookmarks}
          </AppText>
        </View>

        <View style={styles.metricDivider} />

        <View style={styles.metricTile}>
          <AppText variant="h3" weight="bold" tone="heroAccent" align="center">
            {String(summary.todayTasbeehCount)}
          </AppText>
          <AppText variant="caption" tone="heroSecondary" align="center" numberOfLines={1}>
            {t.home.metricTasbeeh}
          </AppText>
        </View>
      </View>
    </AppCard>
  );
}

const styles = StyleSheet.create({
  topRow: {
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerText: {
    flex: 1,
    gap: 4,
  },
  logoWrap: {
    opacity: 0.9,
    paddingTop: 2,
  },
  metricsRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(11, 33, 27, 0.35)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(199, 164, 91, 0.22)',
    paddingVertical: 12,
    paddingHorizontal: 8,
    marginTop: 4,
  },
  metricTile: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  metricDivider: {
    width: 1,
    height: 28,
    backgroundColor: 'rgba(199, 164, 91, 0.24)',
  },
});
