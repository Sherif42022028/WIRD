import React, { useState } from 'react';
import { BookOpen, Compass, Moon, Sparkles, Sun } from 'lucide-react';
import { SITE_COPY, VERBATIM_FATIHAH_PREVIEW, type SiteLanguage } from '../data/content';

type PreviewTab = 'mushaf' | 'prayer' | 'azkar';

interface PhoneShowcaseProps {
  lang: SiteLanguage;
}

export function PhoneShowcase({ lang }: PhoneShowcaseProps): React.JSX.Element {
  const [activeTab, setActiveTab] = useState<PreviewTab>('mushaf');
  const [mushafNight, setMushafNight] = useState<boolean>(false);
  const [tasbeehCount, setTasbeehCount] = useState<number>(33);
  const copy = SITE_COPY[lang].mockup;

  const tabs: readonly { key: PreviewTab; label: string; icon: React.ReactNode }[] = [
    { key: 'mushaf', label: copy.tabMushaf, icon: <BookOpen className="h-3.5 w-3.5" /> },
    { key: 'prayer', label: copy.tabPrayer, icon: <Compass className="h-3.5 w-3.5" /> },
    { key: 'azkar', label: copy.tabAzkar, icon: <Sparkles className="h-3.5 w-3.5" /> },
  ];

  return (
    <div id="preview" className="flex flex-col items-center gap-4">
      {/* Screen Switcher Pills */}
      <div className="inline-flex items-center gap-1 rounded-full border border-wird-gold/25 bg-wird-deep/90 p-1 backdrop-blur">
        {tabs.map((tab) => {
          const active = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                active
                  ? 'bg-wird-gold text-wird-bg shadow-sm'
                  : 'text-wird-muted hover:text-wird-text'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Sculpted Android Phone Bezel */}
      <div className="relative w-[312px] sm:w-[336px] rounded-[2.6rem] border-[6px] border-[#1A3B31] bg-[#071713] p-2 shadow-[0_30px_90px_rgba(0,0,0,0.65)] ring-1 ring-wird-gold/30">
        {/* Camera Punch-Hole */}
        <div className="mx-auto mb-1.5 mt-0.5 h-2.5 w-2.5 rounded-full bg-[#0F2B23] ring-1 ring-wird-gold/20" />

        {/* Screen Viewport */}
        <div className="relative h-[530px] overflow-hidden rounded-[2rem] border border-wird-gold/20 bg-wird-bg">
          {activeTab === 'mushaf' ? (
            <div
              className={`relative flex h-full flex-col transition-colors duration-300 ${
                mushafNight ? 'bg-[#0B211B] text-[#F5F0E5]' : 'bg-[#FAF5E6] text-[#0E1F18]'
              }`}
            >
              {/* Authentic Book Spine Fold Shadow */}
              <div
                className="pointer-events-none absolute inset-y-0 left-0 z-10 flex w-5"
                aria-hidden="true"
              >
                <div className="w-1.5 bg-[#0B211B]" />
                <div className="w-[1px] bg-wird-gold/55" />
                <div
                  className="flex-1"
                  style={{
                    background: mushafNight
                      ? 'linear-gradient(90deg, rgba(0,0,0,0.45), transparent)'
                      : 'linear-gradient(90deg, rgba(11,33,27,0.22), transparent)',
                  }}
                />
              </div>

              {/* Minimal Mushaf Toolbar */}
              <div
                className={`flex items-center justify-between border-b px-4 py-2.5 text-xs ${
                  mushafNight
                    ? 'border-wird-gold/25 bg-[#0E261F] text-wird-goldSoft'
                    : 'border-wird-gold/30 bg-[#F3E9D2] text-[#153B30]'
                }`}
              >
                <span className="font-bold">{copy.surahTitle}</span>
                <button
                  type="button"
                  onClick={() => setMushafNight((v) => !v)}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition ${
                    mushafNight
                      ? 'border-wird-gold/40 bg-wird-emerald text-wird-goldSoft'
                      : 'border-[#153B30]/25 bg-white/60 text-[#153B30]'
                  }`}
                >
                  {mushafNight ? <Sun className="h-3 w-3" /> : <Moon className="h-3 w-3" />}
                  <span>{mushafNight ? copy.lightPaper : copy.nightEmerald}</span>
                </button>
              </div>

              {/* Running Margin Header */}
              <div className="flex items-center justify-between px-6 pt-2.5 text-[11px] opacity-70">
                <span>{copy.surahTitle}</span>
                <span>{copy.juzLabel}</span>
              </div>

              {/* Classical Surah Cartouche */}
              <div className="mx-5 mt-2 rounded-lg border border-wird-gold/50 p-0.5">
                <div
                  className={`flex items-center justify-between rounded-[6px] border px-3 py-1.5 text-[11px] ${
                    mushafNight
                      ? 'border-wird-gold/25 bg-[#102A22]'
                      : 'border-[#153B30]/20 bg-[#F2E7CE]'
                  }`}
                >
                  <span className="opacity-70">{copy.meccanLabel}</span>
                  <span className="font-display text-base font-bold">سورة الفاتحة</span>
                  <span className="text-wird-gold">✦</span>
                </div>
              </div>

              {/* Verbatim KFGQPC HAFS Calligraphy Block */}
              <div
                dir="rtl"
                className="flex flex-1 flex-col justify-center px-6 py-3 text-center"
              >
                <p
                  className="font-quran text-[22px] leading-[2.1]"
                  style={{ fontFeatureSettings: '"calt" 1, "liga" 1, "rlig" 1' }}
                >
                  {VERBATIM_FATIHAH_PREVIEW.map((ayah) => (
                    <span key={ayah.num}>
                      {ayah.text}
                      <span
                        className={`mx-1 ${
                          mushafNight ? 'text-[#C7A45B]' : 'text-[#2A6B54]'
                        }`}
                      >
                        {'\u06DD'}
                        {ayah.arNum}
                      </span>{' '}
                    </span>
                  ))}
                </p>
              </div>

              {/* Bottom Page Medallion */}
              <div className="flex items-center gap-3 px-6 pb-3.5">
                <div className="h-[1px] flex-1 bg-wird-gold/30" />
                <span
                  className={`rounded-full border border-wird-gold/50 px-3 py-0.5 text-[11px] font-bold ${
                    mushafNight ? 'bg-[#102A22] text-wird-goldSoft' : 'bg-[#F2E7CE] text-[#153B30]'
                  }`}
                >
                  ١
                </span>
                <div className="h-[1px] flex-1 bg-wird-gold/30" />
              </div>
            </div>
          ) : activeTab === 'prayer' ? (
            <div className="flex h-full flex-col justify-between bg-wird-bg p-4 text-wird-text">
              {/* Hero Next Prayer Card */}
              <div className="rounded-2xl border border-wird-gold/35 bg-gradient-to-br from-wird-emerald to-wird-deep p-4">
                <div className="flex items-center justify-between text-[11px] text-wird-goldSoft">
                  <span>{copy.nextPrayerTag}</span>
                  <span className="rounded-full bg-wird-gold/15 px-2 py-0.5">
                    {copy.nextPrayerRemain}
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className="font-display text-2xl font-bold text-wird-ivory">
                    {copy.nextPrayerName}
                  </span>
                  <span className="text-lg font-bold text-wird-goldSoft">
                    {lang === 'ar' ? '5:04 م' : '5:04 PM'}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-5 gap-1 border-t border-wird-gold/20 pt-2.5 text-center text-[10px]">
                  {[
                    ['الفجر', lang === 'ar' ? '5:14 ص' : '5:14 AM'],
                    ['الظهر', lang === 'ar' ? '11:55 ص' : '11:55 AM'],
                    ['العصر', lang === 'ar' ? '2:43 م' : '2:43 PM'],
                    ['المغرب', lang === 'ar' ? '5:04 م' : '5:04 PM'],
                    ['العشاء', lang === 'ar' ? '6:31 م' : '6:31 PM'],
                  ].map(([name, time], idx) => (
                    <div
                      key={name}
                      className={`rounded-lg py-1 ${
                        idx === 3 ? 'bg-wird-gold/20 text-wird-goldSoft font-bold' : 'text-wird-muted'
                      }`}
                    >
                      <div>{name}</div>
                      <div className="font-latin mt-0.5">{time}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3D Qibla Compass Visual */}
              <div className="flex flex-col items-center gap-2 rounded-2xl border border-wird-gold/25 bg-wird-deep/90 p-4">
                <span className="rounded-full border border-wird-gold/30 bg-wird-gold/10 px-2.5 py-0.5 text-[10px] font-semibold text-wird-goldSoft">
                  {copy.qiblaBadge}
                </span>
                <svg viewBox="0 0 180 180" className="h-44 w-44">
                  <polygon points="90,4 84,14 96,14" fill="#4CAF82" />
                  <circle
                    cx="90"
                    cy="94"
                    r="74"
                    fill="rgba(16,42,34,0.85)"
                    stroke="#4CAF82"
                    strokeWidth="2.5"
                  />
                  <circle
                    cx="90"
                    cy="94"
                    r="60"
                    fill="none"
                    stroke="rgba(216,190,131,0.3)"
                    strokeWidth="1"
                  />
                  <text x="90" y="34" fill="#E07A7A" fontSize="10" fontWeight="bold" textAnchor="middle">
                    ش
                  </text>
                  <text x="150" y="98" fill="#D8BE83" fontSize="10" textAnchor="middle">
                    شر
                  </text>
                  <text x="90" y="160" fill="#B9C5BD" fontSize="10" textAnchor="middle">
                    ج
                  </text>
                  <text x="30" y="98" fill="#B9C5BD" fontSize="10" textAnchor="middle">
                    غ
                  </text>
                  {/* Aligned Qibla Needle + Kaaba */}
                  <line
                    x1="90"
                    y1="94"
                    x2="90"
                    y2="46"
                    stroke="#4CAF82"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />
                  <polygon points="90,38 84,50 96,50" fill="#4CAF82" />
                  <rect
                    x="82"
                    y="22"
                    width="16"
                    height="14"
                    rx="2.5"
                    fill="#121212"
                    stroke="#D8BE83"
                    strokeWidth="1.5"
                  />
                  <line x1="82" y1="27" x2="98" y2="27" stroke="#D8BE83" strokeWidth="1.8" />
                  <circle cx="90" cy="94" r="6" fill="#4CAF82" stroke="#0B211B" strokeWidth="2" />
                </svg>
                <span className="text-[11px] font-semibold text-[#6EE7B7]">
                  {copy.qiblaAligned}
                </span>
              </div>
            </div>
          ) : (
            <div className="flex h-full flex-col justify-between bg-wird-bg p-4 text-wird-text">
              {/* Morning Adhkar Card */}
              <div className="rounded-2xl border border-wird-gold/30 bg-wird-deep p-4">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-wird-goldSoft text-sm">{copy.azkarTitle}</span>
                  <span className="text-[10px] text-wird-muted">{copy.azkarSubtitle}</span>
                </div>
                <p
                  dir="rtl"
                  className="mt-3 font-display text-base leading-relaxed text-wird-ivory"
                >
                  «أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا
                  اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ»
                </p>
                <div className="mt-2 text-[10px] text-wird-muted">رواه مسلم • حصن المسلم</div>
              </div>

              {/* Interactive Digital Tasbeeh Preview */}
              <div className="flex flex-col items-center gap-3 rounded-2xl border border-wird-gold/30 bg-gradient-to-b from-wird-emerald/70 to-wird-deep p-5">
                <p className="font-display text-lg font-bold text-wird-goldSoft">
                  {copy.tasbeehPhrase}
                </p>
                <button
                  type="button"
                  onClick={() => setTasbeehCount((c) => (c >= 100 ? 1 : c + 1))}
                  className="group relative flex h-36 w-36 flex-col items-center justify-center rounded-full border-2 border-wird-gold bg-wird-bg/80 shadow-[0_0_32px_rgba(199,164,91,0.18)] transition active:scale-95"
                >
                  <span className="font-latin text-4xl font-bold text-wird-ivory">
                    {tasbeehCount}
                  </span>
                  <span className="mt-1 text-[10px] text-wird-goldSoft">
                    {lang === 'ar' ? 'اضغط للتسبيح' : 'Tap to count'}
                  </span>
                </button>
                <span className="text-[11px] text-wird-muted">{copy.tasbeehCount}</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
