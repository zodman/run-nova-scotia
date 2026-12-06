#!/usr/bin/env node

/**
 * sync-events.mjs
 *
 * External Partner Event Synchronization & Audit tool for Run Nova Scotia.
 * Legacy runnovascotia.ca WordPress feeds are retired and excluded; official
 * Run NS events are managed manually in PocketBase Admin (/_/).
 *
 * Syncs only the 3 external partner sources:
 *   1. Atlantic Chip Direct Timer API: https://timer.raceroster.com/widgets/api/g7QHLyu5Ejpahe7MWgnqXcz?offset=0
 *   2. Route 541 Upcoming Events:      https://www.route541.com/Events/UpcomingEvents
 *   3. Race Roster NS Search API:      https://search.raceroster.com/search?q=nova%20scotia&t=upcoming
 *
 * Usage:
 *   node scripts/sync-events.mjs            # Audit against local eventsData.js (or PocketBase if configured)
 *   node scripts/sync-events.mjs --push-pb  # Upsert newly discovered partner races into PocketBase as "draft" + log to sync_logs
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import PocketBase from 'pocketbase';
import { eventsData } from '../src/data/eventsData.js';
import {
  EXTERNAL_SYNC_SOURCES,
  matchExistingEvent,
  parseRoute541Html,
  parseIsoDate,
  buildDraftEventPayload,
  shouldSkipPartnerEvent,
} from './sync-utils.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  for (const line of fs.readFileSync(filePath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
    if (!process.env[key]) process.env[key] = val;
  }
}

loadEnvFile(path.join(rootDir, '.env.local'));
loadEnvFile(path.join(rootDir, '.env'));

const PUSH_PB = process.argv.includes('--push-pb');

async function fetchJson(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  return await res.json();
}

async function fetchHtml(url) {
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} fetching ${url}`);
  return await res.text();
}

async function fetchExternalSources() {
  const results = [];

  // 1. Atlantic Chip
  const acSrc = EXTERNAL_SYNC_SOURCES[0];
  console.log(`[1/3] Fetching ${acSrc.label} (${acSrc.url})...`);
  try {
    const data = await fetchJson(acSrc.url);
    const items = (data.rows || []).map((r) => {
      const info = r[0] || {};
      return {
        source: 'Atlantic Chip',
        name: info.name || '',
        url: info.url || '',
        isoDate: parseIsoDate(r[1]),
        location: r[2] || 'Nova Scotia, Canada',
        imageUrl: info.logo || '',
      };
    });
    console.log(`  Found ${items.length} events.`);
    results.push({ source: 'Atlantic Chip', items, status: 'ok' });
  } catch (err) {
    console.error(`  Failed: ${err.message}`);
    results.push({ source: 'Atlantic Chip', items: [], status: 'error', error: err.message });
  }

  // 2. Route 541
  const r541Src = EXTERNAL_SYNC_SOURCES[1];
  console.log(`[2/3] Fetching ${r541Src.label} (${r541Src.url})...`);
  try {
    const html = await fetchHtml(r541Src.url);
    const parsed = parseRoute541Html(html).map((row) => ({
      source: 'Route 541',
      name: row.name,
      organizer: row.host,
      location: row.location,
      isoDate: parseIsoDate(row.date),
      url: row.url,
    }));
    console.log(`  Found ${parsed.length} events.`);
    results.push({ source: 'Route 541', items: parsed, status: 'ok' });
  } catch (err) {
    console.error(`  Failed: ${err.message}`);
    results.push({ source: 'Route 541', items: [], status: 'error', error: err.message });
  }

  // 3. Race Roster Nova Scotia Search
  const rrSrc = EXTERNAL_SYNC_SOURCES[2];
  console.log(`[3/3] Fetching ${rrSrc.label} (${rrSrc.url})...`);
  try {
    const rawItems = [];
    let nextUrl = rrSrc.url;
    while (nextUrl) {
      const json = await fetchJson(nextUrl);
      rawItems.push(...(json.data || []));
      nextUrl = json.meta?.nextPage || null;
    }
    const items = rawItems.map((it) => ({
      source: 'Race Roster',
      name: it.name || it.title || '',
      isoDate: parseIsoDate(it.startDate || it.date),
      location: [it.city, it.province || 'NS'].filter(Boolean).join(', '),
      url: it.url || (it.id ? `https://raceroster.com/events/${it.id}` : ''),
      imageUrl: it.imageUrl || it.logoUrl || '',
    }));
    console.log(`  Found ${items.length} events.`);
    results.push({ source: 'Race Roster', items, status: 'ok' });
  } catch (err) {
    console.error(`  Failed: ${err.message}`);
    results.push({ source: 'Race Roster', items: [], status: 'error', error: err.message });
  }

  return results;
}

async function run() {
  console.log('🏁 Run Nova Scotia — External Partner Event Sync (3 Sources)\n');

  let pb = null;
  let existingEvents = eventsData;

  if (PUSH_PB) {
    const pbUrl = process.env.PB_URL || process.env.VITE_POCKETBASE_URL || 'http://127.0.0.1:8090';
    const email = process.env.PB_ADMIN_EMAIL || 'admin@runnovascotia.ca';
    const password = process.env.PB_ADMIN_PASSWORD;
    if (!password) {
      console.error('❌ --push-pb requires PB_ADMIN_PASSWORD in env or .env.local');
      process.exit(1);
    }
    pb = new PocketBase(pbUrl);
    pb.autoCancellation(false);
    await pb.collection('_superusers').authWithPassword(email, password);
    existingEvents = await pb.collection('events').getFullList({ sort: 'event_date' });
    console.log(`📊 Loaded ${existingEvents.length} existing events from PocketBase (${pbUrl})\n`);
  } else {
    console.log(`📊 Auditing against ${existingEvents.length} local events in src/data/eventsData.js\n`);
  }

  const sourceResults = await fetchExternalSources();
  console.log('\n================ SYNC SUMMARY ================');

  for (const res of sourceResults) {
    let createdCount = 0;
    const newlyFound = [];

    for (const item of res.items) {
      if (shouldSkipPartnerEvent(item)) continue;
      if (matchExistingEvent(existingEvents, item)) continue;

      const draftPayload = buildDraftEventPayload(item);
      newlyFound.push(draftPayload);

      if (pb) {
        try {
          const created = await pb.collection('events').create(draftPayload);
          existingEvents.push(created);
          createdCount++;
          console.log(`  ➕ [DRAFT] ${draftPayload.name} (${draftPayload.event_date.slice(0, 10)}) [${res.source}]`);
        } catch (err) {
          console.error(`  ⚠️ Could not insert "${draftPayload.name}": ${err.message}`);
        }
      } else {
        console.log(`  ❌ Missing (${res.source}): "${item.name}" (${item.isoDate || 'TBD'}) ${item.url}`);
      }
    }

    if (pb) {
      await pb.collection('sys_sync_logs').create({
        ran_at: new Date().toISOString(),
        source: res.source,
        fetched_count: res.items.length,
        created_count: createdCount,
        updated_count: 0,
        status: res.status,
        details: {
          error: res.error || null,
          created_slugs: newlyFound.slice(0, 25).map((e) => e.slug),
        },
      });
    }

    console.log(
      `• ${res.source}: ${res.items.length} fetched, ${newlyFound.length} new${PUSH_PB ? ` (${createdCount} created as draft)` : ''}`
    );
  }
}

run().catch((err) => {
  console.error('❌ Sync error:', err);
  process.exit(1);
});
