import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { AppButton, AppInput, AppText } from '../../components';
import { useI18n } from '../../i18n/useI18n';
import { useTheme } from '../../theme/ThemeProvider';

interface JumpToModalProps {
  visible: boolean;
  maxAyahInSurah?: number;
  onClose: () => void;
  onJumpAyah: (ayahNumber: number) => void;
  onJumpPage: (pageNumber: number) => void;
  onJumpJuz: (juzNumber: number) => void;
}

export function JumpToModal({
  visible,
  maxAyahInSurah,
  onClose,
  onJumpAyah,
  onJumpPage,
  onJumpJuz,
}: JumpToModalProps): React.JSX.Element {
  const { theme, rowDirection } = useTheme();
  const { t } = useI18n();

  const [ayahInput, setAyahInput] = useState('');
  const [pageInput, setPageInput] = useState('');
  const [juzInput, setJuzInput] = useState('');

  const handleGoAyah = (): void => {
    const n = Number(ayahInput.trim());
    if (Number.isInteger(n) && n >= 1 && (!maxAyahInSurah || n <= maxAyahInSurah)) {
      onJumpAyah(n);
      setAyahInput('');
      onClose();
    }
  };

  const handleGoPage = (): void => {
    const n = Number(pageInput.trim());
    if (Number.isInteger(n) && n >= 1 && n <= 604) {
      onJumpPage(n);
      setPageInput('');
      onClose();
    }
  };

  const handleGoJuz = (): void => {
    const n = Number(juzInput.trim());
    if (Number.isInteger(n) && n >= 1 && n <= 30) {
      onJumpJuz(n);
      setJuzInput('');
      onClose();
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        style={[styles.overlay, { backgroundColor: theme.colors.overlay }]}
        onPress={onClose}
      >
        <Pressable
          style={[
            styles.card,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.goldBorder,
              borderRadius: theme.radii.xl,
            },
          ]}
          onPress={() => undefined}
        >
          <AppText variant="h3" weight="bold">
            {t.quran.jumpTo}
          </AppText>

          <View style={[styles.row, { flexDirection: rowDirection }]}>
            <AppInput
              label={
                maxAyahInSurah
                  ? `${t.quran.jumpAyahLabel} (1–${maxAyahInSurah})`
                  : t.quran.jumpAyahLabel
              }
              placeholder="1"
              keyboardType="number-pad"
              value={ayahInput}
              onChangeText={setAyahInput}
              containerStyle={styles.flex1}
            />
            <AppButton
              label={t.quran.jumpGo}
              onPress={handleGoAyah}
              variant="outline"
              size="sm"
              style={styles.goBtn}
            />
          </View>

          <View style={[styles.row, { flexDirection: rowDirection }]}>
            <AppInput
              label={t.quran.jumpPageLabel}
              placeholder="1"
              keyboardType="number-pad"
              value={pageInput}
              onChangeText={setPageInput}
              containerStyle={styles.flex1}
            />
            <AppButton
              label={t.quran.jumpGo}
              onPress={handleGoPage}
              variant="outline"
              size="sm"
              style={styles.goBtn}
            />
          </View>

          <View style={[styles.row, { flexDirection: rowDirection }]}>
            <AppInput
              label={t.quran.jumpJuzLabel}
              placeholder="1"
              keyboardType="number-pad"
              value={juzInput}
              onChangeText={setJuzInput}
              containerStyle={styles.flex1}
            />
            <AppButton
              label={t.quran.jumpGo}
              onPress={handleGoJuz}
              variant="outline"
              size="sm"
              style={styles.goBtn}
            />
          </View>

          <AppButton label={t.common.cancel} onPress={onClose} variant="secondary" />
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    borderWidth: 1,
    padding: 20,
    gap: 14,
  },
  row: {
    alignItems: 'flex-end',
    gap: 10,
  },
  goBtn: {
    minWidth: 74,
  },
  flex1: {
    flex: 1,
  },
});
