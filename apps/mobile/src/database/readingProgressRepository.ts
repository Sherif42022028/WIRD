import { initializeDatabase } from './sqlite';

export interface QuranReadingState {
  lastSurahId: number | null;
  lastSurahNameAr: string | null;
  lastSurahNameEn: string | null;
  lastAyahNumber: number | null;
  lastVerseKey: string | null;
  lastPageNumber: number | null;
  lastJuzNumber: number | null;
  selectedTranslationId: number | null;
  selectedTafsirId: number | null;
  updatedAt: string | null;
}

export interface ReadingHistoryEntry {
  id: string;
  startAyah: number;
  endAyah: number;
  duration: number;
  createdAt: string;
}

interface RawReadingStateRow {
  last_surah_id: number | null;
  last_surah_name_ar: string | null;
  last_surah_name_en: string | null;
  last_ayah_number: number | null;
  last_verse_key: string | null;
  last_page_number: number | null;
  last_juz_number: number | null;
  selected_translation_id: number | null;
  selected_tafsir_id: number | null;
  updated_at: string;
}

export async function getQuranReadingState(): Promise<QuranReadingState> {
  const db = await initializeDatabase();
  const row = await db.getFirstAsync<RawReadingStateRow>(
    'SELECT * FROM quran_reading_state WHERE id = 1;',
  );

  if (!row) {
    return {
      lastSurahId: null,
      lastSurahNameAr: null,
      lastSurahNameEn: null,
      lastAyahNumber: null,
      lastVerseKey: null,
      lastPageNumber: null,
      lastJuzNumber: null,
      selectedTranslationId: null,
      selectedTafsirId: null,
      updatedAt: null,
    };
  }

  return {
    lastSurahId: row.last_surah_id,
    lastSurahNameAr: row.last_surah_name_ar,
    lastSurahNameEn: row.last_surah_name_en,
    lastAyahNumber: row.last_ayah_number,
    lastVerseKey: row.last_verse_key,
    lastPageNumber: row.last_page_number,
    lastJuzNumber: row.last_juz_number,
    selectedTranslationId: row.selected_translation_id,
    selectedTafsirId: row.selected_tafsir_id,
    updatedAt: row.updated_at,
  };
}

export async function saveLastReadingPosition(input: {
  surahId: number;
  surahNameAr?: string | null;
  surahNameEn?: string | null;
  ayahNumber: number;
  verseKey: string;
  pageNumber?: number | null;
  juzNumber?: number | null;
}): Promise<QuranReadingState> {
  const db = await initializeDatabase();
  const now = new Date().toISOString();

  await db.runAsync(
    `INSERT INTO quran_reading_state (
      id, last_surah_id, last_surah_name_ar, last_surah_name_en,
      last_ayah_number, last_verse_key, last_page_number, last_juz_number, updated_at
    ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      last_surah_id = excluded.last_surah_id,
      last_surah_name_ar = COALESCE(excluded.last_surah_name_ar, quran_reading_state.last_surah_name_ar),
      last_surah_name_en = COALESCE(excluded.last_surah_name_en, quran_reading_state.last_surah_name_en),
      last_ayah_number = excluded.last_ayah_number,
      last_verse_key = excluded.last_verse_key,
      last_page_number = COALESCE(excluded.last_page_number, quran_reading_state.last_page_number),
      last_juz_number = COALESCE(excluded.last_juz_number, quran_reading_state.last_juz_number),
      updated_at = excluded.updated_at;`,
    input.surahId,
    input.surahNameAr ?? null,
    input.surahNameEn ?? null,
    input.ayahNumber,
    input.verseKey,
    input.pageNumber ?? null,
    input.juzNumber ?? null,
    now,
  );

  return getQuranReadingState();
}

export async function saveSelectedTranslation(translationId: number | null): Promise<void> {
  const db = await initializeDatabase();
  const now = new Date().toISOString();
  await db.runAsync(
    `UPDATE quran_reading_state SET selected_translation_id = ?, updated_at = ? WHERE id = 1;`,
    translationId,
    now,
  );
}

export async function saveSelectedTafsir(tafsirId: number | null): Promise<void> {
  const db = await initializeDatabase();
  const now = new Date().toISOString();
  await db.runAsync(
    `UPDATE quran_reading_state SET selected_tafsir_id = ?, updated_at = ? WHERE id = 1;`,
    tafsirId,
    now,
  );
}

export async function recordReadingSession(input: {
  startAyah: number;
  endAyah: number;
  durationSeconds: number;
}): Promise<void> {
  const db = await initializeDatabase();
  const now = new Date().toISOString();
  const id = `rs_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  await db.runAsync(
    `INSERT INTO reading_sessions (id, start_ayah, end_ayah, duration, created_at)
     VALUES (?, ?, ?, ?, ?);`,
    id,
    input.startAyah,
    input.endAyah,
    Math.max(1, Math.round(input.durationSeconds)),
    now,
  );
}

export async function getRecentReadingSessions(limit = 20): Promise<ReadingHistoryEntry[]> {
  const db = await initializeDatabase();
  const rows = await db.getAllAsync<{
    id: string;
    start_ayah: number;
    end_ayah: number;
    duration: number;
    created_at: string;
  }>(
    'SELECT id, start_ayah, end_ayah, duration, created_at FROM reading_sessions ORDER BY created_at DESC LIMIT ?;',
    limit,
  );

  return rows.map((r) => ({
    id: r.id,
    startAyah: r.start_ayah,
    endAyah: r.end_ayah,
    duration: r.duration,
    createdAt: r.created_at,
  }));
}
