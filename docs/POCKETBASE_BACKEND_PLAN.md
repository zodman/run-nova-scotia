# Run Nova Scotia — Backend & Cutover Plan

> **Branch:** `cmsless`  
> **Goal:** Replace the legacy WordPress site (`runnovascotia.ca`) with a fast React app backed by a self-hosted **PocketBase** server—simple enough for a 100% volunteer non-profit to run on standard cPanel hosting.

---

## Table of Contents

1. [Why PocketBase?](#1-why-pocketbase)
2. [How Everything Fits Together](#2-how-everything-fits-together)
3. [Project Structure & Local Uploads](#3-project-structure--local-uploads)
4. [Data Collections & Server Hooks](#4-data-collections--server-hooks)
5. [Frontend & Offline Fallback](#5-frontend--offline-fallback)
6. [cPanel Hosting & Security](#6-cpanel-hosting--security)
7. [Testing Strategy (Vitest TDD)](#7-testing-strategy-vitest-tdd)
8. [Implementation Roadmap](#8-implementation-roadmap)
9. [TODO: Legacy `runnovascotia.ca` Feature Parity](#9-todo-legacy-runnovascotiaca-feature-parity)

---

## 1. Why PocketBase?

Previously, this app loaded races, clubs, sponsors, and membership tiers from hardcoded JavaScript files and rebuilt `events.ics` only on deploy.

**PocketBase** (a single Go executable with embedded SQLite) solves this without the maintenance burden of WordPress:

- **Volunteer-Friendly Admin UI (`/_/`):** Board members can update races, clubs, sponsors, and board profiles in a browser—no code edits needed.
- **Local File Storage (`public/uploads/`):** Race photos, club logos, sponsor logos, and PDFs live directly on the cPanel server with automatic thumbnails—no S3 or paid cloud storage.
- **Built-In Server Hooks (`pb_hooks/`):** Generates a live calendar feed (`/api/events.ics`), auto-fills race slugs/years, and runs daily external race syncs.
- **Low-Cost cPanel Hosting:** Runs as a lightweight local process (~30 MB RAM) behind Apache `.htaccess`, with built-in daily `.zip` backups.

---

## 2. How Everything Fits Together

```mermaid
flowchart LR
    subgraph Feeds["External Race Feeds"]
        AC["Atlantic Chip API"]
        R541["Route 541"]
        RR["Race Roster Search"]
    end

    subgraph Server["cPanel Server (Apache + PocketBase)"]
        Apache["Apache / .htaccess Proxy"]
        SPA["public_html/ (React App)"]
        Uploads["public_html/uploads/"]
        subgraph PB["PocketBase (127.0.0.1:8090)"]
            Admin["Admin UI (/_/)"]
            API["REST API (/api/*)"]
            Hooks["JS Hooks (pb_hooks/)"]
            DB[("SQLite Database")]
        end
    end

    subgraph Users["Visitors & Calendars"]
        Browser["Web Browser (React SPA)"]
        Cal["Apple / Google / Outlook"]
    end

    Feeds -->|"Daily sync (drafts)"| Hooks
    Hooks <--> DB
    Admin <--> DB
    API <--> DB
    API <-->|"storage symlink"| Uploads
    Apache --> SPA
    Apache --> Uploads
    Apache <-->|"Reverse proxy"| API
    Apache <-->|"Reverse proxy"| Admin
    Browser <-->|"Same-origin HTTPS"| Apache
    Cal -->|"webcal:// /api/events.ics"| Apache
```

---

## 3. Project Structure & Local Uploads

### Key Folders

```text
run-nova-scotia/
├── pocketbase/
│   ├── pb_migrations/            # Schema, legacy events, private contacts & grouping migrations (01–14)
│   ├── pb_hooks/                 # auto_slug, live /api/events.ics, daily sync, public_submissions
│   └── scripts/cpanel-watchdog.sh # Keeps PocketBase alive via cPanel Cron
├── public/
│   ├── .htaccess                 # Apache reverse proxy (/api/*, /_/*) + SPA fallback
│   ├── uploads/                  # Local uploaded media (symlinked from pb_data/storage)
│   └── images/                   # Brand & static fallback images
├── scripts/                      # dev-all, seed-pocketbase, sync-events, generate-calendar
├── src/
│   ├── lib/pocketbase.js         # PocketBase client + asset URL helper
│   ├── services/rnsApi.js        # API fetchers & record normalizers
│   ├── context/RnsDataContext.jsx
│   └── hooks/                    # useEvents, useCommunity, useMembership, useSponsors, useSiteSettings
└── tests/                        # Vitest + Testing Library unit tests
```

> **Note:** `pocketbase/pb_data/`, local PocketBase binaries, and runtime files in `public/uploads/` are gitignored so live databases and uploads are never committed.

### How `public/uploads/` Works

PocketBase writes uploaded files into `pb_data/storage/`. By symlinking that folder to `public/uploads/` (or `~/public_html/uploads/` on cPanel), all uploads stay inside your standard web folder while preserving PocketBase's admin UI and thumbnail generation:

- **Windows (local dev, no admin rights needed):**
  ```powershell
  cmd /c mklink /J pocketbase\pb_data\storage public\uploads
  ```
- **cPanel (production SSH):**
  ```bash
  mkdir -p ~/public_html/uploads ~/pocketbase/pb_data
  ln -s ~/public_html/uploads ~/pocketbase/pb_data/storage
  ```

`public/uploads/.htaccess` disables script execution (`.php`, `.sh`, `.py`, etc.) and directory browsing for security.

---

## 4. Data Collections & Server Hooks

### Current Collections (14 Grouped: 13 Base + 1 View)

All collections are grouped alphabetically in the PocketBase sidebar (`community_*`, `events*`, `inbox_*`, `members*`, `resources_*`, `site_settings`, `sys_*`) and documented field-by-field in **[PocketBase Collections Reference](./POCKETBASE_COLLECTIONS.md)**:

| Collection | Public Access | What It Powers |
| :--- | :--- | :--- |
| `community_board` | Active only | 2027 Volunteer Management Board (18 roles) — optional coordinator contact routing |
| `community_clubs` | Active only | Nova Scotia Run Clubs directory (29 clubs) |
| `community_directory` | Active only | Merged Honorary Life Members (20) & Running Organizations (14) |
| `community_sponsors` | Active only | Official Sponsors & Partners grid (15 sponsors) |
| `events` | Published only | Hero spotlight, Race Calendar (69 races), Event Modal, `/api/events.ics` |
| `events_standings` | Public read | 2026 live standings & 2001–2025 archive (100 entries) |
| `inbox_contact_view` | Admin only *(View)* | Read-only SQLite view joining contact submissions + `community_board` + `site_settings` (`destination_email`) |
| `inbox_submissions` | Create only | **Unified public inbox** for all 5 forms (Contact, Single-Shift Volunteer, Submit Race, Series App, Newsletter) |
| `members` | Active only | **Find Your Member #** lookup (723 members) |
| `membership_plans` | Active only | Membership pricing carousel & modal (7 tiers) |
| `resources_documents` | Active only | Governance PDFs & Race Director downloads (`public/uploads/`) |
| `resources_volunteers` | Active only | 5 upcoming timed volunteer events linked to `events` & `community_board` |
| `site_settings` | Public read | Ticker, stat counters, membership benefits, registrar name & main `contact_emails` (emails stripped publicly) |
| `sys_sync_logs` | Admin only | External partner sync audit trail |

### Embedded Server Hooks (`pocketbase/pb_hooks/`)

- **`auto_slug.pb.js`:** Automatically fills `year` from `event_date` and generates a unique kebab-case `slug` when admins save a race.
- **`calendar_feed.pb.js`:** Serves a live RFC-5545 calendar at `GET /api/events.ics` (supports `?category=` and `?year=` filters plus `ETag` caching). Any edit in PocketBase Admin updates subscribers automatically.
- **`sync_cron.pb.js`:** Runs daily at 06:00 AST to pull upcoming Nova Scotia races from **3 external partner feeds**—Atlantic Chip, Route 541, and Race Roster—and saves newly found races as **`draft`** for board review.
- **`public_submissions.pb.js`:** Forces safe initial statuses (`pending` / `new` / `active: true`) on public submission collections, resolves private destination emails server-side into `resolved_email`, and runs `onRecordEnrich` to strip all private email fields from non-superuser API responses while keeping them **unblurred and editable** inside PocketBase Admin (`/_/`).

### Single Center of Control for Communications (Anti-Scraper Design)

All Run Nova Scotia email routing is managed in **one place** — PocketBase Admin (`/_/`):

- **Main inbox (`admin@...`):** General inquiries default to `site_settings.contact_emails["general"]`.
- **Optional board coordinator routing:** Admins only maintain `contact_emails` (for example, Katie Reynolds with `{"volunteer_management": "foo@bar.com"}`); `contact_keys` is computed automatically as a **read-only** API field by `onRecordEnrich` (removed as an editable column in `1765000014_readonly_contact_keys.js`). Board members with an empty `contact_emails` object stay private.
- **Unblurred for admins, zero emails for scrapers:** All `mailto:` links and personal email addresses are stripped from `src/`. Email fields remain `hidden: false` (unblurred) in PocketBase Admin (`/_/`), while `onRecordEnrich` in `public_submissions.pb.js` strips them dynamically from every public API response (including expanded relations).
- **Read-only admin inbox view (`inbox_contact_view`):** A SQLite `view` collection (`1765000013_group_collections.js`) joins `inbox_submissions` (`type = 'contact'`), `community_board`, and `site_settings` so admins can read sender details, assigned board role, and live `destination_email` in one view while `inbox_submissions` accepts all 5 public form writes.

> **Retired WordPress Feeds:** Legacy `runnovascotia.ca` WordPress feeds were migrated once via `1765000003_import_rns_events.js` and are excluded from automated sync. Official Run NS races are now managed directly in PocketBase Admin (`/_/`).

---

## 5. Frontend & Offline Fallback

The React app talks to PocketBase through a thin service layer and automatically falls back to bundled static data (`src/data/`) if PocketBase is offline or disabled (for example, on GitHub Pages previews).

- **Client (`src/lib/pocketbase.js`):** Defaults to `window.location.origin` in cPanel production (same-origin, zero CORS) and `http://127.0.0.1:8090` in local dev.
- **Shared Data (`src/context/RnsDataContext.jsx`):** Fetches collections once at the app root and exposes them via `useEvents`, `useCommunity`, `useSponsors`, `useMembership`, and `useSiteSettings`.
- **Live Calendar Subscription (`SubscribeCalendarModal.jsx`):** Points subscribers to `/api/events.ics` when PocketBase is live, or falls back to the build-time `./events.ics` file.

---

## 6. cPanel Hosting & Security

### Server Folder Layout

Keep PocketBase and its SQLite database **outside** `public_html/` so the database file can never be downloaded over HTTP:

```text
/home/<cpanel_user>/
├── pocketbase/                        # Private (outside web root)
│   ├── pocketbase                     # Linux amd64 binary
│   ├── pb_migrations/
│   ├── pb_hooks/
│   ├── pb_data/
│   │   ├── data.db                    # SQLite WAL database
│   │   ├── backups/                   # Daily .zip backups
│   │   └── storage -> ~/public_html/uploads
│   └── cpanel-watchdog.sh             # 5-min Cron watchdog
└── public_html/                       # Web root served by Apache
    ├── .htaccess                      # Proxies /api/* & /_/* to 127.0.0.1:8090
    ├── index.html & assets/           # Built React app
    └── uploads/                       # Uploaded images & PDFs
```

### Pre-Flight Host Checks (Before Phase 6)

- Confirm **SSH / Terminal** access is enabled on the cPanel account.
- Confirm Apache **`mod_proxy` and `mod_proxy_http`** are enabled so `.htaccess` `[P]` rules work.
- Confirm the host allows a small persistent background process (~25–40 MB RAM).

### Security & Operations Checklist

- [ ] Set a strong superuser password for `/_/` (and optionally restrict `/_/` by IP or cPanel Password Protect).
- [ ] Keep `public/uploads/.htaccess` in place to block script execution and directory indexes.
- [ ] Keep all public content collections strictly read-only for anonymous visitors (write access only on explicitly hardened submission collections).
- [ ] Enable PocketBase built-in rate limiting on `/api/*` and `/_/` auth endpoints.
- [ ] Enable PocketBase daily local backups (retain 14–30 days in `pb_data/backups/`) alongside cPanel JetBackup.
- [ ] Configure cPanel SMTP (`admin@runnovascotia.ca`) in PocketBase Mailer settings for password resets and form notifications.
- [ ] Enable cPanel **AutoSSL (HTTPS)** so the site, API, Admin UI, and `webcal://` calendar feed run over TLS.

*For exact step-by-step cPanel commands, see **[cPanel Deployment Guide](./DEPLOYMENT_CPANEL.md)**.*

---

## 7. Testing Strategy (Vitest TDD)

All backend helpers, API normalizers, sync logic, and UI wiring follow **Red → Green → Refactor** unit testing with Vitest and React Testing Library (`npm test` / `npm run test:watch`).

| Test Suite | What It Verifies |
| :--- | :--- |
| `tests/pocketbase.test.js` | Same-origin vs local dev URL resolution and asset URL helpers |
| `tests/rnsApi.test.js` | Record normalization (`snake_case` → `camelCase`) and offline fallback |
| `tests/calendarUtils.test.js` | Live `/api/events.ics` URLs and RFC-5545 `.ics` formatting |
| `tests/autoSlug.test.js` | Event slug generation and collision suffixes |
| `tests/syncEvents.test.js` | External partner matching, deduplication, and `draft` creation |
| `tests/components.test.jsx` | Context rendering, fallback behavior, and header flicker guard |

---

## 8. Implementation Roadmap

### Phase 0 — Local PocketBase & Uploads Setup *(Complete)*
- [x] Download PocketBase locally and create `public/uploads/` with hardened `.htaccess`.
- [x] Link `pocketbase/pb_data/storage` → `public/uploads/`.
- [x] Update `.gitignore`, add `.env.example`, `scripts/dev-all.mjs`, and `cpanel-watchdog.sh`.

### Phase 1 — Schema Migrations & Data Seeding *(Complete)*
- [x] Create migrations for all 9 collections plus one-time legacy Run NS event import.
- [x] Write and run `scripts/seed-pocketbase.mjs` to seed 69 events, 28 clubs, 13 sponsors, board/life members, membership plans, and logos.

### Phase 2 — TDD Harness & Frontend Integration *(Complete)*
- [x] Set up Vitest + React Testing Library and write unit tests first.
- [x] Wire `RnsDataProvider` and data hooks across all components with automatic static fallback.
- [x] Clean up unused `onOpenImportModal` prop in `src/App.jsx`.

### Phase 3 — Live Calendar Feed Hook *(Complete)*
- [x] Write unit tests for live calendar URLs and RFC-5545 output.
- [x] Implement `pb_hooks/calendar_feed.pb.js` (`GET /api/events.ics`) and wire `SubscribeCalendarModal`.

### Phase 4 — Automated Partner Event Sync *(Complete)*
- [x] Extract pure matching helpers into `scripts/sync-utils.mjs` with full unit tests.
- [x] Upgrade `scripts/sync-events.mjs` and add `pb_hooks/sync_cron.pb.js` for the 3 partner feeds (inserting new races as `draft`).

### Phase 5 — Legacy `runnovascotia.ca` Feature Parity *(Complete)*
- [x] Merged all missing UI sections, real data, downloads, and grouped navigation from `main`.
- [x] Added migration `1765000007_phase5_parity_collections.js` (9 new collections) and `pb_hooks/public_submissions.pb.js`.
- [x] Wired `searchMembers`, `fetchResources` (`useResources`), and live PocketBase form submissions (`event_submissions`, `series_applications`, `contact_messages`, `newsletter_subscribers`) with offline static/mailto fallback.
- [x] Seeded all 723 members, 8 official PDF/DOCX documents (into `public/uploads/`), 2027 Board (19), Life Members (20), Sponsors (15), Run Clubs (29), Standings Archive (100 entries, 2001–2026), and Running Organizations (14).
- [x] Added Vitest TDD suite `tests/phase5Parity.test.js` (**8 suites / 46 tests passing**), single-shift volunteer sign-up linked to Board Coordinator, and centralized anti-scraper private board contact routing (`1765000010_private_board_contacts.js`).

### Phase 6 — cPanel Production Cutover *(Next)*
- [x] Complete Phase 5 pre-cutover items.
- [ ] Run cPanel pre-flight checks (SSH, `mod_proxy`, background process, AutoSSL).
- [ ] Upload Linux `amd64` PocketBase binary, migrations, and hooks to `~/pocketbase/`, symlink `uploads`, and run `migrate up` + `pb:seed`.
- [ ] Add the 5-minute `cpanel-watchdog.sh` Cron Job.
- [ ] Deploy the Vite production build (`dist/`) and `.htaccess` to `~/public_html/`.
- [ ] Configure daily backups, rate limits, and cPanel SMTP.
- [ ] Run end-to-end smoke tests on the live domain, then merge `cmsless` into `main`.

---

## 9. TODO: Legacy `runnovascotia.ca` Feature Parity

> **What this list is:** A complete audit of all 20 pages, forms, tables, and downloads currently live on `https://runnovascotia.ca/` that are **missing, mocked, or outdated** in this app. Finish these items before retiring WordPress.

### 9.1 Member Lookup & Public Forms

#### Find Your Member # (`/find-your-member-number/`)
- [x] Created `members` PocketBase collection (`full_name`, `member_number`, `season_year`, `active`) with public read-only search and seeded all **723 real members**.
- [x] Wired `MemberLookupModal` into [App.jsx](../src/App.jsx), [Navbar.jsx](../src/components/Navbar.jsx), [MembershipPricing.jsx](../src/components/MembershipPricing.jsx), and [Footer.jsx](../src/components/Footer.jsx) with live PocketBase search + static fallback, and removed `mockMembers`.
- [ ] *(Optional Admin Helper)* Add a CSV upload script for annual roster refreshes by Registrar Tara Thornton.

#### Submit Race to Events Calendar (`/submit-race-to-events-calendar/`)
- [x] Created `event_submissions` collection + `public_submissions.pb.js` status guard + client honeypot.
- [x] Built "Submit a Race" modal ([SubmissionModals.jsx](../src/components/SubmissionModals.jsx)) wired to PocketBase with offline `mailto:` fallback.
- [ ] *(Phase 6 SMTP)* Enable PocketBase email alert to `admin@runnovascotia.ca` once cPanel SMTP is configured.

#### Road Race & Performance Series Application (`/road-race-series-application/`)
- [x] Created `series_applications` collection + status guard hook and uploaded **2026 Road Race Series Agreement PDF** into `public/uploads/` via `documents`.
- [x] Built the full application modal in [SubmissionModals.jsx](../src/components/SubmissionModals.jsx) covering all live fields and mandatory agreement checkbox.
- [ ] *(Phase 6 SMTP)* Enable email alert to `raceseries@runnovascotia.ca` once cPanel SMTP is configured.

#### Contact Us Form & Real Newsletter Sign-Up (`/contact-us/`)
- [x] Created `contact_messages` and `newsletter_subscribers` collections with honeypot protection.
- [x] Centralized all contact links across the site into the Contact Us modal ([SubmissionModals.jsx](../src/components/SubmissionModals.jsx)) with a Board Member / Department selector, mailing address (**5516 Spring Garden Road, 4th Floor, Halifax, NS B3J 1G6**), and server-side hidden email resolution (`1765000010_private_board_contacts.js`). Wired [Footer.jsx](../src/components/Footer.jsx) newsletter sign-ups to `newsletter_subscribers`.

---

### 9.2 Resource Pages, Archives & Downloads

#### Volunteer Hub (`/volunteer/`)
- [x] Created `volunteer_opportunities` (5 upcoming timed volunteer events linked to `events` and to Board Coordinator Katie Reynolds via `coordinator` + `contact_key: "volunteer_management"`) and `volunteer_signups` (single-shift public create-only intake with status guard, honeypot, and hidden `resolved_email`).
- [x] Built a responsive Volunteer Hub grid ([ResourcesSection.jsx](../src/components/ResourcesSection.jsx)) and native single-shift **Volunteer Shift Sign-Up Form** modal ([SubmissionModals.jsx](../src/components/SubmissionModals.jsx)) with optional Member # for **60 volunteer points**, preferred role, shirt size, and zero exposed personal emails.

#### Race Directors Hub & Document Downloads (`/race-directors-information/`)
- [x] Created `documents` collection, uploaded all official PDF/DOCX downloads into `public/uploads/`, and built the Race Directors tab with Media/Series contacts and 4 certified NS Course Measurers.

#### Live Standings & Previous Statistics Archive (`/previous-statistics/`)
- [x] Created `statistics_archive` collection seeded with 100 entries (2026 live standings + 2001–2025 historical links), surfaced in [SeriesTabs.jsx](../src/components/SeriesTabs.jsx) and [ResourcesSection.jsx](../src/components/ResourcesSection.jsx).
- [ ] *(Optional Mirror)* Archive the ~40 legacy 2001–2017 PDFs locally before retiring WordPress media hosting.

#### Year-End Celebration / Awards Banquet (`/age-class-awards-banquet/`)
- [x] Built the dedicated Year-End Celebration tab in [ResourcesSection.jsx](../src/components/ResourcesSection.jsx) (Halifax Curling Club schedule, ticket/membership bundles, Route 541 registration, silent auction donors, Nancy Holland contact).

#### Running Organizations Directory (`/running-organizations/`)
- [x] Created `running_organizations` collection (14 partner links across NS, Canada, Worldwide) and rendered it inside [CommunitySection.jsx](../src/components/CommunitySection.jsx).

#### About Page Governance Documents (`/about-run-nova-scotia/`)
- [x] Uploaded **2026 Constitution (effective Nov 9, 2026)** and **2025 AGM Minutes** PDFs to `documents` and added download buttons in [AboutSection.jsx](../src/components/AboutSection.jsx) and [Footer.jsx](../src/components/Footer.jsx).

---

### 9.3 Series Rules, Scoring & Prize Corrections

- [x] **Road Race Series Scoring ([SeriesTabs.jsx](../src/components/SeriesTabs.jsx)):** Updated to official scale (`55 / 49 / 48 / 47 … 1`), Best 8 finishes (+ 60 volunteer pts), min 5 races, Age Categories A–Q, Masters tiers (Open–Rhodium), 7-day grace period, and tiebreakers.
- [x] **Performance Series Prizes & Fine Print ([SeriesTabs.jsx](../src/components/SeriesTabs.jsx)):** Added official prize table (`$650`–`$200` Open, `$200` Masters, Youth 2-of-3 5Ks, Random Draw), Natal Day 6-mile conversion, and 2026 live standings links.
- [x] **Youth Running Series Details ([SeriesTabs.jsx](../src/components/SeriesTabs.jsx)):** Added 1996 origin, 0.5 km–2.2 km distances, family walk/run note, `youthrunningseries.ca`, and a Contact YRS Representative button routed to Board Liaison Leah Jabbour (`youth_series`).

---

### 9.4 Real Data Sync & Cutover Cleanup

- [x] **2027 Management Board (18 Roles):** Replaced placeholder profiles and seeded into PocketBase `board_members` with hidden `contact_emails` JSON routing maps (`{"volunteer_management": "foo@bar.com"}`, etc.).
- [x] **Official Honorary Life Members (20 Names):** Replaced placeholder names and synced PocketBase `life_members`.
- [x] **2026 Sponsors (15 Total):** Added **Acadia Broadcasting** and **Clayton Orthodontics** with logos in `public/images/sponsors/` and `public/uploads/`.
- [x] **Registrar & Membership Modal:** Updated to **Tara Thornton** dynamically from `site_settings` with private contact-modal routing (`contact_key: "registrar"`, zero exposed emails), rendered e-Transfer tiers from `useMembership()`, and added Under-30 ($20) and cash-booth notes.
- [x] **Run Clubs (29 Total):** Added **Valley Run Collective** (`@werunthevalley`), sanitized club email links to private contact routing (`linkType: "contact"`), and synced to `run_clubs`.
- [x] **Brand & Link Hygiene:** Standardized founding year to **1983**, fixed Strava URL (`/clubs/runns`), grouped top-level navigation cleanly (`Community ▾`), replaced hardcoded race counts with live `events.length`, stripped all raw emails/`mailto:` from `src/`, and removed retired `runnovascotia.ca/*` links.

---

### 9.5 Phase 5 Collections & Unit Tests

- [x] **14 Grouped Collections Deployed & Seeded:** Consolidated from 20 → 14 alphabetically grouped collections (`community_board`, `community_clubs`, `community_directory`, `community_sponsors`, `events`, `events_standings`, `inbox_contact_view`, `inbox_submissions`, `members`, `membership_plans`, `resources_documents`, `resources_volunteers`, `site_settings`, `sys_sync_logs`).
- [x] **Unit Tests (TDD):** Added [tests/phase5Parity.test.js](../tests/phase5Parity.test.js) and [tests/seasonUtils.test.js](../tests/seasonUtils.test.js) covering `searchMembers`, `fetchResources`, single-shift volunteer signup, board contact routing, anti-scraper zero-email guards, and offline fallback (**8 suites / 46 tests passing**).
