import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { palette } from '@wird/design-tokens';
import { AppText } from './AppText';
import { WirdLogo } from './WirdLogo';

interface AnimatedSplashProps {
  ready: boolean;
  onFinished: () => void;
}

/**
 * Polished, restrained WIRD splash overlay.
 * Displays the official emerald background, gold geometric mark, Arabic name (وِرد),
 * and tagline (اجعل للخير وِردًا كل يوم), then smoothly fades out once bootstrap completes.
 */
export function AnimatedSplash({
  ready,
  onFinished,
}: AnimatedSplashProps): React.JSX.Element {
  const containerOpacity = useSharedValue(1);
  const contentOpacity = useSharedValue(0);
  const contentScale = useSharedValue(0.92);

  useEffect(() => {
    contentOpacity.value = withTiming(1, {
      duration: 420,
      easing: Easing.out(Easing.cubic),
    });
    contentScale.value = withTiming(1, {
      duration: 460,
      easing: Easing.out(Easing.cubic),
    });
  }, [contentOpacity, contentScale]);

  useEffect(() => {
    if (!ready) {
      return;
    }

    containerOpacity.value = withDelay(
      620,
      withTiming(
        0,
        { duration: 320, easing: Easing.inOut(Easing.quad) },
        (finished) => {
          if (finished) {
            runOnJS(onFinished)();
          }
        },
      ),
    );
  }, [ready, containerOpacity, onFinished]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: containerOpacity.value,
  }));

  const contentStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.value,
    transform: [{ scale: contentScale.value }],
  }));

  return (
    <Animated.View style={[styles.overlay, containerStyle]} pointerEvents="auto">
      <Animated.View style={[styles.centerBlock, contentStyle]}>
        <WirdLogo size={84} color={palette.mutedGold} accentColor={palette.softGold} />
        <View style={styles.titleBlock}>
          <AppText
            variant="h1"
            weight="bold"
            tone="heroAccent"
            align="center"
            style={styles.arabicBrand}
          >
            وِرد
          </AppText>
          <View style={styles.goldRule} />
          <AppText variant="body" tone="heroSecondary" align="center">
            اجعل للخير وِردًا كل يوم
          </AppText>
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: palette.primaryBackground,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
    paddingHorizontal: 32,
  },
  centerBlock: {
    alignItems: 'center',
    gap: 20,
  },
  titleBlock: {
    alignItems: 'center',
    gap: 10,
  },
  arabicBrand: {
    fontSize: 38,
    lineHeight: 54,
  },
  goldRule: {
    width: 44,
    height: 1.5,
    backgroundColor: palette.mutedGold,
    opacity: 0.75,
  },
});
