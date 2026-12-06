import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  createIcsContent,
  createAllEventsIcsContent,
  getCalendarSubscriptionUrls,
} from '../src/utils/calendarUtils';

describe('calendarUtils (TDD for live PocketBase /api/events.ics & RFC-5545)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('points subscription URLs to live PocketBase /api/events.ics when PocketBase is live', () => {
    vi.stubEnv('VITE_POCKETBASE_URL', 'http://127.0.0.1:8090');
    const urls = getCalendarSubscriptionUrls({ usePocketBaseFeed: true });
    expect(urls.icsUrl).toBe('http://127.0.0.1:8090/api/events.ics');
    expect(urls.webcalUrl).toBe('webcal://127.0.0.1:8090/api/events.ics');
    expect(urls.googleSubscribeUrl).toContain(encodeURIComponent('webcal://127.0.0.1:8090/api/events.ics'));
    expect(urls.outlookSubscribeUrl).toContain(encodeURIComponent('http://127.0.0.1:8090/api/events.ics'));
  });

  it('uses same-origin /api/events.ics on cPanel when VITE_POCKETBASE_URL is empty and PocketBase is live', () => {
    vi.stubEnv('VITE_POCKETBASE_URL', '');
    const urls = getCalendarSubscriptionUrls({ usePocketBaseFeed: true });
    expect(urls.icsUrl).toBe(`${window.location.origin}/api/events.ics`);
  });

  it('falls back to static events.ics when PocketBase live feed is disabled', () => {
    const urls = getCalendarSubscriptionUrls({ usePocketBaseFeed: false });
    expect(urls.icsUrl.endsWith('/events.ics')).toBe(true);
    expect(urls.icsUrl.includes('/api/events.ics')).toBe(false);
  });

  it('generates valid RFC-5545 VCALENDAR with escaped commas for single and multi-event exports', () => {
    const sample = {
      id: 'beehive-fives-2026',
      name: 'Bee Hive Fives, Port Williams',
      isoDate: '2026-04-18',
      location: 'Port Williams, NS',
      description: 'Fast spring loop, flat roads',
      registrationUrl: 'https://example.com/register',
    };

    const single = createIcsContent(sample);
    expect(single).toContain('BEGIN:VCALENDAR');
    expect(single).toContain('UID:beehive-fives-2026-20260418@runnovascotia.ca');
    expect(single).toContain('LOCATION:Port Williams\\, NS');
    expect(single).toContain('END:VCALENDAR');

    const multi = createAllEventsIcsContent([sample]);
    expect(multi).toContain('REFRESH-INTERVAL;VALUE=DURATION:P1D');
    expect(multi).toContain('X-WR-TIMEZONE:America/Halifax');
    expect(multi).toContain('SUMMARY:🏃 Bee Hive Fives\\, Port Williams');
  });
});
