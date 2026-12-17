export type AppLanguage = 'ar' | 'en';
export type ThemePreference = 'dark' | 'light' | 'system';
export type RevelationType = 'meccan' | 'medinan';
export type ContentReviewStatus = 'DRAFT' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED';
export type AdminRole = 'SUPER_ADMIN' | 'CONTENT_EDITOR' | 'RELIGIOUS_CONTENT_REVIEWER';
export type KhatmahStatus = 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'ARCHIVED';
export type SyncOperation = 'CREATE' | 'UPDATE' | 'DELETE';
export type SyncStatus = 'PENDING' | 'SYNCED' | 'FAILED';
export type QuranFoundationEnvironment = 'prelive' | 'production';
export type QuranScopeMode = 'granular' | 'legacy';

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: {
    page?: number;
    pageSize?: number;
    total?: number;
    hasMore?: boolean;
    source?: ContentProvenance;
    timestamp: string;
  };
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
  meta: {
    timestamp: string;
    requestId?: string;
  };
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export interface HealthStatus {
  status: 'ok' | 'degraded';
  service: string;
  version: string;
  environment: string;
  timestamp: string;
  uptimeSeconds: number;
  database: {
    configured: boolean;
    status: 'connected' | 'disconnected' | 'unconfigured';
  };
}

/**
 * Traceable provenance attached to every imported or served religious content payload.
 */
export interface ContentProvenance {
  sourceId: string;
  sourceName: string;
  sourceUrl: string;
  environment?: QuranFoundationEnvironment;
  contentVersion?: string;
  editionScript?: string;
  language?: string;
  verificationStatus: 'VERIFIED' | 'UNVERIFIED' | 'AWAITING_VERIFICATION';
  license: string;
  attribution: string;
  importedAt: string;
}

export interface QuranApiStatusDTO {
  configured: boolean;
  environment: QuranFoundationEnvironment;
  scopeMode: QuranScopeMode;
  requestedScopes: string[];
  authBaseUrl: string;
  apiBaseUrl: string;
  preliveSurahLimitNote: string | null;
  searchAvailable: boolean;
  requiredEnvVars: string[];
  attribution: string;
}

export interface SurahSummary {
  id: number;
  nameAr: string;
  nameSimple: string;
  nameEn: string;
  nameEnTranslation?: string;
  transliteration: string;
  revelationType: RevelationType;
  revelationOrder?: number;
  ayahCount: number;
  pageStart?: number;
  pageEnd?: number;
  juzStart?: number;
  bismillahPre: boolean;
  sortOrder: number;
  provenance?: ContentProvenance;
}

export interface AyahFootnoteDTO {
  id: string;
  number?: string;
  text: string;
}

export interface AyahTranslationDTO {
  translationId: number;
  resourceName: string;
  authorName?: string;
  languageName?: string;
  text: string;
  footnotes?: AyahFootnoteDTO[];
}

export interface AyahRecord {
  id: number;
  verseKey: string;
  surahId: number;
  ayahNumber: number;
  textUthmani: string;
  datasetReference: string;
  pageNumber?: number;
  juzNumber?: number;
  hizbNumber?: number;
  rubElHizbNumber?: number;
  translations?: AyahTranslationDTO[];
  provenance?: ContentProvenance;
}

export interface JuzMetadataDTO {
  juzNumber: number;
  firstVerseKey?: string;
  lastVerseKey?: string;
  versesCount: number;
  verseMapping: Record<string, string>;
}

export interface LanguageResourceDTO {
  id: number;
  name: string;
  isoCode: string;
  nativeName: string;
  direction: 'rtl' | 'ltr';
  translationsCount?: number;
}

export interface TranslationEditionDTO {
  id: number;
  name: string;
  authorName: string;
  slug?: string;
  languageName: string;
  languageCode?: string;
  sourceName: string;
  attribution: string;
}

export interface TafsirEditionDTO {
  id: number;
  name: string;
  authorName: string;
  slug?: string;
  languageName: string;
  languageCode?: string;
  sourceName: string;
  attribution: string;
}

export interface AyahTafsirDTO {
  tafsirId: number;
  tafsirName: string;
  authorName?: string;
  verseKey: string;
  text: string;
  sourceName: string;
  attribution: string;
}

export interface RecitationMetadataDTO {
  id: number;
  reciterName: string;
  style: string | null;
  translatedName?: string;
}

export interface QuranSearchResultDTO {
  verseKey: string;
  surahId: number;
  ayahNumber: number;
  text: string;
  highlightedText?: string;
  translationName?: string;
  matchedIn: 'arabic' | 'translation';
}

export interface QuranSearchResponseDTO {
  query: string;
  mode: 'remote' | 'local';
  totalResults: number;
  page: number;
  totalPages: number;
  results: QuranSearchResultDTO[];
}

export interface PaginatedVersesDTO {
  verses: AyahRecord[];
  pagination: {
    perPage: number;
    currentPage: number;
    nextPage: number | null;
    totalPages: number;
    totalRecords: number;
  };
  provenance: ContentProvenance;
}

export interface UserSettingsDTO {
  language: AppLanguage;
  theme: ThemePreference;
  fontSize: number;
  quranFontSize: number;
}

export interface BookmarkDTO {
  id: string;
  surahId: number;
  ayahId: number;
  verseKey?: string;
  surahNameAr?: string | null;
  pageNumber: number;
  note?: string | null;
  createdAt: string;
}

export interface PrayerPreferencesDTO {
  calculationMethod: string;
  madhab: 'shafi' | 'hanafi';
  manualAdjustments: Record<string, number>;
}

// --- Phase 04: Azkar & Digital Tasbeeh ---

export interface AzkarCategoryDTO {
  id: number;
  slug: string;
  titleAr: string;
  titleEn: string;
  icon: string;
  sortOrder: number;
  itemCount?: number;
}

export interface AzkarItemDTO {
  id: number;
  categoryId: number;
  categorySlug: string;
  textAr: string;
  translationEn?: string | null;
  repetitions: number;
  reference: string;
  sourceBook: string;
  grading?: string | null;
  contentVersion: string;
  reviewStatus: ContentReviewStatus;
  sortOrder: number;
}

export interface TasbeehPresetDTO {
  id: string;
  textAr: string;
  transliteration?: string | null;
  translationEn?: string | null;
  defaultTarget: number;
  reference: string;
  sourceBook: string;
  sortOrder: number;
  isCustom?: boolean;
}

export interface TasbeehSessionDTO {
  id: string;
  dhikrId: string;
  count: number;
  target: number;
  createdAt: string;
  updatedAt: string;
}

export interface TasbeehDailyStatsDTO {
  todayTotal: number;
  allTimeTotal: number;
  todaySessionsCount: number;
}

// --- Phase 05: Quran Audio, Reciters & Offline Downloads ---

export type AudioRepeatMode = 'off' | 'surah' | 'ayah';

export interface ReciterDTO {
  id: string;
  nameAr: string;
  nameEn: string;
  styleAr: string;
  styleEn: string;
  narrationAr: string;
  narrationEn: string;
  countryAr: string;
  countryEn: string;
  biographyAr: string;
  biographyEn: string;
  surahAudioBaseUrl: string;
  ayahAudioBaseUrl?: string | null;
  sourceName: string;
  sourceUrl: string;
  licenseReference: string;
  reviewStatus: ContentReviewStatus;
  sortOrder: number;
}

export interface SurahAudioTrackDTO {
  reciterId: string;
  reciterNameAr: string;
  reciterNameEn: string;
  surahId: number;
  audioUrl: string;
  sourceName: string;
  licenseReference: string;
}

export interface AyahAudioTrackDTO {
  reciterId: string;
  reciterNameAr: string;
  reciterNameEn: string;
  surahId: number;
  ayahNumber: number;
  verseKey: string;
  audioUrl: string;
  sourceName: string;
  licenseReference: string;
}

export interface DownloadedAudioRecordDTO {
  id: string;
  reciterId: string;
  reciterNameAr: string;
  reciterNameEn: string;
  surahId: number;
  surahNameAr: string;
  surahNameEn: string;
  localPath: string;
  sizeBytes: number;
  downloadedAt: string;
  version: string;
}

// --- Phase 06: Prayer Times, Qibla, Daily Worship & Khatmah ---

export type PrayerName = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export type PrayerCalculationMethodId =
  | 'EGYPTIAN'
  | 'MWL'
  | 'UMM_AL_QURA'
  | 'ISNA'
  | 'KARACHI'
  | 'DUBAI'
  | 'QATAR'
  | 'KUWAIT'
  | 'TURKEY';

export interface PrayerAdjustmentsDTO {
  fajr?: number;
  sunrise?: number;
  dhuhr?: number;
  asr?: number;
  maghrib?: number;
  isha?: number;
}

export interface DailyPrayerTimesDTO {
  date: string;
  latitude: number;
  longitude: number;
  calculationMethod: PrayerCalculationMethodId;
  madhab: 'shafi' | 'hanafi';
  fajr: string;
  sunrise: string;
  dhuhr: string;
  asr: string;
  maghrib: string;
  isha: string;
  qiblaBearing: number;
  source: 'local-adhan-engine';
}

export interface QiblaDirectionDTO {
  latitude: number;
  longitude: number;
  bearingDegrees: number;
  cardinalDirection: string;
  distanceToKaabaKm: number;
  kaabaLatitude: number;
  kaabaLongitude: number;
}

export interface KhatmahPlanDTO {
  id: string;
  title: string;
  startDate: string;
  targetDate: string;
  status: KhatmahStatus;
  completedPages: number;
  totalPages: number;
  remainingPages: number;
  daysRemaining: number;
  dailyTargetPages: number;
  completedJuz: number;
  currentPage: number;
  reminderEnabled: boolean;
  reminderTime: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DailyWorshipDayDTO {
  dateKey: string;
  quranRead: boolean;
  morningAzkarDone: boolean;
  eveningAzkarDone: boolean;
  tasbeehDone: boolean;
  tasbeehCount: number;
  completedTasks: number;
  totalTasks: number;
}

export interface DailyWorshipStatsDTO {
  today: DailyWorshipDayDTO;
  currentStreakDays: number;
  weeklyDays: DailyWorshipDayDTO[];
  monthlyActiveDays: number;
  monthlyTotalSessions: number;
}

// --- Phase 07: Authentication, Cloud Sync & RBAC Admin Governance ---

export type UserRole = 'USER' | AdminRole;

export interface AuthUserDTO {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface AuthTokensDTO {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresInSeconds: number;
}

export interface AuthResponseDTO {
  user: AuthUserDTO;
  tokens: AuthTokensDTO;
}

export interface UserProgressDTO {
  lastSurahId: number | null;
  lastAyahNumber: number | null;
  lastPageNumber: number | null;
  totalBookmarks: number;
  todayTasbeehCount: number;
  activeKhatmahCompletedPages: number;
  updatedAt: string;
}

export interface CloudSyncSettingsPayload {
  language: AppLanguage;
  theme: ThemePreference;
  fontSize: number;
  quranFontSize: number;
  updatedAt: string;
}

export interface CloudSyncPayloadDTO {
  clientTimestamp: string;
  settings?: CloudSyncSettingsPayload;
  bookmarks?: BookmarkDTO[];
  deletedBookmarkIds?: string[];
  progress?: Partial<UserProgressDTO> & { updatedAt: string };
}

export interface CloudSyncResultDTO {
  serverVersion: string;
  lastSyncAt: string;
  settings: CloudSyncSettingsPayload | null;
  bookmarks: BookmarkDTO[];
  progress: UserProgressDTO;
  conflictsResolved: number;
}

export interface ContentRegistryEntryDTO {
  id: string;
  contentType: string;
  title: string;
  originalSource: string;
  sourceUrl: string;
  attribution: string;
  licenseInformation: string;
  version: string;
  lastVerificationDate: string;
  reviewStatus: ContentReviewStatus;
  reviewedBy: string | null;
  reviewNotes: string | null;
  updatedAt: string;
}

export interface AdminAzkarRecordDTO {
  id: string;
  categorySlug: string;
  textAr: string;
  translationEn: string | null;
  repetitions: number;
  reference: string;
  sourceBook: string;
  grading: string | null;
  contentVersion: string;
  reviewStatus: ContentReviewStatus;
  reviewedBy: string | null;
  updatedAt: string;
}

export interface AnnouncementDTO {
  id: string;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  active: boolean;
  publishedAt: string;
  createdBy: string;
}

export type FeedbackStatus = 'OPEN' | 'IN_REVIEW' | 'RESOLVED';

export interface FeedbackReportDTO {
  id: string;
  userId: string | null;
  category: 'BUG' | 'CONTENT' | 'SUGGESTION' | 'OTHER';
  message: string;
  appVersion: string | null;
  status: FeedbackStatus;
  adminNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogEntryDTO {
  id: string;
  actorUserId: string;
  actorEmail: string;
  actorRole: UserRole;
  action: string;
  entityType: string;
  entityId: string | null;
  details: Record<string, unknown>;
  createdAt: string;
}

export interface AdminOverviewDTO {
  counts: {
    users: number;
    bookmarks: number;
    contentRegistry: number;
    pendingReviews: number;
    approvedAzkar: number;
    pendingAzkar: number;
    activeAnnouncements: number;
    openFeedback: number;
    auditLogs: number;
  };
  quranMonitoring: {
    textSource: string;
    version: string;
    totalSurahs: number;
    totalAyahs: number;
    verbatimSha256: string;
    editableInAdmin: false;
    quranFoundationConfigured: boolean;
    quranFoundationEnvironment: QuranFoundationEnvironment;
  };
  recentAuditLogs: AuditLogEntryDTO[];
}
