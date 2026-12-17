import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  TANZIL_METADATA,
  getTanzilJuzAyahs,
  getTanzilJuzList,
  getTanzilPageAyahs,
  getTanzilSurahAyahs,
  getTanzilSurahById,
  getTanzilSurahs,
  isHizbStartAyahId,
  searchTanzilArabic,
} from '../src/data/tanzilDataset';
import { groupAyahsIntoMushafPages } from '../src/features/quran/mushafLayout';

describe('WIRD Mobile — Verified Tanzil Uthmani Offline Dataset (CC BY 3.0)', () => {
  it('contains all 114 Surahs in exact canonical order with verified Bismillah flags', () => {
    const surahs = getTanzilSurahs();
    expect(surahs).toHaveLength(114);
    expect(TANZIL_METADATA.verbatimSha256).toBe(
      'd889481bb98855b3cdd38313e41d03dfbbe8ad01bbaf6112d4f0a97a7f4d4be0',
    );

    for (let i = 0; i < 114; i++) {
      const s = surahs[i]!;
      expect(s.id).toBe(i + 1);
      expect(s.nameAr.length).toBeGreaterThan(0);
      expect(s.provenance?.sourceId).toBe('tanzil:uthmani:1.1');
      expect(s.provenance?.sourceUrl).toBe('https://tanzil.net/');
      expect(s.provenance?.verificationStatus).toBe('VERIFIED');
      if (s.id === 1 || s.id === 9) {
        expect(s.bismillahPre).toBe(false);
      } else {
        expect(s.bismillahPre).toBe(true);
      }
    }

    expect(getTanzilSurahById(1)?.ayahCount).toBe(7);
    expect(getTanzilSurahById(2)?.ayahCount).toBe(286);
    expect(getTanzilSurahById(112)?.ayahCount).toBe(4);
    expect(getTanzilSurahById(114)?.ayahCount).toBe(6);
  });

  it('contains all 6,236 verbatim Ayahs with zero duplicates, zero corruption, and complete page/juz coverage', () => {
    const surahs = getTanzilSurahs();
    const seenKeys = new Set<string>();
    let totalAyahs = 0;

    for (const s of surahs) {
      const ayahs = getTanzilSurahAyahs(s.id);
      expect(ayahs).toHaveLength(s.ayahCount);
      for (let i = 0; i < ayahs.length; i++) {
        const a = ayahs[i]!;
        expect(a.surahId).toBe(s.id);
        expect(a.ayahNumber).toBe(i + 1);
        expect(a.verseKey).toBe(`${s.id}:${i + 1}`);
        expect(seenKeys.has(a.verseKey)).toBe(false);
        seenKeys.add(a.verseKey);

        expect(a.textUthmani.trim().length).toBeGreaterThan(0);
        expect(a.textUthmani).not.toContain('\uFFFD');
        expect(a.pageNumber).toBeGreaterThanOrEqual(1);
        expect(a.pageNumber).toBeLessThanOrEqual(604);
        expect(a.juzNumber).toBeGreaterThanOrEqual(1);
        expect(a.juzNumber).toBeLessThanOrEqual(30);
        totalAyahs += 1;
      }
    }

    expect(totalAyahs).toBe(6236);

    const juzList = getTanzilJuzList();
    expect(juzList).toHaveLength(30);
    let juzTotal = 0;
    for (let j = 1; j <= 30; j++) {
      const jAyahs = getTanzilJuzAyahs(j);
      expect(jAyahs.length).toBeGreaterThan(0);
      juzTotal += jAyahs.length;
    }
    expect(juzTotal).toBe(6236);

    let pageTotal = 0;
    for (let p = 1; p <= 604; p++) {
      const pAyahs = getTanzilPageAyahs(p);
      expect(pAyahs.length).toBeGreaterThan(0);
      pageTotal += pAyahs.length;
    }
    expect(pageTotal).toBe(6236);
  });

  it('searches Arabic queries offline and always returns exact unmodified verbatim Uthmani text', () => {
    const fatihaResults = searchTanzilArabic('الحمد لله رب العالمين');
    const match1_2 = fatihaResults.find((r) => r.verseKey === '1:2');
    expect(match1_2).toBeDefined();

    const canonical1_2 = getTanzilSurahAyahs(1)[1]!;
    expect(match1_2?.text).toBe(canonical1_2.textUthmani);

    const bismillahResults = searchTanzilArabic('بسم الله الرحمن الرحيم');
    const match1_1 = bismillahResults.find((r) => r.verseKey === '1:1');
    expect(match1_1).toBeDefined();
    expect(match1_1?.text).toBe(getTanzilSurahAyahs(1)[0]!.textUthmani);

    const malikResults = searchTanzilArabic('مالك يوم الدين');
    expect(malikResults.some((r) => r.verseKey === '1:4')).toBe(true);

    const kursiResults = searchTanzilArabic('الحي القيوم');
    const match2_255 = kursiResults.find((r) => r.verseKey === '2:255');
    expect(match2_255).toBeDefined();

    const canonical2_255 = getTanzilSurahAyahs(2)[254]!;
    expect(match2_255?.text).toBe(canonical2_255.textUthmani);
  });

  it('groups Ayahs into authentic Madani Mushaf pages including multi-Surah Page 604', () => {
    const baqarahPages = groupAyahsIntoMushafPages(getTanzilSurahAyahs(2));
    expect(baqarahPages).toHaveLength(48);
    expect(baqarahPages[0]?.pageNumber).toBe(2);
    expect(baqarahPages[0]?.segments[0]?.startsAtAyahOne).toBe(true);
    expect(baqarahPages[47]?.pageNumber).toBe(49);

    const page604Groups = groupAyahsIntoMushafPages(getTanzilPageAyahs(604));
    expect(page604Groups).toHaveLength(1);
    const page604 = page604Groups[0]!;
    expect(page604.segments.map((s) => s.surahId)).toEqual([112, 113, 114]);
    expect(page604.segments.every((s) => s.startsAtAyahOne)).toBe(true);
  });

  it('bundles valid KFGQPC Uthmanic Script HAFS font and detects exact Hizb start markers', () => {
    const fontPath = path.resolve(
      process.cwd(),
      'assets/fonts/KFGQPCUthmanicScriptHAFS.ttf',
    );
    expect(fs.existsSync(fontPath)).toBe(true);
    const header = fs.readFileSync(fontPath).subarray(0, 4).toString('hex');
    expect(header).toBe('00010000');

    // Al-Baqarah 2:142 (global Ayah 149) opens Juz 2 / Hizb 3 (Page 22)
    expect(isHizbStartAyahId(149)).toBe(true);
    expect(isHizbStartAyahId(148)).toBe(false);
  });
});
