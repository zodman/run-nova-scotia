# Run Nova Scotia — Platform Features

A plain-English overview of everything visitors, runners, and volunteers can do on the Run Nova Scotia web platform.

---

## Table of Contents

1. [Provincial Road Race Calendar](#1-provincial-road-race-calendar)
2. [Live Calendar Subscriptions & Single-Race Export](#2-live-calendar-subscriptions--single-race-export)
3. [Drive Times, Maps & Countdowns](#3-drive-times-maps--countdowns)
4. [Provincial Series Spotlight](#4-provincial-series-spotlight)
5. [Technical Race Brief Modal](#5-technical-race-brief-modal)
6. [Membership Tiers & Registration](#6-membership-tiers--registration)
7. [Nova Scotia Run Clubs & Community](#7-nova-scotia-run-clubs--community)
8. [Official Sponsors Directory](#8-official-sponsors-directory)
9. [Navigation & Dual Themes](#9-navigation--dual-themes)

---

## 1. Provincial Road Race Calendar

The central calendar covers **69 sanctioned and partner races** across Nova Scotia for the **2026 and 2027 seasons**.

- **Smart Ordering:** Upcoming races appear first (soonest to furthest), followed by completed races (most recent first).
- **Multi-Filter Bar:** Narrow races instantly by:
  - **Season:** `All Seasons`, `2026`, or `2027`
  - **Status:** `All (Pending First)`, `Upcoming`, or `Past`
  - **Series:** `All Series`, `Road Race Series`, `Performance Series`, or `Extra Events`
  - **Source:** `Run NS Calendar`, `Atlantic Chip`, `Route 541`, or `Race Roster`
  - **Distance:** `All`, `5K`, `10K`, `Half Marathon`, or `Full Marathon`
  - **Region:** `Halifax Metro`, `South Shore`, `Annapolis Valley`, `Cape Breton`, or `Northern NS`
  - **Live Search:** Instant filtering by race name, town, organizer, or description
- **Flexible Paging:** Switch between viewing all races at once or paginated grids, with automatic reset to page 1 whenever filters change.
- **Direct Anchor Link:** Share `#events` to jump visitors straight to the calendar.

---

## 2. Live Calendar Subscriptions & Single-Race Export

- **Subscribe to All Races:** Open the **Subscribe to All Races (Live Feed)** modal to add the full calendar to Apple Calendar, Google Calendar, or Outlook via `webcal://` or HTTPS.
  - When PocketBase is live, subscribers connect to `/api/events.ics` and receive schedule updates automatically.
  - In static preview mode, the app falls back to the compiled `./events.ics` snapshot.
- **Add Single Race:** Every race modal includes an **Add to Calendar** menu for Google Calendar, Outlook, or a single-event `.ics` download.

---

## 3. Drive Times, Maps & Countdowns

- **Halifax/Dartmouth Drive Times:** Cards and race modals show approximate driving time from Metro Halifax.
- **One-Tap Directions:** Clicking a race location or drive time opens turn-by-turn directions in Google Maps.
- **Plain-English Countdowns:** Cards display natural relative timing (`Today`, `Tomorrow`, `In 2 weeks`, `In 3 months`) alongside a live countdown to the next upcoming race in the Hero card.

---

## 4. Provincial Series Spotlight

An interactive 4-tab overview explaining how Nova Scotia's racing programs work:

- **Road Race Series:** Community road races from 5K to marathon scored in 5-year age brackets.
- **Dr. Jeff Ratushny Performance Series:** Certified 5K, 10K, and Half Marathon championship series with cash prizes and a Youth Performance category.
- **Youth Running Series:** Family-friendly kids and youth runs designed for all abilities.
- **Points & Scoring Rules:** Clear breakdown of age-class points and year-end award eligibility.

---

## 5. Technical Race Brief Modal

Clicking any race opens a detailed modal showing:

- High-resolution banner photo, season/series tags, and upcoming vs. completed status
- Event date, host community, and drive time with Google Maps link
- Distances, course surface, and elevation profile
- Direct registration link (with UTM tracking) for upcoming races, or official timing results link for completed races
- Member discount callout and single-event **Add to Calendar** button

---

## 6. Membership Tiers & Registration

- **Interactive Carousel:** Displays all 7 membership options (Individual, Family of 2–6, and Perpetual 65+) with transparent fee totals and included perks.
- **Annual Tech Shirt Spotlight:** Showcases the collector's Run Nova Scotia long-sleeve tech shirt.
- **Registration Modal:** Lets runners choose between instant online signup on **Race Roster** or **Interac e-Transfer** with a pre-filled email button to the Registrar.

---

## 7. Nova Scotia Run Clubs & Community

A tabbed community hub covering the whole province:

- **Run Clubs Directory (28 Clubs):** Searchable by name, town, route, or tag (`#Trail`, `#Marathon`, `#Social`, `#Youth`), filterable across 6 regions, with logos, weekly meetup schedules, and 6-card pagination.
- **Management Board:** Profiles and roles for the volunteer executive leadership.
- **Honorary Life Members:** Hall of Distinction recognizing long-time builders of Nova Scotia road running.

---

## 8. Official Sponsors Directory

Showcases Run Nova Scotia's corporate, timing, healthcare, and hospitality partners with locally stored logos, tier badges, member perk callouts (such as room discounts and insurance programs), and outbound partner links.

---

## 9. Navigation & Dual Themes

- **Smart Mega Menu:** The desktop **Races & Series** dropdown uses Ben Kamens' directional aiming algorithm (made famous by Amazon) so moving your cursor diagonally into a submenu doesn't accidentally close it.
- **Light & Dark Themes:** High-contrast Athletic Dark (`#040b17` + Sunbeam Yellow `#FEF000`) and crisp Light (`#f8fafc` + Ocean Blue) modes, saved automatically in `localStorage`.
