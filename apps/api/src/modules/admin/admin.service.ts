import crypto from 'node:crypto';
import type {
  AdminAzkarRecordDTO,
  AdminOverviewDTO,
  AnnouncementDTO,
  AuditLogEntryDTO,
  ContentRegistryEntryDTO,
  ContentReviewStatus,
  FeedbackReportDTO,
  FeedbackStatus,
  UserRole,
} from '@wird/shared-types';
import { env } from '../../config/env';
import { getServerDb } from '../../database/serverStore';
import { getQuranFoundationIntegrationStatus } from '../../integrations/quranFoundation.integration';
import type { AuthenticatedUser } from '../../middleware/authMiddleware';
import { AppError } from '../../middleware/errorHandler';

const TANZIL_VERIFIED_SHA256 =
  'd889481bb98855b3cdd38313e41d03dfbbe8ad01bbaf6112d4f0a97a7f4d4be0';

export function recordAuditLog(
  actor: AuthenticatedUser,
  action: string,
  entityType: string,
  entityId: string | null,
  details: Record<string, unknown> = {},
): AuditLogEntryDTO {
  const db = getServerDb();
  const id = `aud_${crypto.randomUUID()}`;
  const createdAt = new Date().toISOString();

  db.prepare(`
    INSERT INTO audit_logs (
      id, actor_user_id, actor_email, actor_role, action,
      entity_type, entity_id, details_json, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);
  `).run(
    id,
    actor.id,
    actor.email,
    actor.role,
    action,
    entityType,
    entityId,
    JSON.stringify(details),
    createdAt,
  );

  return {
    id,
    actorUserId: actor.id,
    actorEmail: actor.email,
    actorRole: actor.role,
    action,
    entityType,
    entityId,
    details,
    createdAt,
  };
}

export function listAuditLogs(limit = 50): AuditLogEntryDTO[] {
  const db = getServerDb();
  const rows = db
    .prepare('SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT ?;')
    .all(limit) as Array<{
    id: string;
    actor_user_id: string;
    actor_email: string;
    actor_role: string;
    action: string;
    entity_type: string;
    entity_id: string | null;
    details_json: string;
    created_at: string;
  }>;

  return rows.map((r) => ({
    id: r.id,
    actorUserId: r.actor_user_id,
    actorEmail: r.actor_email,
    actorRole: r.actor_role as UserRole,
    action: r.action,
    entityType: r.entity_type,
    entityId: r.entity_id,
    details: JSON.parse(r.details_json) as Record<string, unknown>,
    createdAt: r.created_at,
  }));
}

export function getAdminOverview(): AdminOverviewDTO {
  const db = getServerDb();
  const count = (sql: string): number =>
    (db.prepare(sql).get() as { c: number }).c;

  const qf = getQuranFoundationIntegrationStatus();

  return {
    counts: {
      users: count('SELECT COUNT(*) AS c FROM users;'),
      bookmarks: count('SELECT COUNT(*) AS c FROM user_bookmarks;'),
      contentRegistry: count('SELECT COUNT(*) AS c FROM content_registry;'),
      pendingReviews: count(
        "SELECT COUNT(*) AS c FROM content_registry WHERE review_status IN ('DRAFT', 'UNDER_REVIEW');",
      ),
      approvedAzkar: count(
        "SELECT COUNT(*) AS c FROM admin_azkar WHERE review_status = 'APPROVED';",
      ),
      pendingAzkar: count(
        "SELECT COUNT(*) AS c FROM admin_azkar WHERE review_status IN ('DRAFT', 'UNDER_REVIEW');",
      ),
      activeAnnouncements: count('SELECT COUNT(*) AS c FROM announcements WHERE active = 1;'),
      openFeedback: count(
        "SELECT COUNT(*) AS c FROM feedback_reports WHERE status IN ('OPEN', 'IN_REVIEW');",
      ),
      auditLogs: count('SELECT COUNT(*) AS c FROM audit_logs;'),
    },
    quranMonitoring: {
      textSource: 'Tanzil Project (Uthmani v1.1 — CC BY 3.0 Verbatim)',
      version: '1.1',
      totalSurahs: 114,
      totalAyahs: 6236,
      verbatimSha256: TANZIL_VERIFIED_SHA256,
      editableInAdmin: false,
      quranFoundationConfigured: qf.status === 'CONFIGURED',
      quranFoundationEnvironment: env.QURAN_FOUNDATION_ENV,
    },
    recentAuditLogs: listAuditLogs(10),
  };
}

export function listContentRegistry(): ContentRegistryEntryDTO[] {
  const db = getServerDb();
  const rows = db
    .prepare('SELECT * FROM content_registry ORDER BY updated_at DESC;')
    .all() as Array<{
    id: string;
    content_type: string;
    title: string;
    original_source: string;
    source_url: string;
    attribution: string;
    license_information: string;
    version: string;
    last_verification_date: string;
    review_status: string;
    reviewed_by: string | null;
    review_notes: string | null;
    updated_at: string;
  }>;

  return rows.map((r) => ({
    id: r.id,
    contentType: r.content_type,
    title: r.title,
    originalSource: r.original_source,
    sourceUrl: r.source_url,
    attribution: r.attribution,
    licenseInformation: r.license_information,
    version: r.version,
    lastVerificationDate: r.last_verification_date,
    reviewStatus: r.review_status as ContentReviewStatus,
    reviewedBy: r.reviewed_by,
    reviewNotes: r.review_notes,
    updatedAt: r.updated_at,
  }));
}

export function createContentRegistryEntry(
  actor: AuthenticatedUser,
  input: {
    contentType: string;
    title: string;
    originalSource: string;
    sourceUrl: string;
    attribution: string;
    licenseInformation: string;
    version: string;
    reviewStatus?: ContentReviewStatus;
  },
): ContentRegistryEntryDTO {
  const db = getServerDb();
  const id = `src_${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  // Editors submit as UNDER_REVIEW; only Reviewer/Super Admin can directly approve
  const status: ContentReviewStatus =
    input.reviewStatus === 'APPROVED' &&
    (actor.role === 'SUPER_ADMIN' || actor.role === 'RELIGIOUS_CONTENT_REVIEWER')
      ? 'APPROVED'
      : 'UNDER_REVIEW';

  db.prepare(`
    INSERT INTO content_registry (
      id, content_type, title, original_source, source_url, attribution,
      license_information, version, last_verification_date, review_status,
      reviewed_by, review_notes, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, ?);
  `).run(
    id,
    input.contentType,
    input.title,
    input.originalSource,
    input.sourceUrl,
    input.attribution,
    input.licenseInformation,
    input.version,
    now.slice(0, 10),
    status,
    status === 'APPROVED' ? actor.email : null,
    now,
  );

  recordAuditLog(actor, 'CONTENT_REGISTRY_CREATED', 'content_registry', id, {
    title: input.title,
    contentType: input.contentType,
    reviewStatus: status,
  });

  return listContentRegistry().find((e) => e.id === id)!;
}

export function reviewContentRegistryEntry(
  actor: AuthenticatedUser,
  id: string,
  input: { reviewStatus: ContentReviewStatus; reviewNotes?: string },
): ContentRegistryEntryDTO {
  const db = getServerDb();
  const existing = db.prepare('SELECT id, title FROM content_registry WHERE id = ?;').get(id) as
    | { id: string; title: string }
    | undefined;
  if (!existing) {
    throw new AppError(404, 'CONTENT_ENTRY_NOT_FOUND', `Content registry entry "${id}" not found.`);
  }

  const now = new Date().toISOString();
  db.prepare(`
    UPDATE content_registry
    SET review_status = ?, reviewed_by = ?, review_notes = COALESCE(?, review_notes),
        last_verification_date = ?, updated_at = ?
    WHERE id = ?;
  `).run(input.reviewStatus, actor.email, input.reviewNotes ?? null, now.slice(0, 10), now, id);

  recordAuditLog(actor, 'CONTENT_REGISTRY_REVIEWED', 'content_registry', id, {
    title: existing.title,
    reviewStatus: input.reviewStatus,
    reviewNotes: input.reviewNotes ?? null,
  });

  return listContentRegistry().find((e) => e.id === id)!;
}

export function listAdminAzkar(): AdminAzkarRecordDTO[] {
  const db = getServerDb();
  const rows = db
    .prepare('SELECT * FROM admin_azkar ORDER BY updated_at DESC;')
    .all() as Array<{
    id: string;
    category_slug: string;
    text_ar: string;
    translation_en: string | null;
    repetitions: number;
    reference: string;
    source_book: string;
    grading: string | null;
    content_version: string;
    review_status: string;
    reviewed_by: string | null;
    updated_at: string;
  }>;

  return rows.map((r) => ({
    id: r.id,
    categorySlug: r.category_slug,
    textAr: r.text_ar,
    translationEn: r.translation_en,
    repetitions: r.repetitions,
    reference: r.reference,
    sourceBook: r.source_book,
    grading: r.grading,
    contentVersion: r.content_version,
    reviewStatus: r.review_status as ContentReviewStatus,
    reviewedBy: r.reviewed_by,
    updatedAt: r.updated_at,
  }));
}

export function createAdminAzkar(
  actor: AuthenticatedUser,
  input: {
    categorySlug: string;
    textAr: string;
    translationEn?: string;
    repetitions: number;
    reference: string;
    sourceBook: string;
    grading?: string;
    contentVersion?: string;
  },
): AdminAzkarRecordDTO {
  const db = getServerDb();
  const id = `azk_${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  // Always enters governance queue as UNDER_REVIEW until explicitly reviewed (Part 07 & 13)
  db.prepare(`
    INSERT INTO admin_azkar (
      id, category_slug, text_ar, translation_en, repetitions, reference,
      source_book, grading, content_version, review_status, reviewed_by, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'UNDER_REVIEW', NULL, ?);
  `).run(
    id,
    input.categorySlug,
    input.textAr,
    input.translationEn ?? null,
    input.repetitions,
    input.reference,
    input.sourceBook,
    input.grading ?? null,
    input.contentVersion ?? '1.0.1',
    now,
  );

  recordAuditLog(actor, 'AZKAR_SUBMITTED_FOR_REVIEW', 'admin_azkar', id, {
    categorySlug: input.categorySlug,
    reference: input.reference,
  });

  return listAdminAzkar().find((a) => a.id === id)!;
}

export function reviewAdminAzkar(
  actor: AuthenticatedUser,
  id: string,
  reviewStatus: ContentReviewStatus,
): AdminAzkarRecordDTO {
  const db = getServerDb();
  const existing = db.prepare('SELECT id, category_slug FROM admin_azkar WHERE id = ?;').get(id) as
    | { id: string; category_slug: string }
    | undefined;
  if (!existing) {
    throw new AppError(404, 'AZKAR_NOT_FOUND', `Azkar record "${id}" not found.`);
  }

  const now = new Date().toISOString();
  db.prepare(
    'UPDATE admin_azkar SET review_status = ?, reviewed_by = ?, updated_at = ? WHERE id = ?;',
  ).run(reviewStatus, actor.email, now, id);

  recordAuditLog(actor, 'AZKAR_REVIEWED', 'admin_azkar', id, {
    categorySlug: existing.category_slug,
    reviewStatus,
  });

  return listAdminAzkar().find((a) => a.id === id)!;
}

export function listAnnouncements(activeOnly = false): AnnouncementDTO[] {
  const db = getServerDb();
  const sql = activeOnly
    ? 'SELECT * FROM announcements WHERE active = 1 ORDER BY published_at DESC;'
    : 'SELECT * FROM announcements ORDER BY published_at DESC;';
  const rows = db.prepare(sql).all() as Array<{
    id: string;
    title_ar: string;
    title_en: string;
    body_ar: string;
    body_en: string;
    active: number;
    published_at: string;
    created_by: string;
  }>;

  return rows.map((r) => ({
    id: r.id,
    titleAr: r.title_ar,
    titleEn: r.title_en,
    bodyAr: r.body_ar,
    bodyEn: r.body_en,
    active: r.active === 1,
    publishedAt: r.published_at,
    createdBy: r.created_by,
  }));
}

export function createAnnouncement(
  actor: AuthenticatedUser,
  input: {
    titleAr: string;
    titleEn: string;
    bodyAr: string;
    bodyEn: string;
    active?: boolean;
  },
): AnnouncementDTO {
  const db = getServerDb();
  const id = `ann_${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO announcements (
      id, title_ar, title_en, body_ar, body_en, active, published_at, created_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?);
  `).run(
    id,
    input.titleAr,
    input.titleEn,
    input.bodyAr,
    input.bodyEn,
    input.active === false ? 0 : 1,
    now,
    actor.email,
  );

  recordAuditLog(actor, 'ANNOUNCEMENT_CREATED', 'announcement', id, {
    titleEn: input.titleEn,
  });

  return listAnnouncements(false).find((a) => a.id === id)!;
}

export function updateAnnouncementActive(
  actor: AuthenticatedUser,
  id: string,
  active: boolean,
): AnnouncementDTO {
  const db = getServerDb();
  const existing = db.prepare('SELECT id FROM announcements WHERE id = ?;').get(id);
  if (!existing) {
    throw new AppError(404, 'ANNOUNCEMENT_NOT_FOUND', `Announcement "${id}" not found.`);
  }

  db.prepare('UPDATE announcements SET active = ? WHERE id = ?;').run(active ? 1 : 0, id);
  recordAuditLog(actor, 'ANNOUNCEMENT_TOGGLED', 'announcement', id, { active });
  return listAnnouncements(false).find((a) => a.id === id)!;
}

export function createFeedbackReport(input: {
  userId: string | null;
  category: 'BUG' | 'CONTENT' | 'SUGGESTION' | 'OTHER';
  message: string;
  appVersion?: string;
}): FeedbackReportDTO {
  const db = getServerDb();
  const id = `fb_${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  db.prepare(`
    INSERT INTO feedback_reports (
      id, user_id, category, message, app_version, status, admin_notes, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, 'OPEN', NULL, ?, ?);
  `).run(id, input.userId, input.category, input.message, input.appVersion ?? null, now, now);

  return {
    id,
    userId: input.userId,
    category: input.category,
    message: input.message,
    appVersion: input.appVersion ?? null,
    status: 'OPEN',
    adminNotes: null,
    createdAt: now,
    updatedAt: now,
  };
}

export function listFeedbackReports(): FeedbackReportDTO[] {
  const db = getServerDb();
  const rows = db
    .prepare('SELECT * FROM feedback_reports ORDER BY created_at DESC;')
    .all() as Array<{
    id: string;
    user_id: string | null;
    category: string;
    message: string;
    app_version: string | null;
    status: string;
    admin_notes: string | null;
    created_at: string;
    updated_at: string;
  }>;

  return rows.map((r) => ({
    id: r.id,
    userId: r.user_id,
    category: r.category as FeedbackReportDTO['category'],
    message: r.message,
    appVersion: r.app_version,
    status: r.status as FeedbackStatus,
    adminNotes: r.admin_notes,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }));
}

export function updateFeedbackReport(
  actor: AuthenticatedUser,
  id: string,
  input: { status: FeedbackStatus; adminNotes?: string },
): FeedbackReportDTO {
  const db = getServerDb();
  const existing = db.prepare('SELECT id FROM feedback_reports WHERE id = ?;').get(id);
  if (!existing) {
    throw new AppError(404, 'FEEDBACK_NOT_FOUND', `Feedback report "${id}" not found.`);
  }

  const now = new Date().toISOString();
  db.prepare(
    'UPDATE feedback_reports SET status = ?, admin_notes = COALESCE(?, admin_notes), updated_at = ? WHERE id = ?;',
  ).run(input.status, input.adminNotes ?? null, now, id);

  recordAuditLog(actor, 'FEEDBACK_UPDATED', 'feedback_report', id, {
    status: input.status,
  });

  return listFeedbackReports().find((f) => f.id === id)!;
}
