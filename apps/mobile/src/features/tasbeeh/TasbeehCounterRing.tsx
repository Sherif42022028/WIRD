import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { AppText } from '../../components';
import { useTheme } from '../../theme/ThemeProvider';

interface TasbeehCounterRingProps {
  count: number;
  target: number;
  tapHint: string;
  targetReachedLabel: string;
  onTap: () => void;
}

const RING_SIZE = 232;
const STROKE_WIDTH = 10;
const RADIUS = (RING_SIZE - STROKE_WIDTH) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function TasbeehCounterRing({
  count,
  target,
  tapHint,
  targetReachedLabel,
  onTap,
}: TasbeehCounterRingProps): React.JSX.Element {
  const { theme } = useTheme();
  const scale = useSharedValue(1);

  const progress = Math.min(1, target > 0 ? (count % target === 0 && count > 0 ? 1 : (count % target) / target) : 0);
  const strokeDashoffset = CIRCUMFERENCE * (1 - progress);
  const reachedTarget = count > 0 && count >= target;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const handlePress = (): void => {
    scale.value = withSequence(
      withTiming(0.95, { duration: 70 }),
      withTiming(1, { duration: 120 }),
    );
    onTap();
  };

  return (
    <View style={styles.wrapper}>
      <Animated.View style={animatedStyle}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${tapHint}: ${count} / ${target}`}
          onPress={handlePress}
          style={[
            styles.circleButton,
            theme.elevation.floating,
            {
              backgroundColor: theme.colors.surface,
              borderColor: reachedTarget ? theme.colors.accent : theme.colors.goldBorder,
            },
          ]}
        >
          <Svg width={RING_SIZE} height={RING_SIZE} style={styles.svgOverlay}>
            <Circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RADIUS}
              stroke={theme.colors.border}
              strokeWidth={STROKE_WIDTH}
              fill="none"
            />
            <Circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RADIUS}
              stroke={reachedTarget ? theme.colors.statusSuccess : theme.colors.accent}
              strokeWidth={STROKE_WIDTH}
              strokeDasharray={`${CIRCUMFERENCE} ${CIRCUMFERENCE}`}
              strokeDashoffset={strokeDashoffset}
              strokeLinecap="round"
              rotation="-90"
              origin={`${RING_SIZE / 2}, ${RING_SIZE / 2}`}
              fill="none"
            />
          </Svg>

          <View style={styles.centerContent}>
            <AppText
              variant="h1"
              weight="bold"
              tone={reachedTarget ? 'success' : 'accent'}
              align="center"
              style={styles.countDigits}
            >
              {String(count)}
            </AppText>
            <AppText variant="label" weight="semibold" tone="secondary" align="center">
              {`/ ${target}`}
            </AppText>
            <AppText
              variant="caption"
              weight="semibold"
              tone={reachedTarget ? 'success' : 'muted'}
              align="center"
            >
              {reachedTarget ? targetReachedLabel : tapHint}
            </AppText>
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
  },
  circleButton: {
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  svgOverlay: {
    position: 'absolute',
  },
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 20,
  },
  countDigits: {
    fontSize: 48,
    lineHeight: 58,
  },
});
