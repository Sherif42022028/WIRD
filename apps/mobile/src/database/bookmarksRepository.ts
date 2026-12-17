import type { BookmarkDTO } from '@wird/shared-types';
import { initializeDatabase } from './sqlite';

interface RawBookmarkRow {
  id: string;
  surah_id: number;
  ayah_id: number;
  verse_key: string | null;
  surah_name_ar: string | null;
  page_number: number;
  note: string | null;
  created_at: string;
}

function mapBookmark(row: RawBookmarkRow): BookmarkDTO {
  return {
    id: row.id,
    surahId: row.surah_id,
    ayahId: row.ayah_id,
    verseKey: row.verse_key ?? `${row.surah_id}:${row.ayah_id}`,
    surahNameAr: row.surah_name_ar,
    pageNumber: row.page_number,
    note: row.note,
    createdAt: row.created_at,
  };
}

export async function listBookmarks(): Promise<BookmarkDTO[]> {
  const db = await initializeDatabase();
  const rows = await db.getAllAsync<RawBookmarkRow>(
    `SELECT id, surah_id, ayah_id, verse_key, surah_name_ar, page_number, note, created_at
     FROM bookmarks
     ORDER BY created_at DESC;`,
  );
  return rows.map(mapBookmark);
}

export async function upsertBookmark(input: {
  surahId: number;
  ayahId: number;
  verseKey: string;
  surahNameAr?: string | null;
  pageNumber?: number;
  note?: string | null;
}): Promise<BookmarkDTO> {
  const db = await initializeDatabase();
  const now = new Date().toISOString();
  const id = `bm_${input.surahId}_${input.ayahId}`;
  const pageNumber = input.pageNumber ?? 1;

  await db.runAsync(
    `INSERT INTO bookmarks (id, surah_id, ayah_id, verse_key, surah_name_ar, page_number, note, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(surah_id, ayah_id) DO UPDATE SET
       verse_key = excluded.verse_key,
       surah_name_ar = COALESCE(excluded.surah_name_ar, bookmarks.surah_name_ar),
       page_number = excluded.page_number,
       note = COALESCE(excluded.note, bookmarks.note);`,
    id,
    input.surahId,
    input.ayahId,
    input.verseKey,
    input.surahNameAr ?? null,
    pageNumber,
    input.note ?? null,
    now,
  );

  const saved = await db.getFirstAsync<RawBookmarkRow>(
    'SELECT * FROM bookmarks WHERE surah_id = ? AND ayah_id = ?;',
    input.surahId,
    input.ayahId,
  );

  return saved
    ? mapBookmark(saved)
    : {
        id,
        surahId: input.surahId,
        ayahId: input.ayahId,
        verseKey: input.verseKey,
        surahNameAr: input.surahNameAr ?? null,
        pageNumber,
        note: input.note ?? null,
        createdAt: now,
      };
}

export async function updateBookmarkNote(id: string, note: string | null): Promise<void> {
  const db = await initializeDatabase();
  const normalized = note && note.trim().length > 0 ? note.trim() : null;
  await db.runAsync('UPDATE bookmarks SET note = ? WHERE id = ?;', normalized, id);
}

export async function deleteBookmark(id: string): Promise<void> {
  const db = await initializeDatabase();
  await db.runAsync('DELETE FROM bookmarks WHERE id = ?;', id);
}

export async function deleteBookmarkByAyah(surahId: number, ayahId: number): Promise<void> {
  const db = await initializeDatabase();
  await db.runAsync(
    'DELETE FROM bookmarks WHERE surah_id = ? AND ayah_id = ?;',
    surahId,
    ayahId,
  );
}
