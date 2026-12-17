/**
 * WIRD | وِرد — Single Source of Truth for APK Release Distribution.
 * Update this file (or set VITE_APK_DOWNLOAD_URL) whenever publishing a new APK version.
 */
export interface ReleaseNoteItem {
  version: string;
  date: string;
  titleAr: string;
  titleEn: string;
  highlightsAr: readonly string[];
  highlightsEn: readonly string[];
}

const GITHUB_OWNER = 'Sherif42022028';
const GITHUB_REPO = 'WIRD';
const LATEST_VERSION = '1.0.3';
const APK_FILENAME = `WIRD-v${LATEST_VERSION}-arm64.apk`;

export const RELEASE_CONFIG = {
  appNameAr: 'وِرد',
  appNameEn: 'WIRD',
  version: LATEST_VERSION,
  versionCode: 4,
  releaseDate: '2026-12-17',
  fileName: APK_FILENAME,
  sizeLabel: '38.11 MB',
  architecture: 'arm64-v8a',
  minAndroid: 'Android 7.0+ (API 24)',
  packageId: 'com.wird.app',
  sha256: 'E276CB7E15975DF339AB575D33AADB62611A4673D441411D0F31DEA41A1C04EC',
  githubRepoUrl: `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}`,
  githubReleasesUrl: `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases`,
  apkDownloadUrl:
    (import.meta.env.VITE_APK_DOWNLOAD_URL as string | undefined)?.trim() ||
    `https://github.com/${GITHUB_OWNER}/${GITHUB_REPO}/releases/download/v${LATEST_VERSION}/${APK_FILENAME}`,
} as const;

export const RELEASE_HISTORY: readonly ReleaseNoteItem[] = [
  {
    version: '1.0.3',
    date: '2026-12-17',
    titleAr: 'إشعارات أندرويد الأصلية وبوصلة القبلة ثلاثية الأبعاد',
    titleEn: 'Native Android Notifications & 3D Qibla Compass',
    highlightsAr: [
      'جدولة تلقائية للصلوات الخمس لـ 7 أيام قادمة + أذكار الصباح والمساء والختمة.',
      'صلاحيات أندرويد 13–15 الرسمية (POST_NOTIFICATIONS + SCHEDULE_EXACT_ALARM) مع زر إشعار تجريبي.',
      'بوصلة قبلة ثلاثية الأبعاد مُصحّحة الميل بالشمال الحقيقي + رمز الكعبة وتوجيه دقيق لليمين واليسار.',
    ],
    highlightsEn: [
      'Rolling 7-day automated prayer scheduling plus daily Adhkar, Quran, and Khatmah reminders.',
      'Full Android 13–15 permissions (POST_NOTIFICATIONS, SCHEDULE_EXACT_ALARM) with instant Test Notification.',
      '3D tilt-compensated Qibla compass with OS True North sensor fusion and Kaaba alignment marker.',
    ],
  },
  {
    version: '1.0.2',
    date: '2026-12-17',
    titleAr: 'رسم مصحف المدينة المنورة بخط مجمع الملك فهد الرسمي',
    titleEn: 'Authentic KFGQPC Madani Mushaf Calligraphy',
    highlightsAr: [
      'دمج خط مجمع الملك فهد العثماني الرسمي (KFGQPC Uthmanic Script HAFS v18) بتغطية 100%.',
      'صفحة مصحف كاملة بظل الكعب، فواصل الآيات المزخرفة (۝)، وعلامات بداية الأحزاب (۞).',
      'ورق مصحف كريمي دافئ للوضع الفاتح وزمردي داكن مريح للعين للقراءة الليلية.',
    ],
    highlightsEn: [
      'Bundled official KFGQPC Uthmanic Script HAFS v18 font with 100% glyph coverage across 6,236 Ayahs.',
      'Full-bleed printed book page with realistic spine shadow, ornate ۝ Ayah rosettes, and ۞ Hizb markers.',
      'Warm cream parchment Light Mode and serene WIRD deep emerald Dark Mode.',
    ],
  },
  {
    version: '1.0.1',
    date: '2026-12-17',
    titleAr: 'مركز التنزيلات أوفلاين والأداء الفوري',
    titleEn: 'Offline Downloads Center & Instant Quran Performance',
    highlightsAr: [
      'فتح فوري للمصحف والبحث بدون أي انتظار شبكة على الهاتف.',
      'طابور تنزيل مُدار للتلاوات الصوتية مع تنزيل المصحف كاملاً أو جزء عمّ بضغطة واحدة.',
      'تنزيل التفسير الميسر بالكامل (6,236 آية) للعمل أوفلاين في SQLite.',
    ],
    highlightsEn: [
      'Instant offline Quran Library and Arabic search with zero network stalls.',
      'Managed concurrency audio download queue with 1-tap Full Quran (114) and Juz Amma (37) downloads.',
      '1-tap offline Al-Tafsir Al-Muyassar download (6,236 Ayahs cached locally).',
    ],
  },
];
