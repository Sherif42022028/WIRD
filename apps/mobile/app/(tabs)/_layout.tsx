import React from 'react';
import { Tabs } from 'expo-router';
import { BottomNavigation } from '../../src/components/BottomNavigation';

export default function TabsLayout(): React.JSX.Element {
  return (
    <Tabs
      tabBar={(props) => <BottomNavigation {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen name="home" />
      <Tabs.Screen name="quran" />
      <Tabs.Screen name="azkar" />
      <Tabs.Screen name="tasbeeh" />
      <Tabs.Screen name="more" />
    </Tabs>
  );
}
