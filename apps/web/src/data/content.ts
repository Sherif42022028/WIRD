export type SiteLanguage = 'ar' | 'en';

/**
 * Verbatim Tanzil Uthmani v1.1 Surah Al-Fatihah (1:1–1:7) — CC BY 3.0.
 * Preserved unmodified directly from database/sources/tanzil/tanzil-ayahs.verified.json.
 */
export const VERBATIM_FATIHAH_PREVIEW = [
  { num: 1, arNum: '١', text: 'بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ' },
  { num: 2, arNum: '٢', text: 'ٱلْحَمْدُ لِلَّهِ رَبِّ ٱلْعَٰلَمِينَ' },
  { num: 3, arNum: '٣', text: 'ٱلرَّحْمَٰنِ ٱلرَّحِيمِ' },
  { num: 4, arNum: '٤', text: 'مَٰلِكِ يَوْمِ ٱلدِّينِ' },
  { num: 5, arNum: '٥', text: 'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ' },
  { num: 6, arNum: '٦', text: 'ٱهْدِنَا ٱلصِّرَٰطَ ٱلْمُسْتَقِيمَ' },
  {
    num: 7,
    arNum: '٧',
    text: 'صِرَٰطَ ٱلَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ ٱلْمَغْضُوبِ عَلَيْهِمْ وَلَا ٱلضَّآلِّينَ',
  },
] as const;

export const SITE_COPY = {
  ar: {
    nav: {
      features: 'المميزات',
      preview: 'معاينة التطبيق',
      download: 'التحميل',
      install: 'طريقة التثبيت',
      cta: 'تحميل APK',
    },
    hero: {
      badge: 'الإصدار الرسمي {{version}} • أندرويد • مجاني بالكامل أوفلاين',
      brandTitle: 'وِرد',
      headline: 'اجعل للخير وِردًا كل يوم',
      subheadline:
        'تطبيق إسلامي متكامل يعمل بالكامل دون اتصال بالإنترنت — مصحف المدينة المنورة بالرسم العثماني الأصلي، تلاوات وتفسير أوفلاين، أذكار حصن المسلم، مواقيت الصلاة، وبوصلة قبلة ثلاثية الأبعاد بدون إعلانات.',
      primaryCta: 'تحميل تطبيق وِرد للأندرويد',
      secondaryCta: 'الكود المصدري على GitHub',
      metaLine: 'الإصدار {{version}}  •  {{size}}  •  {{android}}  •  {{abi}}',
      trustItems: [
        'مجاني 100% بدون إعلانات',
        'نص قرآني عثماني موثّق',
        'يعمل أوفلاين بالكامل',
        'خصوصية تامة بدون تتبّع',
      ],
    },
    mockup: {
      tabMushaf: 'المصحف',
      tabPrayer: 'الصلاة والقبلة',
      tabAzkar: 'الأذكار والمسبحة',
      lightPaper: 'ورق المصحف',
      nightEmerald: 'القراءة الليلية',
      surahTitle: 'سورة الفاتحة',
      juzLabel: 'الجزء ١ • صفحة ١',
      meccanLabel: 'مكية • ٧ آيات',
      nextPrayerTag: 'الصلاة القادمة',
      nextPrayerName: 'المغرب',
      nextPrayerRemain: 'متبقي ٤٢ دقيقة',
      qiblaBadge: 'بوصلة القبلة 3D • ١٣٦° جنوب شرق',
      qiblaAligned: 'اتجاه القبلة دقيق بالشمال الحقيقي',
      azkarTitle: 'أذكار الصباح',
      azkarSubtitle: 'حصن المسلم الموثّق • ١٠ أقسام',
      tasbeehPhrase: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
      tasbeehCount: '٣٣ / ٣٣',
    },
    features: {
      eyebrow: 'صُمم لسكينة القلب ويومك الإيماني',
      title: 'كل ما تحتاجه في يومك المسلم… في تطبيق واحد هادئ ومتقن',
      subtitle:
        'لا إعلانات مزعجة، لا نصوص غير موثّقة، ولا تعليق بسبب ضعف الإنترنت. كل تفصيلة صُممت باحترام لكتاب الله وتجربة استخدام سلسة.',
      items: [
        {
          id: 'mushaf',
          title: 'مصحف المدينة المنورة الأصلي',
          body: 'جميع السور (114 سورة • 604 صفحة • 6,236 آية) مدمجة أوفلاين بخط مجمع الملك فهد العثماني الرسمي (HAFS v18) مع فواصل الآيات (۝) وبدايات الأحزاب (۞) وظل الكتاب والبحث الفوري.',
        },
        {
          id: 'audio',
          title: 'مركز تنزيلات التلاوات والتفسير أوفلاين',
          body: '8 قرّاء معتمدين بجودة عالية، مشغّل خلفي متواصل، تنزيل المصحف كاملاً أو جزء عمّ بضغطة واحدة مع طابور تنزيل ذكي، وتنزيل التفسير الميسر كاملاً على جهازك.',
        },
        {
          id: 'azkar',
          title: 'أذكار حصن المسلم والمسبحة الرقمية',
          body: 'أذكار الصباح والمساء والنوم وما بعد الصلاة بمراجعها الصحيحة المعتمدة، مع مسبحة رقمية باهتزاز لطيف وحفظ إحصائياتك اليومية محلياً.',
        },
        {
          id: 'prayer',
          title: 'مواقيت الصلاة وبوصلة القبلة 3D',
          body: 'حساب فلكي محلي دقيق (9 هيئات عالمية بينها الهيئة المصرية وأم القرى) وجدول شهري كامل، مع بوصلة قبلة ثلاثية الأبعاد مُصحّحة الميل بالشمال الحقيقي.',
        },
        {
          id: 'notifications',
          title: 'إشعارات أندرويد أصلية في موعدها',
          body: 'جدولة تلقائية للصلوات الخمس لـ 7 أيام متتالية مع تنبيهات أذكار الصباح والمساء والوِرد اليومي والختمة، وفتح الشاشة المناسبة فور الضغط على الإشعار.',
        },
        {
          id: 'khatmah',
          title: 'مُخطّط الختمة والخصوصية الكاملة',
          body: 'أنشئ خطة ختمة مخصصة تحسب وردك اليومي تلقائياً، مع وضع الضيف الافتراضي وحفظ كامل البيانات محلياً على هاتفك بدون إعلانات أو تتبّع.',
        },
      ],
    },
    release: {
      eyebrow: 'التحميل المباشر الموثّق',
      title: 'حمّل أحدث إصدار من تطبيق وِرد',
      subtitle:
        'ملف APK رسمي مستقل، موقّع وجاهز للتثبيت المباشر على هواتف أندرويد دون الحاجة لأي متجر خارجي.',
      downloadBtn: 'تحميل {{fileName}} ({{size}})',
      allReleasesBtn: 'كل الإصدارات على GitHub',
      labelVersion: 'الإصدار',
      labelSize: 'حجم الملف',
      labelAndroid: 'نظام أندرويد',
      labelArch: 'المعمارية',
      labelDate: 'تاريخ الإصدار',
      labelPackage: 'معرّف الحزمة',
      shaLabel: 'بصمة التحقق الأمني (SHA-256)',
      copySha: 'نسخ البصمة',
      copiedSha: 'تم النسخ',
      whatsNewTitle: 'سجل التحديثات الأخيرة',
    },
    install: {
      eyebrow: 'تثبيت في أقل من دقيقة',
      title: 'خطوات تثبيت التطبيق على هاتفك الأندرويد',
      steps: [
        {
          num: '١',
          title: 'حمّل ملف الـ APK',
          body: 'اضغط على زر «تحميل تطبيق وِرد» بالأعلى وانتظر اكتمال تحميل الملف (38.11 MB).',
        },
        {
          num: '٢',
          title: 'اسمح بالتثبيت',
          body: 'افتح الملف من الإشعارات أو مدير الملفات، وعند الطلب فعّل خيار «السماح بالتثبيت من هذا المصدر» مرة واحدة فقط.',
        },
        {
          num: '٣',
          title: 'ابدأ وِردك اليومي',
          body: 'اختر مدينتك وفعّل الإشعارات للاستمتاع بالمصحف والأذكار ومواقيت الصلاة أوفلاين. التحديثات القادمة تُثبّت مباشرة دون فقدان بياناتك.',
        },
      ],
    },
    footer: {
      attributionTitle: 'المصادر الشرعية والعلمية المعتمدة',
      attributionBody:
        'النص القرآني العثماني من مشروع تنزيل (Tanzil Project — CC BY 3.0) • خط مصحف المدينة من مجمع الملك فهد (KFGQPC HAFS) • التلاوات من QuranicAudio و EveryAyah • التفسير الميسر عبر AlQuran.cloud • الأذكار من حصن المسلم.',
      copyright: 'وِرد | WIRD — مشروع إسلامي خالص لوجه الله • بدون إعلانات',
    },
  },
  en: {
    nav: {
      features: 'Features',
      preview: 'Preview',
      download: 'Download',
      install: 'Install Guide',
      cta: 'Download APK',
    },
    hero: {
      badge: 'Official Release {{version}} • Android • Free & Offline-First',
      brandTitle: 'WIRD',
      headline: 'Make Goodness Your Daily Habit',
      subheadline:
        'A serene, ad-free, offline-first Islamic companion for Android — authentic Madani Mushaf calligraphy, offline recitations & Tafsir, verified Hisn al-Muslim Adhkar, accurate prayer times, and a 3D tilt-compensated Qibla compass.',
      primaryCta: 'Download WIRD for Android',
      secondaryCta: 'View Source on GitHub',
      metaLine: 'Version {{version}}  •  {{size}}  •  {{android}}  •  {{abi}}',
      trustItems: [
        '100% Free & Zero Ads',
        'Verified Uthmani Quran Text',
        'Works Fully Offline',
        'Private & Zero Tracking',
      ],
    },
    mockup: {
      tabMushaf: 'Mushaf',
      tabPrayer: 'Prayer & Qibla',
      tabAzkar: 'Adhkar & Tasbeeh',
      lightPaper: 'Parchment',
      nightEmerald: 'Emerald Night',
      surahTitle: 'Surah Al-Fatihah',
      juzLabel: 'Juz 1 • Page 1',
      meccanLabel: 'Meccan • 7 Ayahs',
      nextPrayerTag: 'Next Prayer',
      nextPrayerName: 'Maghrib',
      nextPrayerRemain: 'In 42 minutes',
      qiblaBadge: '3D Qibla Compass • 136° SE',
      qiblaAligned: 'True North sensor fusion aligned',
      azkarTitle: 'Morning Adhkar',
      azkarSubtitle: 'Verified Hisn al-Muslim • 10 Categories',
      tasbeehPhrase: 'SubhanAllahi wa bihamdihi',
      tasbeehCount: '33 / 33',
    },
    features: {
      eyebrow: 'Crafted for Daily Tranquility',
      title: 'Everything for your daily worship, in one calm sanctuary',
      subtitle:
        'Zero intrusive ads, zero fabricated religious text, and zero dependency on constant internet connectivity.',
      items: [
        {
          id: 'mushaf',
          title: 'Authentic Madani Mushaf',
          body: 'All 114 Surahs (604 pages • 6,236 Ayahs) bundled offline in the official KFGQPC Uthmanic Script HAFS v18 font, with ۝ Ayah rosettes, ۞ Hizb ornaments, book spine shading, and instant offline search.',
        },
        {
          id: 'audio',
          title: 'Offline Audio & Tafsir Center',
          body: '8 verified Murattal reciters, background player, managed download queue with 1-tap Full Quran or Juz Amma downloads, and 1-tap offline Al-Tafsir Al-Muyassar caching.',
        },
        {
          id: 'azkar',
          title: 'Hisn al-Muslim & Digital Tasbeeh',
          body: 'Verified morning, evening, sleep, and post-prayer remembrances with graded references, paired with a haptic Digital Tasbeeh counter and daily statistics.',
        },
        {
          id: 'prayer',
          title: 'Prayer Times & 3D Qibla Compass',
          body: 'Accurate local astronomical calculations (9 global methods, monthly timetable) plus a 3D tilt-compensated Qibla compass powered by True North sensor fusion.',
        },
        {
          id: 'notifications',
          title: 'Native Android Notifications',
          body: 'Rolling 7-day automatic prayer scheduling, daily Adhkar & Khatmah reminders, high-priority Android channels, and direct tap-to-screen routing.',
        },
        {
          id: 'khatmah',
          title: 'Khatmah Planner & Privacy First',
          body: 'Dynamic daily page goals based on your target completion date, Guest Mode by default, local SQLite storage, and zero ads or behavioral tracking.',
        },
      ],
    },
    release: {
      eyebrow: 'Verified Direct Download',
      title: 'Download the Latest WIRD Release',
      subtitle:
        'Standalone signed Android APK ready for direct installation on modern 64-bit Android devices.',
      downloadBtn: 'Download {{fileName}} ({{size}})',
      allReleasesBtn: 'All Releases on GitHub',
      labelVersion: 'Version',
      labelSize: 'File Size',
      labelAndroid: 'Compatibility',
      labelArch: 'Architecture',
      labelDate: 'Release Date',
      labelPackage: 'Package ID',
      shaLabel: 'Integrity Checksum (SHA-256)',
      copySha: 'Copy SHA-256',
      copiedSha: 'Copied',
      whatsNewTitle: 'Recent Release Notes',
    },
    install: {
      eyebrow: 'Ready in Under a Minute',
      title: 'How to Install WIRD on Android',
      steps: [
        {
          num: '1',
          title: 'Download the APK',
          body: 'Tap the Download button above and wait for the 38.11 MB installer file to finish downloading.',
        },
        {
          num: '2',
          title: 'Allow Installation',
          body: 'Open the downloaded file and grant your browser or file manager one-time permission to install apps.',
        },
        {
          num: '3',
          title: 'Begin Your Daily Wird',
          body: 'Set your city and enable notifications. Future APK updates install seamlessly in place without losing bookmarks or Khatmah progress.',
        },
      ],
    },
    footer: {
      attributionTitle: 'Verified Content Sources & Attribution',
      attributionBody:
        'Verbatim Uthmani Quran by Tanzil Project (CC BY 3.0) • KFGQPC Uthmanic Script HAFS Font • Recitations by QuranicAudio & EveryAyah • Al-Tafsir Al-Muyassar via AlQuran.cloud • Adhkar from Hisn al-Muslim.',
      copyright: 'WIRD | وِرد — Ad-free Islamic daily companion',
    },
  },
} as const;
