import React from 'react';
import { Redirect } from 'expo-router';
import { useAppStore } from '../src/store/useAppStore';

export default function IndexScreen(): React.JSX.Element {
  const onboardingCompleted = useAppStore((s) => s.onboardingCompleted);

  if (!onboardingCompleted) {
    return <Redirect href="/onboarding" />;
  }

  return <Redirect href="/(tabs)/home" />;
}
