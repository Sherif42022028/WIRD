import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import {
  AppButton,
  AppCard,
  AppDivider,
  AppHeader,
  AppInput,
  AppText,
  IconButton,
  ScreenContainer,
  SectionHeader,
} from '../../src/components';
import { TasbeehCounterRing } from '../../src/features/tasbeeh/TasbeehCounterRing';
import { useI18n } from '../../src/i18n/useI18n';
import { useAzkarTasbeehStore } from '../../src/store/useAzkarTasbeehStore';
import { useTheme } from '../../src/theme/ThemeProvider';

const QUICK_TARGETS = [33, 99, 100] as const;

export default function TasbeehScreen(): React.JSX.Element {
  const { theme, isRtl, rowDirection } = useTheme();
  const { t, interpolate } = useI18n();

  const hydrated = useAzkarTasbeehStore((s) => s.hydrated);
  const presets = useAzkarTasbeehStore((s) => s.presets);
  const activeTasbeeh = useAzkarTasbeehStore((s) => s.activeTasbeeh);
  const stats = useAzkarTasbeehStore((s) => s.tasbeehStats);
  const sessions = useAzkarTasbeehStore((s) => s.tasbeehSessions);

  const hydrate = useAzkarTasbeehStore((s) => s.hydrate);
  const incrementTasbeeh = useAzkarTasbeehStore((s) => s.incrementTasbeeh);
  const undoTasbeeh = useAzkarTasbeehStore((s) => s.undoTasbeeh);
  const resetTasbeeh = useAzkarTasbeehStore((s) => s.resetTasbeeh);
  const selectTasbeehPreset = useAzkarTasbeehStore((s) => s.selectTasbeehPreset);
  const setTasbeehTarget = useAzkarTasbeehStore((s) => s.setTasbeehTarget);
  const setTasbeehHaptics = useAzkarTasbeehStore((s) => s.setTasbeehHaptics);
  const createCustomPreset = useAzkarTasbeehStore((s) => s.createCustomPreset);

  const [presetModalOpen, setPresetModalOpen] = useState(false);
  const [targetModalOpen, setTargetModalOpen] = useState(false);
  const [customTargetDraft, setCustomTargetDraft] = useState('');
  const [customDhikrText, setCustomDhikrText] = useState('');
  const [customDhikrTarget, setCustomDhikrTarget] = useState('33');

  useEffect(() => {
    if (!hydrated) {
      void hydrate();
    }
  }, [hydrated, hydrate]);

  const activePreset =
    presets.find((p) => p.id === activeTasbeeh.activeDhikrId) ?? presets[0];

  const handleTap = async (): Promise<void> => {
    const result = await incrementTasbeeh();
    if (activeTasbeeh.hapticsEnabled) {
      if (result.reachedTarget) {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    }
  };

  const handleSaveCustomTarget = async (): Promise<void> => {
    const n = Number(customTargetDraft.trim());
    if (Number.isInteger(n) && n >= 1 && n <= 10000) {
      await setTasbeehTarget(n);
      setTargetModalOpen(false);
      setCustomTargetDraft('');
    }
  };

  const handleCreateCustomDhikr = async (): Promise<void> => {
    const clean = customDhikrText.trim();
    const targetNum = Number(customDhikrTarget.trim()) || 33;
    if (clean.length < 2) return;
    await createCustomPreset(clean, targetNum);
    setCustomDhikrText('');
    setCustomDhikrTarget('33');
    setPresetModalOpen(false);
  };

  const getDhikrName = (dhikrId: string): string => {
    const found = presets.find((p) => p.id === dhikrId);
    return found ? found.textAr : dhikrId;
  };

  return (
    <ScreenContainer>
      <AppHeader
        title={t.tasbeeh.title}
        subtitle={t.tasbeeh.subtitle}
        rightSlot={
          <IconButton
            icon={activeTasbeeh.hapticsEnabled ? 'phone-portrait' : 'phone-portrait-outline'}
            accessibilityLabel={t.tasbeeh.hapticsLabel}
            onPress={() => void setTasbeehHaptics(!activeTasbeeh.hapticsEnabled)}
            variant={activeTasbeeh.hapticsEnabled ? 'accent' : 'surface'}
          />
        }
      />

      {/* Selected Dhikr Card */}
      <AppCard
        variant="hero"
        accentBorder
        onPress={() => setPresetModalOpen(true)}
        accessibilityLabel={t.tasbeeh.selectDhikr}
      >
        <View style={[styles.dhikrHeader, { flexDirection: rowDirection }]}>
          <AppText variant="overline" weight="semibold" tone="heroAccent" style={styles.flex1}>
            {activePreset?.reference ?? ''}
          </AppText>
          <View style={[styles.changeBadge, { flexDirection: rowDirection }]}>
            <Ionicons name="swap-horizontal-outline" size={14} color={theme.colors.heroAccent} />
            <AppText variant="caption" weight="semibold" tone="heroAccent">
              {t.tasbeeh.selectDhikr}
            </AppText>
          </View>
        </View>

        <AppText variant="quran" quranFontSize={24} tone="heroPrimary" align="center">
          {activePreset?.textAr ?? 'سُبْحَانَ اللَّهِ'}
        </AppText>

        {!isRtl && activePreset?.translationEn ? (
          <AppText variant="caption" tone="heroSecondary" align="center">
            {activePreset.translationEn}
          </AppText>
        ) : null}
      </AppCard>

      {/* Large Interactive Counter Ring */}
      <TasbeehCounterRing
        count={activeTasbeeh.currentCount}
        target={activeTasbeeh.targetCount}
        tapHint={t.tasbeeh.tapHint}
        targetReachedLabel={t.tasbeeh.targetReached}
        onTap={() => void handleTap()}
      />

      {/* Quick Target Selector Chips */}
      <View style={[styles.targetChipsRow, { flexDirection: rowDirection }]}>
        {QUICK_TARGETS.map((val) => {
          const active = activeTasbeeh.targetCount === val;
          return (
            <Pressable
              key={val}
              accessibilityRole="button"
              onPress={() => void setTasbeehTarget(val)}
              style={[
                styles.targetChip,
                {
                  backgroundColor: active ? theme.colors.accentSubtle : theme.colors.surface,
                  borderColor: active ? theme.colors.accent : theme.colors.border,
                  borderRadius: theme.radii.md,
                },
              ]}
            >
              <AppText
                variant="label"
                weight={active ? 'bold' : 'medium'}
                tone={active ? 'accent' : 'secondary'}
                align="center"
              >
                {String(val)}
              </AppText>
            </Pressable>
          );
        })}
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setCustomTargetDraft(String(activeTasbeeh.targetCount));
            setTargetModalOpen(true);
          }}
          style={[
            styles.targetChip,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRadius: theme.radii.md,
            },
          ]}
        >
          <AppText variant="caption" weight="semibold" tone="accent" align="center">
            {t.tasbeeh.targetLabel}
          </AppText>
        </Pressable>
      </View>

      {/* Controls: Undo & Save/Reset */}
      <View style={[styles.controlsRow, { flexDirection: rowDirection }]}>
        <AppButton
          label={t.tasbeeh.undo}
          onPress={() => void undoTasbeeh()}
          variant="secondary"
          icon="arrow-undo-outline"
          disabled={activeTasbeeh.currentCount === 0}
          style={styles.flex1}
        />
        <AppButton
          label={t.tasbeeh.reset}
          onPress={() => void resetTasbeeh()}
          variant="outline"
          icon="refresh-outline"
          disabled={activeTasbeeh.currentCount === 0}
          style={styles.flex1}
        />
      </View>

      {/* Daily Statistics Card */}
      <View style={styles.section}>
        <SectionHeader title={t.tasbeeh.statsTitle} />
        <AppCard variant="elevated">
          <View style={[styles.statsRow, { flexDirection: rowDirection }]}>
            <View style={styles.statBox}>
              <AppText variant="h3" weight="bold" tone="accent" align="center">
                {String(stats.todayTotal)}
              </AppText>
              <AppText variant="caption" tone="secondary" align="center">
                {t.tasbeeh.todayTotal}
              </AppText>
            </View>
            <View style={[styles.statDivider, { backgroundColor: theme.colors.borderSubtle }]} />
            <View style={styles.statBox}>
              <AppText variant="h3" weight="bold" tone="primary" align="center">
                {String(stats.allTimeTotal)}
              </AppText>
              <AppText variant="caption" tone="secondary" align="center">
                {t.tasbeeh.allTimeTotal}
              </AppText>
            </View>
            <View style={[styles.statDivider, { backgroundColor: theme.colors.borderSubtle }]} />
            <View style={styles.statBox}>
              <AppText variant="h3" weight="bold" tone="primary" align="center">
                {String(stats.todaySessionsCount)}
              </AppText>
              <AppText variant="caption" tone="secondary" align="center">
                {t.tasbeeh.sessionsToday}
              </AppText>
            </View>
          </View>
        </AppCard>
      </View>

      {/* Session History */}
      <View style={styles.section}>
        <SectionHeader title={t.tasbeeh.historyTitle} />
        <AppCard variant="elevated">
          {sessions.length === 0 ? (
            <AppText variant="caption" tone="muted" align="center">
              {t.tasbeeh.historyEmpty}
            </AppText>
          ) : (
            sessions.slice(0, 8).map((sess, idx) => (
              <View
                key={sess.id}
                style={[
                  styles.sessionRow,
                  {
                    borderBottomColor: theme.colors.borderSubtle,
                    borderBottomWidth:
                      idx < Math.min(8, sessions.length) - 1 ? StyleSheet.hairlineWidth : 0,
                  },
                ]}
              >
                <AppText variant="label" weight="bold" tone="primary" numberOfLines={1}>
                  {getDhikrName(sess.dhikrId)}
                </AppText>
                <AppText variant="caption" tone="secondary">
                  {`${interpolate(t.tasbeeh.sessionCountFormat, {
                    count: sess.count,
                    target: sess.target,
                  })}  •  ${sess.createdAt.slice(0, 16).replace('T', ' ')}`}
                </AppText>
              </View>
            ))
          )}
        </AppCard>
      </View>

      {/* Dhikr Preset Picker + Custom Dhikr Modal */}
      <Modal
        visible={presetModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setPresetModalOpen(false)}
      >
        <Pressable
          style={[styles.modalBackdrop, { backgroundColor: theme.colors.overlay }]}
          onPress={() => setPresetModalOpen(false)}
        >
          <Pressable
            style={[
              styles.modalCard,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.goldBorder,
                borderRadius: theme.radii.xl,
              },
            ]}
            onPress={() => undefined}
          >
            <AppText variant="h3" weight="bold">
              {t.tasbeeh.selectDhikrTitle}
            </AppText>
            <ScrollView style={styles.presetScroll} showsVerticalScrollIndicator={false}>
              <View style={styles.presetList}>
                {presets.map((p) => {
                  const selected = p.id === activeTasbeeh.activeDhikrId;
                  return (
                    <Pressable
                      key={p.id}
                      onPress={() => {
                        void selectTasbeehPreset(p.id);
                        setPresetModalOpen(false);
                      }}
                      style={[
                        styles.presetOption,
                        {
                          backgroundColor: selected
                            ? theme.colors.accentSubtle
                            : theme.colors.backgroundElevated,
                          borderColor: selected ? theme.colors.accent : theme.colors.border,
                          borderRadius: theme.radii.md,
                        },
                      ]}
                    >
                      <AppText variant="body" weight="bold" tone={selected ? 'accent' : 'primary'}>
                        {p.textAr}
                      </AppText>
                      <AppText variant="caption" tone="muted">
                        {`${p.reference} • ${t.tasbeeh.targetLabel}: ${p.defaultTarget}`}
                      </AppText>
                    </Pressable>
                  );
                })}
              </View>

              <AppDivider ornamental spacing={12} />

              <View style={styles.customSection}>
                <AppText variant="h4" weight="bold">
                  {t.tasbeeh.addCustomTitle}
                </AppText>
                <AppInput
                  label={t.tasbeeh.customTextLabel}
                  placeholder={t.tasbeeh.customTextPlaceholder}
                  value={customDhikrText}
                  onChangeText={setCustomDhikrText}
                  maxLength={120}
                />
                <AppInput
                  label={t.tasbeeh.customTargetLabel}
                  keyboardType="number-pad"
                  value={customDhikrTarget}
                  onChangeText={setCustomDhikrTarget}
                  maxLength={4}
                />
                <AppButton
                  label={t.tasbeeh.addCustomCta}
                  onPress={() => void handleCreateCustomDhikr()}
                  variant="primary"
                  size="sm"
                />
              </View>
            </ScrollView>
            <AppButton
              label={t.common.cancel}
              onPress={() => setPresetModalOpen(false)}
              variant="secondary"
              size="sm"
            />
          </Pressable>
        </Pressable>
      </Modal>

      {/* Custom Target Modal */}
      <Modal
        visible={targetModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setTargetModalOpen(false)}
      >
        <Pressable
          style={[styles.modalBackdrop, { backgroundColor: theme.colors.overlay }]}
          onPress={() => setTargetModalOpen(false)}
        >
          <Pressable
            style={[
              styles.modalCard,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.goldBorder,
                borderRadius: theme.radii.xl,
              },
            ]}
            onPress={() => undefined}
          >
            <AppText variant="h3" weight="bold">
              {t.tasbeeh.customTargetTitle}
            </AppText>
            <AppInput
              keyboardType="number-pad"
              value={customTargetDraft}
              onChangeText={setCustomTargetDraft}
              placeholder="33"
              maxLength={5}
            />
            <View style={[styles.controlsRow, { flexDirection: rowDirection }]}>
              <AppButton
                label={t.common.save}
                onPress={() => void handleSaveCustomTarget()}
                variant="primary"
                style={styles.flex1}
              />
              <AppButton
                label={t.common.cancel}
                onPress={() => setTargetModalOpen(false)}
                variant="secondary"
              />
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  dhikrHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  changeBadge: {
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(199, 164, 91, 0.35)',
  },
  targetChipsRow: {
    gap: 8,
  },
  targetChip: {
    flex: 1,
    minHeight: 42,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlsRow: {
    gap: 12,
  },
  section: {
    gap: 10,
  },
  statsRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  statDivider: {
    width: 1,
    height: 30,
  },
  sessionRow: {
    paddingVertical: 10,
    gap: 2,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    borderWidth: 1,
    padding: 20,
    gap: 14,
    maxHeight: '82%',
  },
  presetScroll: {
    maxHeight: 420,
  },
  presetList: {
    gap: 8,
  },
  presetOption: {
    borderWidth: 1,
    padding: 12,
    gap: 4,
  },
  customSection: {
    gap: 10,
    paddingBottom: 8,
  },
  flex1: {
    flex: 1,
  },
});
