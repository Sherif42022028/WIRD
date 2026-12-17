import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  AppButton,
  AppCard,
  AppHeader,
  AppInput,
  AppText,
  ScreenContainer,
} from '../../src/components';
import { useI18n } from '../../src/i18n/useI18n';
import { useAuthStore } from '../../src/store/useAuthStore';

export default function RegisterScreen(): React.JSX.Element {
  const router = useRouter();
  const { t } = useI18n();
  const register = useAuthStore((s) => s.register);
  const authError = useAuthStore((s) => s.authError);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (): Promise<void> => {
    if (!name.trim() || !email.trim() || password.length < 8) return;
    setSubmitting(true);
    try {
      const ok = await register(name, email, password);
      if (ok) {
        router.back();
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenContainer>
      <AppHeader
        title={t.auth.registerTitle}
        subtitle={t.auth.registerSubtitle}
        showBack
      />

      <AppCard variant="elevated" accentBorder padding={18}>
        <AppInput
          label={t.auth.nameLabel}
          value={name}
          onChangeText={setName}
        />
        <AppInput
          label={t.auth.emailLabel}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          placeholder="name@example.com"
        />
        <AppInput
          label={t.auth.passwordLabel}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
        />

        {authError ? (
          <AppText variant="caption" tone="error" align="center">
            {authError}
          </AppText>
        ) : null}

        <AppButton
          label={t.auth.registerCta}
          onPress={() => void handleSubmit()}
          loading={submitting}
          variant="primary"
        />

        <View style={styles.footerActions}>
          <AppButton
            label={t.auth.switchToLogin}
            onPress={() => router.replace('/(auth)/login')}
            variant="outline"
            size="sm"
          />
          <AppButton
            label={t.auth.continueAsGuest}
            onPress={() => router.back()}
            variant="ghost"
            size="sm"
          />
        </View>
      </AppCard>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  footerActions: {
    gap: 8,
    paddingTop: 6,
  },
});
