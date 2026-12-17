import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpenCheck,
  CheckCircle2,
  ClipboardList,
  Database,
  LayoutDashboard,
  Lock,
  LogOut,
  Megaphone,
  MessageSquareWarning,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type {
  AdminAzkarRecordDTO,
  AdminOverviewDTO,
  AnnouncementDTO,
  AuditLogEntryDTO,
  AuthUserDTO,
  ContentRegistryEntryDTO,
  FeedbackReportDTO,
} from '@wird/shared-types';
import {
  adminApi,
  clearAdminSession,
  getStoredAdminSession,
  saveAdminSession,
} from './services/adminApi';

type AdminSection =
  | 'overview'
  | 'registry'
  | 'azkar'
  | 'announcements'
  | 'feedback'
  | 'audit';

export default function App(): React.JSX.Element {
  const [user, setUser] = useState<AuthUserDTO | null>(() => getStoredAdminSession().user);
  const [section, setSection] = useState<AdminSection>('overview');

  // Login Form
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // Admin Data
  const [overview, setOverview] = useState<AdminOverviewDTO | null>(null);
  const [registry, setRegistry] = useState<ContentRegistryEntryDTO[]>([]);
  const [azkar, setAzkar] = useState<AdminAzkarRecordDTO[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementDTO[]>([]);
  const [feedback, setFeedback] = useState<FeedbackReportDTO[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntryDTO[]>([]);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  // New Azkar Form
  const [newAzkarCat, setNewAzkarCat] = useState('general');
  const [newAzkarText, setNewAzkarText] = useState('');
  const [newAzkarRef, setNewAzkarRef] = useState('');
  const [newAzkarSource, setNewAzkarSource] = useState('Hisn al-Muslim');
  const [newAzkarReps, setNewAzkarReps] = useState('1');

  // New Announcement Form
  const [annTitleAr, setAnnTitleAr] = useState('');
  const [annTitleEn, setAnnTitleEn] = useState('');
  const [annBodyAr, setAnnBodyAr] = useState('');
  const [annBodyEn, setAnnBodyEn] = useState('');

  const canReview =
    user?.role === 'SUPER_ADMIN' || user?.role === 'RELIGIOUS_CONTENT_REVIEWER';
  const canEdit = user?.role === 'SUPER_ADMIN' || user?.role === 'CONTENT_EDITOR';

  const loadAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setBannerMessage(null);
    try {
      const [ov, reg, azk, ann, fb, aud] = await Promise.all([
        adminApi.getAdminOverview(),
        adminApi.getAdminContentRegistry(),
        adminApi.getAdminAzkar(),
        adminApi.getAdminAnnouncements(),
        adminApi.getAdminFeedback(),
        adminApi.getAdminAuditLogs(),
      ]);
      setOverview(ov);
      setRegistry(reg);
      setAzkar(azk);
      setAnnouncements(ann);
      setFeedback(fb);
      setAuditLogs(aud);
    } catch (err) {
      setBannerMessage(
        err instanceof Error ? err.message : 'Failed to load admin governance data.',
      );
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleLogin = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    setAuthError(null);
    setLoading(true);
    try {
      const res = await adminApi.login({ email: email.trim(), password });
      if (res.user.role === 'USER') {
        setAuthError('Access denied: standard USER accounts cannot sign in to the Admin Console.');
        return;
      }
      saveAdminSession(res.tokens.accessToken, res.tokens.refreshToken, res.user);
      setUser(res.user);
      setPassword('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async (): Promise<void> => {
    const { refreshToken } = getStoredAdminSession();
    if (refreshToken) {
      try {
        await adminApi.logout(refreshToken);
      } catch {
        // Proceed clearing local session
      }
    }
    clearAdminSession();
    setUser(null);
    setOverview(null);
  };

  const handleSubmitAzkar = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!newAzkarText.trim() || !newAzkarRef.trim()) return;
    await adminApi.createAdminAzkar({
      categorySlug: newAzkarCat,
      textAr: newAzkarText.trim(),
      repetitions: Math.max(1, Number(newAzkarReps) || 1),
      reference: newAzkarRef.trim(),
      sourceBook: newAzkarSource.trim() || 'Hisn al-Muslim',
    });
    setNewAzkarText('');
    setNewAzkarRef('');
    setBannerMessage('Azkar submitted into UNDER_REVIEW queue and recorded in Audit Logs.');
    await loadAll();
  };

  const handleCreateAnnouncement = async (e: React.FormEvent): Promise<void> => {
    e.preventDefault();
    if (!annTitleAr.trim() || !annTitleEn.trim()) return;
    await adminApi.createAdminAnnouncement({
      titleAr: annTitleAr.trim(),
      titleEn: annTitleEn.trim(),
      bodyAr: annBodyAr.trim() || annTitleAr.trim(),
      bodyEn: annBodyEn.trim() || annTitleEn.trim(),
      active: true,
    });
    setAnnTitleAr('');
    setAnnTitleEn('');
    setAnnBodyAr('');
    setAnnBodyEn('');
    setBannerMessage('Announcement published and recorded in Audit Logs.');
    await loadAll();
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-wird-bg flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl border border-wird-gold/40 bg-wird-deep p-8 shadow-2xl">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl border border-wird-gold/50 bg-wird-emerald text-wird-gold">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h1 className="text-2xl font-bold text-wird-text">WIRD | وِرد Admin</h1>
            <p className="mt-1 text-sm text-wird-muted">
              Role-Based Content Governance & Audit Console
            </p>
          </div>

          <form onSubmit={(e) => void handleLogin(e)} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-wird-goldSoft">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@wird.app"
                className="w-full rounded-lg border border-wird-border bg-wird-bg px-3.5 py-2.5 text-sm text-wird-text outline-none focus:border-wird-gold"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-wird-goldSoft">
                Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-wird-border bg-wird-bg px-3.5 py-2.5 text-sm text-wird-text outline-none focus:border-wird-gold"
              />
            </div>

            {authError ? (
              <div className="rounded-lg border border-red-400/40 bg-red-950/50 p-3 text-xs text-red-200">
                {authError}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-wird-gold py-2.5 text-sm font-bold text-wird-bg transition hover:bg-wird-goldSoft disabled:opacity-60"
            >
              {loading ? 'Signing in...' : 'Sign In to Admin Console'}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-wird-muted">
            Roles: SUPER_ADMIN • CONTENT_EDITOR • RELIGIOUS_CONTENT_REVIEWER
          </p>
        </div>
      </div>
    );
  }

  const navItems: readonly { id: AdminSection; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview & Quran Integrity', icon: <LayoutDashboard className="h-4 w-4" /> },
    { id: 'registry', label: 'Content Sources Registry', icon: <Database className="h-4 w-4" /> },
    { id: 'azkar', label: 'Azkar Review Workflow', icon: <BookOpenCheck className="h-4 w-4" /> },
    { id: 'announcements', label: 'Announcements', icon: <Megaphone className="h-4 w-4" /> },
    { id: 'feedback', label: 'User Feedback & Reports', icon: <MessageSquareWarning className="h-4 w-4" /> },
    { id: 'audit', label: 'Immutable Audit Logs', icon: <ClipboardList className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-screen bg-wird-bg text-wird-text flex">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 border-r border-wird-border bg-wird-deep p-5 flex flex-col">
        <div className="mb-6 border-b border-wird-border pb-4">
          <h1 className="text-xl font-bold text-wird-goldSoft">WIRD | وِرد</h1>
          <p className="text-xs text-wird-muted mt-1">{user.email}</p>
          <span className="mt-2 inline-block rounded-full border border-wird-gold/40 bg-wird-emerald px-2.5 py-0.5 text-[11px] font-semibold text-wird-goldSoft">
            {user.role}
          </span>
        </div>

        <nav className="flex-1 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setSection(item.id)}
              className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition ${
                section === item.id
                  ? 'border border-wird-gold/40 bg-wird-emerald text-wird-goldSoft'
                  : 'text-wird-muted hover:bg-wird-surface hover:text-wird-text'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <button
          onClick={() => void handleLogout()}
          className="mt-6 flex items-center justify-center gap-2 rounded-lg border border-wird-border py-2 text-xs font-semibold text-wird-muted hover:border-wird-gold hover:text-wird-text"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8 overflow-y-auto space-y-6">
        {bannerMessage ? (
          <div className="rounded-xl border border-wird-gold/40 bg-wird-emerald/60 px-4 py-3 text-sm text-wird-goldSoft">
            {bannerMessage}
          </div>
        ) : null}

        {section === 'overview' && overview ? (
          <div className="space-y-6">
            <div>
              <h2 className="text-2xl font-bold">Governance Overview</h2>
              <p className="text-sm text-wird-muted">
                Live database counts only — zero fabricated analytics.
              </p>
            </div>

            {/* Real Metrics Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Registered Accounts', value: overview.counts.users },
                { label: 'Approved Azkar', value: overview.counts.approvedAzkar },
                { label: 'Pending Reviews', value: overview.counts.pendingReviews + overview.counts.pendingAzkar },
                { label: 'Open Feedback Reports', value: overview.counts.openFeedback },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-xl border border-wird-border bg-wird-surface p-4"
                >
                  <p className="text-xs text-wird-muted">{stat.label}</p>
                  <p className="mt-1 text-2xl font-bold text-wird-goldSoft">{stat.value}</p>
                </div>
              ))}
            </div>

            {/* Read-Only Quran Integrity Card */}
            <div className="rounded-xl border border-wird-gold/40 bg-wird-deep p-5 space-y-2">
              <div className="flex items-center gap-2 text-wird-goldSoft font-bold">
                <Lock className="h-4 w-4" />
                <span>Quran Text Integrity Monitor (Strictly Read-Only)</span>
              </div>
              <p className="text-sm text-wird-text">
                {overview.quranMonitoring.textSource} — {overview.quranMonitoring.totalSurahs} Surahs /{' '}
                {overview.quranMonitoring.totalAyahs} Ayahs
              </p>
              <p className="text-xs font-mono text-wird-muted break-all">
                SHA-256: {overview.quranMonitoring.verbatimSha256}
              </p>
              <p className="text-xs text-wird-muted">
                Quranic text is protected against free editing in the Admin Dashboard per WIRD governance policy.
              </p>
            </div>
          </div>
        ) : null}

        {section === 'registry' ? (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold">Content Sources & License Registry</h2>
            <div className="space-y-3">
              {registry.map((entry) => (
                <div
                  key={entry.id}
                  className="rounded-xl border border-wird-border bg-wird-surface p-4 flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-wird-emerald px-2 py-0.5 text-[11px] font-bold text-wird-goldSoft">
                        {entry.contentType}
                      </span>
                      <span className="text-xs font-semibold text-wird-muted">
                        v{entry.version} • {entry.reviewStatus}
                      </span>
                    </div>
                    <h3 className="font-bold text-wird-text">{entry.title}</h3>
                    <p className="text-xs text-wird-muted">
                      {entry.originalSource} — {entry.licenseInformation}
                    </p>
                    <p className="text-xs text-wird-goldSoft">{entry.attribution}</p>
                  </div>
                  {canReview ? (
                    <div className="flex gap-2">
                      <button
                        onClick={() =>
                          void adminApi
                            .reviewAdminContentRegistryEntry(entry.id, {
                              reviewStatus: 'APPROVED',
                            })
                            .then(() => loadAll())
                        }
                        className="rounded-lg border border-emerald-500/40 bg-emerald-950/60 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-900"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() =>
                          void adminApi
                            .reviewAdminContentRegistryEntry(entry.id, {
                              reviewStatus: 'REJECTED',
                            })
                            .then(() => loadAll())
                        }
                        className="rounded-lg border border-red-500/40 bg-red-950/60 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-900"
                      >
                        Reject
                      </button>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {section === 'azkar' ? (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold">Azkar Management & Scholarly Review</h2>

            {canEdit ? (
              <form
                onSubmit={(e) => void handleSubmitAzkar(e)}
                className="rounded-xl border border-wird-border bg-wird-surface p-5 space-y-3"
              >
                <h3 className="font-bold text-wird-goldSoft">
                  Submit New Azkar Entry (Enters UNDER_REVIEW Queue)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <input
                    value={newAzkarCat}
                    onChange={(e) => setNewAzkarCat(e.target.value)}
                    placeholder="Category slug (e.g. morning)"
                    className="rounded-lg border border-wird-border bg-wird-bg px-3 py-2 text-sm"
                  />
                  <input
                    value={newAzkarRef}
                    onChange={(e) => setNewAzkarRef(e.target.value)}
                    placeholder="Verified Hadith Reference"
                    className="rounded-lg border border-wird-border bg-wird-bg px-3 py-2 text-sm"
                  />
                  <input
                    type="number"
                    min={1}
                    value={newAzkarReps}
                    onChange={(e) => setNewAzkarReps(e.target.value)}
                    placeholder="Repetitions"
                    className="rounded-lg border border-wird-border bg-wird-bg px-3 py-2 text-sm"
                  />
                </div>
                <textarea
                  dir="rtl"
                  rows={2}
                  value={newAzkarText}
                  onChange={(e) => setNewAzkarText(e.target.value)}
                  placeholder="النص العربي الموثّق للذكر..."
                  className="w-full rounded-lg border border-wird-border bg-wird-bg px-3 py-2 text-sm"
                />
                <div className="flex items-center justify-between gap-3">
                  <input
                    value={newAzkarSource}
                    onChange={(e) => setNewAzkarSource(e.target.value)}
                    placeholder="Source book"
                    className="flex-1 rounded-lg border border-wird-border bg-wird-bg px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-wird-gold px-4 py-2 text-sm font-bold text-wird-bg"
                  >
                    Submit for Review
                  </button>
                </div>
              </form>
            ) : null}

            <div className="space-y-3">
              {azkar.slice(0, 30).map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-wird-border bg-wird-surface p-4 flex flex-col md:flex-row justify-between gap-4"
                >
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="rounded bg-wird-emerald px-2 py-0.5 text-wird-goldSoft font-bold">
                        {item.categorySlug}
                      </span>
                      <span className="font-semibold text-wird-muted">
                        {item.reviewStatus} • ×{item.repetitions}
                      </span>
                    </div>
                    <p dir="rtl" className="text-base text-wird-text">
                      {item.textAr}
                    </p>
                    <p className="text-xs text-wird-muted">
                      {item.sourceBook} — {item.reference}
                    </p>
                  </div>
                  {canReview ? (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          void adminApi.reviewAdminAzkar(item.id, 'APPROVED').then(() => loadAll())
                        }
                        className="flex items-center gap-1 rounded-lg border border-emerald-500/40 bg-emerald-950/60 px-3 py-1.5 text-xs font-semibold text-emerald-300"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                      </button>
                      <button
                        onClick={() =>
                          void adminApi.reviewAdminAzkar(item.id, 'REJECTED').then(() => loadAll())
                        }
                        className="flex items-center gap-1 rounded-lg border border-red-500/40 bg-red-950/60 px-3 py-1.5 text-xs font-semibold text-red-300"
                      >
                        <XCircle className="h-3.5 w-3.5" /> Reject
                      </button>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {section === 'announcements' ? (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold">Application Announcements</h2>

            {canEdit ? (
              <form
                onSubmit={(e) => void handleCreateAnnouncement(e)}
                className="rounded-xl border border-wird-border bg-wird-surface p-5 space-y-3"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <input
                    dir="rtl"
                    value={annTitleAr}
                    onChange={(e) => setAnnTitleAr(e.target.value)}
                    placeholder="عنوان الإعلان بالعربية"
                    className="rounded-lg border border-wird-border bg-wird-bg px-3 py-2 text-sm"
                  />
                  <input
                    value={annTitleEn}
                    onChange={(e) => setAnnTitleEn(e.target.value)}
                    placeholder="Announcement Title (English)"
                    className="rounded-lg border border-wird-border bg-wird-bg px-3 py-2 text-sm"
                  />
                  <textarea
                    dir="rtl"
                    value={annBodyAr}
                    onChange={(e) => setAnnBodyAr(e.target.value)}
                    placeholder="نص الإعلان بالعربية"
                    className="rounded-lg border border-wird-border bg-wird-bg px-3 py-2 text-sm"
                  />
                  <textarea
                    value={annBodyEn}
                    onChange={(e) => setAnnBodyEn(e.target.value)}
                    placeholder="Announcement Body (English)"
                    className="rounded-lg border border-wird-border bg-wird-bg px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-lg bg-wird-gold px-4 py-2 text-sm font-bold text-wird-bg"
                >
                  Publish Announcement
                </button>
              </form>
            ) : null}

            <div className="space-y-3">
              {announcements.map((a) => (
                <div
                  key={a.id}
                  className="rounded-xl border border-wird-border bg-wird-surface p-4 flex items-center justify-between gap-4"
                >
                  <div>
                    <h3 className="font-bold">{a.titleEn} / {a.titleAr}</h3>
                    <p className="text-xs text-wird-muted">{a.bodyEn}</p>
                  </div>
                  {canEdit ? (
                    <button
                      onClick={() =>
                        void adminApi.toggleAdminAnnouncement(a.id, !a.active).then(() => loadAll())
                      }
                      className="rounded-lg border border-wird-gold/40 px-3 py-1.5 text-xs font-semibold text-wird-goldSoft"
                    >
                      {a.active ? 'Active (Disable)' : 'Inactive (Enable)'}
                    </button>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {section === 'feedback' ? (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold">User Feedback & Error Reports</h2>
            {feedback.length === 0 ? (
              <p className="text-sm text-wird-muted">No feedback reports submitted yet.</p>
            ) : (
              feedback.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-wird-border bg-wird-surface p-4 flex items-center justify-between gap-4"
                >
                  <div>
                    <span className="text-xs font-bold text-wird-goldSoft">
                      {item.category} • {item.status}
                    </span>
                    <p className="text-sm mt-1">{item.message}</p>
                  </div>
                  <button
                    onClick={() =>
                      void adminApi
                        .updateAdminFeedback(item.id, { status: 'RESOLVED' })
                        .then(() => loadAll())
                    }
                    className="rounded-lg border border-emerald-500/40 px-3 py-1.5 text-xs font-semibold text-emerald-300"
                  >
                    Mark Resolved
                  </button>
                </div>
              ))
            )}
          </div>
        ) : null}

        {section === 'audit' ? (
          <div className="space-y-4">
            <h2 className="text-2xl font-bold">Immutable Audit Logs</h2>
            <div className="overflow-x-auto rounded-xl border border-wird-border bg-wird-surface">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-wird-border bg-wird-deep text-wird-goldSoft">
                  <tr>
                    <th className="p-3">Timestamp</th>
                    <th className="p-3">Actor</th>
                    <th className="p-3">Role</th>
                    <th className="p-3">Action</th>
                    <th className="p-3">Entity</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="border-b border-wird-border/50">
                      <td className="p-3 text-wird-muted">{log.createdAt}</td>
                      <td className="p-3">{log.actorEmail}</td>
                      <td className="p-3 text-wird-goldSoft">{log.actorRole}</td>
                      <td className="p-3 font-semibold">{log.action}</td>
                      <td className="p-3 text-wird-muted">
                        {log.entityType} {log.entityId ?? ''}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
}
