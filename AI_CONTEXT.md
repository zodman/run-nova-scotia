# Run Nova Scotia — AI & Developer Context Guide

A concise onboarding reference for engineers and AI assistants working on the **Run Nova Scotia** web platform.

---

## 1. Project Overview

- **Organization:** [Run Nova Scotia (RNS)](https://runnovascotia.ca/) — Nova Scotia's non-profit road running association (founded 1983).
- **App Type:** Mobile-first React Single Page Application (SPA) with a self-hosted PocketBase backend (`cmsless` branch).
- **Live Preview:** [zodman.github.io/run-nova-scotia](https://zodman.github.io/run-nova-scotia/)
- **Repository:** [github.com/zodman/run-nova-scotia](https://github.com/zodman/run-nova-scotia)

---

## 2. Tech Stack

| Layer | Technology | Key Details |
| :--- | :--- | :--- |
| **Frontend** | React 18.3 + Vite 6.4 | `RnsDataProvider` context, `React.lazy` modals/sections, `/api` & `/_` dev proxy |
| **Backend** | PocketBase v0.40.6 | Single Go binary + SQLite WAL, Admin UI (`/_/`), local `public/uploads/`, JS hooks |
| **Styling** | Tailwind CSS 3.4 | Dark/light theme toggle, custom `ocean` / `volt` / `dark` palette, `Oswald` + `Jost` fonts |
| **Icons** | Lucide React | Aliased to `src/icons.js` in `vite.config.js` for strict tree-shaking |
| **Testing** | Vitest + Testing Library | 8 suites / 46 unit tests (`tests/`) using Red → Green → Refactor TDD |
| **Hosting** | cPanel (Apache + PocketBase) | `.htaccess` reverse proxy to `127.0.0.1:8090`, local `public_html/uploads/`, cron watchdog |

---

## 3. Repository Map

```text
run-nova-scotia/
├── pocketbase/
│   ├── pb_migrations/        # Schema, legacy events, private contacts & grouping migrations (01–13)
│   ├── pb_hooks/             # auto_slug, calendar_feed, sync_cron, public_submissions
│   └── scripts/              # cpanel-watchdog.sh (5-min cPanel cron)
├── public/
│   ├── uploads/              # Local PocketBase storage target (symlinked from pb_data/storage)
│   ├── images/               # Club logos, sponsor logos, flags, RNS brand marks
│   ├── events.ics            # Build-time fallback RFC-5545 calendar feed
│   └── .htaccess             # Apache SPA fallback + /api/* & /_/* reverse proxy
├── scripts/
│   ├── dev-all.mjs           # Runs PocketBase + Vite together (npm run dev:all)
│   ├── seed-pocketbase.mjs   # Idempotent seeder + club/sponsor logo uploads
│   ├── sync-events.mjs       # 3-source partner race sync (--push-pb creates drafts)
│   ├── sync-utils.mjs        # Pure partner matching & deduplication helpers
│   ├── slug-utils.mjs        # Pure event slug generator matching auto_slug.pb.js
│   └── generate-calendar.mjs # Static fallback events.ics generator
├── src/
│   ├── lib/pocketbase.js     # Singleton PocketBase client & asset URL helpers
│   ├── services/rnsApi.js    # Record normalizers + automatic static fallback
│   ├── context/              # RnsDataContext.jsx
│   ├── hooks/                # useEvents, useCommunity, useSponsors, useMembership, useSiteSettings, useResources
│   ├── components/           # UI sections and lazy-loaded modals
│   ├── data/                 # Bundled offline fallback datasets + date/UTM helpers
│   ├── utils/calendarUtils.js# Calendar export & live feed URL helpers
│   └── icons.js              # Curated lucide-react exports
├── tests/                    # Vitest unit tests
└── docs/                     # Plans, collection reference, dev/deploy guides
```

---

## 4. Data & Backend Architecture

### PocketBase Collections & Single Center of Control for Communications
Dynamic content and intake live across **14 grouped collections** (13 base + 1 read-only admin view `inbox_contact_view`): `community_board`, `community_clubs`, `community_directory`, `community_sponsors`, `events`, `events_standings`, `inbox_contact_view`, `inbox_submissions`, `members`, `membership_plans`, `resources_documents`, `resources_volunteers`, `site_settings`, `sys_sync_logs`. See **[docs/POCKETBASE_COLLECTIONS.md](docs/POCKETBASE_COLLECTIONS.md)** for every field.

- `events` uses an `event_date` calendar picker; `auto_slug.pb.js` auto-fills `year` and unique `slug`.
- **Anti-scraper centralized email routing:** Main communication defaults to `site_settings.contact_emails["general"]` (`admin@...`); direct `community_board` contact (`contact_keys` + `contact_emails` JSON map e.g. `{"volunteer_management": "foo@bar.com"}`) is **optional**. Email fields remain `hidden: false` (unblurred in PocketBase Admin `/_/`), while `onRecordEnrich` in `public_submissions.pb.js` strips them from every non-superuser API response. All 5 public forms write into unified `inbox_submissions`, and `inbox_contact_view` gives admins a joined read-only view of incoming contact messages with live `destination_email`.
- If PocketBase is offline or disabled, `src/services/rnsApi.js` falls back cleanly to `src/data/*`.

### External Partner Event Sync (3 Sources)
Legacy `runnovascotia.ca` WordPress feeds were imported once (`1765000003_import_rns_events.js`) and retired from sync. Official Run NS races are edited directly in `/_/`. Automated daily sync (`sync_cron.pb.js` / `scripts/sync-events.mjs --push-pb`) checks **3 partner feeds** and creates newly found races as **`draft`**:

1. **Atlantic Chip Timer API:** `https://timer.raceroster.com/widgets/api/g7QHLyu5Ejpahe7MWgnqXcz?offset=0`
2. **Route 541 Upcoming Events:** `https://www.route541.com/Events/UpcomingEvents`
3. **Race Roster NS Search:** `https://search.raceroster.com/search?q=nova%20scotia&t=upcoming`

### Live Calendar Feed (`/api/events.ics`)
- **Live:** `pb_hooks/calendar_feed.pb.js` serves `GET /api/events.ics` directly from SQLite (`?category=`, `?year=`, `ETag` caching).
- **Fallback:** `scripts/generate-calendar.mjs` builds static `public/events.ics` during `prebuild`.
- **UI:** `SubscribeCalendarModal.jsx` switches automatically between `/api/events.ics` and `./events.ics`.

---

## 5. Critical Engineering Gotchas

1. **Windows PowerShell (`;` not `&&`):** Never chain shell commands with `&&` in Windows PowerShell 5.1—use `;` or separate commands.
2. **Relative Base Path (`base: './'`):** Never hardcode root-absolute paths like `/images/logo.png`. Always use `./images/...` or resolve via `import.meta.env.BASE_URL` so the app works on root domains, subfolders, and GitHub Pages.
3. **Icon Alias (`src/icons.js`):** `vite.config.js` aliases `lucide-react` to `src/icons.js`. Any new icon you import **must** be exported in `src/icons.js` or the build will fail.
4. **Dropbox File Locks:** This workspace lives inside Dropbox. Keep `build.emptyOutDir: false` in `vite.config.js` to avoid `EPERM` lock errors during builds.
5. **Code Splitting:** Keep `EventModal`, `MembershipModal`, `MemberLookupModal`, `SubmissionModals`, `CommunitySection`, `ResourcesSection`, and `SponsorsMarquee` behind `React.lazy()`.
6. **Menu-Aim Algorithm (`Navbar.jsx`):** The desktop mega-dropdown uses Ben Kamens' triangle-aiming algorithm (`mouseLocsRef` + `isPointInTriangle`) to stop diagonal mouse movement from closing menus. Do not simplify it accidentally.
7. **Zero Exposed Emails (`src/`):** Never add real personal email addresses or `mailto:` links into frontend code, static fallbacks, or public PocketBase fields. Route all inquiries through `SubmissionModals` (`mode="contact"`) using a `board_members` link + `contact_key`, and configure destination mailboxes strictly in PocketBase hidden `contact_emails` JSON fields.
8. **PocketBase Goja Hook Isolation:** PocketBase runs each `onRecordCreate` / `onRecordValidate` callback in an isolated Goja VM—keep helper functions inside each hook callback rather than referencing file-level helper functions.

---

## 6. Common Commands

```powershell
npm install                 # Install dependencies
npm run dev:all             # Run PocketBase (8090) + Vite (3000) together
npm run dev                 # Run Vite alone (static fallback if PB is stopped)
npm test                    # Run Vitest unit tests once
npm run test:watch          # TDD watch mode
npm run pb:migrate          # Apply PocketBase schema & data migrations
npm run pb:seed             # Idempotently seed data & upload logos to public/uploads/
npm run build               # Build static events.ics + production dist/
npm run sync:events         # Audit the 3 external partner race feeds
```

---

## 7. Current Status & Next Steps

- **Done (Phases 0–5):** PocketBase setup, 14 grouped collections (13 base + `inbox_contact_view`), local `public/uploads/`, 69 events + 29 clubs + 15 sponsors + 723 members + 8 official PDFs + 5 upcoming volunteer events (single-shift sign-up linked to Board Coordinator) + 2027 Management Board (18 roles, optional direct contact) + Single Center of Control private contact routing (unblurred in `/_/`, stripped publicly via `onRecordEnrich`), live `/api/events.ics`, 3-source partner sync, and 8 green Vitest suites (46/46 tests).
- **Next (Phase 6):** cPanel production cutover (pre-flight checks, Linux PocketBase binary + watchdog cron, `dist/` deploy, daily backups, and cPanel SMTP). See **[docs/POCKETBASE_BACKEND_PLAN.md](docs/POCKETBASE_BACKEND_PLAN.md)**.
