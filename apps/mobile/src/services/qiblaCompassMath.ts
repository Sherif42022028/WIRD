export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

export type QiblaTurnDirection = 'aligned' | 'right' | 'left';

export interface QiblaGuidance {
  relativeTurnDeg: number;
  absTurnDeg: number;
  direction: QiblaTurnDirection;
  needleRotationDeg: number;
  dialRotationDeg: number;
}

export function normalizeAngle(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

/**
 * Signed shortest angular difference from `fromDeg` to `toDeg` in (-180, +180].
 * Positive => turn clockwise (right); Negative => turn counter-clockwise (left).
 */
export function shortestDeltaDegrees(fromDeg: number, toDeg: number): number {
  const diff = normalizeAngle(toDeg - fromDeg);
  return diff > 180 ? diff - 360 : diff;
}

/**
 * Wrap-safe circular exponential smoothing (handles 359° <-> 0° seamlessly).
 */
export function smoothHeading(
  prevDeg: number,
  targetDeg: number,
  alpha = 0.22,
): number {
  const delta = shortestDeltaDegrees(prevDeg, targetDeg);
  return normalizeAngle(prevDeg + delta * alpha);
}

/**
 * Computes 3D tilt-compensated compass heading (0° = North, 90° = East, 180° = South, 270° = West)
 * matching Android AOSP `SensorManager.getRotationMatrix` + `SensorManager.getOrientation`.
 *
 * Device coordinate frame (portrait, screen facing user):
 *   +X: Right edge of device
 *   +Y: Top edge of device (forward pointing direction)
 *   +Z: Out of screen toward sky
 *
 * When `accel` is null or near free-fall, falls back to the exact flat-plane formula
 * `atan2(-mag.x, mag.y)` (fixes the mirrored East/West bug of `90 - atan2(y, x)`).
 */
export function computeTiltCompensatedHeading(
  mag: Vector3,
  accel: Vector3 | null,
): number {
  if (accel) {
    const ax = accel.x;
    const ay = accel.y;
    const az = accel.z;
    const normA = Math.sqrt(ax * ax + ay * ay + az * az);

    if (normA > 0.2) {
      // H = E x A (points East in device coordinates)
      const hx = mag.y * az - mag.z * ay;
      const hy = mag.z * ax - mag.x * az;
      const hz = mag.x * ay - mag.y * ax;
      const normH = Math.sqrt(hx * hx + hy * hy + hz * hz);

      if (normH > 0.1) {
        const invH = 1 / normH;
        const Hx = hx * invH;
        const Hy = hy * invH;
        const Hz = hz * invH;

        const invA = 1 / normA;
        const Ax = ax * invA;
        const Ay = ay * invA;
        const Az = az * invA;

        // M = A x H (points Magnetic North in device coordinates)
        const My = Az * Hx - Ax * Hz;

        // Azimuth = atan2(R[0][1], R[1][1]) = atan2(Hy, My)
        const azimuthRad = Math.atan2(Hy, My);
        return normalizeAngle((azimuthRad * 180) / Math.PI);
      }
    }
  }

  // Exact flat-phone Android magnetometer heading:
  // Facing North: mag = (0, +B) -> atan2(0, +B) = 0°
  // Facing East:  mag = (-B, 0) -> atan2(+B, 0) = 90°
  // Facing South: mag = (0, -B) -> atan2(0, -B) = 180°
  // Facing West:  mag = (+B, 0) -> atan2(-B, 0) = 270°
  return normalizeAngle((Math.atan2(-mag.x, mag.y) * 180) / Math.PI);
}

/**
 * Computes turn direction, degree delta, and SVG dial/needle rotations
 * for aligning the top of the phone toward the Kaaba bearing.
 */
export function computeQiblaGuidance(
  headingDeg: number,
  qiblaBearingDeg: number,
  toleranceDeg = 5,
): QiblaGuidance {
  const relativeTurnDeg = shortestDeltaDegrees(headingDeg, qiblaBearingDeg);
  const absTurnDeg = Math.round(Math.abs(relativeTurnDeg));
  const direction: QiblaTurnDirection =
    absTurnDeg <= toleranceDeg
      ? 'aligned'
      : relativeTurnDeg > 0
        ? 'right'
        : 'left';

  return {
    relativeTurnDeg: Math.round(relativeTurnDeg),
    absTurnDeg,
    direction,
    needleRotationDeg: normalizeAngle(qiblaBearingDeg - headingDeg),
    dialRotationDeg: normalizeAngle(-headingDeg),
  };
}
