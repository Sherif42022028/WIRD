import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  AppButton,
  AppCard,
  AppInput,
  AppText,
  EmptyState,
  SectionHeader,
} from '../../components';
import { useI18n } from '../../i18n/useI18n';
import { useAppStore } from '../../store/useAppStore';
import { useTheme } from '../../theme/ThemeProvider';

export function DailyGoalCard(): React.JSX.Element {
  const { theme, rowDirection } = useTheme();
  const { t, interpolate } = useI18n();

  const dailyGoalPages = useAppStore((s) => s.dailyGoalPages);
  const dailyGoalAyahs = useAppStore((s) => s.dailyGoalAyahs);
  const todayReadingSessions = useAppStore((s) => s.homeSummary.todayReadingSessions);
  const setDailyGoal = useAppStore((s) => s.setDailyGoal);

  const [modalVisible, setModalVisible] = useState(false);
  const [pagesInput, setPagesInput] = useState('');
  const [ayahsInput, setAyahsInput] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const hasGoal = Boolean(dailyGoalPages || dailyGoalAyahs);

  const openModal = (): void => {
    setPagesInput(dailyGoalPages ? String(dailyGoalPages) : '');
    setAyahsInput(dailyGoalAyahs ? String(dailyGoalAyahs) : '');
    setErrorText(null);
    setModalVisible(true);
  };

  const handleSave = async (): Promise<void> => {
    const parsedPages = pagesInput.trim() ? Number(pagesInput.trim()) : null;
    const parsedAyahs = ayahsInput.trim() ? Number(ayahsInput.trim()) : null;

    const validPages =
      parsedPages === null || (Number.isInteger(parsedPages) && parsedPages > 0 && parsedPages <= 604);
    const validAyahs =
      parsedAyahs === null || (Number.isInteger(parsedAyahs) && parsedAyahs > 0 && parsedAyahs <= 6236);

    if (!validPages || !validAyahs || (parsedPages === null && parsedAyahs === null)) {
      setErrorText(t.home.goalValidationError);
      return;
    }

    setSaving(true);
    try {
      await setDailyGoal(parsedPages, parsedAyahs);
      setModalVisible(false);
    } finally {
      setSaving(false);
    }
  };

  const handleClear = async (): Promise<void> => {
    setSaving(true);
    try {
      await setDailyGoal(null, null);
      setModalVisible(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.section}>
      <SectionHeader
        title={t.home.dailyGoalTitle}
        actionLabel={hasGoal ? t.home.dailyGoalAction : undefined}
        onActionPress={hasGoal ? openModal : undefined}
      />

      <AppCard variant="elevated" accentBorder={hasGoal}>
        {hasGoal ? (
          <View style={styles.goalActive}>
            <View style={[styles.goalHeaderRow, { flexDirection: rowDirection }]}>
              <View
                style={[
                  styles.iconBox,
                  {
                    backgroundColor: theme.colors.accentSubtle,
                    borderColor: theme.colors.goldBorder,
                  },
                ]}
              >
                <Ionicons name="flag-outline" size={20} color={theme.colors.accent} />
              </View>
              <View style={styles.goalTextBlock}>
                {dailyGoalPages ? (
                  <AppText variant="h4" weight="bold" tone="primary">
                    {interpolate(t.home.dailyGoalTargetPages, { pages: dailyGoalPages })}
                  </AppText>
                ) : null}
                {dailyGoalAyahs ? (
                  <AppText variant="label" weight="semibold" tone="accent">
                    {interpolate(t.home.dailyGoalTargetAyahs, { ayahs: dailyGoalAyahs })}
                  </AppText>
                ) : null}
                <AppText variant="caption" tone="secondary">
                  {interpolate(t.home.dailyGoalProgressHint, {
                    sessions: todayReadingSessions,
                  })}
                </AppText>
              </View>
            </View>
          </View>
        ) : (
          <EmptyState
            compact
            icon="flag-outline"
            title={t.home.dailyGoalEmptyTitle}
            description={t.home.dailyGoalEmptyBody}
            actionLabel={t.home.dailyGoalSetCta}
            onActionPress={openModal}
          />
        )}
      </AppCard>

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}
      >
        <Pressable
          style={[styles.modalOverlay, { backgroundColor: theme.colors.overlay }]}
          onPress={() => setModalVisible(false)}
        >
          <Pressable
            style={[
              styles.modalSheet,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.goldBorder,
                borderRadius: theme.radii.xl,
              },
            ]}
            onPress={() => undefined}
          >
            <AppText variant="h3" weight="bold" tone="primary">
              {t.home.goalModalTitle}
            </AppText>

            <AppInput
              label={t.home.goalPagesLabel}
              placeholder="2"
              keyboardType="number-pad"
              value={pagesInput}
              onChangeText={(val) => {
                setPagesInput(val);
                setErrorText(null);
              }}
              maxLength={3}
            />

            <AppInput
              label={t.home.goalAyahsLabel}
              placeholder="20"
              keyboardType="number-pad"
              value={ayahsInput}
              onChangeText={(val) => {
                setAyahsInput(val);
                setErrorText(null);
              }}
              maxLength={4}
              errorText={errorText}
            />

            <View style={[styles.modalActions, { flexDirection: rowDirection }]}>
              <AppButton
                label={t.common.save}
                onPress={() => void handleSave()}
                variant="primary"
                loading={saving}
                style={styles.flex1}
              />
              <AppButton
                label={t.common.cancel}
                onPress={() => setModalVisible(false)}
                variant="secondary"
                disabled={saving}
              />
            </View>

            {hasGoal ? (
              <AppButton
                label={t.home.goalClear}
                onPress={() => void handleClear()}
                variant="ghost"
                size="sm"
                disabled={saving}
              />
            ) : null}
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  goalActive: {
    gap: 8,
  },
  goalHeaderRow: {
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalTextBlock: {
    flex: 1,
    gap: 2,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  modalSheet: {
    borderWidth: 1,
    padding: 20,
    gap: 14,
  },
  modalActions: {
    gap: 10,
    marginTop: 4,
  },
  flex1: {
    flex: 1,
  },
});
