import { describe, it, expect, vi, beforeEach } from 'vitest';
import { pb } from '../src/lib/pocketbase';
import {
  fetchEvents,
  fetchCommunity,
  fetchSponsors,
  fetchMembership,
  fetchSiteSettings,
  STATIC_FALLBACKS,
} from '../src/services/rnsApi';

describe('rnsApi normalizers & fallback behavior', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('normalizes PocketBase event records with descriptive fields and event_date picker to UI camelCase shape', async () => {
    const mockGetFullList = vi.fn().mockResolvedValue([
      {
        id: 'pb_ev_001',
        collectionId: 'events_col',
        slug: 'bluenose-5k-2026',
        name: 'Blue Nose 5K',
        year: 2026,
        event_date: '2026-05-16 12:00:00.000Z',
        custom_date_label: '',
        location: 'Halifax, NS',
        region: 'Halifax Metro',
        distances: ['5K', '10K'],
        category: 'PERFORMANCE',
        event_source: 'Run Nova Scotia',
        series_type: 'Performance Series',
        organizer: 'Run NS',
        description: 'Signature spring race',
        course_surface: 'Paved urban loop',
        registration_price: '$45',
        registration_url: 'https://raceroster.com/events/2026/bluenose',
        website_url: 'https://bluenosemarathon.com',
        results_url: 'https://atlanticchip.ca/events/',
        google_maps_url: 'https://maps.google.com/?q=Halifax+NS',
        highlight_badge: 'Major BQ',
        elevation_profile: 'Rolling',
        drive_time_from_halifax: '0 min',
        cover_image: '',
        cover_image_url: 'https://example.com/race.jpg',
        featured_on_homepage: true,
      },
    ]);

    vi.spyOn(pb, 'collection').mockReturnValue({ getFullList: mockGetFullList });

    const result = await fetchEvents();
    expect(result.source).toBe('pocketbase');
    expect(result.data).toHaveLength(1);
    expect(result.data[0]).toMatchObject({
      id: 'bluenose-5k-2026',
      pbId: 'pb_ev_001',
      name: 'Blue Nose 5K',
      isoDate: '2026-05-16',
      source: 'Run Nova Scotia',
      type: 'Performance Series',
      courseType: 'Paved urban loop',
      elevation: 'Rolling',
      price: '$45',
      badge: 'Major BQ',
      mapsUrl: 'https://maps.google.com/?q=Halifax+NS',
      registrationUrl: 'https://raceroster.com/events/2026/bluenose',
      driveTimeFromHalifax: '0 min',
      image: 'https://example.com/race.jpg',
      isFeatured: true,
    });
    expect(result.data[0].date).toContain('May 16, 2026');
  });

  it('falls back to static events when PocketBase returns an empty list', async () => {
    vi.spyOn(pb, 'collection').mockReturnValue({
      getFullList: vi.fn().mockResolvedValue([]),
    });

    const result = await fetchEvents();
    expect(result.source).toBe('static');
    expect(result.data.length).toBe(STATIC_FALLBACKS.events.length);
  });

  it('normalizes run clubs, board members, and life members from PocketBase', async () => {
    vi.spyOn(pb, 'collection').mockImplementation((name) => {
      if (name === 'community_clubs') {
        return {
          getFullList: vi.fn().mockResolvedValue([
            {
              id: 'club1',
              collectionId: 'col_clubs',
              name: 'Halifax Road Hammers',
              city: 'Halifax',
              region: 'Halifax Metro',
              location: 'Point Pleasant Park',
              meeting_schedule: 'Tue/Thu',
              club_description: 'Competitive',
              contact_label: 'hfxroadhammers.com',
              website: 'https://hfxroadhammers.com',
              contact_link_type: 'website',
              tags: ['Track'],
              logo: 'hammers.png',
              display_order: 1,
            },
          ]),
        };
      }
      if (name === 'community_board') {
        return {
          getFullList: vi.fn().mockResolvedValue([
            {
              id: 'bm1',
              collectionId: 'col_board',
              name: 'Pam Dimock',
              role: 'President',
              bio: 'Leader',
              photo: '',
              fallback_photo_url: 'https://example.com/pam.jpg',
            },
          ]),
        };
      }
      return {
        getFullList: vi.fn().mockResolvedValue([{ id: 'lm1', entry_type: 'life_member', name: 'Dr. John Hayward' }]),
      };
    });

    const res = await fetchCommunity();
    expect(res.source).toBe('pocketbase');
    expect(res.clubs[0].linkType).toBe('website');
    expect(res.clubs[0].logo).toContain('/api/files/col_clubs/club1/hammers.png');
    expect(res.boardMembers[0].name).toBe('Pam Dimock');
    expect(res.lifeMembers).toEqual(['Dr. John Hayward']);
  });

  it('normalizes sponsors and preserves remoteLogo fallback', async () => {
    vi.spyOn(pb, 'collection').mockReturnValue({
      getFullList: vi.fn().mockResolvedValue([
        {
          id: 'sp1',
          collectionId: 'col_sp',
          name: 'Aerobics First',
          tier: 'Title Partner',
          category: 'Footwear',
          location: 'Halifax',
          logo: 'af.jpg',
          fallback_logo_url: 'https://example.com/af.jpg',
          website: 'https://aerobicsfirst.com',
          description: 'Running shop',
        },
      ]),
    });

    const res = await fetchSponsors();
    expect(res.source).toBe('pocketbase');
    expect(res.data[0].id).toBe('sp1');
    expect(res.data[0].logo).toContain('/api/files/col_sp/sp1/af.jpg');
    expect(res.data[0].remoteLogo).toBe('https://example.com/af.jpg');
  });

  it('normalizes membership plans and benefits', async () => {
    vi.spyOn(pb, 'collection').mockImplementation((name) => {
      if (name === 'membership_plans') {
        return {
          getFullList: vi.fn().mockResolvedValue([
            {
              id: 'mp1',
              name: 'Individual Membership',
              display_price: 'CA$40.06',
              price_cad: 40.06,
              currency: 'CAD',
              period: '/ 2027 season',
              badge: 'Most Popular',
              highlight_as_popular: true,
              description: 'Annual',
              features: ['Tech shirt'],
              button_label: 'Join Now',
              raceroster_url: 'https://raceroster.com/events/2027/141052',
            },
          ]),
        };
      }
      return {
        getFirstListItem: vi.fn().mockResolvedValue({
          key: 'default',
          membership_benefits: [
            { title: 'Tech Shirt', desc: 'Annual shirt', icon: 'Shirt' },
          ],
        }),
      };
    });

    const res = await fetchMembership();
    expect(res.source).toBe('pocketbase');
    expect(res.plans[0]).toMatchObject({
      id: 'mp1',
      price: 'CA$40.06',
      isPopular: true,
      racerosterUrl: 'https://raceroster.com/events/2027/141052',
    });
    expect(res.benefits[0].title).toBe('Tech Shirt');
  });

  it('returns DEFAULT_SITE_SETTINGS if site_settings fetch throws', async () => {
    vi.spyOn(pb, 'collection').mockReturnValue({
      getFirstListItem: vi.fn().mockRejectedValue(new Error('Network down')),
    });

    const res = await fetchSiteSettings();
    expect(res.source).toBe('static');
    expect(res.data.tickerItems.length).toBeGreaterThan(0);
    expect(res.data.statsItems.length).toBe(4);
  });
});
