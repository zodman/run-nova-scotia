import { describe, it, expect } from 'vitest';
import {
  cleanEventText,
  slugifyEvent,
  matchExistingEvent,
  parseRoute541Html,
  buildDraftEventPayload,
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
    expect(payload.source).toBe('Atlantic Chip');
    expect(payload.region).toBe('Cape Breton');
    expect(payload.year).toBe(2026);
    expect(payload.slug).toBe('sydney-harbour-10k-2026');
    expect(payload.external_uid).toContain('atlantic-chip:');
  });
});
