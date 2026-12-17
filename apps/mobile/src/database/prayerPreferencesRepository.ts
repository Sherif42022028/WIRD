import type {
  PrayerAdjustmentsDTO,
  PrayerCalculationMethodId,
} from '@wird/shared-types';
import { initializeDatabase } from './sqlite';

export type CalculationMethodId = PrayerCalculationMethodId;
export type MadhabId = 'shafi' | 'hanafi';

export interface LocalPrayerPreferences {
  calculationMethod: CalculationMethodId;
  madhab: MadhabId;
  manualAdjustments: PrayerAdjustmentsDTO;
  cityName: string | null;
  latitude: number | null;
  longitude: number | null;
  updatedAt: string;
}

interface RawPrayerPrefRow {
  calculation_method: string;
  madhab: string;
  manual_adjustments_json: string | null;
  city_name: string | null;
  latitude: number | null;
  longitude: number | null;
  updated_at: string;
}

const VALID_METHODS: readonly CalculationMethodId[] = [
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

function parseAdjustments(raw: string | null): PrayerAdjustmentsDTO {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as PrayerAdjustmentsDTO;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export async function getPrayerPreferences(): Promise<LocalPrayerPreferences> {
  const db = await initializeDatabase();
  const row = await db.getFirstAsync<RawPrayerPrefRow>(
    `SELECT calculation_method, madhab, manual_adjustments_json, city_name, latitude, longitude, updated_at
     FROM prayer_preferences WHERE id = 1;`,
  );

  if (!row) {
    return {
      calculationMethod: 'EGYPTIAN',
      madhab: 'shafi',
      manualAdjustments: {},
      cityName: null,
      latitude: null,
      longitude: null,
      updatedAt: new Date().toISOString(),
    };
  }

  const method = VALID_METHODS.includes(row.calculation_method as CalculationMethodId)
    ? (row.calculation_method as CalculationMethodId)
    : 'MWL';

  return {
    calculationMethod: method,
    madhab: row.madhab === 'hanafi' ? 'hanafi' : 'shafi',
    manualAdjustments: parseAdjustments(row.manual_adjustments_json),
    cityName: row.city_name && row.city_name.trim().length > 0 ? row.city_name : null,
    latitude: row.latitude ?? null,
    longitude: row.longitude ?? null,
    updatedAt: row.updated_at,
  };
}

export async function updatePrayerPreferences(
  patch: Partial<Omit<LocalPrayerPreferences, 'updatedAt'>>,
): Promise<LocalPrayerPreferences> {
  const db = await initializeDatabase();
  const current = await getPrayerPreferences();

  const normalizedCity =
    patch.cityName !== undefined
      ? patch.cityName && patch.cityName.trim().length > 0
        ? patch.cityName.trim()
        : null
      : current.cityName;

  const next: LocalPrayerPreferences = {
    calculationMethod: patch.calculationMethod ?? current.calculationMethod,
    madhab: patch.madhab ?? current.madhab,
    manualAdjustments: patch.manualAdjustments ?? current.manualAdjustments,
    cityName: normalizedCity,
    latitude: patch.latitude !== undefined ? patch.latitude : current.latitude,
    longitude: patch.longitude !== undefined ? patch.longitude : current.longitude,
    updatedAt: new Date().toISOString(),
  };

  await db.runAsync(
    `UPDATE prayer_preferences
     SET calculation_method = ?, madhab = ?, manual_adjustments_json = ?,
         city_name = ?, latitude = ?, longitude = ?, updated_at = ?
     WHERE id = 1;`,
    next.calculationMethod,
    next.madhab,
    JSON.stringify(next.manualAdjustments),
    next.cityName,
    next.latitude,
    next.longitude,
    next.updatedAt,
  );

  return next;
}
