import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppCard, AppText, SectionHeader } from '../../components';
import { useI18n } from '../../i18n/useI18n';
import { useAppStore } from '../../store/useAppStore';
import { useTheme } from '../../theme/ThemeProvider';

export function DailyAdhkarSection(): React.JSX.Element {
  const router = useRouter();
  const { theme, rowDirection } = useTheme();
  const { t } = useI18n();
  const summary = useAppStore((s) => s.homeSummary);

  const morningDone =
    summary.morningAzkarTotal > 0 &&
    summary.morningAzkarCompleted >= summary.morningAzkarTotal;
  const eveningDone =
    summary.eveningAzkarTotal > 0 &&
    summary.eveningAzkarCompleted >= summary.eveningAzkarTotal;

  return (
    <View style={styles.section}>
      <SectionHeader
        title={t.home.adhkarSectionTitle}
        actionLabel={t.home.adhkarSectionAction}
        onActionPress={() => router.push('/(tabs)/azkar')}
      />
      <View style={[styles.gridRow, { flexDirection: rowDirection }]}>
        <AppCard
          variant="elevated"
          accentBorder={morningDone}
          onPress={() =>
            router.push({ pathname: '/azkar/[categoryId]', params: { categoryId: 'morning' } })
          }
          accessibilityLabel={t.home.morningAdhkarTitle}
          style={styles.halfCard}
        >
          <View style={[styles.topRow, { flexDirection: rowDirection }]}>
            <View
              style={[
                styles.iconCircle,
                {
                  backgroundColor: theme.colors.accentSubtle,
                  borderColor: theme.colors.goldBorder,
                },
              ]}
            >
              <Ionicons name="sunny-outline" size={22} color={theme.colors.accent} />
            </View>
            {summary.morningAzkarTotal > 0 ? (
              <AppText
                variant="caption"
                weight="bold"
                tone={morningDone ? 'success' : 'accent'}
              >
                {`${summary.morningAzkarCompleted}/${summary.morningAzkarTotal}`}
              </AppText>
            ) : null}
          </View>
          <AppText variant="h4" weight="bold" tone="primary">
            {t.home.morningAdhkarTitle}
          </AppText>
          <AppText variant="caption" tone="secondary">
            {t.home.morningAdhkarSubtitle}
          </AppText>
        </AppCard>

        <AppCard
          variant="elevated"
          accentBorder={eveningDone}
          onPress={() =>
            router.push({ pathname: '/azkar/[categoryId]', params: { categoryId: 'evening' } })
          }
          accessibilityLabel={t.home.eveningAdhkarTitle}
          style={styles.halfCard}
        >
          <View style={[styles.topRow, { flexDirection: rowDirection }]}>
            <View
              style={[
                styles.iconCircle,
                {
                  backgroundColor: theme.colors.emeraldSubtle,
                  borderColor: theme.colors.border,
                },
              ]}
            >
              <Ionicons name="moon-outline" size={20} color={theme.colors.accent} />
            </View>
            {summary.eveningAzkarTotal > 0 ? (
              <AppText
                variant="caption"
                weight="bold"
                tone={eveningDone ? 'success' : 'accent'}
              >
                {`${summary.eveningAzkarCompleted}/${summary.eveningAzkarTotal}`}
              </AppText>
            ) : null}
          </View>
          <AppText variant="h4" weight="bold" tone="primary">
            {t.home.eveningAdhkarTitle}
          </AppText>
          <AppText variant="caption" tone="secondary">
            {t.home.eveningAdhkarSubtitle}
          </AppText>
        </AppCard>
      </View>

      <AppText variant="caption" tone="muted">
        {t.azkar.sourceBanner}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  gridRow: {
    gap: 12,
  },
  halfCard: {
    flex: 1,
  },
  topRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
