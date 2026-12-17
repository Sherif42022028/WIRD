import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeProvider';
import { useI18n } from '../i18n/useI18n';
import { AppText } from './AppText';

type TabRouteName = 'home' | 'quran' | 'azkar' | 'tasbeeh' | 'more';

const TAB_ICONS: Record<
  TabRouteName,
  { active: keyof typeof Ionicons.glyphMap; inactive: keyof typeof Ionicons.glyphMap }
> = {
  home: { active: 'home', inactive: 'home-outline' },
  quran: { active: 'book', inactive: 'book-outline' },
  azkar: { active: 'sparkles', inactive: 'sparkles-outline' },
  tasbeeh: { active: 'radio-button-on', inactive: 'radio-button-off' },
  more: { active: 'grid', inactive: 'grid-outline' },
};

/**
 * Custom polished 5-tab bottom navigation bar for WIRD.
 * Supports dark/light themes, safe-area insets, RTL ordering, and restrained gold active pills.
 */
export function BottomNavigation({
  state,
  descriptors,
  navigation,
}: BottomTabBarProps): React.JSX.Element {
  const { theme, rowDirection } = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();

  const labelMap: Record<TabRouteName, string> = {
    home: t.tabs.home,
    quran: t.tabs.quran,
    azkar: t.tabs.azkar,
    tasbeeh: t.tabs.tasbeeh,
    more: t.tabs.more,
  };

  return (
    <View
      style={[
        styles.wrapper,
        theme.elevation.floating,
        {
          backgroundColor: theme.colors.tabBarBackground,
          borderTopColor: theme.colors.border,
          paddingBottom: Math.max(insets.bottom, 10),
        },
      ]}
    >
      <View style={[styles.row, { flexDirection: rowDirection }]}>
        {state.routes.map((route, index) => {
          const isFocused = state.index === index;
          const routeName = route.name as TabRouteName;
          const iconSet = TAB_ICONS[routeName] ?? TAB_ICONS.home;
          const label = labelMap[routeName] ?? descriptors[route.key]?.options.title ?? route.name;

          const onPress = (): void => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name, route.params);
            }
          };

          const onLongPress = (): void => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={label}
              onPress={onPress}
              onLongPress={onLongPress}
              style={({ pressed }) => [
                styles.tabItem,
                { opacity: pressed ? 0.78 : 1 },
              ]}
            >
              <View
                style={[
                  styles.iconPill,
                  {
                    backgroundColor: isFocused ? theme.colors.accentSubtle : 'transparent',
                    borderColor: isFocused ? theme.colors.goldBorder : 'transparent',
                  },
                ]}
              >
                <Ionicons
                  name={isFocused ? iconSet.active : iconSet.inactive}
                  size={21}
                  color={isFocused ? theme.colors.tabBarActive : theme.colors.tabBarInactive}
                />
              </View>
              <AppText
                variant="caption"
                weight={isFocused ? 'bold' : 'medium'}
                tone={isFocused ? 'accent' : 'secondary'}
                align="center"
                numberOfLines={1}
              >
                {label}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderTopWidth: 1,
    paddingTop: 8,
    paddingHorizontal: 8,
  },
  row: {
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    minHeight: 50,
  },
  iconPill: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
