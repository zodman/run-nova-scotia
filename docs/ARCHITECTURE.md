# Run Nova Scotia — Technical Architecture

How the frontend components, PocketBase backend, offline fallback layer, and utility helpers fit together.

---

## Table of Contents

1. [High-Level Data Flow](#1-high-level-data-flow)
2. [Component Hierarchy](#2-component-hierarchy)
3. [PocketBase Backend Layer](#3-pocketbase-backend-layer)
4. [Frontend Data Shapes](#4-frontend-data-shapes)
5. [Date & UTM Helpers](#5-date--utm-helpers)
6. [How to Add or Update Content](#6-how-to-add-or-update-content)

---

## 1. High-Level Data Flow

The React app loads dynamic data once through **`RnsDataProvider`** (`src/context/RnsDataContext.jsx`) and shares it with components via six focused hooks:

- `useEvents()` — races & partner events
- `useCommunity()` — run clubs, 2027 management board (with public `contactKeys`, zero exposed emails), and life members
- `useSponsors()` — official sponsors
- `useMembership()` — membership plans, benefits, and Race Roster URL
- `useSiteSettings()` — ticker announcements, stat counters, registrar name, and pinned Hero race
- `useResources()` — governance & race director PDFs, 5 upcoming volunteer opportunities (expanded with linked `coordinator`), live & historical standings, and running organizations

Each loader calls `src/services/rnsApi.js` (backed by the PocketBase client in `src/lib/pocketbase.js`). If PocketBase is offline or `VITE_USE_POCKETBASE=false`, `rnsApi.js` automatically falls back to the bundled files in `src/data/` so the site never breaks.

---

## 2. Component Hierarchy

```text
App.jsx (RnsDataProvider, Theme State, Modal State)
├── Navbar.jsx                  # Mega menu (Amazon aiming), scroll hysteresis, theme toggle
├── HeroBanner.jsx              # Action video + next/featured race countdown card
├── TickerMarquee.jsx           # Scrolling highlight banner (from site_settings)
├── StatsSection.jsx            # 4 association impact cards (from site_settings)
├── AboutSection.jsx            # Mission, 40+ year history & governance PDFs
├── SeriesTabs.jsx              # Road Race, Performance, Youth & Scoring tabs
├── EventExplorer.jsx           # 69-race filterable calendar + SubscribeCalendarModal
├── MembershipPricing.jsx       # 7-tier carousel, Member # lookup, tech shirt & benefits
├── CommunitySection.jsx [Lazy] # 29 run clubs (paginated), 2027 Board, Life Members, Orgs
├── ResourcesSection.jsx [Lazy] # Volunteer Hub (5 events), Race Directors, Standings, Celebration
├── SponsorsMarquee.jsx  [Lazy] # Official partners & sponsors grid
├── CtaBanner.jsx               # Bottom membership & contact call-to-action
├── Footer.jsx                  # Quick links, newsletter form, contact modal trigger, society info
├── EventModal.jsx       [Lazy] # Race details, Maps link & AddToCalendarButton
├── MembershipModal.jsx  [Lazy] # Race Roster & Registrar contact instructions
├── MemberLookupModal.jsx[Lazy] # Live 723-member roster search
└── SubmissionModals.jsx [Lazy] # Submit Race, Series App, Single-Shift Volunteer & Contact Modal
```

> **Performance Note:** Below-the-fold sections (`CommunitySection`, `ResourcesSection`, `SponsorsMarquee`) and modals (`EventModal`, `MembershipModal`, `MemberLookupModal`, `SubmissionModals`) use `React.lazy()` + `<Suspense>` to keep the initial JavaScript bundle small.

---

## 3. PocketBase Backend Layer

All backend code lives in `pocketbase/`:

- **Migrations (`pb_migrations/`):** Versioned JavaScript migrations (`01` through `13`) consolidating all **14 grouped collections** (13 base + `inbox_contact_view`), legacy Run NS event import, volunteer schedules/signups, unblurred admin emails, and private board contact routing. See **[PocketBase Collections Reference](./POCKETBASE_COLLECTIONS.md)**.
- **Server Hooks (`pb_hooks/`):**
  - `auto_slug.pb.js` — auto-fills `year` and unique kebab-case `slug` when an event is saved.
  - `calendar_feed.pb.js` — serves live RFC-5545 `GET /api/events.ics` directly from SQLite with `ETag` caching.
  - `sync_cron.pb.js` — daily 06:00 AST sync of Atlantic Chip, Route 541, and Race Roster (inserts new races as `draft` and logs runs in `sys_sync_logs`).
  - `public_submissions.pb.js` — forces safe initial statuses (`pending` / `new` / `confirmed`) on `inbox_submissions`, resolves `resolved_email` server-side from optional `community_board.contact_emails` or main `site_settings.contact_emails["general"]`, and strips email fields from non-superuser API responses via `onRecordEnrich` while keeping them unblurred in PocketBase Admin (`/_/`).
- **Local Uploads (`public/uploads/`):** `pocketbase/pb_data/storage` is symlinked to `public/uploads/` (`~/public_html/uploads/` on cPanel) so all uploaded media and official PDF/DOCX documents live inside your standard web folder.

---

## 4. Frontend Data Shapes

`src/services/rnsApi.js` normalizes PocketBase's `snake_case` fields into the exact `camelCase` objects that components expect:

### Event (`events` collection / `src/data/eventsData.js`)

```ts
interface EventItem {
  id: string;                   // Kebab-case slug (e.g. "beehive-fives-2026")
  name: string;                 // Official race title
  year: number;                 // Season year (2026, 2027)
  date: string;                 // Formatted display date (e.g. "Saturday, April 18, 2026")
  isoDate: string;              // "YYYY-MM-DD" for sorting & countdowns
  location: string;             // Venue and town (e.g. "Port Williams, NS")
  region: string;               // NS region filter value
  distances: string[];          // e.g. ["5K", "10K", "Half Marathon"]
  category: "PERFORMANCE" | "NORMAL" | "EXTRA";
  source: "Run Nova Scotia" | "Atlantic Chip" | "Route 541" | "Race Roster" | "Manual";
  type: string;                 // Series label
  organizer: string;            // Host club or organizer
  description: string;          // Race summary
  courseType: string;           // Course surface & layout
  elevation: string;            // Terrain profile
  price: string;                // Entry fee summary
  registrationUrl: string;      // Direct registration link
  websiteUrl: string;           // Official race page
  resultsUrl: string;           // Official timing/results link
  badge: string;                // Optional highlight badge
  image: string;                // Uploaded photo or fallback URL
  driveTimeFromHalifax: string; // Estimated drive time from metro
  mapsUrl: string;              // Google Maps link
}
```

### Run Club (`run_clubs` collection / `src/data/communityData.js`)

```ts
interface RunClub {
  id: string | number;
  name: string;
  city: string;
  region: string;               // Matches regional filter tabs
  location: string;             // Meetup spot
  meets: string;                // Weekly schedule
  focus: string;                // Club description & vibe
  contact: string;              // Button label
  website: string;              // URL, tel:, or empty when linkType === "contact"
  linkType: "website" | "instagram" | "facebook" | "whatsapp" | "email" | "phone" | "contact";
  tags: string[];
  logo: string;                 // Uploaded file or ./images/clubs/* fallback
}
```

---

## 5. Date & UTM Helpers

Exported from `src/data/eventsData.js` and reused across `HeroBanner`, `EventExplorer`, and `EventModal`:

| Helper | What It Returns |
| :--- | :--- |
| `isEventPending(isoDate)` | `true` if the event is today or in the future. |
| `getEventDaysDelta(isoDate)` | Signed integer count of days until (or since) the race. |
| `getEventRelativeTime(isoDate)` | Friendly phrase like `"Tomorrow"`, `"In 2 weeks (14 days)"`, or `"In 2 months (61 days)"`. |
| `getEventRelativeTimeCompact(isoDate)` | Short badge text like `"Today"`, `"In 5d"`, `"In 3w"`, or `"Past Event"`. |
| `addUtmParams(url, campaign)` | Appends Run Nova Scotia UTM referral query parameters safely. |

---

## 6. How to Add or Update Content

### Production / Local with PocketBase *(Recommended)*
1. Open PocketBase Admin at `/_/` (`http://127.0.0.1:8090/_/` locally).
2. Add or edit records in `events`, `run_clubs`, `sponsors`, `board_members`, `life_members`, `membership_plans`, or `site_settings`.
3. Changes appear immediately on the site and in `/api/events.ics`—no rebuild required.

### Static Fallback Updates *(For Offline / GitHub Pages Previews)*
1. Edit the corresponding fallback file in `src/data/` (`eventsData.js`, `communityData.js`, `sponsorsData.js`, or `membership.json`).
2. Run `npm test` and `npm run build` to verify tests and regenerate `public/events.ics`.
