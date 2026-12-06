import { describe, it, expect } from 'vitest';
import {
  cleanEventText,
  slugifyEvent,
  matchExistingEvent,
  parseRoute541Html,
  buildDraftEventPayload,
  shouldSkipPartnerEvent,
  EXTERNAL_SYNC_SOURCES,
} from '../scripts/sync-utils.mjs';

describe('sync-utils (TDD for external partner-only sync & deduplication)', () => {
  it('excludes retired runnovascotia.ca WordPress feeds and only targets the 3 external partner feeds', () => {
    expect(EXTERNAL_SYNC_SOURCES).toHaveLength(3);
    const urls = EXTERNAL_SYNC_SOURCES.map((s) => s.url);
    expect(urls.some((u) => u.includes('runnovascotia.ca'))).toBe(false);
    expect(urls.some((u) => u.includes('timer.raceroster.com/widgets/api/g7QHLyu5Ejpahe7MWgnqXcz'))).toBe(true);
    expect(urls.some((u) => u.includes('route541.com/Events/UpcomingEvents'))).toBe(true);
    expect(urls.some((u) => u.includes('search.raceroster.com/search?q=nova%20scotia'))).toBe(true);
  });

  it('normalizes event titles and creates kebab-case slugs', () => {
    expect(cleanEventText('Run &amp; Walk — Dartmouth&#8217;s 5K!')).toBe("run and walk dartmouths 5k");
    expect(slugifyEvent('Blue Nose Marathon', 2026)).toBe('blue-nose-marathon-2026');
  });

  it('matches existing events by registration URL, website URL, or fuzzy title overlap', () => {
    const existing = [
      {
        slug: 'beehive-fives-2026',
        name: 'Bee Hive Fives',
        registration_url: 'https://www.route541.com/Events/Summary?EVENT_ID=85&utm_source=runnovascotia',
        website_url: 'https://runnovascotia.ca/event/2026-bee-hive-fives/',
      },
    ];

    expect(
      matchExistingEvent(existing, {
        name: 'Different Title',
        url: 'https://www.route541.com/Events/Summary?EVENT_ID=85',
      })
    ).toBeTruthy();

    expect(
      matchExistingEvent(existing, {
        name: 'Bee Hive Fives Road Race',
        url: 'https://raceroster.com/other',
      })
    ).toBeTruthy();

    expect(
      matchExistingEvent(existing, {
        name: 'Brand New Cape Breton Trail Ultra',
        url: 'https://raceroster.com/events/2027/999999/cb-ultra',
      })
    ).toBeNull();
  });

  it('does not collapse two distinct events in the same series on different dates', () => {
    const existing = [
      {
        slug: 'hyrox-atlantic-series-blended-athletics-2027',
        name: 'HYROX Atlantic Series - Blended Athletics',
        event_date: '2027-06-13 12:00:00.000Z',
        registration_url: 'https://blendedathletics.com/hyrox-atlantic-series/',
      },
    ];

    expect(
      matchExistingEvent(existing, {
        name: 'HYROX Atlantic Series - 902 Athletics',
        isoDate: '2027-07-17',
        url: 'https://competitioncorner.net/events/21041/details',
      })
    ).toBeNull();

    expect(
      matchExistingEvent(existing, {
        name: 'HYROX Atlantic Series - Championships - 2027',
        isoDate: '2027-09-19',
        url: 'https://blendedathletics.com/hyrox-atlantic-series/',
      })
    ).toBeNull();
  });

  it('parses Route 541 HTML table rows cleanly', () => {
    const html = `
      <table>
        <tr>
          <td>1</td>
          <td><a href="/Events/Summary?EVENT_ID=120">Maritime Coastal 10K</a></td>
          <td>Coastal Runners</td>
          <td>Lunenburg, NS</td>
          <td>2026-08-22</td>
        </tr>
      </table>
    `;
    const parsed = parseRoute541Html(html);
    expect(parsed).toHaveLength(1);
    expect(parsed[0]).toEqual({
      name: 'Maritime Coastal 10K',
      host: 'Coastal Runners',
      location: 'Lunenburg, NS',
      date: '2026-08-22',
      url: 'https://www.route541.com/Events/Summary?EVENT_ID=120',
    });
  });

  it('builds a safe PocketBase draft payload for newly discovered partner events', () => {
    const payload = buildDraftEventPayload({
      source: 'Atlantic Chip',
      name: 'Sydney Harbour 10K',
      isoDate: '2026-09-12',
      location: 'Sydney, Cape Breton, NS',
      url: 'https://raceroster.com/events/2026/12345/sydney-harbour-10k',
      organizer: 'Cape Breton Road Runners',
    });

    expect(payload.status).toBe('draft');
    expect(payload.event_source).toBe('Atlantic Chip');
    expect(payload.region).toBe('Cape Breton');
    expect(payload.year).toBe(2026);
    expect(payload.event_date).toBe('2026-09-12 12:00:00.000Z');
    expect(payload.slug).toBe('sydney-harbour-10k-2026');
    expect(payload.sync_source_id).toContain('atlantic-chip:');
    expect(payload.distances).toContain('10K');
    expect(payload.drive_time_from_halifax).toContain('hr');
    expect(payload.results_url).toContain('atlanticchip.ca');
    expect(payload.description.length).toBeGreaterThan(10);
    expect(payload.cover_image_url).toMatch(/^https?:\/\//);
  });

  it('skips non-race membership listings and out-of-province NB/PEI/US events', () => {
    // Memberships
    expect(shouldSkipPartnerEvent({ name: '2027 Run NS Annual Membership', location: 'Halifax, NS' })).toBe(true);
    expect(shouldSkipPartnerEvent({ name: 'MAHDS Memberships for 2026-2027', location: 'Dartmouth, NS' })).toBe(true);

    // Out-of-province (NB, PEI, US)
    expect(shouldSkipPartnerEvent({ name: 'Port City Beer Run 2027', location: 'Saint John' })).toBe(true);
    expect(shouldSkipPartnerEvent({ name: 'Cavendish Race Weekend', location: 'Cavendish' })).toBe(true);
    expect(shouldSkipPartnerEvent({ name: 'HYROX Atlantic Series - CrossFit 782 Fitness', location: 'Charlottetown' })).toBe(true);
    expect(shouldSkipPartnerEvent({ name: 'La Course des Pinces / Claw Run', location: 'Shediac' })).toBe(true);
    expect(shouldSkipPartnerEvent({ name: '5/10 K Coeurs Chauds', location: 'Memramcook' })).toBe(true);
    expect(shouldSkipPartnerEvent({ name: 'Fredericton Marathon', location: 'Fredericton, NB' })).toBe(true);

    // Genuine Nova Scotia events pass through
    expect(shouldSkipPartnerEvent({ name: 'Burnside Brew Run: Stocking Edition', location: 'Dartmouth, NS' })).toBe(false);
    expect(shouldSkipPartnerEvent({ name: 'Miss Miles 2027 (Johnny Miles Running Event)', location: 'New Glasgow' })).toBe(false);
    expect(shouldSkipPartnerEvent({ name: 'HYROX Atlantic Series - 902 Athletics', location: 'Bridgewater' })).toBe(false);
  });
});
