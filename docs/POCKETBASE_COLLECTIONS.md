# Run Nova Scotia — PocketBase Collections Reference

A plain-English reference to every database collection in PocketBase (`/_/`), written for both **board volunteers** managing content and **developers** maintaining the site.

> **Where uploaded files go:** Every uploaded image (`cover_image`, `logo`, `photo`) is saved locally in `public/uploads/` (mapped to `~/public_html/uploads/` on cPanel).

---

## Quick Overview

| Collection | Visible to Public | Editable By | Used On |
| :--- | :--- | :--- | :--- |
| [`events`](#1-events) | `status = "published"` | Admins | Hero card, Race Calendar, Event Modal, `/api/events.ics` |
| [`run_clubs`](#2-run_clubs) | `active = true` | Admins | Community → Run Clubs directory |
| [`sponsors`](#3-sponsors) | `active = true` | Admins | Official Sponsors grid |
| [`board_members`](#4-board_members) | `active = true` | Admins | Community → Management Board |
| [`life_members`](#5-life_members) | All records | Admins | Community → Honorary Life Members |
| [`membership_plans`](#6-membership_plans) | `active = true` | Admins | Membership pricing carousel & modal |
| [`membership_benefits`](#7-membership_benefits) | All records | Admins | Membership perks grid |
| [`site_settings`](#8-site_settings) | All records | Admins | Ticker banner, stat counters, registrar & Hero pin |
| [`sync_logs`](#9-sync_logs-admin-only) | Admins only | Admins | External race sync history |

---

## 1. `events`

Stores all Run Nova Scotia races and synced partner races.

> **Quick Tip for Admins:** To add a race, you only need **`name`**, **`event_date`**, **`location`**, **`category`**, and **`status`**. Leave **`year`**, **`slug`**, and **`custom_date_label`** blank—PocketBase fills them in automatically.

### Required & Core Fields

| Field | Type | Required | Notes |
| :--- | :--- | :---: | :--- |
| `name` | Text | Yes | Official race name (e.g. `Bee Hive Fives`). |
| `event_date` | Date picker | Yes | Race date (stored at noon UTC so countdowns stay timezone-safe). |
| `location` | Text | Yes | Venue and town (e.g. `Port Williams, NS`). |
| `region` | Select | No | `Halifax Metro`, `South Shore`, `Annapolis Valley`, `Northern NS`, `Cape Breton`, or `Province-wide`. |
| `category` | Select | Yes | `PERFORMANCE`, `NORMAL` (Road Race Series), or `EXTRA` (Youth / Fun / Special). |
| `status` | Select | Yes | `published` (live on site & `.ics`), `draft` (hidden), or `cancelled`. |

### Race Details & Links

| Field | Type | Notes |
| :--- | :--- | :--- |
| `distances` | JSON | List of distance badges, e.g. `["5K", "10K", "Half Marathon"]`. |
| `series_type` | Text | Display label (e.g. `Road Race Series`, `Performance Series`). |
| `organizer` | Text | Host club or race committee. |
| `description` | Text | Overview shown on cards, modals, and `.ics` calendar entries. |
| `course_surface` | Text | Surface & loop style (e.g. `Paved Road & Flat Dykeland`). |
| `elevation_profile` | Text | Terrain summary (e.g. `Mostly flat (+24m)`). |
| `registration_price` | Text | Fee summary (e.g. `$30–$45 (RNS Members save 5%+)`). |
| `registration_url` | URL | Direct sign-up page (Race Roster, Route 541, etc.). |
| `website_url` | URL | Official race webpage. |
| `results_url` | URL | Timing / results page (e.g. Atlantic Chip). |
| `google_maps_url` | URL | Venue directions link. |
| `highlight_badge` | Text | Optional ribbon label (e.g. `Major BQ`, `Season Finale`). |
| `drive_time_from_halifax` | Text | Approximate drive time (e.g. `~1 hr 10 min`). |
| `cover_image` | File | Uploaded race photo (`jpg/png/webp/svg`, max 5 MB). Takes priority over URL. |
| `cover_image_url` | URL | Fallback image URL if `cover_image` is blank. |
| `featured_on_homepage` | Bool | Pins an upcoming race to the homepage hero card. |
| `event_source` | Select | `Run Nova Scotia`, `Atlantic Chip`, `Route 541`, `Race Roster`, or `Manual`. |

### Auto-Managed & Internal Fields

| Field | Type | Auto-Filled? | Notes |
| :--- | :--- | :---: | :--- |
| `slug` | Text (Unique) | **Yes** | Generated from `name` + `year` by `auto_slug.pb.js` (used for `.ics` UIDs). |
| `year` | Number | **Yes** | Season year extracted from `event_date`. |
| `custom_date_label` | Text | Optional | Overrides the formatted date (e.g. `TBA — Fall 2027`). Leave blank normally. |
| `sync_source_id` | Text | Sync only | Internal deduplication key for external partner syncs. |
| `created` / `updated` | Autodate | **Yes** | Managed timestamps (`updated` drives `.ics` caching). |

---

## 2. `run_clubs`

Directory of Nova Scotia running clubs under **Community → Run Clubs**.

| Field | Type | Required | Notes |
| :--- | :--- | :---: | :--- |
| `name` | Text | Yes | Club name (e.g. `Halifax Road Hammers`). |
| `city` | Text | Yes | Home city or town (e.g. `Halifax`, `Sydney`). |
| `region` | Select | Yes | `Halifax Metro`, `South Shore`, `Annapolis Valley`, `Northern NS`, `Cape Breton`, or `Province-wide`. |
| `location` | Text | No | Regular meetup spot. |
| `meeting_schedule` | Text | No | Weekly run days and times. |
| `club_description` | Text | No | Club vibe, pace inclusivity, and focus. |
| `contact_label` | Text | No | Short button text (e.g. `hfxroadhammers.com`, `Facebook Group`). |
| `website` | Text | No | Link URL, `mailto:...`, or `tel:...`. |
| `contact_link_type` | Select | No | Controls button icon: `website`, `instagram`, `facebook`, `whatsapp`, `email`, or `phone`. |
| `tags` | JSON | No | Short tags, e.g. `["Competitive", "Marathon", "Track"]`. |
| `logo` | File | No | Club logo (`jpg/png/webp/svg`, max 5 MB). |
| `active` | Bool | No | Check to show on the website. |
| `display_order` | Number | No | Lower numbers appear first. |

---

## 3. `sponsors`

Corporate partners and sponsors shown in the Sponsors Grid.

| Field | Type | Required | Notes |
| :--- | :--- | :---: | :--- |
| `name` | Text | Yes | Sponsor name (e.g. `Aerobics First`). |
| `tier` | Text | No | Tier badge (e.g. `Title Partner`, `Timing Partner`). |
| `category` | Text | No | Industry or service type. |
| `location` | Text | No | City or province-wide note. |
| `logo` | File | No | Uploaded logo (`jpg/png/webp/svg`, max 5 MB). |
| `fallback_logo_url` | URL | No | External fallback logo URL if `logo` is empty. |
| `website` | URL | No | Sponsor website link. |
| `description` | Text | No | Short blurb or member perk (e.g. `15% RNS member discount`). |
| `active` | Bool | No | Check to show on the website. |
| `display_order` | Number | No | Lower numbers appear first. |

---

## 4. `board_members`

Volunteer leaders shown under **Community → Management Board**.

| Field | Type | Required | Notes |
| :--- | :--- | :---: | :--- |
| `name` | Text | Yes | Full name. |
| `role` | Text | Yes | Board role (e.g. `Chair`, `Treasurer`, `Registrar`). |
| `bio` | Text | No | Short biography. |
| `photo` | File | No | Uploaded headshot (`jpg/png/webp`, max 5 MB). |
| `fallback_photo_url` | URL | No | External fallback portrait URL. |
| `email` | Email | No | Optional board contact email. |
| `active` | Bool | No | Check to show on the website. |
| `display_order` | Number | No | Lower numbers appear first. |

---

## 5. `life_members`

Honorary Life Members shown under **Community → Honorary Life Members**.

| Field | Type | Required | Notes |
| :--- | :--- | :---: | :--- |
| `name` | Text | Yes | Honoree's full name. |
| `inducted_year` | Number | No | Optional year inducted. |
| `bio` | Text | No | Optional recognition note. |
| `display_order` | Number | No | Lower numbers appear first. |

---

## 6. `membership_plans`

Pricing tiers displayed in the Membership carousel and modal.

| Field | Type | Required | Notes |
| :--- | :--- | :---: | :--- |
| `name` | Text | Yes | Tier name (e.g. `Individual Membership`, `Family of 2`). |
| `display_price` | Text | Yes | Formatted price shown on card (e.g. `CA$40.06`). |
| `price_cad` | Number | Yes | Numeric CAD amount for sorting (e.g. `40.06`). |
| `currency` | Text | Yes | Currency code (`CAD`). |
| `period` | Text | No | Suffix label (e.g. `/ 2027 season`, `one-time / Lifetime`). |
| `badge` | Text | No | Optional top pill (e.g. `Most Popular`, `Family Value`). |
| `highlight_as_popular` | Bool | No | Adds highlighted border styling to the card. |
| `description` | Text | No | Short summary under the price. |
| `features` | JSON | No | Bullet list of included perks. |
| `button_label` | Text | No | CTA text (e.g. `Join as Individual`). |
| `raceroster_url` | URL | No | Optional plan-specific Race Roster link (otherwise uses `site_settings`). |
| `active` | Bool | No | Check to show on the website. |
| `display_order` | Number | No | Lower numbers appear first. |

---

## 7. `membership_benefits`

Perk cards shown below the membership pricing carousel.

| Field | Type | Required | Notes |
| :--- | :--- | :---: | :--- |
| `title` | Text | Yes | Benefit heading (e.g. `Iconic Annual Tech Shirt`). |
| `description` | Text | Yes | Short explanation of the perk. |
| `icon_name` | Text | No | Icon name exported in `src/icons.js` (e.g. `Shirt`, `Trophy`, `Users`). |
| `display_order` | Number | No | Lower numbers appear first. |

---

## 8. `site_settings`

Single global settings record (`key = "default"`).

| Field | Type | Required | Notes |
| :--- | :--- | :---: | :--- |
| `key` | Text (Unique) | Yes | Always keep set to `default`. |
| `active_season_label` | Text | No | Season label (e.g. `2026/2027 Season`). |
| `registration_fees_notice` | Text | No | Fee disclaimer shown on membership pricing. |
| `raceroster_membership_url` | URL | No | Default Race Roster membership sign-up link. |
| `registrar_name` | Text | No | Current Registrar name. |
| `registrar_email` | Email | No | Current membership contact email. |
| `ticker_items` | JSON | No | Uppercase strings scrolling in the top yellow ticker banner. |
| `stats_items` | JSON | No | Four `{ value, label, subtext, icon }` cards for the stats bar. |
| `featured_event` | Relation (`events`) | No | Optional race pinned to the homepage Hero card. |

---

## 9. `sync_logs` *(Admin Only)*

Automatic history written by `sync_cron.pb.js` and `scripts/sync-events.mjs --push-pb` whenever external partner feeds (Atlantic Chip, Route 541, Race Roster) are checked.

| Field | Type | Required | Notes |
| :--- | :--- | :---: | :--- |
| `ran_at` | Date | Yes | UTC timestamp of the sync run. |
| `source` | Text | Yes | `Atlantic Chip`, `Route 541`, or `Race Roster`. |
| `fetched_count` | Number | No | Total events returned by the partner feed. |
| `created_count` | Number | No | Newly discovered races inserted as `draft`. |
| `updated_count` | Number | No | Existing records updated. |
| `status` | Select | Yes | `ok` or `error`. |
| `details` | JSON | No | Error message (if any) and list of created slugs. |
