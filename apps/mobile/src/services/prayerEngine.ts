import {
  CalculationMethod,
  Coordinates,
  Madhab,
  PrayerTimes,
  Qibla,
  type CalculationParameters,
} from 'adhan';
import type {
  AppLanguage,
  PrayerAdjustmentsDTO,
  PrayerCalculationMethodId,
  PrayerName,
  QiblaDirectionDTO,
} from '@wird/shared-types';
import type { LocalPrayerPreferences } from '../database/prayerPreferencesRepository';

const KAABA_LAT = 21.4225;
const KAABA_LNG = 39.8262;

export interface CityPreset {
  id: string;
  nameAr: string;
  nameEn: string;
  countryAr: string;
  countryEn: string;
  latitude: number;
  longitude: number;
  defaultMethod: PrayerCalculationMethodId;
}

export const MAJOR_CITIES: readonly CityPreset[] = [
  { id: 'cairo', nameAr: 'القاهرة', nameEn: 'Cairo', countryAr: 'مصر', countryEn: 'Egypt', latitude: 30.0444, longitude: 31.2357, defaultMethod: 'EGYPTIAN' },
  { id: 'alexandria', nameAr: 'الإسكندرية', nameEn: 'Alexandria', countryAr: 'مصر', countryEn: 'Egypt', latitude: 31.2001, longitude: 29.9187, defaultMethod: 'EGYPTIAN' },
  { id: 'giza', nameAr: 'الجيزة', nameEn: 'Giza', countryAr: 'مصر', countryEn: 'Egypt', latitude: 30.0131, longitude: 31.2089, defaultMethod: 'EGYPTIAN' },
  { id: 'mansoura', nameAr: 'المنصورة', nameEn: 'Mansoura', countryAr: 'مصر', countryEn: 'Egypt', latitude: 31.0409, longitude: 31.3785, defaultMethod: 'EGYPTIAN' },
  { id: 'makkah', nameAr: 'مكة المكرمة', nameEn: 'Makkah', countryAr: 'السعودية', countryEn: 'Saudi Arabia', latitude: 21.4225, longitude: 39.8262, defaultMethod: 'UMM_AL_QURA' },
  { id: 'madinah', nameAr: 'المدينة المنورة', nameEn: 'Madinah', countryAr: 'السعودية', countryEn: 'Saudi Arabia', latitude: 24.4672, longitude: 39.6112, defaultMethod: 'UMM_AL_QURA' },
  { id: 'riyadh', nameAr: 'الرياض', nameEn: 'Riyadh', countryAr: 'السعودية', countryEn: 'Saudi Arabia', latitude: 24.7136, longitude: 46.6753, defaultMethod: 'UMM_AL_QURA' },
  { id: 'jeddah', nameAr: 'جدة', nameEn: 'Jeddah', countryAr: 'السعودية', countryEn: 'Saudi Arabia', latitude: 21.5433, longitude: 39.1728, defaultMethod: 'UMM_AL_QURA' },
  { id: 'dubai', nameAr: 'دبي', nameEn: 'Dubai', countryAr: 'الإمارات', countryEn: 'UAE', latitude: 25.2048, longitude: 55.2708, defaultMethod: 'DUBAI' },
  { id: 'abudhabi', nameAr: 'أبو ظبي', nameEn: 'Abu Dhabi', countryAr: 'الإمارات', countryEn: 'UAE', latitude: 24.4539, longitude: 54.3773, defaultMethod: 'DUBAI' },
  { id: 'kuwait', nameAr: 'الكويت', nameEn: 'Kuwait City', countryAr: 'الكويت', countryEn: 'Kuwait', latitude: 29.3759, longitude: 47.9774, defaultMethod: 'KUWAIT' },
  { id: 'doha', nameAr: 'الدوحة', nameEn: 'Doha', countryAr: 'قطر', countryEn: 'Qatar', latitude: 25.2854, longitude: 51.531, defaultMethod: 'QATAR' },
  { id: 'amman', nameAr: 'عمّان', nameEn: 'Amman', countryAr: 'الأردن', countryEn: 'Jordan', latitude: 31.9454, longitude: 35.9284, defaultMethod: 'MWL' },
  { id: 'jerusalem', nameAr: 'القدس', nameEn: 'Jerusalem', countryAr: 'فلسطين', countryEn: 'Palestine', latitude: 31.7683, longitude: 35.2137, defaultMethod: 'EGYPTIAN' },
  { id: 'casablanca', nameAr: 'الدار البيضاء', nameEn: 'Casablanca', countryAr: 'المغرب', countryEn: 'Morocco', latitude: 33.5731, longitude: -7.5898, defaultMethod: 'MWL' },
  { id: 'tunis', nameAr: 'تونس', nameEn: 'Tunis', countryAr: 'تونس', countryEn: 'Tunisia', latitude: 36.8065, longitude: 10.1815, defaultMethod: 'MWL' },
  { id: 'algiers', nameAr: 'الجزائر', nameEn: 'Algiers', countryAr: 'الجزائر', countryEn: 'Algeria', latitude: 36.7538, longitude: 3.0588, defaultMethod: 'MWL' },
  { id: 'istanbul', nameAr: 'إسطنبول', nameEn: 'Istanbul', countryAr: 'تركيا', countryEn: 'Turkey', latitude: 41.0082, longitude: 28.9784, defaultMethod: 'TURKEY' },
  { id: 'london', nameAr: 'لندن', nameEn: 'London', countryAr: 'بريطانيا', countryEn: 'UK', latitude: 51.5074, longitude: -0.1278, defaultMethod: 'MWL' },
  { id: 'newyork', nameAr: 'نيويورك', nameEn: 'New York', countryAr: 'أمريكا', countryEn: 'USA', latitude: 40.7128, longitude: -74.006, defaultMethod: 'ISNA' },
  { id: 'toronto', nameAr: 'تورونتو', nameEn: 'Toronto', countryAr: 'كندا', countryEn: 'Canada', latitude: 43.6532, longitude: -79.3832, defaultMethod: 'ISNA' },
  { id: 'kualalumpur', nameAr: 'كوالالمبور', nameEn: 'Kuala Lumpur', countryAr: 'ماليزيا', countryEn: 'Malaysia', latitude: 3.139, longitude: 101.6869, defaultMethod: 'MWL' },
  { id: 'jakarta', nameAr: 'جاكرتا', nameEn: 'Jakarta', countryAr: 'إندونيسيا', countryEn: 'Indonesia', latitude: -6.2088, longitude: 106.8456, defaultMethod: 'MWL' },
  { id: 'karachi', nameAr: 'كراتشي', nameEn: 'Karachi', countryAr: 'باكستان', countryEn: 'Pakistan', latitude: 24.8607, longitude: 67.0011, defaultMethod: 'KARACHI' },
];

export interface CalculatedDayPrayers {
  date: Date;
  dateKey: string;
  fajr: Date;
  sunrise: Date;
  dhuhr: Date;
  asr: Date;
  maghrib: Date;
  isha: Date;
}

export interface NextPrayerInfo {
  name: PrayerName;
  time: Date;
  remainingSeconds: number;
  formattedCountdown: string;
  isTomorrow: boolean;
}

function buildAdhanParams(
  method: PrayerCalculationMethodId,
  madhab: 'shafi' | 'hanafi',
  adjustments: PrayerAdjustmentsDTO = {},
): CalculationParameters {
  let params: CalculationParameters;
  switch (method) {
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
  params.adjustments = {
    fajr: adjustments.fajr ?? 0,
    sunrise: adjustments.sunrise ?? 0,
    dhuhr: adjustments.dhuhr ?? 0,
    asr: adjustments.asr ?? 0,
    maghrib: adjustments.maghrib ?? 0,
    isha: adjustments.isha ?? 0,
  };
  return params;
}

export function findCityPresetByName(query: string | null | undefined): CityPreset | null {
  if (!query) return null;
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return null;
  return (
    MAJOR_CITIES.find(
      (c) =>
        c.nameAr.includes(trimmed) ||
        c.nameEn.toLowerCase().includes(trimmed) ||
        c.id === trimmed,
    ) ?? null
  );
}

export function resolveActiveCoordinates(
  prefs: LocalPrayerPreferences | null,
): { latitude: number; longitude: number; cityLabel: string | null } | null {
  if (!prefs) return null;
  if (
    typeof prefs.latitude === 'number' &&
    typeof prefs.longitude === 'number' &&
    Number.isFinite(prefs.latitude) &&
    Number.isFinite(prefs.longitude)
  ) {
    return {
      latitude: prefs.latitude,
      longitude: prefs.longitude,
      cityLabel: prefs.cityName,
    };
  }
  const matchedCity = findCityPresetByName(prefs.cityName);
  if (matchedCity) {
    return {
      latitude: matchedCity.latitude,
      longitude: matchedCity.longitude,
      cityLabel: matchedCity.nameAr,
    };
  }
  return null;
}

export function calculateDayPrayers(
  date: Date,
  coords: { latitude: number; longitude: number },
  method: PrayerCalculationMethodId,
  madhab: 'shafi' | 'hanafi',
  adjustments?: PrayerAdjustmentsDTO,
): CalculatedDayPrayers {
  const adhanCoords = new Coordinates(coords.latitude, coords.longitude);
  const params = buildAdhanParams(method, madhab, adjustments);
  const times = new PrayerTimes(adhanCoords, date, params);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');

  return {
    date,
    dateKey: `${y}-${m}-${d}`,
    fajr: times.fajr,
    sunrise: times.sunrise,
    dhuhr: times.dhuhr,
    asr: times.asr,
    maghrib: times.maghrib,
    isha: times.isha,
  };
}

export function calculateMonthlyTimetable(
  year: number,
  monthIndexZeroBased: number,
  coords: { latitude: number; longitude: number },
  method: PrayerCalculationMethodId,
  madhab: 'shafi' | 'hanafi',
  adjustments?: PrayerAdjustmentsDTO,
): CalculatedDayPrayers[] {
  const daysInMonth = new Date(year, monthIndexZeroBased + 1, 0).getDate();
  const results: CalculatedDayPrayers[] = [];
  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, monthIndexZeroBased, day, 12, 0, 0);
    results.push(calculateDayPrayers(d, coords, method, madhab, adjustments));
  }
  return results;
}

export function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getNextPrayer(
  now: Date,
  coords: { latitude: number; longitude: number },
  method: PrayerCalculationMethodId,
  madhab: 'shafi' | 'hanafi',
  adjustments?: PrayerAdjustmentsDTO,
): NextPrayerInfo {
  const today = calculateDayPrayers(now, coords, method, madhab, adjustments);
  const schedule: readonly { name: PrayerName; time: Date }[] = [
    { name: 'fajr', time: today.fajr },
    { name: 'sunrise', time: today.sunrise },
    { name: 'dhuhr', time: today.dhuhr },
    { name: 'asr', time: today.asr },
    { name: 'maghrib', time: today.maghrib },
    { name: 'isha', time: today.isha },
  ];

  const nowMs = now.getTime();
  for (const entry of schedule) {
    if (entry.time.getTime() > nowMs) {
      const remainingSeconds = Math.max(0, Math.floor((entry.time.getTime() - nowMs) / 1000));
      return {
        name: entry.name,
        time: entry.time,
        remainingSeconds,
        formattedCountdown: formatCountdown(remainingSeconds),
        isTomorrow: false,
      };
    }
  }

  // After Isha — roll over to tomorrow's Fajr
  const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12, 0, 0);
  const tomorrowTimes = calculateDayPrayers(tomorrow, coords, method, madhab, adjustments);
  const remainingSeconds = Math.max(
    0,
    Math.floor((tomorrowTimes.fajr.getTime() - nowMs) / 1000),
  );
  return {
    name: 'fajr',
    time: tomorrowTimes.fajr,
    remainingSeconds,
    formattedCountdown: formatCountdown(remainingSeconds),
    isTomorrow: true,
  };
}

/**
 * Formats a Date into deterministic 12-hour clock format across all Android OEMs:
 *   Arabic:  "5:14 ص" / "12:05 م" / "6:31 م"
 *   English: "5:14 AM" / "12:05 PM" / "6:31 PM"
 */
export function formatPrayerClock(date: Date, language: AppLanguage): string {
  const h = date.getHours();
  const m = String(date.getMinutes()).padStart(2, '0');
  const suffix = h >= 12 ? (language === 'ar' ? 'م' : 'PM') : language === 'ar' ? 'ص' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${m} ${suffix}`;
}

/**
 * Formats a stored "HH:mm" string (e.g. "17:30", "06:30") into natural 12-hour display.
 */
export function formatHHMM12Hour(hhmm: string, language: AppLanguage): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Math.max(0, Math.min(23, Number(hStr) || 0));
  const m = String(Math.max(0, Math.min(59, Number(mStr) || 0))).padStart(2, '0');
  const suffix = h >= 12 ? (language === 'ar' ? 'م' : 'PM') : language === 'ar' ? 'ص' : 'AM';
  const h12 = h % 12 || 12;
  return `${h12}:${m} ${suffix}`;
}

export function calculateQiblaInfo(latitude: number, longitude: number): QiblaDirectionDTO {
  const coords = new Coordinates(latitude, longitude);
  const bearingDegrees = Math.round(Qibla(coords) * 10) / 10;

  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(KAABA_LAT - latitude);
  const dLng = toRad(KAABA_LNG - longitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(latitude)) * Math.cos(toRad(KAABA_LAT)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distanceToKaabaKm = Math.round(R * c);

  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'] as const;
  const cardinalDirection = dirs[Math.round((((bearingDegrees % 360) + 360) % 360) / 45) % 8] ?? 'N';

  return {
    latitude,
    longitude,
    bearingDegrees,
    cardinalDirection,
    distanceToKaabaKm,
    kaabaLatitude: KAABA_LAT,
    kaabaLongitude: KAABA_LNG,
  };
}
