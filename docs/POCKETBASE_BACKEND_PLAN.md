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
│   ├── pb_migrations/            # Schema & legacy Run NS event migrations (01–06)
│   ├── pb_hooks/                 # auto_slug, live /api/events.ics, daily sync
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

### Current Collections (9 Active)

All current collections use plain, admin-friendly field names (such as an `event_date` calendar picker) and are documented field-by-field in **[PocketBase Collections Reference](./POCKETBASE_COLLECTIONS.md)**:

| Collection | Public Access | What It Powers |
| :--- | :--- | :--- |
| `events` | Published only | Hero spotlight, Race Calendar, Event Modal, `/api/events.ics` |
| `run_clubs` | Active only | Nova Scotia Run Clubs directory |
| `sponsors` | Active only | Official Sponsors & Partners grid |
| `board_members` | Active only | Management Board cards |
| `life_members` | Public read | Honorary Life Members |
| `membership_plans` | Active only | Membership pricing carousel & modal |
| `membership_benefits` | Public read | Membership perks grid |
| `site_settings` | Public read | Ticker banner, stat counters, registrar & Race Roster link |
| `sync_logs` | Admin only | External partner sync audit trail |

### Embedded Server Hooks (`pocketbase/pb_hooks/`)

- **`auto_slug.pb.js`:** Automatically fills `year` from `event_date` and generates a unique kebab-case `slug` when admins save a race.
- **`calendar_feed.pb.js`:** Serves a live RFC-5545 calendar at `GET /api/events.ics` (supports `?category=` and `?year=` filters plus `ETag` caching). Any edit in PocketBase Admin updates subscribers automatically.
- **`sync_cron.pb.js`:** Runs daily at 06:00 AST to pull upcoming Nova Scotia races from **3 external partner feeds**—Atlantic Chip, Route 541, and Race Roster—and saves newly found races as **`draft`** for board review.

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

### Phase 5 — Legacy `runnovascotia.ca` Feature Parity *(Next)*
- [ ] Complete the missing tools, public forms, resource hubs, downloads, and live data updates in **[Section 9](#9-todo-legacy-runnovascotiaca-feature-parity)**.

### Phase 6 — cPanel Production Cutover *(Pending)*
- [ ] Complete Phase 5 pre-cutover items.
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
Currently, [MemberLookupModal.jsx](../src/components/MemberLookupModal.jsx) exists in the repo, but it is **not wired into the app** and only searches 10 fake records (`mockMembers`). The live site searches **733 real members**.
- [ ] Create a `members` PocketBase collection (`full_name`, `member_number`, `season_year`, `active`) with public read-only search.
- [ ] Add a CSV/JSON import script so Registrar **Tara Thornton** can update the roster easily.
- [ ] Wire `MemberLookupModal` into [App.jsx](../src/App.jsx), add buttons in [Navbar.jsx](../src/components/Navbar.jsx) and [MembershipPricing.jsx](../src/components/MembershipPricing.jsx), and remove `mockMembers`.

#### Submit Race to Events Calendar (`/submit-race-to-events-calendar/`)
Missing completely. Lets any Nova Scotia race organizer submit a community race for the general calendar.
- [ ] Create an `event_submissions` collection (or `POST /api/submit-race` hook) with honeypot anti-spam, rate limiting, and admin email notification.
- [ ] Build a "Submit a Race" modal triggered from [EventExplorer.jsx](../src/components/EventExplorer.jsx) and [Navbar.jsx](../src/components/Navbar.jsx).
- [ ] Include all live form fields: Race Title, Location, Date, Start Time, Short Description, Website/Social link, Contact Name (First/Last), Contact Email, plus a link to the Series Application.

#### Road Race & Performance Series Application (`/road-race-series-application/`)
Missing completely. Race Directors use this form to apply for official inclusion in the annual series.
- [ ] Create a `series_applications` collection (public create with anti-spam, admin-only read) and email alerts to `raceseries@runnovascotia.ca`.
- [ ] Host the official **Road Race Series Agreement PDF** in `public/uploads/` via PocketBase.
- [ ] Build the application form covering race details, course type, timing method, fees, full contact address, Road Race / Performance Series opt-ins, Athletics Canada certification timeline, and mandatory agreement checkbox.

#### Contact Us Form & Real Newsletter Sign-Up (`/contact-us/`)
Clicking **Contact** currently just scrolls to the footer `mailto:` link, and the footer newsletter form only toggles a local "Thank you" message without saving the email.
- [ ] Create `contact_messages` (forwards inquiries to `admin@runnovascotia.ca`) and `newsletter_subscribers` collections with honeypot + rate limiting.
- [ ] Add a Contact Us modal/section with the inquiry form (`Name`, `Email`, `Message`) and official mailing address: **5516 Spring Garden Road, 4th Floor, Halifax, NS B3J 1G6**.
- [ ] Connect the newsletter form in [Footer.jsx](../src/components/Footer.jsx) to `newsletter_subscribers`.

---

### 9.2 Missing Resource Pages, Archives & Downloads

#### Volunteer Hub (`/volunteer/`)
Footer "Volunteer With Us" currently jumps to `#contact`.
- [ ] Create a `volunteer_opportunities` collection (`title`, `event_date`, `location`, `description`, `signup_url`, `active`).
- [ ] Build a Volunteer section/modal showing open shifts (e.g., *Aerobics First Bagel Run Support*), shift details (~2 hours), the **60 Road Race Series volunteer points** rule, and coordinator contact (**Katie Reynolds**, `katie.reynolds2@gmail.com`).

#### Race Directors Hub & Document Downloads (`/race-directors-information/`)
Missing completely.
- [ ] Create a `documents` collection storing official files in `public/uploads/` and upload all 5 Race Director downloads:
  1. Athletics Canada – Race Director's Guide (PDF)
  2. Run Canada – Guidelines for Inclusion of Children & Youth (PDF)
  3. Run NS Equipment Rental Contract (PDF)
  4. Run NS Road Race Series Waiver (DOCX)
  5. Land Acknowledgement for Road Race Series Races (DOCX)
- [ ] Build a Race Directors resource modal/section listing Media & Series Contacts (John Hancock, Jeremy Fraser, Madalyn Higgins, Terrence Sooley) and the 4 certified NS Course Measurers (Perry Abriel, Nancy Holland, Mary Kulik, Scott Lawson).

#### Live Standings & Previous Statistics Archive (`/previous-statistics/`)
Neither the current 2026 standings nor the 2001–2025 historical archive exist yet.
- [ ] Create a `statistics_archive` collection (`season_year`, `series`, `division`, `label`, `external_url`, `pdf_file`, `is_current_season`).
- [ ] Migrate the ~40 archived PDFs (2001–2017) into `public/uploads/` and link all 2018–2026 Google Sheets (Road Race, Performance/Timex, Youth Performance, Participation, and Other).
- [ ] Add **2026 Live Standings** buttons to [SeriesTabs.jsx](../src/components/SeriesTabs.jsx) and build a filterable **Previous Statistics (2001–2026)** view.

#### Year-End Celebration / Awards Banquet (`/age-class-awards-banquet/`)
Currently only mentioned in passing; Navbar "Awards Celebration" just jumps to `#events`.
- [ ] Store Year-End Celebration details in PocketBase (date, venue at Halifax Curling Club, schedule, ticket/membership-bundle pricing, Route 541 registration link, 29 silent auction donors, organizer Nancy Holland).
- [ ] Add a dedicated Year-End Celebration modal/section linked from Navbar and Membership perks.

#### Running Organizations Directory (`/running-organizations/`)
Missing completely.
- [ ] Create a `running_organizations` collection with the 14 partner links grouped under **Nova Scotia** (2), **Canada** (10), and **Worldwide** (2: BAA & NYRR).
- [ ] Display it as a tab in [CommunitySection.jsx](../src/components/CommunitySection.jsx) or inside a Resources modal.

#### About Page Governance Documents (`/about-run-nova-scotia/`)
Footer "Constitution & By-Laws" currently jumps to `#about`, where no files exist.
- [ ] Upload the **2026 Constitution (effective Nov 9, 2026)** PDF and **2025 AGM Minutes** PDF to the `documents` collection.
- [ ] Add download links inside [AboutSection.jsx](../src/components/AboutSection.jsx) and point the Footer link directly to them.

---

### 9.3 Series Rules, Scoring & Prize Corrections

- [ ] **Fix Road Race Series Scoring ([SeriesTabs.jsx](../src/components/SeriesTabs.jsx) & [Navbar.jsx](../src/components/Navbar.jsx)):**
  - Correct the point scale to official rules: **1st = 55, 2nd = 49, 3rd = 48, 4th = 47 … down to 1 pt for 50th+**.
  - Update "Best 7 races" to **Best 8 finishes** (or 7 finishes + 1 volunteer shift worth **60 pts**); minimum **5 races** (or 4 + 1 volunteer shift) to qualify; top 5 per category.
  - Add **Age Categories A–Q** (Under 20 to 95–99 as of Dec 31), **Masters tiers** (Open through Rhodium 90–99), **7-day post-race membership grace period**, and tiebreaker rules.
- [ ] **Add Performance Series Prize Table & Fine Print ([SeriesTabs.jsx](../src/components/SeriesTabs.jsx)):**
  - Add prize breakdown: **Open** (`$650 / $450 / $350 / $250 / $200`), **Masters 40+/50+/60+/70+** (`$200` each), **Youth Performance** (2 of 3 designated 5Ks), and **Random Draw**.
  - Document the Natal Day 6-Mile → 10K conversion, Open vs Age-Group non-stacking rule, 7-day grace period, and tiebreakers.
- [ ] **Complete Youth Running Series Details (`/youth-running-series/`):**
  - Add 1996 founding history, 0.5 km–2.2 km distance range, parent/guardian walk-or-run note, `https://www.youthrunningseries.ca/` link, and `mailto:youthrunningseries@gmail.com`.

---

### 9.4 Real Data Sync & Cutover Cleanup

- [ ] **Sync the Real 2027 Management Board (20 Roles):** Replace the 6 placeholder board profiles in [communityData.js](../src/data/communityData.js) and PocketBase with the 20 official 2027 board members from `runnovascotia.ca/management-board/` (Chair **Kevin Terry**, Vice-Chair **Beth Horne**, Treasurer **Matthew Coady**, Registrar **Tara Thornton**, etc.).
- [ ] **Sync the Real Honorary Life Members (20 Names):** Replace the 12 placeholder names with the 20 official inductees (*Arnold Robertson, Bill Roblee, Bob Brake, Brent MacDonald, David Nevitt, Freeman Churchill, Gordon Warnica, Grant Walker, Jerome Bruhm, Laura Roblee, Mark Stein, Mike Pettipas, Nancy Holland, Perry Abriel, Ralph Saulnier, Ray Williams, Stephen Morley, Tom Harmes, Mel Pearce, Chris Anderson*).
- [ ] **Add 2 Missing 2026 Sponsors:** Add **Acadia Broadcasting** and **Clayton Orthodontics** (with logos in `public/uploads/`) to match all 15 sponsors on `runnovascotia.ca/our-sponsors/`.
- [ ] **Fix Hardcoded Registrar & Membership Modal:**
  - Replace hardcoded **Pam Dimock (`pam.dimock@gmail.com`)** in [MembershipModal.jsx](../src/components/MembershipModal.jsx) and [MemberLookupModal.jsx](../src/components/MemberLookupModal.jsx) with dynamic `site_settings` (**Tara Thornton**, `run.ns.reg@gmail.com`).
  - Render e-Transfer pricing cards dynamically from `useMembership()`, and include the **Under-30 ($20)** tier and **in-person race booth (cash only)** option from `/join-us/`.
- [ ] **Audit Run Clubs List:** Add **Valley Run Collective** (`@werunthevalley`) from `runnovascotia.ca/run-clubs-groups/` and confirm whether `Valley Harriers` and `Pictou County Athletics` stay listed.
- [ ] **Brand & Link Hygiene:**
  - Standardize founding year to **1983** across all components (currently `1984` in several UI sections).
  - Fix the Strava link in [Navbar.jsx](../src/components/Navbar.jsx) to `https://www.strava.com/clubs/runns`.
  - Replace hardcoded `"Explore All 29 Races"` / `"all 67 races"` copy with live `events.length`.
  - Remove remaining outbound links to `https://runnovascotia.ca/*` in [Navbar.jsx](../src/components/Navbar.jsx), [SeriesTabs.jsx](../src/components/SeriesTabs.jsx), [SponsorsMarquee.jsx](../src/components/SponsorsMarquee.jsx), and [sponsorsData.js](../src/data/sponsorsData.js) before retiring WordPress.

---

### 9.5 New PocketBase Collections & Tests for Phase 5

| New Collection | Public Access | Purpose |
| :--- | :--- | :--- |
| `members` | Read-only search (`active = true`) | **Find Your Member #** lookup (733+ members) |
| `event_submissions` | Create only (rate-limited) | **Submit Race to Events Calendar** |
| `series_applications` | Create only (rate-limited) | **Road Race / Performance Series Application** |
| `contact_messages` | Create only (rate-limited) | **Contact Us** inquiry form |
| `newsletter_subscribers` | Create only (unique email) | **Footer Newsletter** sign-ups |
| `volunteer_opportunities` | Public read (`active = true`) | **Volunteer Hub** shifts & sign-up links |
| `documents` | Public read (`active = true`) | Constitution, AGM Minutes, Waivers, Contracts, Guides |
| `statistics_archive` | Public read | **2026 Standings** & **2001–2025 Previous Statistics** |
| `running_organizations` | Public read (`active = true`) | **Running Organizations** directory |

- [ ] **Unit Tests (TDD):** Add Vitest suites covering member search, form validation & anti-spam rules, document/archive normalizers, and the updated series rules UI.
