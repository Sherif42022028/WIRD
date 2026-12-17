import type {
  AdminAzkarRecordDTO,
  AdminOverviewDTO,
  AnnouncementDTO,
  ApiResponse,
  AuditLogEntryDTO,
  AuthResponseDTO,
  AuthUserDTO,
  AyahAudioTrackDTO,
  AyahTafsirDTO,
  AzkarCategoryDTO,
  AzkarItemDTO,
  BookmarkDTO,
  CloudSyncPayloadDTO,
  CloudSyncResultDTO,
  CloudSyncSettingsPayload,
  ContentRegistryEntryDTO,
  ContentReviewStatus,
  DailyPrayerTimesDTO,
  FeedbackReportDTO,
  FeedbackStatus,
  HealthStatus,
  JuzMetadataDTO,
  LanguageResourceDTO,
  PaginatedVersesDTO,
  QiblaDirectionDTO,
  QuranApiStatusDTO,
  QuranSearchResponseDTO,
  RecitationMetadataDTO,
  ReciterDTO,
  SurahAudioTrackDTO,
  SurahSummary,
  TafsirEditionDTO,
  TasbeehPresetDTO,
  TranslationEditionDTO,
  UserProgressDTO,
} from '@wird/shared-types';

export interface ApiClientConfig {
  baseUrl: string;
  getAccessToken?: () => Promise<string | null> | string | null;
  timeoutMs?: number;
}

export class WirdApiError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: unknown;

  constructor(message: string, statusCode: number, code = 'API_ERROR', details?: unknown) {
    super(message);
    this.name = 'WirdApiError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
  }
}

export class WirdApiClient {
  private readonly baseUrl: string;
  private readonly getAccessToken?: () => Promise<string | null> | string | null;
  private readonly timeoutMs: number;

  constructor(config: ApiClientConfig) {
    this.baseUrl = config.baseUrl.replace(/\/+$/, '');
    this.getAccessToken = config.getAccessToken;
    this.timeoutMs = config.timeoutMs ?? 15000;
  }

  public async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const token = this.getAccessToken ? await this.getAccessToken() : null;
      const headers = new Headers(init.headers);
      headers.set('Accept', 'application/json');
      if (init.body && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json');
      }
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }

      const normalizedPath = path.startsWith('/') ? path : `/${path}`;
      const response = await fetch(`${this.baseUrl}${normalizedPath}`, {
        ...init,
        headers,
        signal: controller.signal,
      });

      const payload = (await response.json()) as ApiResponse<T>;

      if (!response.ok || !payload.success) {
        const errorBody = !payload.success
          ? payload.error
          : { code: 'HTTP_ERROR', message: `Request failed with status ${response.status}` };
        throw new WirdApiError(
          errorBody.message,
          response.status,
          errorBody.code,
          errorBody.details,
        );
      }

      return payload.data;
    } finally {
      clearTimeout(timer);
    }
  }

  public getHealth(): Promise<HealthStatus> {
    return this.request<HealthStatus>('/health');
  }

  // --- Phase 03: Quran Foundation Backend Proxy Endpoints ---

  public getQuranStatus(): Promise<QuranApiStatusDTO> {
    return this.request<QuranApiStatusDTO>('/quran/status');
  }

  public getSurahs(language = 'ar'): Promise<SurahSummary[]> {
    return this.request<SurahSummary[]>(
      `/quran/surahs?language=${encodeURIComponent(language)}`,
    );
  }

  public getSurahAyahs(
    surahId: number,
    options?: {
      page?: number;
      perPage?: number;
      translationId?: number;
      tafsirId?: number;
    },
  ): Promise<PaginatedVersesDTO> {
    const params = new URLSearchParams();
    if (options?.page) params.set('page', String(options.page));
    if (options?.perPage) params.set('perPage', String(options.perPage));
    if (options?.translationId) params.set('translationId', String(options.translationId));
    if (options?.tafsirId) params.set('tafsirId', String(options.tafsirId));
    const qs = params.toString();
    return this.request<PaginatedVersesDTO>(
      `/quran/surahs/${surahId}/ayahs${qs ? `?${qs}` : ''}`,
    );
  }

  public getPageAyahs(
    pageNumber: number,
    options?: { translationId?: number },
  ): Promise<PaginatedVersesDTO> {
    const qs = options?.translationId ? `?translationId=${options.translationId}` : '';
    return this.request<PaginatedVersesDTO>(`/quran/pages/${pageNumber}${qs}`);
  }

  public getJuzList(): Promise<JuzMetadataDTO[]> {
    return this.request<JuzMetadataDTO[]>('/quran/juz');
  }

  public getJuzAyahs(
    juzNumber: number,
    options?: { page?: number; perPage?: number; translationId?: number },
  ): Promise<PaginatedVersesDTO> {
    const params = new URLSearchParams();
    if (options?.page) params.set('page', String(options.page));
    if (options?.perPage) params.set('perPage', String(options.perPage));
    if (options?.translationId) params.set('translationId', String(options.translationId));
    const qs = params.toString();
    return this.request<PaginatedVersesDTO>(
      `/quran/juz/${juzNumber}${qs ? `?${qs}` : ''}`,
    );
  }

  public getQuranLanguages(): Promise<LanguageResourceDTO[]> {
    return this.request<LanguageResourceDTO[]>('/quran/languages');
  }

  public getTranslations(language?: string): Promise<TranslationEditionDTO[]> {
    const qs = language ? `?language=${encodeURIComponent(language)}` : '';
    return this.request<TranslationEditionDTO[]>(`/quran/translations${qs}`);
  }

  public getTafsirs(language?: string): Promise<TafsirEditionDTO[]> {
    const qs = language ? `?language=${encodeURIComponent(language)}` : '';
    return this.request<TafsirEditionDTO[]>(`/quran/tafsirs${qs}`);
  }

  public getAyahTafsir(tafsirId: number, ayahKey: string): Promise<AyahTafsirDTO> {
    return this.request<AyahTafsirDTO>(
      `/quran/tafsirs/${tafsirId}/ayah/${encodeURIComponent(ayahKey)}`,
    );
  }

  public getRecitations(): Promise<RecitationMetadataDTO[]> {
    return this.request<RecitationMetadataDTO[]>('/quran/recitations');
  }

  public searchQuran(
    query: string,
    options?: { language?: string; page?: number; pageSize?: number },
  ): Promise<QuranSearchResponseDTO> {
    const params = new URLSearchParams({ q: query });
    if (options?.language) params.set('language', options.language);
    if (options?.page) params.set('page', String(options.page));
    if (options?.pageSize) params.set('pageSize', String(options.pageSize));
    return this.request<QuranSearchResponseDTO>(`/quran/search?${params.toString()}`);
  }

  // --- Phase 04: Verified Azkar & Tasbeeh Endpoints ---

  public getAzkarCategories(): Promise<AzkarCategoryDTO[]> {
    return this.request<AzkarCategoryDTO[]>('/azkar/categories');
  }

  public getAzkarByCategory(categoryId: string | number): Promise<AzkarItemDTO[]> {
    return this.request<AzkarItemDTO[]>(`/azkar/${encodeURIComponent(String(categoryId))}`);
  }

  public getTasbeehPresets(): Promise<TasbeehPresetDTO[]> {
    return this.request<TasbeehPresetDTO[]>('/azkar/presets/tasbeeh');
  }

  // --- Phase 05: Verified Quran Audio Endpoints ---

  public getAudioReciters(): Promise<ReciterDTO[]> {
    return this.request<ReciterDTO[]>('/audio/reciters');
  }

  public getSurahAudio(surahId: number, reciterId?: string): Promise<SurahAudioTrackDTO> {
    const qs = reciterId ? `?reciterId=${encodeURIComponent(reciterId)}` : '';
    return this.request<SurahAudioTrackDTO>(`/audio/surahs/${surahId}${qs}`);
  }

  public getAyahAudio(
    surahId: number,
    ayahNumber: number,
    reciterId?: string,
  ): Promise<AyahAudioTrackDTO> {
    const qs = reciterId ? `?reciterId=${encodeURIComponent(reciterId)}` : '';
    return this.request<AyahAudioTrackDTO>(
      `/audio/surahs/${surahId}/ayahs/${ayahNumber}${qs}`,
    );
  }

  // --- Phase 06: Prayer Times & Qibla Endpoints ---

  public getPrayerTimes(options: {
    lat: number;
    lng: number;
    date?: string;
    method?: string;
    madhab?: 'shafi' | 'hanafi';
  }): Promise<DailyPrayerTimesDTO> {
    const params = new URLSearchParams({
      lat: String(options.lat),
      lng: String(options.lng),
    });
    if (options.date) params.set('date', options.date);
    if (options.method) params.set('method', options.method);
    if (options.madhab) params.set('madhab', options.madhab);
    return this.request<DailyPrayerTimesDTO>(`/prayer/times?${params.toString()}`);
  }

  public getQiblaDirection(lat: number, lng: number): Promise<QiblaDirectionDTO> {
    return this.request<QiblaDirectionDTO>(
      `/prayer/qibla?lat=${encodeURIComponent(String(lat))}&lng=${encodeURIComponent(String(lng))}`,
    );
  }

  // --- Phase 07: Authentication & Cloud Sync Endpoints ---

  public register(input: {
    name: string;
    email: string;
    password: string;
  }): Promise<AuthResponseDTO> {
    return this.request<AuthResponseDTO>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  public login(input: { email: string; password: string }): Promise<AuthResponseDTO> {
    return this.request<AuthResponseDTO>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  public refreshSession(refreshToken: string): Promise<AuthResponseDTO> {
    return this.request<AuthResponseDTO>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    });
  }

  public logout(refreshToken: string): Promise<{ revoked: boolean }> {
    return this.request<{ revoked: boolean }>('/auth/logout', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    });
  }

  public getCurrentUser(): Promise<AuthUserDTO> {
    return this.request<AuthUserDTO>('/auth/me');
  }

  public getUserBookmarks(): Promise<BookmarkDTO[]> {
    return this.request<BookmarkDTO[]>('/user/bookmarks');
  }

  public saveUserBookmark(input: {
    id?: string;
    surahId: number;
    ayahId: number;
    verseKey?: string;
    surahNameAr?: string | null;
    pageNumber: number;
    note?: string | null;
  }): Promise<BookmarkDTO> {
    return this.request<BookmarkDTO>('/user/bookmarks', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  public deleteUserBookmark(id: string): Promise<{ deleted: boolean }> {
    return this.request<{ deleted: boolean }>(`/user/bookmarks/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  }

  public getUserProgress(): Promise<UserProgressDTO> {
    return this.request<UserProgressDTO>('/user/progress');
  }

  public getUserSettings(): Promise<CloudSyncSettingsPayload> {
    return this.request<CloudSyncSettingsPayload>('/user/settings');
  }

  public updateUserSettings(
    settings: CloudSyncSettingsPayload,
  ): Promise<CloudSyncSettingsPayload> {
    return this.request<CloudSyncSettingsPayload>('/user/settings', {
      method: 'PUT',
      body: JSON.stringify(settings),
    });
  }

  public syncUserData(payload: CloudSyncPayloadDTO): Promise<CloudSyncResultDTO> {
    return this.request<CloudSyncResultDTO>('/user/sync', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  public submitFeedback(input: {
    category: 'BUG' | 'CONTENT' | 'SUGGESTION' | 'OTHER';
    message: string;
    appVersion?: string;
  }): Promise<FeedbackReportDTO> {
    return this.request<FeedbackReportDTO>('/feedback', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  // --- Phase 07: Admin Dashboard RBAC Endpoints ---

  public getAdminOverview(): Promise<AdminOverviewDTO> {
    return this.request<AdminOverviewDTO>('/admin/overview');
  }

  public getAdminContentRegistry(): Promise<ContentRegistryEntryDTO[]> {
    return this.request<ContentRegistryEntryDTO[]>('/admin/content-registry');
  }

  public createAdminContentRegistryEntry(input: {
    contentType: string;
    title: string;
    originalSource: string;
    sourceUrl: string;
    attribution: string;
    licenseInformation: string;
    version: string;
    reviewStatus?: ContentReviewStatus;
  }): Promise<ContentRegistryEntryDTO> {
    return this.request<ContentRegistryEntryDTO>('/admin/content-registry', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  public reviewAdminContentRegistryEntry(
    id: string,
    input: { reviewStatus: ContentReviewStatus; reviewNotes?: string },
  ): Promise<ContentRegistryEntryDTO> {
    return this.request<ContentRegistryEntryDTO>(
      `/admin/content-registry/${encodeURIComponent(id)}/review`,
      {
        method: 'PATCH',
        body: JSON.stringify(input),
      },
    );
  }

  public getAdminAzkar(): Promise<AdminAzkarRecordDTO[]> {
    return this.request<AdminAzkarRecordDTO[]>('/admin/azkar');
  }

  public createAdminAzkar(input: {
    categorySlug: string;
    textAr: string;
    translationEn?: string;
    repetitions: number;
    reference: string;
    sourceBook: string;
    grading?: string;
    contentVersion?: string;
  }): Promise<AdminAzkarRecordDTO> {
    return this.request<AdminAzkarRecordDTO>('/admin/azkar', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  public reviewAdminAzkar(
    id: string,
    reviewStatus: ContentReviewStatus,
  ): Promise<AdminAzkarRecordDTO> {
    return this.request<AdminAzkarRecordDTO>(
      `/admin/azkar/${encodeURIComponent(id)}/review`,
      {
        method: 'PATCH',
        body: JSON.stringify({ reviewStatus }),
      },
    );
  }

  public getAdminAnnouncements(): Promise<AnnouncementDTO[]> {
    return this.request<AnnouncementDTO[]>('/admin/announcements');
  }

  public createAdminAnnouncement(input: {
    titleAr: string;
    titleEn: string;
    bodyAr: string;
    bodyEn: string;
    active?: boolean;
  }): Promise<AnnouncementDTO> {
    return this.request<AnnouncementDTO>('/admin/announcements', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  public toggleAdminAnnouncement(id: string, active: boolean): Promise<AnnouncementDTO> {
    return this.request<AnnouncementDTO>(
      `/admin/announcements/${encodeURIComponent(id)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ active }),
      },
    );
  }

  public getAdminFeedback(): Promise<FeedbackReportDTO[]> {
    return this.request<FeedbackReportDTO[]>('/admin/feedback');
  }

  public updateAdminFeedback(
    id: string,
    input: { status: FeedbackStatus; adminNotes?: string },
  ): Promise<FeedbackReportDTO> {
    return this.request<FeedbackReportDTO>(`/admin/feedback/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    });
  }

  public getAdminAuditLogs(): Promise<AuditLogEntryDTO[]> {
    return this.request<AuditLogEntryDTO[]>('/admin/audit-logs');
  }
}

export function createApiClient(config: ApiClientConfig): WirdApiClient {
  return new WirdApiClient(config);
}
