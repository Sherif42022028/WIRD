import React, { useEffect, useState } from 'react';
import {
  BellRing,
  BookOpen,
  CalendarCheck,
  Check,
  Compass,
  Copy,
  Download,
  ExternalLink,
  Globe,
  Headphones,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { PhoneShowcase } from './components/PhoneShowcase';
import { RELEASE_CONFIG, RELEASE_HISTORY } from './config/release';
import { SITE_COPY, type SiteLanguage } from './data/content';

function interpolate(template: string, vars: Record<string, string>): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) => vars[key] ?? '');
}

const FEATURE_ICONS: Record<string, React.ReactNode> = {
  mushaf: <BookOpen className="h-5 w-5 text-wird-goldSoft" />,
  audio: <Headphones className="h-5 w-5 text-wird-goldSoft" />,
  azkar: <Sparkles className="h-5 w-5 text-wird-goldSoft" />,
  prayer: <Compass className="h-5 w-5 text-wird-goldSoft" />,
  notifications: <BellRing className="h-5 w-5 text-wird-goldSoft" />,
  khatmah: <CalendarCheck className="h-5 w-5 text-wird-goldSoft" />,
};

export function App(): React.JSX.Element {
  const [lang, setLang] = useState<SiteLanguage>('ar');
  const [copiedSha, setCopiedSha] = useState(false);

  const isRtl = lang === 'ar';
  const copy = SITE_COPY[lang];

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
  }, [lang, isRtl]);

  const handleCopySha = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(RELEASE_CONFIG.sha256);
      setCopiedSha(true);
      setTimeout(() => setCopiedSha(false), 2200);
    } catch {
      // Fallback ignored if clipboard is restricted
    }
  };

  return (
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      className={`min-h-screen bg-wird-bg text-wird-text ${
        isRtl ? 'font-arabic' : 'font-latin'
      }`}
    >
      {/* Top Sticky Navbar */}
      <header className="sticky top-0 z-40 border-b border-wird-gold/15 bg-wird-bg/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <a href="#" className="flex items-center gap-3">
            <img
              src="./brand/icon.png"
              alt="WIRD"
              className="h-10 w-10 rounded-xl border border-wird-gold/40 shadow-sm"
            />
            <div className="leading-tight">
              <div className="font-display text-xl font-bold text-wird-ivory">
                {isRtl ? 'وِرد' : 'WIRD'}
              </div>
              <div className="text-[11px] text-wird-goldSoft">
                {isRtl ? 'WIRD • v' + RELEASE_CONFIG.version : 'وِرد • v' + RELEASE_CONFIG.version}
              </div>
            </div>
          </a>

          <nav className="hidden items-center gap-7 text-sm font-medium text-wird-muted md:flex">
            <a href="#features" className="transition hover:text-wird-goldSoft">
              {copy.nav.features}
            </a>
            <a href="#preview" className="transition hover:text-wird-goldSoft">
              {copy.nav.preview}
            </a>
            <a href="#download" className="transition hover:text-wird-goldSoft">
              {copy.nav.download}
            </a>
            <a href="#install" className="transition hover:text-wird-goldSoft">
              {copy.nav.install}
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-wird-gold/25 bg-wird-deep px-3 py-2 text-xs font-semibold text-wird-muted transition hover:border-wird-gold/50 hover:text-wird-text"
            >
              <Globe className="h-3.5 w-3.5 text-wird-goldSoft" />
              <span>{lang === 'ar' ? 'EN' : 'العربية'}</span>
            </button>

            <a
              href={RELEASE_CONFIG.apkDownloadUrl}
              download={RELEASE_CONFIG.fileName}
              className="gold-shimmer inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-wird-bg shadow-sm transition active:scale-[0.98]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>{copy.nav.cta}</span>
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section with Subtle Islamic Geometric Star Lattice */}
      <section className="islamic-pattern relative overflow-hidden border-b border-wird-gold/15">
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 0%, rgba(21, 59, 48, 0.55) 0%, rgba(11, 33, 27, 0.92) 70%)',
          }}
        />

        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:py-20">
          {/* Editorial Hero Copy */}
          <div className="flex flex-col items-start gap-6 lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-wird-gold/35 bg-wird-emerald/60 px-4 py-1.5 text-xs font-semibold text-wird-goldSoft">
              <span className="h-2 w-2 rounded-full bg-[#4CAF82]" />
              <span>
                {interpolate(copy.hero.badge, { version: `v${RELEASE_CONFIG.version}` })}
              </span>
            </div>

            <div className="space-y-3">
              <p className="font-display text-3xl font-bold text-wird-goldSoft sm:text-4xl">
                {copy.hero.brandTitle}
              </p>
              <h1 className="font-display text-4xl font-bold leading-tight text-wird-ivory sm:text-5xl lg:text-6xl">
                {copy.hero.headline}
              </h1>
            </div>

            <p className="max-w-xl text-base leading-relaxed text-wird-muted sm:text-lg">
              {copy.hero.subheadline}
            </p>

            {/* Primary Download & GitHub CTAs */}
            <div className="flex flex-wrap items-center gap-3.5 pt-1">
              <a
                href={RELEASE_CONFIG.apkDownloadUrl}
                download={RELEASE_CONFIG.fileName}
                className="gold-shimmer inline-flex items-center gap-2.5 rounded-2xl px-7 py-4 text-sm font-extrabold text-wird-bg shadow-[0_12px_32px_rgba(199,164,91,0.22)] transition active:scale-[0.98] sm:text-base"
              >
                <Download className="h-5 w-5" />
                <span>{copy.hero.primaryCta}</span>
                <span className="rounded-lg bg-wird-bg/15 px-2 py-0.5 font-latin text-xs font-bold">
                  {RELEASE_CONFIG.sizeLabel}
                </span>
              </a>

              <a
                href={RELEASE_CONFIG.githubRepoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-2xl border border-wird-gold/35 bg-wird-deep/80 px-5 py-4 text-sm font-semibold text-wird-ivory transition hover:border-wird-gold/60 hover:bg-wird-emerald/60"
              >
                <span>{copy.hero.secondaryCta}</span>
                <ExternalLink className="h-4 w-4 text-wird-goldSoft" />
              </a>
            </div>

            <p className="text-xs text-wird-muted/90">
              {interpolate(copy.hero.metaLine, {
                version: `v${RELEASE_CONFIG.version}`,
                size: RELEASE_CONFIG.sizeLabel,
                android: RELEASE_CONFIG.minAndroid,
                abi: RELEASE_CONFIG.architecture,
              })}
            </p>

            {/* Trust Pillars */}
            <div className="grid w-full max-w-xl grid-cols-2 gap-2.5 pt-2 sm:grid-cols-2">
              {copy.hero.trustItems.map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-2 rounded-xl border border-wird-gold/15 bg-wird-deep/65 px-3.5 py-2.5 text-xs font-medium text-wird-ivory"
                >
                  <ShieldCheck className="h-4 w-4 shrink-0 text-wird-goldSoft" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Interactive Live WIRD Phone Preview */}
          <div className="flex justify-center lg:col-span-5">
            <PhoneShowcase lang={lang} />
          </div>
        </div>
      </section>

      {/* Ornamental Islamic Divider */}
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-6 py-2 opacity-60">
        <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-wird-gold/40 to-transparent" />
        <span className="font-quran text-lg text-wird-gold">۞</span>
        <div className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-wird-gold/40 to-transparent" />
      </div>

      {/* Features Grid */}
      <section id="features" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold tracking-wide text-wird-goldSoft">
            {copy.features.eyebrow}
          </p>
          <h2 className="mt-2 font-display text-3xl font-bold text-wird-ivory sm:text-4xl">
            {copy.features.title}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-wird-muted sm:text-base">
            {copy.features.subtitle}
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {copy.features.items.map((item) => (
            <div
              key={item.id}
              className="emerald-card rounded-2xl p-6 transition duration-200 hover:-translate-y-0.5"
            >
              <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-wird-gold/30 bg-wird-gold/10">
                {FEATURE_ICONS[item.id]}
              </div>
              <h3 className="text-lg font-bold text-wird-ivory">{item.title}</h3>
              <p className="mt-2.5 text-sm leading-relaxed text-wird-muted">{item.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Dedicated Verified APK Download & Release Card */}
      <section
        id="download"
        className="border-y border-wird-gold/15 bg-wird-deep/55 py-16 lg:py-20"
      >
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="text-center">
            <p className="text-xs font-bold text-wird-goldSoft">{copy.release.eyebrow}</p>
            <h2 className="mt-2 font-display text-3xl font-bold text-wird-ivory sm:text-4xl">
              {copy.release.title}
            </h2>
            <p className="mx-auto mt-2.5 max-w-xl text-sm text-wird-muted sm:text-base">
              {copy.release.subtitle}
            </p>
          </div>

          <div className="mt-10 overflow-hidden rounded-3xl border border-wird-gold/35 bg-gradient-to-br from-wird-emerald/80 via-wird-deep to-wird-bg p-6 shadow-2xl sm:p-8">
            <div className="flex flex-col justify-between gap-6 border-b border-wird-gold/20 pb-6 md:flex-row md:items-center">
              <div className="flex items-center gap-4">
                <img
                  src="./brand/icon.png"
                  alt="WIRD App Icon"
                  className="h-16 w-16 rounded-2xl border border-wird-gold/45 shadow-lg"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-2xl font-bold text-wird-ivory">
                      {isRtl ? 'وِرد | WIRD' : 'WIRD | وِرد'}
                    </h3>
                    <span className="rounded-full border border-wird-gold/40 bg-wird-gold/15 px-3 py-0.5 font-latin text-xs font-bold text-wird-goldSoft">
                      v{RELEASE_CONFIG.version} (Build {RELEASE_CONFIG.versionCode})
                    </span>
                  </div>
                  <p className="mt-1 font-latin text-xs text-wird-muted">
                    {RELEASE_CONFIG.fileName}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={RELEASE_CONFIG.apkDownloadUrl}
                  download={RELEASE_CONFIG.fileName}
                  className="gold-shimmer inline-flex items-center gap-2 rounded-2xl px-6 py-3.5 text-sm font-extrabold text-wird-bg shadow-lg transition active:scale-[0.98]"
                >
                  <Download className="h-4 w-4" />
                  <span>
                    {interpolate(copy.release.downloadBtn, {
                      fileName: RELEASE_CONFIG.fileName,
                      size: RELEASE_CONFIG.sizeLabel,
                    })}
                  </span>
                </a>

                <a
                  href={RELEASE_CONFIG.githubReleasesUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-wird-gold/30 bg-wird-bg/60 px-4 py-3.5 text-xs font-semibold text-wird-ivory transition hover:border-wird-gold/60"
                >
                  <span>{copy.release.allReleasesBtn}</span>
                  <ExternalLink className="h-3.5 w-3.5 text-wird-goldSoft" />
                </a>
              </div>
            </div>

            {/* Metadata Grid */}
            <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {[
                [copy.release.labelVersion, `v${RELEASE_CONFIG.version}`],
                [copy.release.labelSize, RELEASE_CONFIG.sizeLabel],
                [copy.release.labelAndroid, RELEASE_CONFIG.minAndroid],
                [copy.release.labelArch, RELEASE_CONFIG.architecture],
                [copy.release.labelDate, RELEASE_CONFIG.releaseDate],
                [copy.release.labelPackage, RELEASE_CONFIG.packageId],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-xl border border-wird-gold/15 bg-wird-bg/55 p-3"
                >
                  <div className="text-[11px] text-wird-muted">{label}</div>
                  <div className="mt-1 font-latin text-xs font-bold text-wird-ivory">{value}</div>
                </div>
              ))}
            </div>

            {/* SHA-256 Verification Box */}
            <div className="mt-5 flex flex-col justify-between gap-3 rounded-2xl border border-wird-gold/20 bg-wird-bg/75 px-4 py-3 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <div className="text-[11px] font-semibold text-wird-goldSoft">
                  {copy.release.shaLabel}
                </div>
                <code className="mt-0.5 block truncate font-mono text-xs text-wird-muted">
                  {RELEASE_CONFIG.sha256}
                </code>
              </div>
              <button
                type="button"
                onClick={() => void handleCopySha()}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-wird-gold/30 bg-wird-emerald/60 px-3.5 py-2 text-xs font-semibold text-wird-goldSoft transition hover:border-wird-gold"
              >
                {copiedSha ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedSha ? copy.release.copiedSha : copy.release.copySha}</span>
              </button>
            </div>

            {/* Release Notes Timeline */}
            <div className="mt-8 border-t border-wird-gold/20 pt-6">
              <h4 className="text-sm font-bold text-wird-goldSoft">
                {copy.release.whatsNewTitle}
              </h4>
              <div className="mt-4 grid gap-4 md:grid-cols-3">
                {RELEASE_HISTORY.slice(0, 3).map((rel, idx) => (
                  <div
                    key={rel.version}
                    className={`rounded-2xl border p-4 ${
                      idx === 0
                        ? 'border-wird-gold/45 bg-wird-emerald/45'
                        : 'border-wird-gold/15 bg-wird-bg/45'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-latin font-bold text-wird-goldSoft">
                        v{rel.version}
                      </span>
                      <span className="font-latin text-[11px] text-wird-muted">{rel.date}</span>
                    </div>
                    <div className="mt-1.5 text-sm font-bold text-wird-ivory">
                      {isRtl ? rel.titleAr : rel.titleEn}
                    </div>
                    <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-wird-muted">
                      {(isRtl ? rel.highlightsAr : rel.highlightsEn).map((point) => (
                        <li key={point} className="flex items-start gap-1.5">
                          <span className="mt-1 text-wird-gold">•</span>
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Step Installation Guide */}
      <section id="install" className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="text-center">
          <p className="text-xs font-bold text-wird-goldSoft">{copy.install.eyebrow}</p>
          <h2 className="mt-2 font-display text-3xl font-bold text-wird-ivory sm:text-4xl">
            {copy.install.title}
          </h2>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {copy.install.steps.map((step) => (
            <div key={step.num} className="emerald-card rounded-2xl p-6">
              <div className="mb-4 inline-flex h-10 w-10 items-center justify-center rounded-xl border border-wird-gold/40 bg-wird-gold/15 font-display text-xl font-bold text-wird-goldSoft">
                {step.num}
              </div>
              <h3 className="text-base font-bold text-wird-ivory">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-wird-muted">{step.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Footer with Scholarly Attribution */}
      <footer className="border-t border-wird-gold/15 bg-[#071713] py-10">
        <div className="mx-auto max-w-6xl space-y-4 px-4 text-center sm:px-6">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-wird-goldSoft">
            <span className="font-quran text-base">۞</span>
            <span>{copy.footer.attributionTitle}</span>
            <span className="font-quran text-base">۞</span>
          </div>
          <p className="mx-auto max-w-3xl text-xs leading-relaxed text-wird-muted">
            {copy.footer.attributionBody}
          </p>
          <div className="pt-2 text-xs text-wird-muted/80">{copy.footer.copyright}</div>
        </div>
      </footer>
    </div>
  );
}

export default App;
