export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'WIRD | وِرد Backend API',
    version: '0.3.0',
    description:
      'REST API for the WIRD Islamic Mobile Application. Phase 03 adds backend-only Quran Foundation OAuth2 integration for Surahs, Ayahs, Pages, Juz, Languages, Translations, Tafsirs, Recitations metadata, and Search.',
  },
  servers: [
    {
      url: '/api/v1',
      description: 'Version 1 API Prefix',
    },
  ],
  paths: {
    '/health': {
      get: {
        summary: 'API and Database Health Check',
        tags: ['System'],
        responses: { '200': { description: 'Service health payload' } },
      },
    },
    '/status/integrations': {
      get: {
        summary: 'External Content Integration Readiness',
        tags: ['System'],
        responses: { '200': { description: 'Configuration readiness without secrets' } },
      },
    },
    '/quran/status': {
      get: {
        summary: 'Quran Foundation API Configuration & Environment Status',
        tags: ['Quran'],
        responses: { '200': { description: 'Public configuration metadata (no secrets)' } },
      },
    },
    '/quran/surahs': {
      get: {
        summary: 'List Surahs from Quran Foundation',
        tags: ['Quran'],
        responses: {
          '200': { description: 'Ordered Surahs with provenance' },
          '503': { description: 'Quran Foundation credentials not configured' },
        },
      },
    },
    '/quran/surahs/{id}/ayahs': {
      get: {
        summary: 'Get Ayahs for a Surah (paginated, optional translation/tafsir)',
        tags: ['Quran'],
        responses: { '200': { description: 'Paginated verbatim Uthmani Ayahs' } },
      },
    },
    '/quran/pages/{number}': {
      get: {
        summary: 'Get Ayahs by Mushaf Page (1-604)',
        tags: ['Quran'],
        responses: { '200': { description: 'Ayahs on requested page' } },
      },
    },
    '/quran/juz': {
      get: {
        summary: 'List 30 Juz metadata',
        tags: ['Quran'],
        responses: { '200': { description: 'Juz mapping metadata' } },
      },
    },
    '/quran/juz/{number}': {
      get: {
        summary: 'Get Ayahs by Juz (1-30)',
        tags: ['Quran'],
        responses: { '200': { description: 'Paginated Ayahs in Juz' } },
      },
    },
    '/quran/languages': {
      get: {
        summary: 'List available translation languages',
        tags: ['Quran'],
        responses: { '200': { description: 'Language resources' } },
      },
    },
    '/quran/translations': {
      get: {
        summary: 'List available Quran translation editions',
        tags: ['Quran'],
        responses: { '200': { description: 'Translation resources with attribution' } },
      },
    },
    '/quran/tafsirs': {
      get: {
        summary: 'List available Quran tafsir editions',
        tags: ['Quran'],
        responses: { '200': { description: 'Tafsir resources with scholarly attribution' } },
      },
    },
    '/quran/tafsirs/{tafsirId}/ayah/{ayahKey}': {
      get: {
        summary: 'Get Tafsir text for an Ayah (e.g. 1:1)',
        tags: ['Quran'],
        responses: { '200': { description: 'Ayah tafsir with attribution' } },
      },
    },
    '/quran/recitations': {
      get: {
        summary: 'List available recitation metadata',
        tags: ['Quran'],
        responses: { '200': { description: 'Reciter metadata list' } },
      },
    },
    '/quran/search': {
      get: {
        summary: 'Search Quran text/translations when Search API scope is enabled',
        tags: ['Quran'],
        responses: {
          '200': { description: 'Search results' },
          '403': { description: 'Search API scope not enabled or denied' },
        },
      },
    },
    '/azkar/categories': {
      get: {
        summary: 'List all 10 verified Azkar categories with approved item counts',
        tags: ['Azkar'],
        responses: { '200': { description: 'Ordered Azkar categories' } },
      },
    },
    '/azkar/{categoryId}': {
      get: {
        summary: 'List APPROVED verified Azkar items by category ID or slug',
        tags: ['Azkar'],
        responses: {
          '200': { description: 'Approved Azkar records with Hisn al-Muslim attribution' },
          '404': { description: 'Category not found' },
        },
      },
    },
    '/azkar/presets/tasbeeh': {
      get: {
        summary: 'List verified Dhikr presets for Digital Tasbeeh',
        tags: ['Azkar'],
        responses: { '200': { description: 'Verified Tasbeeh presets' } },
      },
    },
    '/audio/reciters': {
      get: {
        summary: 'List approved Quran reciters with source attribution',
        tags: ['Audio'],
        responses: { '200': { description: 'Approved reciters catalog' } },
      },
    },
    '/audio/surahs/{id}': {
      get: {
        summary: 'Get Surah MP3 audio URL for a reciter',
        tags: ['Audio'],
        responses: { '200': { description: 'Verified Surah audio track metadata' } },
      },
    },
    '/audio/surahs/{id}/ayahs/{ayahNumber}': {
      get: {
        summary: 'Get Ayah-level MP3 audio URL for a reciter',
        tags: ['Audio'],
        responses: { '200': { description: 'Verified Ayah audio track metadata' } },
      },
    },
    '/prayer/times': {
      get: {
        summary: 'Calculate astronomical daily prayer times for coordinates',
        tags: ['Prayer'],
        responses: {
          '200': { description: 'Calculated Fajr, Sunrise, Dhuhr, Asr, Maghrib, Isha and Qibla bearing' },
          '400': { description: 'Invalid coordinates or date' },
        },
      },
    },
    '/prayer/qibla': {
      get: {
        summary: 'Calculate Qibla bearing and distance to Holy Kaaba',
        tags: ['Prayer'],
        responses: {
          '200': { description: 'Bearing in degrees, cardinal direction, and distance in km' },
          '400': { description: 'Invalid coordinates' },
        },
      },
    },
  },
} as const;
