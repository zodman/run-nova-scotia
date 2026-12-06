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
import {
  governanceDocuments,
  raceDirectorData,
  volunteerData,
  currentSeasonStandings,
  previousStatisticsArchive,
  runningOrganizationsData,
} from '../src/data/resourcesData.js';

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
const membersJson = JSON.parse(
  fs.readFileSync(path.join(rootDir, 'src/data/membersData.json'), 'utf8')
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
  if (ext === '.pdf') return 'application/pdf';
  if (ext === '.docx') return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  if (ext === '.doc') return 'application/msword';
  if (ext === '.xlsx') return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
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

  // 2. Run Clubs (community_clubs) + local logo upload into public/uploads/
  let clubCreated = 0, clubUpdated = 0;
  for (let i = 0; i < runClubsData.length; i++) {
    const c = runClubsData[i];
    const logoPath = resolvePublicFile(c.logo);
    const res = await upsertByKey(
      pb,
      'community_clubs',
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
  console.log(`✅ community_clubs: ${clubCreated} created, ${clubUpdated} updated`);

  // 3. Sponsors (community_sponsors) + local logo upload into public/uploads/
  let spCreated = 0, spUpdated = 0;
  for (let i = 0; i < sponsorsData.length; i++) {
    const s = sponsorsData[i];
    const logoPath = resolvePublicFile(s.logo);
    const res = await upsertByKey(
      pb,
      'community_sponsors',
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
  console.log(`✅ community_sponsors: ${spCreated} created, ${spUpdated} updated`);

  // 4. Board Members (community_board — deactivate legacy placeholders not on the 2027 board)
  // Private routing emails live in `email` + `contact_emails` JSON fields (unblurred in /_/,
  // stripped from public API responses via onRecordEnrich; optional per board member).
  let privateEmailOverrides = {};
  if (process.env.PB_CONTACT_EMAILS_JSON) {
    try {
      privateEmailOverrides = JSON.parse(process.env.PB_CONTACT_EMAILS_JSON);
    } catch {
      console.warn('⚠️  Ignoring invalid PB_CONTACT_EMAILS_JSON; using fake placeholder emails.');
    }
  }
  const buildBoardContactEmails = (keys) => {
    const map = {};
    for (const key of keys || []) {
      map[key] = privateEmailOverrides[key] || 'foo@bar.com';
    }
    return map;
  };

  const officialBoardNames = new Set(boardMembersData.map((b) => b.name));
  const existingBoard = await pb.collection('community_board').getFullList();
  for (const old of existingBoard) {
    if (!officialBoardNames.has(old.name) && old.active) {
      await pb.collection('community_board').update(old.id, { active: false });
    }
  }
  let bmCreated = 0, bmUpdated = 0;
  for (let i = 0; i < boardMembersData.length; i++) {
    const b = boardMembersData[i];
    const keys = Array.isArray(b.contactKeys) ? b.contactKeys : [];
    const contactEmailsMap = buildBoardContactEmails(keys);
    const primaryEmail = keys.length ? contactEmailsMap[keys[0]] : '';
    const res = await upsertByKey(pb, 'community_board', 'name', b.name, {
      name: b.name,
      role: b.role,
      bio: b.bio || '',
      email: primaryEmail,
      contact_emails: keys.length ? contactEmailsMap : {},
      fallback_photo_url: b.image || '',
      display_order: i + 1,
      active: true,
    });
    if (res === 'created') bmCreated++;
    else bmUpdated++;
  }
  console.log(`✅ community_board: ${bmCreated} created, ${bmUpdated} updated`);

  // 5. Community Directory (merged Life Members + Running Organizations)
  const officialLifeNames = new Set(lifeMembers);
  const existingDir = await pb.collection('community_directory').getFullList();
  for (const old of existingDir) {
    if (old.entry_type === 'life_member' && !officialLifeNames.has(old.name)) {
      await pb.collection('community_directory').delete(old.id);
    }
  }
  let dirCreated = 0, dirUpdated = 0;
  for (let i = 0; i < lifeMembers.length; i++) {
    const name = lifeMembers[i];
    const existing = existingDir.find((r) => r.entry_type === 'life_member' && r.name === name);
    const payload = {
      entry_type: 'life_member',
      name,
      active: true,
      display_order: i + 1,
    };
    if (existing) {
      await pb.collection('community_directory').update(existing.id, payload);
      dirUpdated++;
    } else {
      await pb.collection('community_directory').create(payload);
      dirCreated++;
    }
  }
  let orgOrder = 1;
  for (const group of runningOrganizationsData) {
    for (const org of group.organizations) {
      const existing = existingDir.find((r) => r.entry_type === 'running_organization' && r.name === org.name);
      const payload = {
        entry_type: 'running_organization',
        name: org.name,
        region_group: group.region,
        website: org.url,
        description: org.desc || '',
        active: true,
        display_order: orgOrder++,
      };
      if (existing) {
        await pb.collection('community_directory').update(existing.id, payload);
        dirUpdated++;
      } else {
        await pb.collection('community_directory').create(payload);
        dirCreated++;
      }
    }
  }
  console.log(`✅ community_directory: ${dirCreated} created, ${dirUpdated} updated (20 life members + 14 organizations)`);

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

  // 7. Site Settings (singleton key = "default" — includes membership_benefits & main contact_emails)
  const now = new Date();
  const currentYr = now.getFullYear();
  const activeYr = now.getMonth() >= 10 ? currentYr + 1 : currentYr;
  const settingsRes = await upsertByKey(pb, 'site_settings', 'key', 'default', {
    key: 'default',
    active_season_label: `${currentYr}/${currentYr + 1} Season`,
    registration_fees_notice: membershipJson.registrationFeesNotice || '',
    raceroster_membership_url: defaultRaceRosterUrl,
    registrar_name: 'Tara Thornton',
    registrar_email: privateEmailOverrides.registrar || 'foo@bar.com',
    contact_emails: {
      general: privateEmailOverrides.general || 'foo@bar.com',
      volunteer_management: privateEmailOverrides.volunteer_management || 'foo@bar.com',
      registrar: privateEmailOverrides.registrar || 'foo@bar.com',
      road_race_series: privateEmailOverrides.road_race_series || 'foo@bar.com',
      youth_series: privateEmailOverrides.youth_series || 'foo@bar.com',
      course_measurement: privateEmailOverrides.course_measurement || 'foo@bar.com',
      media_cbc: privateEmailOverrides.media_cbc || 'foo@bar.com',
      media_press: privateEmailOverrides.media_press || 'foo@bar.com',
    },
    membership_benefits: (membershipJson.membershipBenefitsList || []).map((b) => ({
      title: b.title,
      desc: b.desc,
      icon: b.icon || 'Award',
    })),
    ticker_items: [
      'RUN NOVA SCOTIA',
      `${activeYr} ROAD RACE SERIES`,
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
      { value: '40+', label: 'Years of Road Running', subtext: 'Guiding runners since 1983', icon: 'Award' },
      { value: '20+', label: 'Sanctioned Series Races', subtext: 'From 1-mile sprints to full marathons', icon: 'Calendar' },
      { value: '3,500+', label: 'Annual Series Finishers', subtext: 'Across every Nova Scotia county', icon: 'Users' },
      { value: '100%', label: 'Volunteer-Driven', subtext: 'By runners, for runners', icon: 'HeartHandshake' },
    ],
  });
  console.log(`✅ site_settings: ${settingsRes}`);

  // 9. Members Roster (723 official members — fast idempotent map sync)
  const existingMembers = await pb.collection('members').getFullList({ fields: 'id,member_number,full_name' });
  const membersByNum = new Map(existingMembers.map((m) => [String(m.member_number), m]));
  let memCreated = 0, memUpdated = 0, memSkipped = 0;
  for (const m of membersJson) {
    const num = String(m.id);
    const prev = membersByNum.get(num);
    if (!prev) {
      await pb.collection('members').create({
        full_name: m.name,
        member_number: num,
        season_year: 2026,
        active: true,
      });
      memCreated++;
    } else if (prev.full_name !== m.name) {
      await pb.collection('members').update(prev.id, { full_name: m.name, active: true });
      memUpdated++;
    } else {
      memSkipped++;
    }
  }
  console.log(`✅ members: ${memCreated} created, ${memUpdated} updated, ${memSkipped} unchanged`);

  // 9. Official Documents (resources_documents — uploaded to public/uploads/)
  const allDocs = [
    ...governanceDocuments.map((d, i) => ({
      title: d.title,
      subtitle: d.subtitle || '',
      description: '',
      category: 'governance',
      file_format: d.format || 'PDF',
      fallback_url: d.url,
      display_order: i + 1,
    })),
    ...raceDirectorData.documents.map((d, i) => ({
      title: d.title,
      subtitle: '',
      description: d.description || '',
      category: d.title.includes('Agreement') ? 'series_agreement' : 'race_director',
      file_format: d.format || 'PDF',
      fallback_url: d.url,
      display_order: i + 1,
    })),
  ];
  let docCreated = 0, docUpdated = 0;
  for (const doc of allDocs) {
    const diskPath = resolvePublicFile(doc.fallback_url);
    const res = await upsertByKey(
      pb,
      'resources_documents',
      'title',
      doc.title,
      {
        title: doc.title,
        subtitle: doc.subtitle,
        description: doc.description,
        category: doc.category,
        file_format: doc.file_format,
        fallback_url: doc.fallback_url,
        active: true,
        display_order: doc.display_order,
      },
      { fileField: 'file', filePath: diskPath }
    );
    if (res === 'created') docCreated++;
    else docUpdated++;
  }
  console.log(`✅ resources_documents: ${docCreated} created, ${docUpdated} updated`);

  // 10. Volunteer Opportunities (resources_volunteers — 5 upcoming timed events linked to events & Volunteer Coordinator)
  const officialVolTitles = new Set(volunteerData.opportunities.map((v) => v.title));
  const existingVols = await pb.collection('resources_volunteers').getFullList({ fields: 'id,title,active' });
  for (const old of existingVols) {
    if (!officialVolTitles.has(old.title) && old.active) {
      await pb.collection('resources_volunteers').update(old.id, { active: false });
    }
  }
  const pbEvents = await pb.collection('events').getFullList({ fields: 'id,slug' });
  const eventIdBySlug = new Map(pbEvents.map((e) => [e.slug, e.id]));

  const pbBoard = await pb.collection('community_board').getFullList({ fields: 'id,name,role' });
  const volCoordinatorRec = pbBoard.find((b) => b.name === volunteerData.coordinatorName)
    || pbBoard.find((b) => String(b.role || '').toLowerCase().includes('volunteer'));
  const coordinatorBoardId = volCoordinatorRec ? volCoordinatorRec.id : '';

  let volCreated = 0, volUpdated = 0;
  for (let i = 0; i < volunteerData.opportunities.length; i++) {
    const v = volunteerData.opportunities[i];
    const relatedEventId = v.relatedSlug ? eventIdBySlug.get(v.relatedSlug) || '' : '';
    const res = await upsertByKey(pb, 'resources_volunteers', 'title', v.title, {
      title: v.title,
      event_date: v.isoDate ? `${v.isoDate} 12:00:00.000Z` : '',
      dates_label: v.dates || '',
      shift_time: v.shiftTime || '',
      location: v.location || 'Nova Scotia',
      spots_needed: v.spotsNeeded || 0,
      roles_summary: v.rolesSummary || '',
      status: v.status || 'open',
      related_event: relatedEventId,
      coordinator: coordinatorBoardId,
      contact_key: volunteerData.contactKey || 'volunteer_management',
      description: v.description || '',
      signup_url: v.signupUrl || '',
      active: true,
      display_order: i + 1,
    });
    if (res === 'created') volCreated++;
    else volUpdated++;
  }
  console.log(`✅ resources_volunteers: ${volCreated} created, ${volUpdated} updated`);

  // 12. Statistics Archive (2026 live standings + 2001–2025 archive)
  const statRows = [];
  let statOrder = 1;
  for (const s of currentSeasonStandings.roadRace) {
    statRows.push({
      season_label: currentSeasonStandings.season,
      series: 'Road Race Series',
      division: s.label.includes('Female') ? 'Female' : 'Male',
      external_url: s.url,
      is_current_season: true,
      display_order: statOrder++,
    });
  }
  for (const s of currentSeasonStandings.performance) {
    const isYouth = s.label.includes('Youth');
    const isFemale = s.label.includes('Female');
    statRows.push({
      season_label: currentSeasonStandings.season,
      series: isYouth ? 'Youth Performance' : 'Performance Series',
      division: isYouth ? (isFemale ? 'Female Youth' : 'Male Youth') : isFemale ? 'Female' : 'Male',
      external_url: s.url,
      is_current_season: true,
      display_order: statOrder++,
    });
  }
  for (const row of previousStatisticsArchive.roadRaceSeries) {
    if (row.male) statRows.push({ season_label: row.year, series: 'Road Race Series', division: 'Male', external_url: row.male, is_current_season: false, display_order: statOrder++ });
    if (row.female) statRows.push({ season_label: row.year, series: 'Road Race Series', division: 'Female', external_url: row.female, is_current_season: false, display_order: statOrder++ });
  }
  for (const row of previousStatisticsArchive.performanceSeries) {
    if (row.male) statRows.push({ season_label: row.year, series: 'Performance Series', division: 'Male', external_url: row.male, is_current_season: false, display_order: statOrder++ });
    if (row.female) statRows.push({ season_label: row.year, series: 'Performance Series', division: 'Female', external_url: row.female, is_current_season: false, display_order: statOrder++ });
    if (row.maleYouth) statRows.push({ season_label: row.year, series: 'Youth Performance', division: 'Male Youth', external_url: row.maleYouth, is_current_season: false, display_order: statOrder++ });
    if (row.femaleYouth) statRows.push({ season_label: row.year, series: 'Youth Performance', division: 'Female Youth', external_url: row.femaleYouth, is_current_season: false, display_order: statOrder++ });
  }
  for (const row of previousStatisticsArchive.participationSeries) {
    statRows.push({ season_label: row.year, series: 'Participation Series', division: 'Combined', external_url: row.url, is_current_season: false, display_order: statOrder++ });
  }
  for (const row of previousStatisticsArchive.otherStatistics) {
    if (row.male) statRows.push({ season_label: row.label, series: 'Other', division: 'Male', external_url: row.male, is_current_season: false, display_order: statOrder++ });
    if (row.female) statRows.push({ season_label: row.label, series: 'Other', division: 'Female', external_url: row.female, is_current_season: false, display_order: statOrder++ });
  }
  const existingStats = await pb.collection('events_standings').getFullList({ fields: 'id,season_label,series,division,is_current_season' });
  const statsByKey = new Map(existingStats.map((r) => [`${r.season_label}|${r.series}|${r.division}|${r.is_current_season}`, r]));
  let stCreated = 0, stSkipped = 0;
  for (const row of statRows) {
    const k = `${row.season_label}|${row.series}|${row.division}|${row.is_current_season}`;
    if (!statsByKey.has(k)) {
      await pb.collection('events_standings').create(row);
      stCreated++;
    } else {
      stSkipped++;
    }
  }
  console.log(`✅ events_standings: ${stCreated} created, ${stSkipped} unchanged`);

  console.log('\n🎉 PocketBase seeding complete! Uploaded logos & documents are stored in public/uploads/.');
}

run().catch((err) => {
  console.error('❌ Seed failed:', err?.response || err);
  process.exit(1);
});
