# Run Nova Scotia — PocketBase Collections Reference

A plain-English guide to all **14 grouped PocketBase collections** (13 base + 1 read-only admin view) for board admins and developers.

> **Admin URL:** `/_/` (locally `http://127.0.0.1:8090/_/`)  
> **Media Storage:** Uploaded images and PDFs are stored locally in `public/uploads/` (`~/public_html/uploads/` on cPanel).

---

## Sidebar Overview (Grouped Alphabetically)

| Group | Collection | Type | Public Access | What It Powers |
| :--- | :--- | :---: | :--- | :--- |
| **Community** | [`community_board`](#1-community_board) | Base | `active = true` | 2027 Management Board (18 roles) & optional coordinator contact routing |
| | [`community_clubs`](#2-community_clubs) | Base | `active = true` | Nova Scotia Run Clubs directory (29 clubs) |
| | [`community_directory`](#3-community_directory) | Base | `active = true` | Merged Honorary Life Members (20) & Running Organizations (14) |
| | [`community_sponsors`](#4-community_sponsors) | Base | `active = true` | Official Sponsors & Partners grid (15 sponsors) |
| **Events** | [`events`](#5-events) | Base | `status = "published"` | Hero spotlight, Race Calendar (69 races), Event Modal & `/api/events.ics` |
| | [`events_standings`](#6-events_standings) | Base | Public read | 2026 live standings & 2001–2025 archive (100 rows) |
| **Inbox** | [`inbox_contact_view`](#7-inbox_contact_view-view--admin-only) | **View** | Admin only | Read-only SQLite view joining contact messages, board roles & live `destination_email` |
| | [`inbox_submissions`](#8-inbox_submissions-create-only-for-visitors) | Base | Create only | Unified public inbox for all 5 forms (Contact, Volunteer, Submit Race, Series App, Newsletter) |
| **Members** | [`members`](#9-members) | Base | `active = true` | **Find Your Member #** roster search (723 members) |
| | [`membership_plans`](#10-membership_plans) | Base | `active = true` | Membership pricing carousel & modal (7 tiers) |
| **Resources** | [`resources_documents`](#11-resources_documents) | Base | `active = true` | Official Governance & Race Director PDFs/DOCX (`public/uploads/`) |
| | [`resources_volunteers`](#12-resources_volunteers) | Base | `active = true` | 5 upcoming timed volunteer events linked to `events` & `community_board` |
| **System** | [`site_settings`](#13-site_settings) | Base | Public read | Ticker, stats, membership benefits, registrar name & main `contact_emails` |
| | [`sys_sync_logs`](#14-sys_sync_logs-admin-only) | Base | Admin only | External partner sync audit trail (Atlantic Chip, Route 541, Race Roster) |

---

## 1. `community_board`

Volunteer leaders shown under **Community → Management Board** — also the **Single Center of Control** for optional coordinator communications.

> **How Private Contact Routing Works:** The main Run Nova Scotia inbox lives in `site_settings.contact_emails["general"]` (`admin@...`). Direct board member routing is **optional** — admins only edit `contact_emails` (for example, Katie Reynolds: `{"volunteer_management": "foo@bar.com"}`), and `contact_keys` is exposed automatically as a **read-only computed array** derived from `Object.keys(contact_emails)` via `onRecordEnrich`. All email fields stay **unblurred** in PocketBase Admin (`/_/`), while `onRecordEnrich` strips them from every non-superuser API response.

| Field | Type | Required | Notes |
| :--- | :--- | :---: | :--- |
| `name` | Text | Yes | Full name. |
| `role` | Text | Yes | Board role (e.g. `Chair`, `Registrar`, `Volunteer & Communications Coordinator`). |
| `bio` | Text | No | Short biography. |
| `photo` | File | No | Uploaded headshot (`jpg/png/webp`, max 5 MB). |
| `fallback_photo_url` | URL | No | External fallback portrait URL. |
| `email` | Email *(Admin-visible)* | No | Optional coordinator default email (unblurred in `/_/`, stripped publicly by `onRecordEnrich`). |
| `contact_emails` | JSON *(Admin-visible)* | No | Optional role routing map, e.g. `{"volunteer_management": "foo@bar.com"}`. Stripped publicly by `onRecordEnrich`. |
| `contact_keys` | JSON *(Read-only / Computed)* | Auto | Automatically computed in `onRecordEnrich` from `Object.keys(contact_emails)` — not editable in Admin UI. |
| `active` / `display_order` | Bool / Number | No | Visibility and sort order. |

---

## 2. `community_clubs`

Directory of Nova Scotia running clubs under **Community → Run Clubs** (29 clubs).

| Field | Type | Required | Notes |
| :--- | :--- | :---: | :--- |
| `name` / `city` | Text | Yes | Club name and home community. |
| `region` | Select | Yes | `Halifax Metro`, `South Shore`, `Annapolis Valley`, `Northern NS`, `Cape Breton`, or `Province-wide`. |
| `location` / `meeting_schedule` | Text | No | Meetup spot and weekly run schedule. |
| `club_description` | Text | No | Club vibe and pace inclusivity. |
| `contact_label` / `website` | Text | No | Button text and URL (leave `website` blank with `contact_link_type = "contact"` to route via Contact modal). |
| `contact_link_type` | Select | No | `website`, `instagram`, `facebook`, `whatsapp`, `email`, `phone`, or `contact`. |
| `tags` | JSON | No | Short tags, e.g. `["Competitive", "Marathon", "Track"]`. |
| `logo` | File | No | Club logo (`jpg/png/webp/svg`, max 5 MB). |
| `active` / `display_order` | Bool / Number | No | Visibility and sort order. |

---

## 3. `community_directory`

Unified directory combining **Honorary Life Members** (`entry_type = "life_member"`) and **Running Organizations** (`entry_type = "running_organization"`).

| Field | Type | Required | Notes |
| :--- | :--- | :---: | :--- |
| `entry_type` | Select | Yes | `life_member` or `running_organization`. |
| `name` | Text | Yes | Honoree name or organization name. |
| `region_group` | Select | No | For organizations: `Nova Scotia`, `Canada`, or `Worldwide`. |
| `website` | URL | No | Official organization URL. |
| `description` | Text | No | Short recognition bio or organization blurb. |
| `inducted_year` | Number | No | Optional year inducted (for life members). |
| `active` / `display_order` | Bool / Number | No | Visibility and sort order. |

---

## 4. `community_sponsors`

Corporate partners and sponsors shown in the Sponsors Grid (15 sponsors).

| Field | Type | Required | Notes |
| :--- | :--- | :---: | :--- |
| `name` | Text | Yes | Sponsor name (e.g. `Aerobics First`). |
| `tier` / `category` / `location` | Text | No | Tier badge, industry, and location. |
| `logo` / `fallback_logo_url` | File / URL | No | Uploaded logo (`public/uploads/`) or remote fallback. |
| `website` / `description` | URL / Text | No | Outbound link and member perk note. |
| `active` / `display_order` | Bool / Number | No | Visibility and sort order. |

---

## 5. `events`

Stores all provincial road races and partner events. Only records with `status = "published"` appear on the website and in `/api/events.ics`.

| Field | Type | Required | Notes |
| :--- | :--- | :---: | :--- |
| `name` | Text | Yes | Official race name. |
| `event_date` | Date picker | Yes | Race date (`year` and `slug` auto-filled by `auto_slug.pb.js`). |
| `status` | Select | Yes | `draft` (hidden — new synced races start here), `published`, or `archived`. |
| `category` | Select | Yes | `PERFORMANCE`, `NORMAL`, or `EXTRA`. |
| `region` / `location` | Select / Text | Yes / No | Nova Scotia region and town/venue. |
| `distances` | JSON | No | Distance tags, e.g. `["5K", "10K", "Half Marathon"]`. |
| `series_type` / `organizer` / `description` | Text | No | Series subtitle, host club, and race overview. |
| `course_surface` / `elevation_profile` / `registration_price` | Text | No | Technical race brief fields. |
| `registration_url` / `website_url` / `results_url` / `google_maps_url` | URL | No | Registration, official site, timing results, and Google Maps links. |
| `cover_image` / `cover_image_url` | File / URL | No | Uploaded banner (`public/uploads/`) or fallback URL. |
| `featured_on_homepage` / `highlight_badge` / `drive_time_from_halifax` | Bool / Text | No | Hero spotlight pin, ribbon label, and Halifax drive time. |
| `event_source` | Select | No | `Run Nova Scotia`, `Atlantic Chip`, `Route 541`, `Race Roster`, or `Manual`. |
| `slug` / `year` / `custom_date_label` / `sync_source_id` | Auto/Internal | Auto | Managed by `auto_slug.pb.js` and partner sync. |

---

## 6. `events_standings`

Live 2026 Google Sheets and 2001–2025 historical standings (100 entries).

| Field | Type | Required | Notes |
| :--- | :--- | :---: | :--- |
| `season_label` | Text | Yes | Year or series label (e.g. `2026`, `2014 (Timex)`). |
| `series` | Select | Yes | `Road Race Series`, `Performance Series`, `Youth Performance`, `Participation Series`, or `Other`. |
| `division` | Select | Yes | `Male`, `Female`, `Male Youth`, `Female Youth`, or `Combined`. |
| `external_url` | URL | Yes | Link to official Google Sheet or archived PDF. |
| `is_current_season` / `display_order` | Bool / Number | No | Flags live current-season links shown in Series Tabs. |

---

## 7. `inbox_contact_view` *(View — Admin Only)*

Read-only SQLite `VIEW` (`type: "view"`, `listRule: null`, `viewRule: null`) over `inbox_submissions` where `type = 'contact'`, joined live with `community_board` and `site_settings`.

- **Columns:** `id`, `created`, `status`, `sender_name`, `sender_email`, `message`, `contact_key`, `recipient_label`, `board_member_name`, `board_member_role`, `destination_email`.
- Lets board admins review every incoming Contact message alongside its live destination mailbox in one read-only table, while `inbox_submissions` handles public `POST` writes.

---

## 8. `inbox_submissions` *(Create-Only for Visitors)*

Single unified intake table for **all 5 public website forms**, protected by `pb_hooks/public_submissions.pb.js` (forces initial status, auto-resolves `resolved_email` server-side, and strips `resolved_email` from non-superuser responses).

| Field | Type | Required | Notes |
| :--- | :--- | :---: | :--- |
| `type` | Select | Yes | `contact`, `volunteer_signup`, `event_submission`, `series_application`, or `newsletter`. |
| `status` | Select | Auto | Forced server-side: `new` (`contact`, `volunteer_signup`), `pending` (`event_submission`, `series_application`), or `confirmed` (`newsletter`). |
| `name` / `email` | Text / Email | No / Yes | Submitter name and reply email. |
| `summary` / `message` | Text | No | Short title/preview and main message or notes. |
| `board_member` | Relation (`community_board`) | No | Optional linked board coordinator (auto-linked from `resources_volunteers.coordinator` on volunteer signups). |
| `opportunity` | Relation (`resources_volunteers`) | No | Selected single volunteer shift (for `volunteer_signup`). |
| `contact_key` / `recipient_label` | Text | No | Routing topic key (e.g. `general`, `volunteer_management`, `registrar`) and display label. |
| `resolved_email` | Email *(Admin-visible)* | Auto | Destination mailbox resolved server-side from `community_board.contact_emails` or `site_settings.contact_emails`. |
| `details` | JSON | No | Form-specific structured payload (race dates, member #, shirt size, distances, etc.). |

---

## 9. `members`

Official Run Nova Scotia member roster powering **Find Your Member #** (723 active members).

| Field | Type | Required | Notes |
| :--- | :--- | :---: | :--- |
| `full_name` | Text | Yes | Member full name (indexed for fast search). |
| `member_number` | Text (Unique) | Yes | Official Run NS member number (e.g. `8147`). |
| `season_year` / `active` | Number / Bool | No | Active season year; only `active = true` appears in public search. |

---

## 10. `membership_plans`

Pricing tiers displayed in the Membership carousel and modal (7 tiers).

| Field | Type | Required | Notes |
| :--- | :--- | :---: | :--- |
| `name` / `display_price` / `price_cad` / `currency` | Text / Number | Yes | Plan name and CAD pricing. |
| `period` / `badge` / `highlight_as_popular` | Text / Bool | No | Season suffix and highlighted card styling. |
| `description` / `features` | Text / JSON | No | Summary and bullet points. |
| `button_label` / `raceroster_url` | Text / URL | No | CTA label and direct Race Roster registration link. |
| `active` / `display_order` | Bool / Number | No | Visibility and sort order. |

---

## 11. `resources_documents`

Official PDF and DOCX downloads stored locally in `public/uploads/` (8 documents).

| Field | Type | Required | Notes |
| :--- | :--- | :---: | :--- |
| `title` / `subtitle` / `description` | Text | Yes / No | Document title, effective date, and card description. |
| `category` | Select | Yes | `governance`, `race_director`, or `series_agreement`. |
| `file_format` | Select | No | `PDF`, `DOCX`, or `XLSX`. |
| `file` / `fallback_url` | File / Text | No | Uploaded file (max 15 MB in `public/uploads/`) or local fallback path. |
| `active` / `display_order` | Bool / Number | No | Visibility and sort order. |

---

## 12. `resources_volunteers`

5 upcoming timed volunteer events displayed on **Resources → Volunteer With Us** (sorted soonest-first).

| Field | Type | Required | Notes |
| :--- | :--- | :---: | :--- |
| `title` | Text | Yes | Event shift title. |
| `event_date` / `dates_label` / `shift_time` | Date / Text | No | Shift date (drives countdowns & sorting) and time window. |
| `location` / `spots_needed` / `roles_summary` / `description` | Text / Number | No | Venue, open spot badge, role summary, and overview. |
| `status` | Select | No | `open`, `filled`, or `completed`. |
| `related_event` | Relation (`events`) | No | Linked race record in `events`. |
| `coordinator` | Relation (`community_board`) | No | Linked Management Board coordinator (e.g. Katie Reynolds). |
| `contact_key` | Text | No | Routing key inside `coordinator.contact_emails` (default: `volunteer_management`). |
| `signup_url` / `active` / `display_order` | URL / Bool / Number | No | Optional external sign-up URL, visibility, and tiebreaker order. |

---

## 13. `site_settings`

Singleton configuration record (`key = "default"`).

| Field | Type | Required | Notes |
| :--- | :--- | :---: | :--- |
| `key` | Text (Unique) | Yes | Always `default`. |
| `active_season_label` / `registration_fees_notice` | Text | No | Active season label and fee notice. |
| `raceroster_membership_url` | URL | No | Default Race Roster membership sign-up link. |
| `registrar_name` | Text | No | Current Registrar name (`Tara Thornton`). |
| `registrar_email` | Email *(Admin-visible)* | No | Registrar email (unblurred in `/_/`, stripped publicly by `onRecordEnrich`). |
| `contact_emails` | JSON *(Admin-visible)* | No | Main org routing map (`{"general": "foo@bar.com", ...}`). Stripped publicly by `onRecordEnrich`. |
| `membership_benefits` | JSON | No | 6 `{ title, desc, icon }` cards displayed in the Membership Benefits grid. |
| `ticker_items` / `stats_items` | JSON | No | Scrolling ticker strings and 4 homepage stat cards. |
| `featured_event` | Relation (`events`) | No | Optional race pinned to the homepage Hero card. |

---

## 14. `sys_sync_logs` *(Admin Only)*

Automatic history written by `pb_hooks/sync_cron.pb.js` and `scripts/sync-events.mjs --push-pb` whenever Atlantic Chip, Route 541, and Race Roster are checked.

| Field | Type | Required | Notes |
| :--- | :--- | :---: | :--- |
| `ran_at` / `source` / `status` | Date / Text / Select | Yes | UTC timestamp, partner feed name, and `ok` / `error`. |
| `fetched_count` / `created_count` / `updated_count` | Number | No | Counts of fetched, newly drafted, and updated races. |
| `details` | JSON | No | Created slugs or error details. |
