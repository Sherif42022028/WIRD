/**
 * WIRD | Verbatim Tanzil Uthmani XML -> Verified Offline JSON Builder
 *
 * Strictly preserves EVERY Unicode code point of Quranic text verbatim.
 * NEVER normalizes, trims, or modifies any Arabic Quranic character.
 * Embeds the required Tanzil CC BY 3.0 copyright notice in generated artifacts.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const TANZIL_DIR = path.resolve(__dirname, '../database/sources/tanzil');
const UTHMANI_XML_PATH = path.join(TANZIL_DIR, 'quran-uthmani.xml');
const META_XML_PATH = path.join(TANZIL_DIR, 'quran-data.xml');
const OUT_META_PATH = path.join(TANZIL_DIR, 'tanzil-meta.verified.json');
const OUT_AYAHS_PATH = path.join(TANZIL_DIR, 'tanzil-ayahs.verified.json');

const CANONICAL_COUNTS = [
  7, 286, 200, 176, 120, 165, 206, 75, 129, 109,
  123, 111, 43, 52, 99, 128, 111, 110, 98, 135,
  112, 78, 118, 64, 77, 227, 93, 88, 69, 60,
  34, 30, 73, 54, 45, 83, 182, 88, 75, 85,
  54, 53, 89, 59, 37, 35, 38, 29, 18, 45,
  60, 49, 62, 55, 78, 96, 29, 22, 24, 13,
  14, 11, 11, 18, 12, 12, 30, 52, 52, 44,
  28, 28, 20, 56, 40, 31, 50, 40, 46, 42,
  29, 19, 36, 25, 22, 17, 19, 26, 30, 20,
  15, 21, 11, 8, 8, 19, 5, 8, 8, 11,
  11, 8, 3, 9, 5, 4, 7, 3, 6, 3,
  5, 4, 5, 6,
];

const COPYRIGHT_NOTICE =
  'Tanzil Quran Text (Uthmani, Version 1.1) — Copyright (C) 2007-2026 Tanzil Project. License: Creative Commons Attribution 3.0 (CC BY 3.0). Source: https://tanzil.net (verbatim copy; changing the text is not allowed).';

function decodeXmlEntities(str) {
  return str
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

function parseAttributes(attrText) {
  const attrs = {};
  const regex = /(\w+)="([^"]*)"/g;
  let match;
  while ((match = regex.exec(attrText)) !== null) {
    attrs[match[1]] = decodeXmlEntities(match[2]);
  }
  return attrs;
}

function parseSectionBoundaries(xml, sectionTag, itemTag) {
  const sectionMatch = new RegExp(`<${sectionTag}[^>]*>([\\s\\S]*?)</${sectionTag}>`).exec(xml);
  if (!sectionMatch) {
    throw new Error(`Missing <${sectionTag}> section in quran-data.xml`);
  }
  const items = [];
  const itemRegex = new RegExp(`<${itemTag}\\s+([^>]+?)\\s*/>`, 'g');
  let m;
  while ((m = itemRegex.exec(sectionMatch[1])) !== null) {
    const a = parseAttributes(m[1]);
    items.push({
      index: Number(a.index),
      sura: Number(a.sura),
      aya: Number(a.aya),
    });
  }
  return items;
}

function main() {
  const uthmaniXml = fs.readFileSync(UTHMANI_XML_PATH, 'utf8');
  const metaXml = fs.readFileSync(META_XML_PATH, 'utf8');

  // 1. Parse Surah metadata from quran-data.xml
  const surasSection = /<suras[^>]*>([\s\S]*?)<\/suras>/.exec(metaXml);
  if (!surasSection) throw new Error('Missing <suras> in quran-data.xml');

  const rawSuras = [];
  const suraMetaRegex = /<sura\s+([^>]+?)\s*\/>/g;
  let sm;
  while ((sm = suraMetaRegex.exec(surasSection[1])) !== null) {
    const a = parseAttributes(sm[1]);
    rawSuras.push({
      id: Number(a.index),
      ayahCount: Number(a.ayas),
      startGlobalIndex: Number(a.start),
      nameAr: a.name,
      transliteration: a.tname,
      nameEnTranslation: a.ename,
      revelationType: a.type.toLowerCase() === 'medinan' ? 'medinan' : 'meccan',
      revelationOrder: Number(a.order),
    });
  }

  if (rawSuras.length !== 114) {
    throw new Error(`Expected 114 Surahs in quran-data.xml, found ${rawSuras.length}`);
  }

  // Build (surah, aya) -> global 1-based ayah index helper
  const surahStartById = new Map(rawSuras.map((s) => [s.id, s.startGlobalIndex]));
  const toGlobalId = (sura, aya) => surahStartById.get(sura) + aya;

  // 2. Parse Juz (30), Hizb quarters (240), and Madani Pages (604) boundaries
  const juzBounds = parseSectionBoundaries(metaXml, 'juzs', 'juz').map((b) => ({
    ...b,
    globalId: toGlobalId(b.sura, b.aya),
  }));
  const quarterBounds = parseSectionBoundaries(metaXml, 'hizbs', 'quarter').map((b) => ({
    ...b,
    globalId: toGlobalId(b.sura, b.aya),
  }));
  const pageBounds = parseSectionBoundaries(metaXml, 'pages', 'page').map((b) => ({
    ...b,
    globalId: toGlobalId(b.sura, b.aya),
  }));

  if (juzBounds.length !== 30) throw new Error(`Expected 30 Juz, found ${juzBounds.length}`);
  if (pageBounds.length !== 604) throw new Error(`Expected 604 Pages, found ${pageBounds.length}`);

  const lookupIndex = (bounds, globalId) => {
    let lo = 0;
    let hi = bounds.length - 1;
    let ans = bounds[0].index;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (bounds[mid].globalId <= globalId) {
        ans = bounds[mid].index;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    return ans;
  };

  // 3. Parse verbatim Uthmani Ayahs from quran-uthmani.xml (ZERO text modification)
  const suraBlockRegex = /<sura\s+([^>]+)>([\s\S]*?)<\/sura>/g;
  const ayaTagRegex = /<aya\s+([^>]+?)\s*\/>/g;

  const ayahsCompact = [];
  const bismillahPreBySurah = new Map();
  let bismillahVerbatim = '';
  const sha256 = crypto.createHash('sha256');
  const seenKeys = new Set();

  let globalId = 0;
  let sb;
  let parsedSurahCount = 0;

  while ((sb = suraBlockRegex.exec(uthmaniXml)) !== null) {
    parsedSurahCount += 1;
    const suraAttrs = parseAttributes(sb[1]);
    const surahId = Number(suraAttrs.index);
    let ayahCountInSurah = 0;

    let ab;
    while ((ab = ayaTagRegex.exec(sb[2])) !== null) {
      const ayaAttrs = parseAttributes(ab[1]);
      const ayahNumber = Number(ayaAttrs.index);
      const textUthmani = ayaAttrs.text; // VERBATIM — untouched!

      if (ayaAttrs.bismillah) {
        bismillahPreBySurah.set(surahId, true);
        if (!bismillahVerbatim) {
          bismillahVerbatim = ayaAttrs.bismillah;
        }
      }

      if (!textUthmani || textUthmani.includes('\uFFFD')) {
        throw new Error(`Corrupted or empty text at ${surahId}:${ayahNumber}`);
      }

      ayahCountInSurah += 1;
      globalId += 1;
      const verseKey = `${surahId}:${ayahNumber}`;
      if (seenKeys.has(verseKey)) {
        throw new Error(`Duplicate verse_key: ${verseKey}`);
      }
      seenKeys.add(verseKey);

      const pageNumber = lookupIndex(pageBounds, globalId);
      const juzNumber = lookupIndex(juzBounds, globalId);
      const quarterNumber = lookupIndex(quarterBounds, globalId);
      const hizbNumber = Math.ceil(quarterNumber / 4);

      sha256.update(`${verseKey}|${textUthmani}\n`, 'utf8');
      ayahsCompact.push([
        globalId,
        surahId,
        ayahNumber,
        pageNumber,
        juzNumber,
        hizbNumber,
        textUthmani,
      ]);
    }

    const expected = CANONICAL_COUNTS[surahId - 1];
    if (ayahCountInSurah !== expected) {
      throw new Error(
        `Surah ${surahId} Ayah count mismatch: expected ${expected}, got ${ayahCountInSurah}`,
      );
    }
  }

  if (parsedSurahCount !== 114 || ayahsCompact.length !== 6236) {
    throw new Error(
      `Integrity failure: surahs=${parsedSurahCount}, ayahs=${ayahsCompact.length}`,
    );
  }

  const checksum = sha256.digest('hex');

  // Compute exact pageStart, pageEnd, juzStart for each Surah
  const surahs = rawSuras.map((s) => {
    const firstGlobal = s.startGlobalIndex + 1;
    const lastGlobal = s.startGlobalIndex + s.ayahCount;
    return {
      id: s.id,
      nameAr: s.nameAr,
      nameSimple: s.transliteration,
      nameEn: s.nameEnTranslation,
      nameEnTranslation: s.nameEnTranslation,
      transliteration: s.transliteration,
      revelationType: s.revelationType,
      revelationOrder: s.revelationOrder,
      ayahCount: s.ayahCount,
      pageStart: lookupIndex(pageBounds, firstGlobal),
      pageEnd: lookupIndex(pageBounds, lastGlobal),
      juzStart: lookupIndex(juzBounds, firstGlobal),
      bismillahPre: Boolean(bismillahPreBySurah.get(s.id)),
      sortOrder: s.id,
    };
  });

  // Compute exact 30 Juz summaries
  const juzs = juzBounds.map((b, idx) => {
    const startGlobal = b.globalId;
    const endGlobal = idx < juzBounds.length - 1 ? juzBounds[idx + 1].globalId - 1 : 6236;
    const firstAyah = ayahsCompact[startGlobal - 1];
    const lastAyah = ayahsCompact[endGlobal - 1];
    return {
      juzNumber: b.index,
      firstVerseKey: `${firstAyah[1]}:${firstAyah[2]}`,
      lastVerseKey: `${lastAyah[1]}:${lastAyah[2]}`,
      versesCount: endGlobal - startGlobal + 1,
      verseMapping: {},
    };
  });

  const metaOutput = {
    copyright: COPYRIGHT_NOTICE,
    sourceId: 'tanzil:uthmani:1.1',
    sourceName: 'Tanzil Project (tanzil.net)',
    sourceUrl: 'https://tanzil.net/',
    license: 'Creative Commons Attribution 3.0 (CC BY 3.0) — Verbatim Copies Only',
    attribution: 'Quran text provided verbatim by Tanzil Project (https://tanzil.net)',
    version: '1.1',
    editionScript: 'uthmani',
    bismillahText: bismillahVerbatim,
    totalSurahs: surahs.length,
    totalAyahs: ayahsCompact.length,
    verbatimSha256: checksum,
    surahs,
    juzs,
  };

  const ayahsOutput = {
    copyright: COPYRIGHT_NOTICE,
    sourceId: 'tanzil:uthmani:1.1',
    verbatimSha256: checksum,
    // Tuple format: [id, surahId, ayahNumber, pageNumber, juzNumber, hizbNumber, textUthmani]
    ayahs: ayahsCompact,
  };

  fs.writeFileSync(OUT_META_PATH, JSON.stringify(metaOutput, null, 2), 'utf8');
  fs.writeFileSync(OUT_AYAHS_PATH, JSON.stringify(ayahsOutput), 'utf8');

  console.log('=== TANZIL VERBATIM INTEGRITY VERIFICATION PASSED ===');
  console.log(`Surahs          : ${surahs.length} / 114`);
  console.log(`Ayahs           : ${ayahsCompact.length} / 6236`);
  console.log(`Pages mapped    : 1..604`);
  console.log(`Juz mapped      : 1..30`);
  console.log(`Verbatim SHA256 : ${checksum}`);
  console.log(`Meta JSON size  : ${(fs.statSync(OUT_META_PATH).size / 1024).toFixed(1)} KB`);
  console.log(`Ayahs JSON size : ${(fs.statSync(OUT_AYAHS_PATH).size / 1024).toFixed(1)} KB`);
}

main();
