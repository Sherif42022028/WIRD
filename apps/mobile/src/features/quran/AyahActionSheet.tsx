import React, { useEffect, useState } from 'react';
import { Modal, Pressable, Share, StyleSheet, View } from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Ionicons } from '@expo/vector-icons';
import type { AyahRecord } from '@wird/shared-types';
import { AppButton, AppDivider, AppInput, AppText } from '../../components';
import { useI18n } from '../../i18n/useI18n';
import { useTheme } from '../../theme/ThemeProvider';

interface AyahActionSheetProps {
  ayah: AyahRecord | null;
  surahNameAr?: string | null;
  surahNameEn?: string | null;
  bookmarked: boolean;
  existingNote?: string | null;
  onClose: () => void;
  onToggleBookmark: (note?: string | null) => Promise<void>;
  onOpenTranslation: () => void;
  onOpenTafsir: (verseKey: string) => void;
  onPlayAyah?: (ayah: AyahRecord, repeat: boolean) => Promise<void>;
  onSaveReadingPosition: (ayah: AyahRecord) => Promise<void>;
}

export function AyahActionSheet({
  ayah,
  surahNameAr,
  surahNameEn,
  bookmarked,
  existingNote,
  onClose,
  onToggleBookmark,
  onOpenTranslation,
  onOpenTafsir,
  onPlayAyah,
  onSaveReadingPosition,
}: AyahActionSheetProps): React.JSX.Element | null {
  const { theme, rowDirection } = useTheme();
  const { t } = useI18n();
  const [noteDraft, setNoteDraft] = useState(existingNote ?? '');
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setNoteDraft(existingNote ?? '');
    setFeedback(null);
  }, [ayah?.verseKey, existingNote]);

  if (!ayah) return null;

  const formattedReference = `${surahNameAr ?? `Surah ${ayah.surahId}`} (${ayah.verseKey})`;
  const formattedCopyPayload = `${ayah.textUthmani}\n\n— ${formattedReference}${
    surahNameEn ? ` • ${surahNameEn}` : ''
  }`;

  const handleCopy = async (): Promise<void> => {
    await Clipboard.setStringAsync(formattedCopyPayload);
    setFeedback(t.quran.actionCopied);
  };

  const handleShare = async (): Promise<void> => {
    await Share.share({
      message: formattedCopyPayload,
      title: formattedReference,
    });
  };

  const handleSetPosition = async (): Promise<void> => {
    await onSaveReadingPosition(ayah);
    setFeedback(t.quran.actionPositionSaved);
  };

  const handleBookmarkPress = async (): Promise<void> => {
    await onToggleBookmark(noteDraft.trim() || null);
    onClose();
  };

  const actions: readonly {
    key: string;
    icon: keyof typeof Ionicons.glyphMap;
    label: string;
    onPress: () => void;
  }[] = [
    ...(onPlayAyah
      ? [
          {
            key: 'playAyah',
            icon: 'play-circle-outline' as const,
            label: t.audio.listenAyahAction,
            onPress: () => {
              const target = ayah;
              onClose();
              void onPlayAyah(target, false);
            },
          },
          {
            key: 'repeatAyah',
            icon: 'repeat-outline' as const,
            label: t.audio.repeatAyahAction,
            onPress: () => {
              const target = ayah;
              onClose();
              void onPlayAyah(target, true);
            },
          },
        ]
      : []),
    {
      key: 'bookmark',
      icon: bookmarked ? 'bookmark' : 'bookmark-outline',
      label: bookmarked ? t.quran.actionBookmarkRemove : t.quran.actionBookmarkAdd,
      onPress: () => void handleBookmarkPress(),
    },
    {
      key: 'copy',
      icon: 'copy-outline',
      label: t.quran.actionCopy,
      onPress: () => void handleCopy(),
    },
    {
      key: 'share',
      icon: 'share-social-outline',
      label: t.quran.actionShare,
      onPress: () => void handleShare(),
    },
    {
      key: 'translation',
      icon: 'language-outline',
      label: t.quran.actionTranslation,
      onPress: () => {
        onClose();
        onOpenTranslation();
      },
    },
    {
      key: 'tafsir',
      icon: 'book-outline',
      label: t.quran.actionTafsir,
      onPress: () => {
        const key = ayah.verseKey;
        onClose();
        onOpenTafsir(key);
      },
    },
    {
      key: 'position',
      icon: 'flag-outline',
      label: t.quran.actionSetPosition,
      onPress: () => void handleSetPosition(),
    },
  ];

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        style={[styles.backdrop, { backgroundColor: theme.colors.overlay }]}
        onPress={onClose}
      >
        <Pressable
          style={[
            styles.sheet,
            {
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.goldBorder,
              borderRadius: theme.radii.xl,
            },
          ]}
          onPress={() => undefined}
        >
          <View style={[styles.headerRow, { flexDirection: rowDirection }]}>
            <View style={styles.flex1}>
              <AppText variant="h4" weight="bold" tone="accent">
                {formattedReference}
              </AppText>
              <AppText variant="caption" tone="muted">
                {ayah.pageNumber ? `ص ${ayah.pageNumber}` : ''}
                {ayah.juzNumber ? `  •  ج ${ayah.juzNumber}` : ''}
              </AppText>
            </View>
            <AppButton label={t.common.done} onPress={onClose} variant="ghost" size="sm" />
          </View>

          {!bookmarked ? (
            <AppInput
              label={t.quran.bookmarkNoteLabel}
              placeholder={t.quran.bookmarkNotePlaceholder}
              value={noteDraft}
              onChangeText={setNoteDraft}
              maxLength={240}
            />
          ) : null}

          <AppDivider />

          <View style={styles.actionsList}>
            {actions.map((item) => (
              <Pressable
                key={item.key}
                accessibilityRole="button"
                accessibilityLabel={item.label}
                onPress={item.onPress}
                style={({ pressed }) => [
                  styles.actionRow,
                  {
                    flexDirection: rowDirection,
                    backgroundColor: pressed
                      ? theme.colors.accentSubtle
                      : 'transparent',
                    borderRadius: theme.radii.md,
                  },
                ]}
              >
                <Ionicons name={item.icon} size={20} color={theme.colors.accent} />
                <AppText variant="body" weight="medium" style={styles.flex1}>
                  {item.label}
                </AppText>
              </Pressable>
            ))}
          </View>

          {feedback ? (
            <AppText variant="caption" tone="success" weight="semibold" align="center">
              {feedback}
            </AppText>
          ) : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: 16,
  },
  sheet: {
    borderWidth: 1,
    padding: 18,
    gap: 12,
  },
  headerRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  actionsList: {
    gap: 2,
  },
  actionRow: {
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 10,
    paddingVertical: 12,
    minHeight: 48,
  },
  flex1: {
    flex: 1,
  },
});
