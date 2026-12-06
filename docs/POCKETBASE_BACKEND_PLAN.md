# Run Nova Scotia — PocketBase Backend Plan (`cmsless`)

> **Branch:** `cmsless`  
> **Goal:** Replace hardcoded static data files and external WordPress CMS dependencies with a lightweight, self-hosted **PocketBase** backend ("CMS-less" architecture) while keeping the Run Nova Scotia React + Vite SPA fast, resilient, and simple to operate for a 100% volunteer-run non-profit.

---

## 1. Architectural Vision

Today, Run Nova Scotia's SPA reads its core content from static local modules ([eventsData.js](../src/data/eventsData.js), [communityData.js](../src/data/communityData.js), [membership.json](../src/data/membership.json), [sponsorsData.js](../src/data/sponsorsData.js)), audits external feeds manually via [sync-events.mjs](../scripts/sync-events.mjs), and compiles [events.ics](../public/events.ics) at build time.

**PocketBase** provides a single-binary backend (Go + embedded SQLite in WAL mode) that gives Run Nova Scotia:
- **Built-in Admin Dashboard (`/_/`):** Board members and race coordinators can update races, clubs, sponsors, board profiles, and membership plans without touching code or running a heavy CMS like WordPress.
- **Typed REST API & Realtime Subscriptions:** Official lightweight `pocketbase` JS SDK for the React frontend.
- **Local Media Storage (`public/uploads/`):** Local filesystem uploads stored inside `public/uploads/` (mapped to `public_html/uploads/` on cPanel via `pb_data/storage` symlink) with automatic on-the-fly thumbnails for race photos, club logos, sponsor logos, and board headshots — zero S3 or external object storage needed.
- **Embedded JS Hooks (`pb_hooks/`):** Custom API endpoints (live RFC-5545 `.ics` feed) and scheduled multi-source event sync cron jobs.
- **cPanel-Native Portability:** Single Linux `amd64` executable running alongside Apache on cPanel (behind `.htaccess` reverse proxy) with local SQLite backups and native cPanel JetBackup/cron integration.

```mermaid
flowchart LR
    subgraph External["External Partner Race Feeds"]
        AC["Atlantic Chip API"]
        R541["Route 541"]
        RR["Race Roster Search"]
    end

    subgraph Hosting["cPanel Server (Apache + PocketBase)"]
        Apache["Apache HTTP / .htaccess Proxy"]
        SPA["public_html/ (Vite SPA)"]
        Uploads["public_html/uploads/ (Local Storage)"]
        subgraph PB["PocketBase (127.0.0.1:8090)"]
            Admin["Admin UI (/_/)"]
            API["REST & Realtime API (/api/*)"]
            Hooks["Custom JS Hooks (pb_hooks/)"]
            DB[("SQLite WAL (pb_data/data.db)")]
        end
    end

    subgraph Client["User Browser (React + Vite SPA)"]
        SDK["src/lib/pocketbase.js"]
        Fallback["Static Fallback Data"]
        UI["EventExplorer / Community / Membership"]
    end

    subgraph Subscribers["Calendar Clients"]
        Cal["Apple / Google / Outlook"]
    end

    External -->|"Scheduled sync / cPanel cron"| Hooks
    Hooks <--> DB
    Admin <--> DB
    API <--> DB
    API <-->|"pb_data/storage symlink"| Uploads
    Apache --> SPA
    Apache --> Uploads
    Apache <-->|"Reverse Proxy (/api/*, /_/*)"| API
    Apache <-->|"Reverse Proxy (/api/*, /_/*)"| Admin
    SDK <-->|"Same-Origin HTTPS"| Apache
    SDK --> UI
    Fallback -.->|"Offline / build fallback"| UI
    Cal -->|"webcal:// /api/events.ics"| Apache
```

---

## 2. Target Repository Layout (on `cmsless`)

```text
run-nova-scotia/
├── public/
│   ├── .htaccess                      # Apache SPA fallback + /api/* & /_/* proxy to 127.0.0.1:8090
│   ├── uploads/                       # Local media storage target (symlinked from pb_data/storage)
│   │   ├── .htaccess                  # Hardened: disable script execution & directory listing
│   │   └── .gitkeep
│   └── images/                        # Existing brand & fallback assets
├── pocketbase/
│   ├── pb_migrations/                 # Version-controlled schema & initial data migrations (JS)
│   │   ├── 1765000001_initial_collections.js
│   │   ├── 1765000002_site_settings_and_logs.js
│   │   └── 1765000003_import_rns_events.js   # One-time migration of legacy Run NS events
│   ├── pb_hooks/                      # Server-side PocketBase JS hooks
│   │   ├── calendar_feed.pb.js        # Live GET /api/events.ics endpoint
│   │   └── sync_cron.pb.js            # Scheduled multi-source event audit/import
│   └── scripts/
│       └── cpanel-watchdog.sh         # cPanel cron watchdog ensuring PocketBase stays running
├── scripts/
│   ├── dev-all.mjs                    # Launches PocketBase + Vite dev server in parallel (npm run dev:all)
│   ├── seed-pocketbase.mjs            # Idempotent seed from existing src/data/* & public/images/*
│   ├── sync-utils.mjs                 # Pure, unit-tested partner sync matching & draft builders
│   ├── sync-events.mjs                # Syncs 3 external partner sources (--push-pb pushes drafts to PB)
│   └── generate-calendar.mjs          # Kept for static build fallback (can fetch from PB or local)
├── tests/                             # Unit & integration tests (Vitest, TDD workflow)
│   ├── setup.js                       # Testing Library & DOM test setup
│   ├── pocketbase.test.js             # Client URL resolution, file URLs, relative asset helpers
│   ├── rnsApi.test.js                 # Record normalizers, live fetchers & offline static fallback
│   ├── calendarUtils.test.js          # RFC-5545 .ics generation & live PB subscription URL resolution
│   ├── syncEvents.test.js             # External partner matching, deduplication & safe draft mapping
│   └── components.test.jsx            # RnsDataProvider, EventExplorer, SponsorsMarquee, SubscribeCalendarModal
├── src/
│   ├── lib/
│   │   └── pocketbase.js              # Singleton PocketBase client + file URL helper
│   ├── services/
│   │   └── rnsApi.js                  # Typed fetchers & normalizers mapping PB records -> UI shape
│   ├── hooks/
│   │   ├── useEvents.js
│   │   ├── useCommunity.js
│   │   ├── useMembership.js
│   │   ├── useSponsors.js
│   │   └── useSiteSettings.js
│   └── ...
├── .cpanel.yml.example                # Updated cPanel Git deploy tasks (public_html + ~/pocketbase)
├── .env.example                       # VITE_POCKETBASE_URL (empty for same-origin cPanel), PB admin env vars
└── docs/
    └── POCKETBASE_BACKEND_PLAN.md     # This plan
```

> **Git Ignore Addition:** Add `pocketbase/pb_data/`, `pocketbase/pocketbase.exe`, `pocketbase/pocketbase`, and `public/uploads/*` (except `public/uploads/.gitkeep` and `public/uploads/.htaccess`) to `.gitignore` so live SQLite databases, binaries, and runtime uploads are never committed.

### 2.1 Local Storage Layout (`public/uploads/`)
To keep all uploaded media inside `public/uploads/` (and `public_html/uploads/` on cPanel) without breaking PocketBase's native Admin UI uploads, cleanup, or thumbnailing:
- **Symlink `pb_data/storage` → `public/uploads/`:**
  - **Local dev (Windows PowerShell, directory junction — no admin required):**
    ```powershell
    cmd /c mklink /J pocketbase\pb_data\storage public\uploads
    ```
  - **Production (cPanel SSH):**
    ```bash
    mkdir -p ~/public_html/uploads ~/pocketbase/pb_data
    ln -s ~/public_html/uploads ~/pocketbase/pb_data/storage
    ```
- **Why this works cleanly:** PocketBase writes files to `pb_data/storage/<collectionId>/<recordId>/<filename>`, which physically lands in `public/uploads/<collectionId>/<recordId>/<filename>`.
- **Upload Security (`public/uploads/.htaccess`):** Block script execution and directory browsing inside the uploads folder:
  ```apache
  Options -Indexes -ExecCGI
  <FilesMatch "\.(php|phtml|php3|php4|php5|pl|py|jsp|asp|sh|cgi)$">
    Require all denied
  </FilesMatch>
  ```

---

## 3. Collection Schemas & API Access Rules

Every collection maps directly to existing domain models in `src/data/` and UI requirements in `src/components/`.

### 3.1 `events` (Base Collection)
Replaces `eventsData` in [src/data/eventsData.js](../src/data/eventsData.js).

| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `slug` | Text | Required, Unique (maps existing kebab-case `id`, e.g. `beehive-fives-2026`) |
| `name` | Text | Required |
| `year` | Number | Required (e.g. `2026`, `2027`) |
| `iso_date` | Text | Required, Regex `^\d{4}-\d{2}-\d{2}$` (preserves timezone-safe date math in `eventsData.js` helpers) |
| `display_date` | Text | Optional override (auto-formatted from `iso_date` if blank) |
| `location` | Text | Required (e.g. `Port Williams, NS`) |
| `region` | Select | `Halifax Metro`, `South Shore`, `Annapolis Valley`, `Northern NS`, `Cape Breton`, `Province-wide` |
| `distances` | JSON | String array, e.g. `["5K", "10K", "Half Marathon"]` |
| `category` | Select | `PERFORMANCE`, `NORMAL`, `EXTRA` |
| `source` | Select | `Run Nova Scotia` (migrated / manual admin entry), `Atlantic Chip`, `Route 541`, `Race Roster`, `Manual` |
| `type` | Text | e.g. `Performance Series`, `Road Race Series`, `Youth Running Series` |
| `organizer` | Text | Club or host organization |
| `description` | Editor / Text | Event summary |
| `course_type` | Text | Course characteristics |
| `price` | Text | Registration fee summary |
| `registration_url` | URL | Base registration link (UTM params appended client-side or on save) |
| `website_url` | URL | Official race page |
| `results_url` | URL | Timing / results URL |
| `maps_url` | URL | Google Maps deep link |
| `badge` | Text | Highlight badge (`Season Finale`, `Major BQ`, etc.) |
| `elevation` | Text | Terrain profile |
| `drive_time_from_halifax` | Text | Approximate drive time |
| `image` | File | Optional uploaded race photo (`image/*`, max 5MB, thumbs `400x260`, `800x520`) |
| `image_url` | URL | Fallback external image URL (for seeded Unsplash/remote assets) |
| `external_uid` | Text | Optional Unique index for idempotent sync deduplication |
| `is_featured` | Bool | Highlights event in `HeroBanner.jsx` |
| `status` | Select | `published`, `draft`, `cancelled` (Default: `published`) |

- **Indexes:** `UNIQUE(slug)`, `INDEX(iso_date)`, `INDEX(year, category, status)`.
- **API Rules:**
  - `List / View`: `status = "published"` (admins see all statuses via superuser auth).
  - `Create / Update / Delete`: Admin / `race_director` only (`@request.auth.role = "admin"`).

---

### 3.2 `run_clubs` (Base Collection)
Replaces `runClubsData` in [src/data/communityData.js](../src/data/communityData.js).

| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `slug` | Text | Required, Unique |
| `name` | Text | Required |
| `city` | Text | Required |
| `region` | Select | `Halifax Metro`, `South Shore`, `Annapolis Valley`, `Northern NS`, `Cape Breton`, `Province-wide` |
| `location` | Text | Meetup spot |
| `meets` | Text | Weekly schedule |
| `focus` | Text | Club philosophy & pacing |
| `contact` | Text | Display label |
| `website` | Text | URL / mailto / tel |
| `link_type` | Select | `website`, `instagram`, `facebook`, `whatsapp`, `email`, `phone` |
| `tags` | JSON | String array (`["Competitive", "Marathon", "Track"]`) |
| `logo` | File | Single image (`png`, `jpg`, `webp`, `svg`), migrated from `public/images/clubs/` |
| `sort_order` | Number | Display order |
| `active` | Bool | Default `true` |

- **API Rules:** `List / View`: `active = true`; Write: Admin only.

---

### 3.3 `sponsors` (Base Collection)
Replaces `sponsorsData` in [src/data/sponsorsData.js](../src/data/sponsorsData.js).

| Field | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `slug` | Text | Required, Unique |
| `name` | Text | Required |
| `tier` | Text | e.g. `Title Partner`, `Timing Partner`, `Series Title Sponsor` |
| `category` | Text | Sponsor category |
| `location` | Text | City / Region |
| `logo` | File | Single image, migrated from `public/images/sponsors/` |
| `website` | URL | Partner URL |
| `description` | Text | Sponsor blurb |
| `sort_order` | Number | Marquee order |
| `active` | Bool | Default `true` |

- **API Rules:** `List / View`: `active = true`; Write: Admin only.

---

### 3.4 `board_members` & `life_members` (Base Collections)
Replaces `boardMembersData` and `lifeMembers` in [src/data/communityData.js](../src/data/communityData.js).

- **`board_members`:** `name`, `role`, `bio`, `photo` (File), `photo_url` (URL fallback), `email` (optional), `sort_order`, `active`.
- **`life_members`:** `name` (Required), `inducted_year` (Number, optional), `bio` (optional), `sort_order`.
- **API Rules:** Public `List / View` (`active = true` on board); Write: Admin only.

---

### 3.5 `membership_plans` & `membership_benefits` (Base Collections)
Replaces [src/data/membership.json](../src/data/membership.json).

- **`membership_plans`:** `slug` (Unique), `name`, `price_display` (`CA$40.06`), `amount` (Number), `currency` (`CAD`), `period`, `badge`, `is_popular` (Bool), `description`, `features` (JSON string array), `cta_text`, `raceroster_url` (URL), `sort_order`, `active` (Bool).
- **`membership_benefits`:** `title`, `desc`, `icon` (Text matching an exported icon name in [src/icons.js](../src/icons.js)), `sort_order`.
- **API Rules:** Public `List / View` (`active = true`); Write: Admin only.

---

### 3.6 `site_settings` & `sync_logs` (Operational Collections)
- **`site_settings`:** Key-value or single-record config holding:
  - `active_season_label` (`2026/2027 Season`)
  - `registration_fees_notice` (from `membership.json`)
  - `raceroster_membership_url`
  - `registrar_name` / `registrar_email`
  - `ticker_items` (JSON array replacing hardcoded list in [TickerMarquee.jsx](../src/components/TickerMarquee.jsx))
  - `stats_items` (JSON array replacing hardcoded list in [StatsSection.jsx](../src/components/StatsSection.jsx))
  - `featured_event` (optional Relation to `events`)
- **`sync_logs`:** `ran_at`, `source`, `fetched_count`, `created_count`, `updated_count`, `status` (`ok` / `error`), `details` (JSON). Admin-only read/write.

---

## 4. Custom PocketBase Hooks (`pocketbase/pb_hooks/`)

PocketBase's embedded Goja JavaScript runtime allows shipping backend behavior alongside migrations with zero extra runtime containers.

### 4.1 Live RFC-5545 Calendar Feed (`calendar_feed.pb.js`)
- **Route:** `GET /api/events.ics` (plus optional `?category=PERFORMANCE` or `?year=2026` query filters).
- **Behavior:** Queries all `events` where `status = "published"`, ordered by `iso_date ASC`, and streams a valid `text/calendar; charset=utf-8` document with `REFRESH-INTERVAL;VALUE=DURATION:P1D` and `X-WR-TIMEZONE:America/Halifax` (matching [generate-calendar.mjs](../scripts/generate-calendar.mjs)).
- **Benefit:** When a board member edits a race date or adds a new race in PocketBase Admin, Apple/Google/Outlook calendar subscribers automatically receive the update on their next refresh — no rebuild or GitHub Actions deploy needed.
- **Caching:** Set `Cache-Control: public, max-age=900` and ETag based on `MAX(updated)` from `events`.

### 4.2 Scheduled Multi-Source Event Sync (`sync_cron.pb.js` or CLI Worker)
- **Schedule:** Daily at 06:00 AST via `cronAdd("rns_event_sync", "0 6 * * *", ...)` (or cPanel Cron Job calling `node scripts/sync-events.mjs --push-pb`).
- **Legacy Run NS Feeds Retired:** The old WordPress endpoints (`runnovascotia.ca/events/list/` Tribe API and `runnovascotia.ca/road-race-series/`) are **excluded** from automated sync because they will be retired when this platform launches. Existing Run Nova Scotia events are imported once as part of the initial migration data (Section 6) and added/edited manually via PocketBase Admin (`/_/`).
- **External Partner Event Sources & Endpoints:** Fetches the **3 external partner sources**:
  1. **Atlantic Chip Direct Timer API (JSON):** `https://timer.raceroster.com/widgets/api/g7QHLyu5Ejpahe7MWgnqXcz?offset=0` *(embedded on `https://atlanticchip.ca/events/`)*
  2. **Route 541 Upcoming Events (HTML):** `https://www.route541.com/Events/UpcomingEvents`
  3. **Race Roster Nova Scotia Search API (Paginated JSON):** `https://search.raceroster.com/search?q=nova%20scotia&t=upcoming` *(follows `meta.nextPage`)*
- **Safe Upsert Policy:**
  - Matches existing records by `external_uid`, `website_url`, `registration_url`, or normalized name + year.
  - Inserts newly discovered partner events with `status: "draft"` so a board member can verify region/category/drive time before publishing (preventing bad scraped data from hitting the live calendar).
  - Logs every run into `sync_logs`.

---

## 5. Frontend Integration Plan (`src/`)

### 5.1 Client Setup & Environment Config
1. Install official SDK: `npm install pocketbase`.
2. Add `.env.example`:
   ```env
   # Leave empty in cPanel production (uses same-origin Apache proxy /api/*).
   # Set to http://127.0.0.1:8090 during local development.
   VITE_POCKETBASE_URL=http://127.0.0.1:8090
   VITE_USE_POCKETBASE=true
   ```
3. Create `src/lib/pocketbase.js`:
   - Instantiates `new PocketBase(import.meta.env.VITE_POCKETBASE_URL || window.location.origin)` with `pb.autoCancellation(false)` so parallel section loads (`EventExplorer`, `CommunitySection`, `SponsorsMarquee`) never cancel each other.
   - Exports `isPocketBaseEnabled()` (`import.meta.env.VITE_USE_POCKETBASE !== 'false'`) and `getPbFileUrl(record, filename, thumb)` so components transparently resolve PocketBase files stored in `public/uploads/` (via `/api/files/...` with optional `?thumb=` or direct `./uploads/...`), remote fallback URLs, or local `./images/...` paths (preserving `base: './'` compatibility from [vite.config.js](../vite.config.js)).

### 5.2 Data Hooks with Static Fallback Strategy
To guarantee zero downtime and keep local/static previews working even when PocketBase isn't running:
- Create `src/services/rnsApi.js` with normalizers that return the **exact object shapes** components already consume (`isoDate`, `registrationUrl`, `driveTimeFromHalifax`, `linkType`, etc.).
- Create lightweight hooks (`useEvents`, `useCommunity`, `useMembership`, `useSponsors`, `useSiteSettings`) using `useState` + `useEffect` (with simple in-memory cache per session) that:
  1. Render immediately or show subtle skeletons while fetching from PocketBase.
  2. Gracefully fall back to the bundled static data (`eventsData`, `runClubsData`, `membership.json`, `sponsorsData`) if `VITE_USE_POCKETBASE=false` or the backend is unreachable.

### 5.3 Component-by-Component Wiring

| Component | Current Source | PocketBase Integration |
| :--- | :--- | :--- |
| [EventExplorer.jsx](../src/components/EventExplorer.jsx) & [HeroBanner.jsx](../src/components/HeroBanner.jsx) | `eventsData` import | `useEvents()` hook (shared via React Context or lifted to `App.jsx` so Hero + Explorer make **1** API call) |
| [SubscribeCalendarModal.jsx](../src/components/SubscribeCalendarModal.jsx) & [calendarUtils.js](../src/utils/calendarUtils.js) | Static `./events.ics` | Point live subscription URL to `${VITE_POCKETBASE_URL || window.location.origin}/api/events.ics` when PocketBase is enabled; fall back to `./events.ics` |
| [CommunitySection.jsx](../src/components/CommunitySection.jsx) | `runClubsData`, `boardMembersData`, `lifeMembers` | `useCommunity()` hook fetching `run_clubs`, `board_members`, `life_members` in parallel |
| [SponsorsMarquee.jsx](../src/components/SponsorsMarquee.jsx) | `sponsorsData` | `useSponsors()` hook fetching `sponsors` |
| [MembershipPricing.jsx](../src/components/MembershipPricing.jsx) | `membership.json` | `useMembership()` hook fetching `membership_plans` + `membership_benefits` |
| [MembershipModal.jsx](../src/components/MembershipModal.jsx) | Static Race Roster link | Read Race Roster registration URL & plan details dynamically from `site_settings` / `membership_plans` |
| [TickerMarquee.jsx](../src/components/TickerMarquee.jsx) & [StatsSection.jsx](../src/components/StatsSection.jsx) | Hardcoded arrays | Read from `useSiteSettings()` with hardcoded defaults |
| [App.jsx](../src/App.jsx) | Passes undefined `setIsImportModalOpen` to `Footer` (line 141) | Clean up stale `onOpenImportModal` prop and wrap app in a lightweight `RnsDataProvider` |

### 5.4 Project Conventions to Preserve
- **Icons (`src/icons.js`):** Any new loading/error/status icons (e.g., `Loader2`, `RefreshCw`) **must** be exported from [src/icons.js](../src/icons.js) because [vite.config.js](../vite.config.js) aliases `lucide-react` to it.
- **Code Splitting:** Keep `EventModal`, `MembershipModal`, `CommunitySection`, and `SponsorsMarquee` behind `React.lazy()`.
- **Relative Assets:** Continue using `./images/...` for any static fallback assets (`base: './'`).
- **Windows PowerShell & Dropbox:** Never chain commands with `&&` (use `;`) and keep `build.emptyOutDir: false` in `vite.config.js`.

---

## 6. Data Migration & Idempotent Seeding

### 6.1 Schema & Legacy Run NS Event Migrations (`pocketbase/pb_migrations/`)
All collections, field validations, indexes, API rules, **and the one-time import of legacy Run Nova Scotia events** (previously hosted on WordPress `runnovascotia.ca/events/list/` and `runnovascotia.ca/road-race-series/`, captured in [src/data/eventsData.js](../src/data/eventsData.js)) will be committed as JavaScript migrations so any developer or cPanel server spins up the full schema + historical Run NS calendar via:
```powershell
.\pocketbase\pocketbase.exe migrate up
```
Going forward, official Run Nova Scotia events are created and updated manually by board admins in PocketBase Admin (`/_/`).

### 6.2 Asset & Remaining Data Seed Script (`scripts/seed-pocketbase.mjs`)
Add npm script `"pb:seed": "node scripts/seed-pocketbase.mjs"` that:
1. Authenticates as PocketBase superuser using env vars (`PB_URL`, `PB_ADMIN_EMAIL`, `PB_ADMIN_PASSWORD`).
2. Idempotently upserts by `slug` and uploads local media files into `public/uploads/`:
   - All **69 baseline events** from [src/data/eventsData.js](../src/data/eventsData.js) (verifies/backfills any records not inserted by `1765000003_import_rns_events.js`)
   - All **28 run clubs** from [src/data/communityData.js](../src/data/communityData.js) + uploads local logo files from `public/images/clubs/`
   - All **13 sponsors** from [src/data/sponsorsData.js](../src/data/sponsorsData.js) + uploads local logo files from `public/images/sponsors/`
   - **6 board members** & **12 life members** from [src/data/communityData.js](../src/data/communityData.js)
   - **7 membership plans** & **6 benefits** from [src/data/membership.json](../src/data/membership.json)
   - Initial `site_settings` record.

---

## 7. cPanel Hosting, Security & Operations

### 7.1 cPanel Server Directory Architecture
Keep the PocketBase binary and SQLite database **outside** `public_html/` so `pb_data/data.db` can never be downloaded directly, while keeping the compiled SPA and uploaded media inside `public_html/`:

```text
/home/<cpanel_user>/
├── pocketbase/                        # NOT web-accessible
│   ├── pocketbase                     # Linux amd64 single binary (chmod +x)
│   ├── pb_migrations/                 # Schema migrations
│   ├── pb_hooks/                      # Custom API & cron hooks
│   ├── pb_data/
│   │   ├── data.db                    # SQLite database (WAL mode)
│   │   ├── backups/                   # Local scheduled .zip backups
│   │   └── storage -> ~/public_html/uploads   # Symlink to local uploads dir
│   ├── cpanel-watchdog.sh             # Ensures PocketBase stays alive via Cron
│   └── pb.log                         # Runtime log file
└── public_html/                       # Web root served by Apache
    ├── .htaccess                      # Reverse proxy (/api/*, /_/*) + SPA fallback
    ├── index.html                     # Built Vite SPA
    ├── assets/                        # Hashed JS/CSS chunks
    ├── images/                        # Static brand & fallback assets
    └── uploads/                       # Local media storage (PB uploads target)
        └── .htaccess                  # Disables script execution & directory listing
```

### 7.2 Apache `.htaccess` Reverse Proxy Configuration
Extend [public/.htaccess](../public/.htaccess) so Apache proxies `/api/*` and `/_/*` to the local PocketBase daemon (`127.0.0.1:8090`) **before** the React SPA fallback rule, while serving static files and `/uploads/*` directly:

```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /

  # 1. Force HTTPS (recommended when SSL / AutoSSL is active in cPanel)
  # RewriteCond %{HTTPS} off
  # RewriteRule ^(.*)$ https://%{HTTP_HOST}%{REQUEST_URI} [L,R=301]

  # 2. Proxy PocketBase API & Admin UI to local daemon (same-origin, zero CORS)
  RewriteRule ^api/(.*)$ http://127.0.0.1:8090/api/$1 [P,L,QSA]
  RewriteRule ^_/(.*)$ http://127.0.0.1:8090/_/$1 [P,L,QSA]
  RewriteRule ^_$ http://127.0.0.1:8090/_/ [P,L]

  # 3. Single Page Application (SPA) Fallback (excludes physical files, dirs & /uploads)
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule ^ index.html [L]
</IfModule>
```

> **Same-Origin Advantage:** Because Apache proxies `/api/*` and `/_/*` on the same domain (`https://runnovascotia.ca`), `VITE_POCKETBASE_URL` can default to `window.location.origin` (or empty string `""`) in production builds — eliminating CORS issues and mixed-content errors.

### 7.3 Keeping PocketBase Running on cPanel
1. **Start Command (bound strictly to localhost):**
   ```bash
   /home/<cpanel_user>/pocketbase/pocketbase serve \
     --http="127.0.0.1:8090" \
     --dir="/home/<cpanel_user>/pocketbase/pb_data" \
     --hooksDir="/home/<cpanel_user>/pocketbase/pb_hooks" \
     --migrationsDir="/home/<cpanel_user>/pocketbase/pb_migrations"
   ```
2. **Process Persistence:**
   - **cPanel Cron Jobs (Works on most cPanel accounts):** Add a 5-minute watchdog cron (`*/5 * * * * /home/<cpanel_user>/pocketbase/cpanel-watchdog.sh`) that checks `pgrep -f "pocketbase serve"` and restarts PocketBase in the background via `nohup` if stopped or after a server reboot.
   - **cPanel VPS / WHM (if root access available):** Register a `systemd` unit (`pocketbase.service`) with `Restart=always` running under the cPanel account user.
3. **Pre-Flight cPanel Host Verification (Check Before Phase 5):**
   - Confirm SSH / Terminal access is enabled on the cPanel account.
   - Confirm Apache `mod_proxy` & `mod_proxy_http` are enabled so `.htaccess` `[P]` rules work (if disabled on a strict shared host, ask host support to enable `mod_proxy` or route via cPanel **Setup Node.js App** / Passenger reverse-proxy wrapper).
   - Confirm the host's process monitor (CSF/LFD or CloudLinux LVE) allows a persistent low-memory Go process (~25–40 MB RAM).

### 7.4 Security, Backups & Email on cPanel
- [ ] **Lock down Admin UI (`/_/`):** Strong superuser password; optionally restrict `/_/` in `.htaccess` with Apache `Require ip` or cPanel Password Protect if board admins use static IPs.
- [ ] **Uploads Hardening:** Keep `public/uploads/.htaccess` disabling PHP/CGI execution and directory indexes.
- [ ] **Write-Access Isolation:** All public content collections (`events`, `run_clubs`, `sponsors`, `board_members`, `life_members`, `membership_plans`, `membership_benefits`, `site_settings`) are strictly read-only for anonymous clients; `sync_logs` is superuser-only.
- [ ] **Rate Limiting:** Enable PocketBase's built-in rate limiter on `/api/*` and `/_/` authentication endpoints.
- [ ] **Local Backups (No S3 Required):** Enable PocketBase's built-in **local** scheduled backups (Settings → Backups → daily cron, retain last 14–30 zips in `~/pocketbase/pb_data/backups/`), complemented by cPanel's native **Backup / JetBackup** covering `~/pocketbase/` and `~/public_html/uploads/`.
- [ ] **cPanel Native SMTP (Optional):** Configure PocketBase Settings → Mailer using the cPanel domain mailbox (`admin@runnovascotia.ca` via `mail.runnovascotia.ca` port 465 SSL or 587 STARTTLS) for admin password resets.
- [ ] **AutoSSL / HTTPS:** Enable cPanel **SSL/TLS Status (AutoSSL)** so both the SPA, `/api/*`, `/_/`, and `webcal://` / `https://.../api/events.ics` run over valid TLS.
- [ ] **Static Build Resilience:** Keep `prebuild` calendar generation working as fallback if PocketBase is unreachable during local builds.

---

## 8. Unit Testing & TDD Strategy (Vitest)

All backend helpers, API normalizers, calendar/sync logic, and PocketBase-wired React components follow a strict **Test-Driven Development (Red → Green → Refactor)** cycle:

1. **Red:** Write a focused failing unit test describing the exact contract (e.g., PocketBase record normalization, offline fallback when PocketBase returns 503, RFC-5545 `.ics` escaping, live `/api/events.ics` URL resolution, partner-feed deduplication).
2. **Green:** Implement the minimal clean code required to make the test suite pass.
3. **Refactor:** Tighten types, remove duplication, and re-run `npm test` + `npm run build` to ensure zero regressions.

### 8.1 Test Stack & Scripts
- **Runner:** `vitest` (native Vite 6 integration, shares aliases like `lucide-react -> src/icons.js` cleanly)
- **DOM & Component Testing:** `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`
- **npm Scripts:**
  - `npm test` → `vitest run` (single-pass CI/verification run)
  - `npm run test:watch` → `vitest` (interactive Red/Green TDD watch loop)

### 8.2 Unit Test Coverage Matrix

| Test Suite | Target Module(s) | Key TDD Assertions |
| :--- | :--- | :--- |
| `tests/pocketbase.test.js` | [src/lib/pocketbase.js](../src/lib/pocketbase.js) | Same-origin URL fallback for cPanel, explicit `VITE_POCKETBASE_URL` for local dev, `resolveAssetUrl()` with `./images/...` and `https://...`, `isPocketBaseEnabled()` toggle |
| `tests/rnsApi.test.js` | [src/services/rnsApi.js](../src/services/rnsApi.js) | Snake-case PB records normalized to UI camelCase shapes (`iso_date` → `isoDate`, `registration_url` → `registrationUrl`, `link_type` → `linkType`), fallback display date formatting, uploaded file URL vs remote fallback, automatic static fallback when PB throws or returns empty |
| `tests/calendarUtils.test.js` | [src/utils/calendarUtils.js](../src/utils/calendarUtils.js) | `getCalendarSubscriptionUrls()` points to `/api/events.ics` when PocketBase is live and `./events.ics` when offline; RFC-5545 `createIcsContent()` & `createAllEventsIcsContent()` escaping & required headers |
| `tests/syncEvents.test.js` | `scripts/sync-utils.mjs` / [scripts/sync-events.mjs](../scripts/sync-events.mjs) | Normalizes and matches partner events across Atlantic Chip, Route 541, and Race Roster without duplicates; skips legacy `runnovascotia.ca` WordPress feeds; builds `status: "draft"` payloads for new partner races |
| `tests/components.test.jsx` | `RnsDataProvider`, `TickerMarquee`, `StatsSection`, `SubscribeCalendarModal`, `SponsorsMarquee` | Renders PocketBase-supplied records when API resolves; seamlessly renders static fallback when API fails; `SubscribeCalendarModal` displays live `/api/events.ics` URL and event count |
| Live PocketBase Smoke Tests (optional / local PB running) | `GET /api/collections/*`, `GET /api/events.ics` | Verifies real local PocketBase returns 69 events, 28 clubs, 13 sponsors, valid `text/calendar` `.ics`, and rejects anonymous writes (`403`) |

---

## 9. Phased Implementation Roadmap

### Phase 0 — Local PocketBase Bootstrap & `public/uploads/` Wiring
- [x] Download PocketBase binary locally (gitignored) and create `public/uploads/` with hardened `.htaccess` and `.gitkeep`.
- [x] Link `pocketbase/pb_data/storage` → `public/uploads/` (Windows junction locally, symlink script for cPanel).
- [x] Update `.gitignore` for `pocketbase/pb_data/`, local binaries, and runtime files in `public/uploads/*`.
- [x] Add `.env.example`, `scripts/dev-all.mjs`, `pocketbase/scripts/cpanel-watchdog.sh`, and convenience npm scripts (`dev:all`, `pb:serve`, `pb:migrate`, `pb:seed`, `test`, `test:watch`).
- **Parallel Local Dev:** Run `npm run dev:all` to start PocketBase (`http://127.0.0.1:8090`) and the Vite dev server (`http://localhost:3000`) simultaneously in one terminal with prefixed `[PB]` / `[VITE]` logs and clean Ctrl+C shutdown.
- **Verification:** PocketBase starts locally on `http://127.0.0.1:8090/_/`, creates superuser cleanly, and test file uploads appear physically inside `public/uploads/`.

### Phase 1 — Schema Migrations, Legacy Event Import & Data Seeding
- [x] Author `pocketbase/pb_migrations/` for all collections (`events`, `run_clubs`, `sponsors`, `board_members`, `life_members`, `membership_plans`, `membership_benefits`, `site_settings`, `sync_logs`) plus `1765000003_import_rns_events.js` to migrate all legacy Run Nova Scotia events directly into PocketBase.
- [x] Write and run `scripts/seed-pocketbase.mjs` to import clubs, sponsors, board/life members, membership plans/benefits, `site_settings`, and upload club/sponsor logos into `public/uploads/`.
- **Verification:** All 69 events (including migrated Run NS events), 28 clubs (with logos stored in `public/uploads/`), 13 sponsors (with logos), 6 board members, 12 life members, and 7 membership plans are browsable in PocketBase Admin and returned via `/api/collections/*/records`.

### Phase 2 — TDD Test Harness & Frontend Read Integration (with Static Fallback)
- [x] Install `vitest`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom` and add `npm test` / `npm run test:watch`.
- [x] **TDD (Red → Green):** Write unit tests for `pocketbase.js`, `rnsApi.js`, `calendarUtils.js`, and PocketBase-wired components before wiring UI updates.
- [x] Install `pocketbase` JS SDK and create `src/lib/pocketbase.js` (supporting same-origin `""` in cPanel production and `http://127.0.0.1:8090` in local dev) + `src/services/rnsApi.js`.
- [x] Create data hooks/context (`RnsDataProvider`) and wire `HeroBanner`, `EventExplorer`, `CommunitySection`, `SponsorsMarquee`, `MembershipPricing`, `MembershipModal` (dynamic Race Roster link), `TickerMarquee`, and `StatsSection`.
- [x] Clean up unused `onOpenImportModal` prop in `src/App.jsx`.
- **Verification:** `npm test` passes 100% and `npm run build` succeeds with zero warnings; app renders live PocketBase data locally and falls back seamlessly to static data if PocketBase is stopped.

### Phase 3 — Live Calendar Feed Hook (TDD)
- [x] **TDD (Red → Green):** Add unit tests for live `/api/events.ics` subscription URL generation and RFC-5545 formatting.
- [x] Implement `pocketbase/pb_hooks/calendar_feed.pb.js` (`GET /api/events.ics`) and wire `SubscribeCalendarModal.jsx` / `calendarUtils.js`.
- **Verification:** Unit tests pass and live `GET http://127.0.0.1:8090/api/events.ics` returns valid RFC-5545 `text/calendar` containing all published events and updates immediately when edited in PocketBase Admin.

### Phase 4 — Automated External Partner Event Sync Pipeline (TDD)
- [x] **TDD (Red → Green):** Extract pure matching/parsing/draft-mapping helpers into `scripts/sync-utils.mjs` and test deduplication, partner-only filtering, and draft payload generation first.
- [x] Upgrade `scripts/sync-events.mjs` and add `pocketbase/pb_hooks/sync_cron.pb.js` to skip the retired `runnovascotia.ca` WordPress feeds and sync only the **3 external partner sources** (Atlantic Chip, Route 541, Race Roster), pushing newly discovered events as `draft` into PocketBase and logging runs to `sync_logs`.
- **Verification:** `npm test` passes; sync runs idempotently with zero duplicate events; board admin can add official Run NS races manually or review & flip synced partner events `draft` → `published` in `/_/` and see them live immediately.

### Phase 5 — cPanel Production Deployment & Cutover
- [ ] Run cPanel pre-flight check (SSH access, Apache `mod_proxy` `[P]` flag, persistent process allowance, AutoSSL).
- [ ] Upload Linux `amd64` PocketBase binary + `pb_migrations/` + `pb_hooks/` to `~/pocketbase/`, create symlink `~/pocketbase/pb_data/storage -> ~/public_html/uploads`, and run `migrate up` + `pb:seed`.
- [ ] Configure cPanel Cron Job running `cpanel-watchdog.sh` every 5 minutes to keep PocketBase alive on `127.0.0.1:8090`.
- [ ] Deploy Vite production build (`dist/`) and updated `.htaccess` to `~/public_html/` (manual zip or updated `.cpanel.yml`).
- [ ] Configure PocketBase local daily backups, rate limits, and optional cPanel SMTP (`admin@runnovascotia.ca`) for admin password resets.
- [ ] Perform end-to-end smoke test on live cPanel domain (Events filter, Modal, Live `.ics` subscription, Clubs/Sponsors logos from `public_html/uploads/`, Light/Dark themes, Mobile layout).
- [ ] Merge `cmsless` into `main` after board sign-off.
