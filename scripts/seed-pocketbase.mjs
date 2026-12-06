#!/usr/bin/env node

/**
 * seed-pocketbase.mjs
 *
 * Idempotently seeds PocketBase collections from existing local data modules
 * and uploads club/sponsor logos into local storage (public/uploads/ via pb_data/storage).
 *
 * Usage:
 *   PB_URL=http://127.0.0.1:8090 PB_ADMIN_EMAIL=admin@runnovascotia.ca PB_ADMIN_PASSWORD=... npm run pb:seed
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import PocketBase from 'pocketbase';
import { eventsData } from '../src/data/eventsData.js';
import { runClubsData, boardMembersData, lifeMembers } from '../src/data/communityData.js';
import { sponsorsData } from '../src/data/sponsorsData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const publicDir = path.join(rootDir, 'public');

// Load .env / .env.local without extra dependencies
function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvFile(path.join(rootDir, '.env.local'));
loadEnvFile(path.join(rootDir, '.env'));

const PB_URL = process.env.PB_URL || process.env.VITE_POCKETBASE_URL || 'http://127.0.0.1:8090';
const PB_ADMIN_EMAIL = process.env.PB_ADMIN_EMAIL || 'admin@runnovascotia.ca';
const PB_ADMIN_PASSWORD = process.env.PB_ADMIN_PASSWORD;

if (!PB_ADMIN_PASSWORD) {
  console.error('❌ Missing PB_ADMIN_PASSWORD environment variable.');
  console.error('   Set PB_ADMIN_EMAIL and PB_ADMIN_PASSWORD in .env.local or your shell before running pb:seed.');
  process.exit(1);
}

const membershipJson = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'src/data/membership.json'), 'utf8')
);

function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.svg') return 'image/svg+xml';
  return 'application/octet-stream';
}

function resolvePublicFile(relUrl) {
  if (!relUrl || relUrl.startsWith('http')) return null;
  const clean = relUrl.replace(/^\.?\//, '');
  const abs = path.join(publicDir, clean);
  return fs.existsSync(abs) ? abs : null;
}

function createFileFromDisk(absPath) {
  const buffer = fs.readFileSync(absPath);
  const filename = path.basename(absPath);
  const type = getMimeType(absPath);
  return new File([buffer], filename, { type });
}

function buildFormData(fields, fileField, filePath) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) {
    if (v === undefined || v === null) continue;
    if (typeof v === 'object') {
      fd.append(k, JSON.stringify(v));
    } else {
      fd.append(k, String(v));
    }
  }
  if (fileField && filePath) {
    fd.append(fileField, createFileFromDisk(filePath));
  }
  return fd;
}

async function upsertByKey(pb, collection, keyField, keyValue, payload, options = {}) {
  const { fileField, filePath } = options;
  let existing = null;
  try {
    const escaped = String(keyValue).replace(/"/g, '\\"');
    existing = await pb.collection(collection).getFirstListItem(`${keyField} = "${escaped}"`);
  } catch (err) {
    if (err?.status !== 404) throw err;
  }

  // Only upload logo file on create or if existing record has no file yet
  const shouldAttachFile = fileField && filePath && (!existing || !existing[fileField]);
  const body = shouldAttachFile ? buildFormData(payload, fileField, filePath) : payload;

  if (existing) {
    await pb.collection(collection).update(existing.id, body);
    return 'updated';
  }
  await pb.collection(collection).create(body);
  return 'created';
}

async function run() {
  console.log(`🌱 Seeding PocketBase at ${PB_URL} ...`);
  const pb = new PocketBase(PB_URL);
  pb.autoCancellation(false);

  await pb.collection('_superusers').authWithPassword(PB_ADMIN_EMAIL, PB_ADMIN_PASSWORD);
  console.log(`🔐 Authenticated as ${PB_ADMIN_EMAIL}`);

  // 1. Events (verify/backfill alongside 1765000003_import_rns_events.js)
  let evCreated = 0, evUpdated = 0;
  for (const e of eventsData) {
    const res = await upsertByKey(pb, 'events', 'slug', e.id, {
      slug: e.id,
      name: e.name,
      year: e.year || Number((e.isoDate || '2026').slice(0, 4)),
      event_date: `${e.isoDate} 12:00:00.000Z`,
      custom_date_label: e.date || '',
      location: e.location || 'Nova Scotia, Canada',
      region: e.region || 'Province-wide',
      distances: e.distances || [],
      category: e.category || 'NORMAL',
      event_source: e.source || 'Run Nova Scotia',
      series_type: e.type || '',
      organizer: e.organizer || '',
      description: e.description || '',
      course_surface: e.courseType || '',
      registration_price: e.price || '',
      registration_url: e.registrationUrl || '',
      website_url: e.websiteUrl || '',
      results_url: e.resultsUrl || '',
      google_maps_url: e.mapsUrl || '',
      highlight_badge: e.badge || '',
      elevation_profile: e.elevation || '',
      drive_time_from_halifax: e.driveTimeFromHalifax || '',
      cover_image_url: e.image || '',
      featured_on_homepage: false,
      status: 'published',
    });
    if (res === 'created') evCreated++;
    else evUpdated++;
  }
  console.log(`✅ events: ${evCreated} created, ${evUpdated} verified/updated`);

  // 2. Run Clubs + local logo upload into public/uploads/
  let clubCreated = 0, clubUpdated = 0;
  for (let i = 0; i < runClubsData.length; i++) {
    const c = runClubsData[i];
    const logoPath = resolvePublicFile(c.logo);
    const res = await upsertByKey(
      pb,
      'run_clubs',
      'name',
      c.name,
      {
        name: c.name,
        city: c.city,
        region: c.region,
        location: c.location || '',
        meeting_schedule: c.meets || '',
        club_description: c.focus || '',
        contact_label: c.contact || '',
        website: c.website || '',
        contact_link_type: c.linkType || 'website',
        tags: c.tags || [],
        display_order: i + 1,
        active: true,
      },
      { fileField: 'logo', filePath: logoPath }
    );
    if (res === 'created') clubCreated++;
    else clubUpdated++;
  }
  console.log(`✅ run_clubs: ${clubCreated} created, ${clubUpdated} updated`);

  // 3. Sponsors + local logo upload into public/uploads/
  let spCreated = 0, spUpdated = 0;
  for (let i = 0; i < sponsorsData.length; i++) {
    const s = sponsorsData[i];
    const logoPath = resolvePublicFile(s.logo);
    const res = await upsertByKey(
      pb,
      'sponsors',
      'name',
      s.name,
      {
        name: s.name,
        tier: s.tier || '',
        category: s.category || '',
        location: s.location || '',
        fallback_logo_url: s.remoteLogo || '',
        website: s.website && s.website.startsWith('http') ? s.website : '',
        description: s.description || '',
        display_order: i + 1,
        active: true,
      },
      { fileField: 'logo', filePath: logoPath }
    );
    if (res === 'created') spCreated++;
    else spUpdated++;
  }
  console.log(`✅ sponsors: ${spCreated} created, ${spUpdated} updated`);

  // 4. Board Members
  let bmCreated = 0, bmUpdated = 0;
  for (let i = 0; i < boardMembersData.length; i++) {
    const b = boardMembersData[i];
    const res = await upsertByKey(pb, 'board_members', 'name', b.name, {
      name: b.name,
      role: b.role,
      bio: b.bio || '',
      email: b.email || '',
      fallback_photo_url: b.image || '',
      display_order: i + 1,
      active: true,
    });
    if (res === 'created') bmCreated++;
    else bmUpdated++;
  }
  console.log(`✅ board_members: ${bmCreated} created, ${bmUpdated} updated`);

  // 5. Life Members
  let lmCreated = 0, lmUpdated = 0;
  for (let i = 0; i < lifeMembers.length; i++) {
    const name = lifeMembers[i];
    const res = await upsertByKey(pb, 'life_members', 'name', name, {
      name,
      display_order: i + 1,
    });
    if (res === 'created') lmCreated++;
    else lmUpdated++;
  }
  console.log(`✅ life_members: ${lmCreated} created, ${lmUpdated} updated`);

  // 6. Membership Plans
  const defaultRaceRosterUrl =
    'https://raceroster.com/events/2027/141052/2027-run-ns-annual-membership?utm_source=runnovascotia&utm_medium=referral&utm_campaign=membership_registration';
  let mpCreated = 0, mpUpdated = 0;
  for (let i = 0; i < membershipJson.membershipPlans.length; i++) {
    const p = membershipJson.membershipPlans[i];
    const res = await upsertByKey(pb, 'membership_plans', 'name', p.name, {
      name: p.name,
      display_price: p.price,
      price_cad: p.amount,
      currency: p.currency || 'CAD',
      period: p.period || '',
      badge: p.badge || '',
      highlight_as_popular: Boolean(p.isPopular),
      description: p.description || '',
      features: p.features || [],
      button_label: p.ctaText || 'Join Now',
      raceroster_url: defaultRaceRosterUrl,
      display_order: i + 1,
      active: true,
    });
    if (res === 'created') mpCreated++;
    else mpUpdated++;
  }
  console.log(`✅ membership_plans: ${mpCreated} created, ${mpUpdated} updated`);

  // 7. Membership Benefits
  let mbCreated = 0, mbUpdated = 0;
  for (let i = 0; i < membershipJson.membershipBenefitsList.length; i++) {
    const b = membershipJson.membershipBenefitsList[i];
    const res = await upsertByKey(pb, 'membership_benefits', 'title', b.title, {
      title: b.title,
      description: b.desc,
      icon_name: b.icon || 'Award',
      display_order: i + 1,
    });
    if (res === 'created') mbCreated++;
    else mbUpdated++;
  }
  console.log(`✅ membership_benefits: ${mbCreated} created, ${mbUpdated} updated`);

  // 8. Site Settings (singleton key = "default")
  const settingsRes = await upsertByKey(pb, 'site_settings', 'key', 'default', {
    key: 'default',
    active_season_label: '2026/2027 Season',
    registration_fees_notice: membershipJson.registrationFeesNotice || '',
    raceroster_membership_url: defaultRaceRosterUrl,
    registrar_name: 'Pam Dimock',
    registrar_email: 'admin@runnovascotia.ca',
    ticker_items: [
      'RUN NOVA SCOTIA',
      '2026 ROAD RACE SERIES',
      '40+ YEARS PROMOTING RUNNING',
      '5K • 10K • HALF • MARATHON',
      'YARMOUTH TO SYDNEY',
      'SANCTIONED AGE-CLASS SCORING',
      'ANNUAL MEMBER TECH SHIRT',
      'BOSTON QUALIFIERS',
      'YOUTH RUNNING SERIES',
      'NON-PROFIT & 100% VOLUNTEER',
    ],
    stats_items: [
      { value: '40+', label: 'Years of Road Running', subtext: 'Guiding runners since 1984', icon: 'Award' },
      { value: '20+', label: 'Sanctioned Series Races', subtext: 'From 1-mile sprints to full marathons', icon: 'Calendar' },
      { value: '3,500+', label: 'Annual Series Finishers', subtext: 'Across every Nova Scotia county', icon: 'Users' },
      { value: '100%', label: 'Volunteer-Driven', subtext: 'By runners, for runners', icon: 'HeartHandshake' },
    ],
  });
  console.log(`✅ site_settings: ${settingsRes}`);
  console.log('\n🎉 PocketBase seeding complete! Uploaded logos are stored in public/uploads/.');
}

run().catch((err) => {
  console.error('❌ Seed failed:', err?.response || err);
  process.exit(1);
});
