/**
 * sync-utils.mjs
 *
 * Pure, testable helpers for Run Nova Scotia's external partner event sync.
 * Legacy runnovascotia.ca WordPress feeds are retired and excluded; only the
 * 3 external partner sources (Atlantic Chip, Route 541, Race Roster) are synced.
 */

export const EXTERNAL_SYNC_SOURCES = [
  {
    id: 'atlantic-chip',
    label: 'Atlantic Chip',
    format: 'json',
    url: 'https://timer.raceroster.com/widgets/api/g7QHLyu5Ejpahe7MWgnqXcz?offset=0',
  },
  {
    id: 'route-541',
    label: 'Route 541',
    format: 'html',
    url: 'https://www.route541.com/Events/UpcomingEvents',
  },
  {
    id: 'race-roster',
    label: 'Race Roster',
    format: 'json',
    url: 'https://search.raceroster.com/search?q=nova%20scotia&t=upcoming',
  },
];

export function cleanEventText(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/&#8217;|&#039;|['’]/g, '')
    .replace(/&amp;/g, 'and')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function slugifyEvent(name, year) {
  const base = String(name || 'event')
    .toLowerCase()
    .replace(/&amp;|&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!year) return base;
  return base.endsWith(`-${year}`) ? base : `${base}-${year}`;
}

export function normalizeUrl(url) {
  if (!url) return '';
  return String(url).split('?')[0].replace(/\/$/, '').toLowerCase();
}

export function normalizeUrlWithQuery(url) {
  if (!url) return '';
  try {
    const u = new URL(url);
    for (const key of [...u.searchParams.keys()]) {
      if (key.startsWith('utm_')) u.searchParams.delete(key);
    }
    const qs = u.searchParams.toString();
    return `${u.origin}${u.pathname.replace(/\/$/, '')}${qs ? `?${qs}` : ''}`.toLowerCase();
  } catch {
    return String(url).replace(/\/$/, '').toLowerCase();
  }
}

export function inferNovaScotiaRegion(location) {
  const loc = String(location || '').toLowerCase();
  if (/halifax|dartmouth|burnside|bedford|sackville|cole harbour|timberlea|eastern passage|fall river|st\.?\s*margarets|hrm/.test(loc)) {
    return 'Halifax Metro';
  }
  if (/sydney|cape breton|glace bay|baddeck|ingonish|port hawkesbury|isle madame|inverness/.test(loc)) {
    return 'Cape Breton';
  }
  if (/wolfville|kentville|port williams|windsor|annapolis|berwick|middleton|digby|hantsport|sheffield mills|valley/.test(loc)) {
    return 'Annapolis Valley';
  }
  if (/lunenburg|mahone bay|bridgewater|chester|liverpool|shelburne|yarmouth|barrington|south shore|peggys cove/.test(loc)) {
    return 'South Shore';
  }
  if (/truro|new glasgow|pictou|antigonish|amherst|stellarton|tatamagouche|cumberland/.test(loc)) {
    return 'Northern NS';
  }
  return 'Province-wide';
}

export function parseIsoDate(rawDate) {
  if (!rawDate) return '';
  const str = String(rawDate).trim();
  const isoMatch = str.match(/(\d{4}-\d{2}-\d{2})/);
  if (isoMatch) return isoMatch[1];

  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    const y = parsed.getUTCFullYear();
    const m = String(parsed.getUTCMonth() + 1).padStart(2, '0');
    const d = String(parsed.getUTCDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }
  return '';
}

function datesFarApart(isoA, isoB) {
  if (!isoA || !isoB) return false;
  const a = new Date(`${isoA.slice(0, 10)}T00:00:00Z`).getTime();
  const b = new Date(`${isoB.slice(0, 10)}T00:00:00Z`).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) return false;
  const diffDays = Math.abs(a - b) / (1000 * 60 * 60 * 24);
  return diffDays > 3;
}

export function matchExistingEvent(existingEvents, candidate) {
  const candName = cleanEventText(candidate?.name);
  const candUrlClean = normalizeUrlWithQuery(candidate?.url);
  const candUrlNoQuery = normalizeUrl(candidate?.url);
  const candIso = parseIsoDate(candidate?.isoDate || candidate?.event_date || candidate?.date);

  for (const existing of existingEvents) {
    const existingIso = parseIsoDate(existing.event_date || existing.iso_date || existing.isoDate);
    if (datesFarApart(existingIso, candIso)) continue;

    const regUrl = existing.registration_url || existing.registrationUrl || '';
    const webUrl = existing.website_url || existing.websiteUrl || '';

    if (candUrlClean) {
      if (regUrl && normalizeUrlWithQuery(regUrl) === candUrlClean) return existing;
      if (webUrl && normalizeUrlWithQuery(webUrl) === candUrlClean) return existing;
    }
    if (candUrlNoQuery && !candUrlClean.includes('event_id=')) {
      if (webUrl && normalizeUrl(webUrl) === candUrlNoQuery) return existing;
    }

    const exName = cleanEventText(existing.name);
    if (candName && exName && (exName.includes(candName) || candName.includes(exName))) {
      return existing;
    }

    const stopWords = new Set(['road', 'race', 'series', 'annual', 'nova', 'scotia', 'run', 'walk', 'atlantic']);
    const w1 = candName.split(' ').filter((w) => w.length > 3 && !stopWords.has(w));
    const w2 = exName.split(' ').filter((w) => w.length > 3 && !stopWords.has(w));
    const overlap = w1.filter((w) => w2.includes(w));
    if (w1.length > 0 && overlap.length >= Math.min(w1.length, 2)) {
      return existing;
    }
  }
  return null;
}

export function parseRoute541Html(html) {
  const results = [];
  const trRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  let match;
  while ((match = trRegex.exec(String(html || ''))) !== null) {
    const rowContent = match[1];
    if (!rowContent.includes('/Events/Summary?EVENT_ID=')) continue;
    const linkMatch = rowContent.match(/href="([^"]*\/Events\/Summary\?EVENT_ID=[^"]*)"/i);
    const cellRegex = /<td[^>]*>([\s\S]*?)<\/td>/gi;
    const cells = [];
    let cMatch;
    while ((cMatch = cellRegex.exec(rowContent)) !== null) {
      cells.push(cMatch[1].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
    }
    if (cells.length >= 5) {
      results.push({
        name: cells[1],
        host: cells[2],
        location: cells[3],
        date: cells[4],
        url: linkMatch ? `https://www.route541.com${linkMatch[1]}` : '',
      });
    }
  }
  return results;
}

const OUT_OF_PROVINCE_PATTERN =
  /\b(new brunswick|nb|prince edward island|pei|pe|newfoundland|nl|maine|usa|fredericton|moncton|saint john|dieppe|shediac|memramcook|miramichi|bathurst|edmundston|campbellton|sackville,\s*nb|welshpool|lubec|charlottetown|summerside|cavendish|montague|stratford,\s*pe|cornwall,\s*pe)\b/i;

const NON_RACE_PATTERN = /\b(memberships?|annual membership|club dues|season pass only)\b/i;

/**
 * Returns true if a scraped partner listing is a non-race membership form or
 * clearly located outside Nova Scotia (NB, PEI, NL, US).
 */
export function shouldSkipPartnerEvent(item) {
  const name = String(item?.name || '').trim();
  const location = String(item?.location || '').trim();
  if (!name) return true;
  if (NON_RACE_PATTERN.test(name)) return true;
  if (OUT_OF_PROVINCE_PATTERN.test(location) || OUT_OF_PROVINCE_PATTERN.test(name)) {
    return true;
  }
  return false;
}

export function inferDriveTimeFromHalifax(location, region) {
  const loc = String(location || '').toLowerCase();
  if (/halifax/.test(loc)) return '~5-15 min';
  if (/dartmouth|burnside|bedford|sackville|cole harbour|eastern passage/.test(loc)) return '~15-20 min';
  if (/timberlea|fall river|st\.?\s*margarets/.test(loc)) return '~25-35 min';
  if (/truro|windsor|hantsport|wolfville|kentville|port williams|bridgewater|lunenburg|mahone bay|chester/.test(loc)) return '~1 hr - 1 hr 15 min';
  if (/new glasgow|pictou|antigonish|amherst|annapolis|liverpool/.test(loc)) return '~1 hr 40 min - 2 hr 15 min';
  if (/yarmouth|shelburne|barrington|digby/.test(loc)) return '~3 hr';
  if (/sydney|cape breton|mabou|baddeck|ingonish|glace bay/.test(loc)) return '~3 hr 30 min - 4 hr 30 min';
  if (region === 'Halifax Metro') return '~15-20 min';
  if (region === 'Annapolis Valley' || region === 'South Shore') return '~1 hr 15 min';
  if (region === 'Northern NS') return '~1 hr 30 min';
  if (region === 'Cape Breton') return '~4 hr';
  return 'Nova Scotia';
}

export function inferDistancesFromName(name) {
  const n = String(name || '');
  const found = [];
  if (/\bhyrox\b/i.test(n)) return ['8 × 1K Run + 8 Fitness Stations'];
  if (/\bhalf\s*marathon\b|\b21\.1\s*k\b/i.test(n)) found.push('Half Marathon');
  if (/\bmarathon\b/i.test(n) && !/\bhalf\s*marathon\b/i.test(n)) found.push('Marathon');
  if (/\b10\s*k(m)?\b/i.test(n)) found.push('10K');
  if (/\b5\s*k(m)?\b/i.test(n)) found.push('5K');
  if (/\b100\b/i.test(n) && /\bcapes|ultra|mile/i.test(n)) found.push('Ultra');
  return found.length > 0 ? found : ['See event page'];
}

export function defaultResultsUrlForSource(source) {
  if (source === 'Atlantic Chip') return 'https://atlanticchip.ca/events/';
  if (source === 'Route 541') return 'https://www.route541.com/Results';
  return 'https://runnovascotia.ca/results/';
}

export function buildDraftEventPayload({
  source,
  name,
  isoDate,
  location = 'Nova Scotia, Canada',
  url = '',
  organizer = '',
  distances = [],
  description = '',
  imageUrl = '',
}) {
  const parsedIso = parseIsoDate(isoDate) || `${new Date().getFullYear()}-01-01`;
  const year = Number(parsedIso.slice(0, 4)) || new Date().getFullYear();
  const slug = slugifyEvent(name, year);
  const sourceSlug = slugifyEvent(source || 'partner');
  const cleanName = String(name || 'Untitled Partner Race').trim();
  const normalizedLocation =
    location && !/,\s*ns\b|nova scotia/i.test(location) ? `${location}, NS` : (location || 'Nova Scotia, Canada');
  const region = inferNovaScotiaRegion(normalizedLocation);
  const resolvedDistances =
    Array.isArray(distances) && distances.length > 0 ? distances : inferDistancesFromName(cleanName);

  return {
    slug,
    name: cleanName,
    year,
    event_date: `${parsedIso} 12:00:00.000Z`,
    custom_date_label: '',
    location: normalizedLocation,
    region,
    distances: resolvedDistances,
    category: /\bhyrox\b|\bbrew\b|\bfun run\b/i.test(cleanName) ? 'EXTRA' : 'NORMAL',
    event_source: source || 'Manual',
    series_type: `${source || 'Partner'} Event`,
    organizer: organizer || source || 'Nova Scotia Running Community',
    description:
      description ||
      `${cleanName} in ${normalizedLocation}. Listed via ${source || 'partner calendar'} — check the official registration link for full schedule and course details.`,
    course_surface: /\bhyrox\b/i.test(cleanName) ? 'Indoor Gym & Paved Run Loop' : 'Paved Road / Trail',
    registration_price: `See ${source || 'event page'} for registration fees`,
    registration_url: url || '',
    website_url: url || '',
    results_url: defaultResultsUrlForSource(source),
    google_maps_url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(normalizedLocation)}`,
    highlight_badge: source || 'Partner Event',
    elevation_profile: 'See course details',
    drive_time_from_halifax: inferDriveTimeFromHalifax(normalizedLocation, region),
    cover_image_url:
      imageUrl ||
      'https://images.unsplash.com/photo-1513593771513-7b58b6c4af38?auto=format&fit=crop&w=800&q=80',
    sync_source_id: `${sourceSlug}:${slug}`,
    featured_on_homepage: false,
    status: 'draft',
  };
}
