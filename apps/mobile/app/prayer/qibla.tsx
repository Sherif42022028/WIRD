import React, { useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import * as Location from 'expo-location';
import { Accelerometer, Magnetometer } from 'expo-sensors';
import Svg, {
  Circle,
  G,
  Line,
  Polygon,
  Rect,
  Text as SvgText,
} from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import {
  AppCard,
  AppHeader,
  AppText,
  EmptyState,
  IconButton,
  ScreenContainer,
} from '../../src/components';
import { useI18n } from '../../src/i18n/useI18n';
import {
  calculateQiblaInfo,
  resolveActiveCoordinates,
} from '../../src/services/prayerEngine';
import {
  computeQiblaGuidance,
  computeTiltCompensatedHeading,
  smoothHeading,
  type Vector3,
} from '../../src/services/qiblaCompassMath';
import { useAppStore } from '../../src/store/useAppStore';
import { useTheme } from '../../src/theme/ThemeProvider';

const TICK_ANGLES = Array.from({ length: 24 }, (_, idx) => idx * 15);

export default function QiblaCompassScreen(): React.JSX.Element {
  const router = useRouter();
  const { theme, isRtl, rowDirection } = useTheme();
  const { t, interpolate } = useI18n();
  const prayerPreferences = useAppStore((s) => s.prayerPreferences);

  const coords = useMemo(
    () => resolveActiveCoordinates(prayerPreferences),
    [prayerPreferences],
  );

  const qiblaInfo = useMemo(() => {
    if (!coords) return null;
    return calculateQiblaInfo(coords.latitude, coords.longitude);
  }, [coords]);

  const [sensorAvailable, setSensorAvailable] = useState<boolean | null>(null);
  const [heading, setHeading] = useState<number>(0);
  const [usingTrueNorth, setUsingTrueNorth] = useState<boolean>(false);
  const [lowAccuracy, setLowAccuracy] = useState<boolean>(false);
  const [phoneTilted, setPhoneTilted] = useState<boolean>(false);

  const smoothedHeadingRef = useRef<number | null>(null);
  const accelRef = useRef<Vector3 | null>(null);
  const osHeadingActiveRef = useRef<boolean>(false);
  const wasAlignedRef = useRef<boolean>(false);

  useEffect(() => {
    let active = true;
    let magSub: { remove: () => void } | null = null;
    let accSub: { remove: () => void } | null = null;
    let headingSub: Location.LocationSubscription | null = null;

    const pushHeading = (rawDeg: number, fromOsTrueNorth: boolean): void => {
      if (!Number.isFinite(rawDeg)) return;
      const prev = smoothedHeadingRef.current;
      const next = prev === null ? rawDeg : smoothHeading(prev, rawDeg, 0.24);
      smoothedHeadingRef.current = next;
      setHeading(Math.round(next) % 360);
      if (fromOsTrueNorth) {
        setUsingTrueNorth(true);
      }
    };

    const startSensors = async (): Promise<void> => {
      // 1. Try OS native fused True North heading (Android SensorManager + GeomagneticField)
      try {
        headingSub = await Location.watchHeadingAsync((data) => {
          if (!active) return;
          const hasTrue = typeof data.trueHeading === 'number' && data.trueHeading >= 0;
          const hasMag = typeof data.magHeading === 'number' && data.magHeading >= 0;
          if (hasTrue || hasMag) {
            osHeadingActiveRef.current = true;
            setSensorAvailable(true);
            pushHeading(hasTrue ? data.trueHeading : data.magHeading, hasTrue);
            if (typeof data.accuracy === 'number' && data.accuracy > 0 && data.accuracy < 2) {
              setLowAccuracy(true);
            }
          }
        });
      } catch {
        // OS heading unavailable (e.g. no location permission) — fall back to 3D sensor fusion below
      }

      // 2. Always monitor Accelerometer (for flatness/tilt feedback + 3D tilt compensation)
      try {
        const accAvail = await Accelerometer.isAvailableAsync();
        if (active && accAvail) {
          Accelerometer.setUpdateInterval(120);
          accSub = Accelerometer.addListener((acc) => {
            if (!active) return;
            accelRef.current = acc;
            // Phone is nearly vertical if |z| < 0.35 g
            setPhoneTilted(Math.abs(acc.z) < 0.35);
          });
        }
      } catch {
        // Optional accelerometer
      }

      // 3. Monitor Magnetometer for magnetic interference detection + 3D tilt-compensated fallback
      try {
        const magAvail = await Magnetometer.isAvailableAsync();
        if (!active) return;
        if (!magAvail && !osHeadingActiveRef.current) {
          setSensorAvailable(false);
          return;
        }
        if (magAvail) {
          setSensorAvailable(true);
          Magnetometer.setUpdateInterval(80);
          magSub = Magnetometer.addListener((mag) => {
            if (!active) return;
            const magnitude = Math.sqrt(
              mag.x * mag.x + mag.y * mag.y + mag.z * mag.z,
            );
            setLowAccuracy(magnitude < 18 || magnitude > 78);

            // Use 3D tilt-compensated magnetometer heading whenever OS heading isn't driving updates
            if (!osHeadingActiveRef.current) {
              const deg = computeTiltCompensatedHeading(mag, accelRef.current);
              pushHeading(deg, false);
            }
          });
        }
      } catch {
        if (active && !osHeadingActiveRef.current) {
          setSensorAvailable(false);
        }
      }
    };

    void startSensors();

    return () => {
      active = false;
      headingSub?.remove();
      magSub?.remove();
      accSub?.remove();
    };
  }, []);

  const guidance = useMemo(() => {
    if (!qiblaInfo) return null;
    return computeQiblaGuidance(heading, qiblaInfo.bearingDegrees, 5);
  }, [heading, qiblaInfo]);

  const isAligned = Boolean(sensorAvailable && guidance?.direction === 'aligned');

  useEffect(() => {
    if (isAligned && !wasAlignedRef.current) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    wasAlignedRef.current = isAligned;
  }, [isAligned]);

  const cardinals = isRtl
    ? { north: 'ش', east: 'شر', south: 'ج', west: 'غ' }
    : { north: 'N', east: 'E', south: 'S', west: 'W' };

  return (
    <ScreenContainer>
      <AppHeader
        title={t.prayer.qiblaTitle}
        subtitle={coords?.cityLabel ?? t.prayer.qiblaSubtitle}
        showBack
        rightSlot={
          <IconButton
            icon="location-outline"
            accessibilityLabel={t.prayer.settingsTitle}
            onPress={() => router.push('/prayer/settings')}
            variant="surface"
          />
        }
      />

      {!coords || !qiblaInfo || !guidance ? (
        <AppCard variant="elevated" accentBorder>
          <EmptyState
            icon="location-outline"
            title={t.prayer.setupLocationTitle}
            description={t.prayer.setupLocationBody}
            actionLabel={t.prayer.settingsTitle}
            onActionPress={() => router.push('/prayer/settings')}
          />
        </AppCard>
      ) : (
        <>
          {sensorAvailable === false ? (
            <AppCard variant="elevated" accentBorder>
              <EmptyState
                icon="compass-outline"
                title={t.prayer.qiblaNoSensorTitle}
                description={t.prayer.qiblaNoSensorBody}
              />
            </AppCard>
          ) : (
            <AppCard variant="hero" accentBorder padding={18}>
              <View style={styles.compassWrap}>
                {/* Sensor Mode Pill */}
                <View
                  style={[
                    styles.modePill,
                    {
                      flexDirection: rowDirection,
                      backgroundColor: 'rgba(199, 164, 91, 0.14)',
                      borderColor: 'rgba(199, 164, 91, 0.42)',
                    },
                  ]}
                >
                  <Ionicons
                    name={usingTrueNorth ? 'navigate-circle-outline' : 'compass-outline'}
                    size={14}
                    color="#D8BE83"
                  />
                  <AppText variant="caption" weight="semibold" tone="heroAccent">
                    {usingTrueNorth
                      ? t.prayer.qiblaTrueNorthBadge
                      : t.prayer.qiblaMagnetic3dBadge}
                  </AppText>
                </View>

                {/* Compass Dial with Fixed 12-o'clock Phone Aim Pointer + Rotating Kaaba Needle */}
                <Svg width={264} height={264} viewBox="0 0 264 264">
                  {/* Fixed Top Phone Aim Marker (12 o'clock) */}
                  <Polygon
                    points="132,4 124,18 140,18"
                    fill={isAligned ? '#4CAF82' : '#D8BE83'}
                  />

                  {/* Outer Compass Bezel */}
                  <Circle
                    cx={132}
                    cy={136}
                    r={114}
                    stroke={isAligned ? '#4CAF82' : '#C7A45B'}
                    strokeWidth={3}
                    fill="rgba(16, 42, 34, 0.78)"
                  />
                  <Circle
                    cx={132}
                    cy={136}
                    r={94}
                    stroke="rgba(216, 190, 131, 0.28)"
                    strokeWidth={1}
                    fill="none"
                  />

                  {/* Rotated Compass Rose (North tracks real North) */}
                  <G rotation={guidance.dialRotationDeg} origin="132, 136">
                    {TICK_ANGLES.map((deg) => {
                      const isMajor = deg % 90 === 0;
                      const isMid = deg % 45 === 0 && !isMajor;
                      return (
                        <Line
                          key={deg}
                          x1={132}
                          y1={24}
                          x2={132}
                          y2={isMajor ? 34 : isMid ? 31 : 28}
                          stroke={
                            deg === 0
                              ? '#E07A7A'
                              : isMajor
                                ? '#D8BE83'
                                : 'rgba(185, 197, 189, 0.4)'
                          }
                          strokeWidth={isMajor ? 2 : 1}
                          rotation={deg}
                          origin="132, 136"
                        />
                      );
                    })}

                    <SvgText
                      x={132}
                      y={49}
                      fill="#E07A7A"
                      fontSize={14}
                      fontWeight="bold"
                      textAnchor="middle"
                    >
                      {cardinals.north}
                    </SvgText>
                    <SvgText
                      x={222}
                      y={141}
                      fill="#D8BE83"
                      fontSize={13}
                      fontWeight="bold"
                      textAnchor="middle"
                    >
                      {cardinals.east}
                    </SvgText>
                    <SvgText
                      x={132}
                      y={232}
                      fill="#B9C5BD"
                      fontSize={13}
                      textAnchor="middle"
                    >
                      {cardinals.south}
                    </SvgText>
                    <SvgText
                      x={42}
                      y={141}
                      fill="#B9C5BD"
                      fontSize={13}
                      textAnchor="middle"
                    >
                      {cardinals.west}
                    </SvgText>
                  </G>

                  {/* Rotating Qibla Pointer Needle with Kaaba Cube Emblem */}
                  <G rotation={guidance.needleRotationDeg} origin="132, 136">
                    {/* Subtle tail */}
                    <Line
                      x1={132}
                      y1={136}
                      x2={132}
                      y2={176}
                      stroke="rgba(185, 197, 189, 0.35)"
                      strokeWidth={2.5}
                      strokeLinecap="round"
                    />
                    {/* Main Golden/Emerald Qibla Shaft */}
                    <Line
                      x1={132}
                      y1={136}
                      x2={132}
                      y2={64}
                      stroke={isAligned ? '#4CAF82' : '#D8BE83'}
                      strokeWidth={4}
                      strokeLinecap="round"
                    />
                    {/* Arrowhead */}
                    <Polygon
                      points="132,52 124,68 140,68"
                      fill={isAligned ? '#4CAF82' : '#C7A45B'}
                    />
                    {/* Miniature Kaaba Emblem at Tip */}
                    <Rect
                      x={122}
                      y={32}
                      width={20}
                      height={18}
                      rx={3}
                      fill="#121212"
                      stroke={isAligned ? '#4CAF82' : '#D8BE83'}
                      strokeWidth={1.6}
                    />
                    <Line
                      x1={122}
                      y1={38}
                      x2={142}
                      y2={38}
                      stroke="#D8BE83"
                      strokeWidth={2}
                    />
                  </G>

                  {/* Center Pivot */}
                  <Circle
                    cx={132}
                    cy={136}
                    r={9}
                    fill={isAligned ? '#4CAF82' : '#C7A45B'}
                    stroke="#0B211B"
                    strokeWidth={2}
                  />
                </Svg>

                {/* Live Directional Turn Pill */}
                <View
                  style={[
                    styles.guidancePill,
                    {
                      flexDirection: rowDirection,
                      backgroundColor: isAligned
                        ? 'rgba(76, 175, 130, 0.22)'
                        : 'rgba(199, 164, 91, 0.16)',
                      borderColor: isAligned
                        ? 'rgba(76, 175, 130, 0.65)'
                        : 'rgba(199, 164, 91, 0.48)',
                    },
                  ]}
                >
                  <Ionicons
                    name={
                      isAligned
                        ? 'checkmark-circle'
                        : guidance.direction === 'right'
                          ? 'return-up-forward'
                          : 'return-up-back'
                    }
                    size={20}
                    color={isAligned ? '#4CAF82' : '#D8BE83'}
                  />
                  <AppText
                    variant="h4"
                    weight="bold"
                    tone={isAligned ? 'success' : 'heroAccent'}
                    align="center"
                  >
                    {isAligned
                      ? t.prayer.qiblaAligned
                      : guidance.direction === 'right'
                        ? interpolate(t.prayer.qiblaTurnRight, {
                            deg: guidance.absTurnDeg,
                          })
                        : interpolate(t.prayer.qiblaTurnLeft, {
                            deg: guidance.absTurnDeg,
                          })}
                  </AppText>
                </View>

                <AppText variant="caption" tone="heroSecondary" align="center">
                  {t.prayer.qiblaAlignHint}
                </AppText>
              </View>
            </AppCard>
          )}

          {phoneTilted && sensorAvailable ? (
            <AppCard variant="subtle" accentBorder padding={12}>
              <View style={[styles.warnRow, { flexDirection: rowDirection }]}>
                <Ionicons
                  name="phone-portrait-outline"
                  size={18}
                  color={theme.colors.accent}
                />
                <AppText variant="caption" tone="accent" style={styles.flex1}>
                  {t.prayer.qiblaHoldFlatHint}
                </AppText>
              </View>
            </AppCard>
          ) : null}

          {lowAccuracy && sensorAvailable ? (
            <AppCard variant="subtle" accentBorder padding={12}>
              <View style={[styles.warnRow, { flexDirection: rowDirection }]}>
                <Ionicons
                  name="warning-outline"
                  size={18}
                  color={theme.colors.statusWarning}
                />
                <AppText variant="caption" tone="warning" style={styles.flex1}>
                  {t.prayer.qiblaLowAccuracy}
                </AppText>
              </View>
            </AppCard>
          ) : null}

          {/* Exact Bearing, Live Phone Heading & Kaaba Distance */}
          <View style={[styles.statsRow, { flexDirection: rowDirection }]}>
            <AppCard variant="elevated" style={styles.flex1} padding={12}>
              <AppText variant="caption" tone="secondary">
                {t.prayer.qiblaBearingLabel}
              </AppText>
              <AppText variant="h4" weight="bold" tone="accent">
                {`${qiblaInfo.bearingDegrees}° ${qiblaInfo.cardinalDirection}`}
              </AppText>
            </AppCard>

            <AppCard variant="elevated" style={styles.flex1} padding={12}>
              <AppText variant="caption" tone="secondary">
                {t.prayer.qiblaCurrentHeading}
              </AppText>
              <AppText variant="h4" weight="bold" tone="primary">
                {`${heading}°`}
              </AppText>
            </AppCard>
          </View>

          <AppCard variant="elevated" padding={14}>
            <View style={[styles.distanceRow, { flexDirection: rowDirection }]}>
              <AppText variant="caption" tone="secondary">
                {t.prayer.qiblaDistanceLabel}
              </AppText>
              <AppText variant="h4" weight="bold" tone="accent">
                {`${qiblaInfo.distanceToKaabaKm.toLocaleString()} ${t.prayer.kmUnit}`}
              </AppText>
            </View>
          </AppCard>

          {/* Calibration Guidance */}
          <AppCard variant="subtle" padding={14}>
            <AppText variant="label" weight="bold" tone="accent">
              {t.prayer.qiblaCalibrateTitle}
            </AppText>
            <AppText variant="caption" tone="secondary">
              {t.prayer.qiblaCalibrateBody}
            </AppText>
          </AppCard>
        </>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  compassWrap: {
    alignItems: 'center',
    gap: 12,
  },
  modePill: {
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  guidancePill: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  warnRow: {
    alignItems: 'center',
    gap: 8,
  },
  statsRow: {
    gap: 10,
  },
  distanceRow: {
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  flex1: {
    flex: 1,
  },
});
