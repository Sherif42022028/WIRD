import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  AppButton,
  AppCard,
  AppHeader,
  AppInput,
  AppText,
  ScreenContainer,
  SectionHeader,
} from '../../src/components';
import { useI18n } from '../../src/i18n/useI18n';
import { useWorshipStore } from '../../src/store/useWorshipStore';
import { useTheme } from '../../src/theme/ThemeProvider';

const DAY_PRESETS = [15, 30, 45, 60, 90, 180] as const;

export default function KhatmahCreateScreen(): React.JSX.Element {
  const router = useRouter();
  const { theme } = useTheme();
  const { t, interpolate } = useI18n();
  const createPlan = useWorshipStore((s) => s.createPlan);

  const [title, setTitle] = useState<string>(t.khatmah.planTitleDefault);
  const [targetDays, setTargetDays] = useState<number>(30);
  const [saving, setSaving] = useState(false);

  const calculatedDailyPages = Math.max(1, Math.ceil(604 / targetDays));

  const handleCreate = async (): Promise<void> => {
    setSaving(true);
    try {
      await createPlan({
        title: title.trim() || t.khatmah.planTitleDefault,
        targetDays,
      });
      router.back();
    } finally {
      setSaving(false);
    }
  };

  return (
    <ScreenContainer>
      <AppHeader
        title={t.khatmah.createTitle}
        subtitle={t.khatmah.createSubtitle}
        showBack
      />

      <AppCard variant="elevated" padding={16}>
        <AppInput
          label={t.khatmah.planTitleLabel}
          value={title}
          onChangeText={setTitle}
          maxLength={60}
        />

        <View style={styles.section}>
          <SectionHeader title={t.khatmah.durationPresetLabel} />
          <View style={styles.presetGrid}>
            {DAY_PRESETS.map((days) => {
              const active = targetDays === days;
              return (
                <Pressable
                  key={days}
                  onPress={() => setTargetDays(days)}
                  style={[
                    styles.presetChip,
                    {
                      backgroundColor: active
                        ? theme.colors.accentSubtle
                        : theme.colors.backgroundElevated,
                      borderColor: active ? theme.colors.accent : theme.colors.border,
                      borderRadius: theme.radii.md,
                    },
                  ]}
                >
                  <AppText
                    variant="h4"
                    weight="bold"
                    tone={active ? 'accent' : 'primary'}
                    align="center"
                  >
                    {String(days)}
                  </AppText>
                  <AppText variant="caption" tone="secondary" align="center">
                    {t.khatmah.daysUnit}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
        </View>
      </AppCard>

      {/* Dynamic Daily Target Calculation Card */}
      <AppCard variant="hero" accentBorder padding={18}>
        <AppText variant="caption" tone="heroAccent" align="center">
          {t.khatmah.calculatedDailyLabel}
        </AppText>
        <AppText variant="h2" weight="bold" tone="heroPrimary" align="center">
          {interpolate(t.khatmah.pagesPerDay, { pages: calculatedDailyPages })}
        </AppText>
        <AppButton
          label={t.khatmah.startPlanCta}
          onPress={() => void handleCreate()}
          loading={saving}
          variant="primary"
        />
      </AppCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
    paddingTop: 6,
  },
  presetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  presetChip: {
    width: '30%',
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
