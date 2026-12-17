import {
  CalculationMethod,
  Coordinates,
  Madhab,
  PrayerTimes,
  Qibla,
  type CalculationParameters,
} from 'adhan';
import type {
  DailyPrayerTimesDTO,
  PrayerCalculationMethodId,
  QiblaDirectionDTO,
} from '@wird/shared-types';
import { AppError } from '../../middleware/errorHandler';

const KAABA_LAT = 21.4225;
const KAABA_LNG = 39.8262;

function resolveCalculationParameters(
  methodId: PrayerCalculationMethodId,
  madhab: 'shafi' | 'hanafi',
): CalculationParameters {
  let params: CalculationParameters;
  switch (methodId) {
    case 'EGYPTIAN':
      params = CalculationMethod.Egyptian();
      break;
    case 'UMM_AL_QURA':
      params = CalculationMethod.UmmAlQura();
      break;
    case 'ISNA':
      params = CalculationMethod.NorthAmerica();
      break;
    case 'KARACHI':
      params = CalculationMethod.Karachi();
      break;
    case 'DUBAI':
      params = CalculationMethod.Dubai();
      break;
    case 'QATAR':
      params = CalculationMethod.Qatar();
      break;
    case 'KUWAIT':
      params = CalculationMethod.Kuwait();
      break;
    case 'TURKEY':
      params = CalculationMethod.Turkey();
      break;
    case 'MWL':
    default:
      params = CalculationMethod.MuslimWorldLeague();
      break;
  }

  params.madhab = madhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  return params;
}

export function normalizeCalculationMethod(raw?: string): PrayerCalculationMethodId {
  const upper = (raw ?? 'MWL').toUpperCase();
  const allowed: readonly PrayerCalculationMethodId[] = [
    'EGYPTIAN',
    'MWL',
    'UMM_AL_QURA',
    'ISNA',
    'KARACHI',
    'DUBAI',
    'QATAR',
    'KUWAIT',
    'TURKEY',
  ];
  return allowed.includes(upper as PrayerCalculationMethodId)
    ? (upper as PrayerCalculationMethodId)
    : 'MWL';
}

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function bearingToCardinal(bearing: number): string {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;
  const idx = Math.round((((bearing % 360) + 360) % 360) / 45) % 8;
  return dirs[idx] ?? 'N';
}

function validateCoordinates(lat: number, lng: number): void {
  if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
    throw new AppError(400, 'INVALID_COORDINATES', 'lat must be a finite number between -90 and 90.');
  }
  if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
    throw new AppError(400, 'INVALID_COORDINATES', 'lng must be a finite number between -180 and 180.');
  }
}

export function calculateDailyPrayerTimes(input: {
  lat: number;
  lng: number;
  date?: string;
  method?: string;
  madhab?: string;
}): DailyPrayerTimesDTO {
  validateCoordinates(input.lat, input.lng);

  const parsedDate = input.date ? new Date(input.date) : new Date();
  if (Number.isNaN(parsedDate.getTime())) {
    throw new AppError(400, 'INVALID_DATE', 'date must be a valid ISO date string (YYYY-MM-DD).');
  }

  const calculationMethod = normalizeCalculationMethod(input.method);
  const madhab: 'shafi' | 'hanafi' = input.madhab === 'hanafi' ? 'hanafi' : 'shafi';
  const coords = new Coordinates(input.lat, input.lng);
  const params = resolveCalculationParameters(calculationMethod, madhab);
  const times = new PrayerTimes(coords, parsedDate, params);
  const qiblaBearing = Math.round(Qibla(coords) * 10) / 10;

  return {
    date: parsedDate.toISOString().slice(0, 10),
    latitude: input.lat,
    longitude: input.lng,
    calculationMethod,
    madhab,
    fajr: times.fajr.toISOString(),
    sunrise: times.sunrise.toISOString(),
    dhuhr: times.dhuhr.toISOString(),
    asr: times.asr.toISOString(),
    maghrib: times.maghrib.toISOString(),
    isha: times.isha.toISOString(),
    qiblaBearing,
    source: 'local-adhan-engine',
  };
}

export function calculateQiblaDirection(lat: number, lng: number): QiblaDirectionDTO {
  validateCoordinates(lat, lng);
  const coords = new Coordinates(lat, lng);
  const bearingDegrees = Math.round(Qibla(coords) * 10) / 10;
  return {
    latitude: lat,
    longitude: lng,
    bearingDegrees,
    cardinalDirection: bearingToCardinal(bearingDegrees),
    distanceToKaabaKm: haversineDistanceKm(lat, lng, KAABA_LAT, KAABA_LNG),
    kaabaLatitude: KAABA_LAT,
    kaabaLongitude: KAABA_LNG,
  };
}
