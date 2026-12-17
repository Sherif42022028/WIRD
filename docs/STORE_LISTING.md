# WIRD | وِرد — Google Play Store Listing Preparation

## Application Identity
- **Package Name:** `com.wird.app`
- **Version:** `1.0.0` (`versionCode: 1`)
- **Primary Language:** Arabic (`ar`)
- **Secondary Language:** English (`en`)
- **Category:** Books & Reference / Lifestyle
- **Ads:** None (Zero advertisements)
- **In-App Purchases:** None

---

## Arabic Store Metadata (Primary — `ar`)

### App Title (≤ 30 chars)
`وِرد — القرآن والأذكار والصلاة`

### Short Description (≤ 80 chars)
`المصحف الكامل أوفلاين، تلاوات صوتية، أذكار حصن المسلم، مواقيت الصلاة والقبلة.`

### Full Description
**وِرد (WIRD)** رفيقك الإسلامي اليومي الهادئ والموثوق — مصمم بعناية للجمع بين الأصالة الدينية والعمل دون اتصال بالإنترنت وحماية الخصوصية.

**أبرز المزايا:**
- **المصحف الشريف كاملاً أوفلاين (114 سورة • 6,236 آية • 604 صفحات):** نص عثماني موثّق حرفياً من مشروع تنزيل (CC BY 3.0) مع وضع المصحف المدني ووضع آية بآية، والانتقال السريع بالسورة والجزء والصفحة، والبحث العربي السريع دون إنترنت.
- **التفسير والترجمات الموثّقة:** التفسير الميسر (مجمع الملك فهد)، تفسير الجلالين، وترجمات معتمدة مع حفظ تلقائي للقراءة أوفلاين.
- **مكتبة التلاوات الصوتية والتنزيل الأوفلاين:** استمع إلى 8 من كبار القرّاء برواية حفص عن عاصم مع التشغيل في الخلفية، التحكم بالسرعة، التكرار، وتنزيل السور للاستماع دون إنترنت.
- **أذكار حصن المسلم والمسبحة الرقمية:** 10 أقسام موثّقة بمراجعها وتكراراتها، مفضلة، ومسبحة دائمة بحفظ محلي وإحصاءات يومية.
- **مواقيت الصلاة وبوصلة القبلة:** حساب فلكي محلي أوفلاين بـ 9 طرق حساب، جدول شهري، تعديل بالدقائق، وبوصلة قبلة حقيقية بحساس الجهاز.
- **مخطط الختمة وتتبع العبادة اليومية:** احسب وردك اليومي تلقائياً وتابع تقدمك بالصفحات والأجزاء الـ 30.
- **خصوصية كاملة بلا إعلانات:** يعمل بالكامل في وضع الضيف دون الحاجة لحساب، مع خيار المزامنة السحابية الآمنة.

---

## English Store Metadata (`en-US`)

### App Title (≤ 30 chars)
`WIRD — Quran, Azkar & Prayer`

### Short Description (≤ 80 chars)
`Offline Uthmani Mushaf, Quran audio, Hisn al-Muslim Azkar, Prayer & Qibla.`

### Full Description
**WIRD (وِرد)** is a serene, privacy-first Islamic daily companion built for authenticity, offline reliability, and calm daily worship.

**Key Features:**
- **Complete Offline Holy Quran (114 Surahs • 6,236 Ayahs • 604 Madani Pages):** Verbatim Uthmani text verified from Tanzil Project (CC BY 3.0), featuring both authentic Mushaf Page View and Verse-by-Verse Study View, instant Arabic offline search, bookmarks, and reading history.
- **Verified Tafsir & Translations:** Scholarly Arabic Tafsir (*Al-Tafsir Al-Muyassar*, *Al-Jalalayn*) and English translations cached locally for offline study.
- **Quran Audio & Offline Downloads:** 8 renowned Murattal reciters with background playback, playback speed, Surah/Ayah repeat, and offline MP3 download management.
- **Verified Hisn al-Muslim Azkar & Digital Tasbeeh:** 10 authentic categories with scholarly references, repetition counters, favorites, and a persistent haptic Tasbeeh counter.
- **Offline Prayer Times & Real Qibla Compass:** Local astronomical calculation supporting 9 global methods, Shafi/Hanafi Asr, monthly timetables, manual adjustments, and real magnetometer Qibla direction.
- **Khatmah Planner & Daily Worship Tracker:** Dynamic daily page targets across all 604 pages and 30 Juz.
- **Zero Ads & Guest-First Privacy:** Works completely without an account; optional encrypted cloud sync available anytime.

---

## Google Play Data Safety Declaration
- **Account Required?** No — Guest Mode works 100% offline. Optional account registration uses Argon2id password hashing and encrypted device storage (`expo-secure-store`).
- **Location Data:** Approximate/Precise location requested ONLY when the user taps GPS for Prayer Times / Qibla; processed strictly on-device with zero background tracking and zero third-party sharing.
- **Ads / Third-Party Trackers:** None.
- **Account & Data Deletion:** Users may sign out or clear local data anytime.

## Release Assets Checklist
- [x] App Icon (`1024x1024` PNG): `apps/mobile/assets/icon.png`
- [x] Adaptive Icon Foreground (`1024x1024` transparent PNG): `apps/mobile/assets/adaptive-icon.png`
- [x] Splash Icon (`1024x1024` PNG): `apps/mobile/assets/splash-icon.png`
- [x] Notification Monochrome Icon (`96x96` PNG): `apps/mobile/assets/notification-icon.png`
- [ ] Phone Screenshots (minimum 2–8 screenshots captured on physical Android device in Arabic Dark, Arabic Light, Mushaf View, Audio Player, Azkar, Prayer Times, Qibla, Khatmah)
- [ ] Feature Graphic (`1024x500` PNG) before Play Console production upload
