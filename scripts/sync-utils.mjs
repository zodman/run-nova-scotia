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
  if (/halifax|dartmouth|bedford|sackville|cole harbour|timberlea|eastern passage|fall river|hrm/.test(loc)) {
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

export function matchExistingEvent(existingEvents, candidate) {
  const candName = cleanEventText(candidate?.name);
  const candUrlClean = normalizeUrlWithQuery(candidate?.url);
  const candUrlNoQuery = normalizeUrl(candidate?.url);

  for (const existing of existingEvents) {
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

    const stopWords = new Set(['road', 'race', 'series', 'annual', 'nova', 'scotia', 'run', 'walk']);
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

  return {
    slug,
    name: String(name || 'Untitled Partner Race').trim(),
    year,
    iso_date: parsedIso,
    display_date: '',
    location: location || 'Nova Scotia, Canada',
    region: inferNovaScotiaRegion(location),
    distances: Array.isArray(distances) ? distances : [],
    category: 'NORMAL',
    source: source || 'Manual',
    type: `${source || 'Partner'} Event`,
    organizer: organizer || source || '',
    description: description || '',
    course_type: '',
    price: '',
    registration_url: url || '',
    website_url: url || '',
    results_url: '',
    maps_url: location
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location)}`
      : '',
    badge: source || 'Partner Event',
    elevation: '',
    drive_time_from_halifax: '',
    image_url: imageUrl || '',
    external_uid: `${sourceSlug}:${slug}`,
    is_featured: false,
    status: 'draft',
  };
}
