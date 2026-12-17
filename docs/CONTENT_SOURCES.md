# WIRD | وِرد — Content Sources

Only traceable, verified, and licensed Islamic sources are permitted in WIRD. No fabricated religious texts, unverified references, or unauthorized web scraping are allowed.

| Domain | Primary Source | Verification / Secondary Source | Scheduled Phase | Current Status |
| --- | --- | --- | --- | --- |
| Quran Text (Offline Verbatim Arabic), Surahs, Ayahs, 604 Pages, 30 Juz, 60 Hizb | Tanzil Project Uthmani v1.1 (`https://tanzil.net/`) — CC BY 3.0 verbatim | Quran Foundation Content API v4 (`https://api-docs.quran.com/`) for live sync, translations, tafsir & recitations | Phase 03 & Phase 05 | **Verified & Active Offline** (114 Surahs, 6,236 Ayahs; SHA-256 `d889481bb98855b3cdd38313e41d03dfbbe8ad01bbaf6112d4f0a97a7f4d4be0`); Quran Foundation API ready for `.env` credentials |
| Azkar & Daily Supplications | *Hisn al-Muslim* (Sa'id ibn Ali ibn Wahf al-Qahtani) via authorized copies (`https://www.islamhouse.com/`) | Hadith references via Sunnah.com (`https://sunnah.com/`) | Phase 04 | **Verified & Active Offline** (`database/sources/hisn-al-muslim.verified.json`, `APPROVED` records only) |
| Quran Audio Recitations (Surah & Ayah-level) | QuranicAudio.com (`https://quranicaudio.com/`) & EveryAyah.com (`https://everyayah.com/`) | Quran Foundation Recitations API v4 when `.env` configured | Phase 05 | **Verified & Active** (`database/sources/reciters.verified.json`, 8 approved reciters; HTTP 200 verified) |
| Tafsir & Translations (Open Scholarly Fallback) | AlQuran.cloud (`https://api.alquran.cloud/v1`) — King Fahd Complex *Al-Tafsir Al-Muyassar*, *Tafsir Al-Jalalayn*, *Saheeh International*, *Pickthall*, *Yusuf Ali* | Quran Foundation Content API v4 primary when `.env` configured | Phase 05 | **Verified & Active** (cached offline in SQLite on first read) |
| Prayer Times | Local astronomical calculation engine | AlAdhan API (`https://aladhan.com/prayer-times-api`) as optional data source | Phase 06 | Preferences schema ready |
| Fonts | Google Fonts (`https://fonts.google.com/`): `Cairo` / `IBM Plex Sans Arabic`, `Noto Naskh Arabic`, `Inter` | Verify license before distribution | Phase 02 | Tokens defined |

## Content Registry Governance

All religious content stored in PostgreSQL is tracked in `content_registry` with `original_source`, `source_url`, `attribution`, `license_information`, `version`, `last_verification_date`, and `review_status` (`DRAFT`, `UNDER_REVIEW`, `APPROVED`, `REJECTED`). Only `APPROVED` content may be published.
