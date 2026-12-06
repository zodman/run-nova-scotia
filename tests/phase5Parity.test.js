import { describe, it, expect, vi, beforeEach } from 'vitest';
import { pb } from '../src/lib/pocketbase';
import {
  searchMembers,
  fetchResources,
  submitEventCalendar,
  submitSeriesApplication,
  submitContactMessage,
  subscribeNewsletter,
  submitVolunteerSignup,
  DEFAULT_SITE_SETTINGS,
  STATIC_FALLBACKS,
} from '../src/services/rnsApi';

describe('Phase 5 PocketBase Parity API (TDD)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('defaults site settings registrar to Tara Thornton without exposing any real email (1983 founding)', () => {
    expect(DEFAULT_SITE_SETTINGS.registrarName).toBe('Tara Thornton');
    expect(DEFAULT_SITE_SETTINGS.registrarContactKey).toBe('registrar');
    expect(DEFAULT_SITE_SETTINGS.registrarEmail).toBeUndefined();
    expect(DEFAULT_SITE_SETTINGS.statsItems[0].subtext).toContain('1983');
    // Anti-scraper guarantee: no exposed personal emails on board members or clubs
    expect(STATIC_FALLBACKS.boardMembers.every((b) => !b.email)).toBe(true);
    expect(STATIC_FALLBACKS.clubs.every((c) => !String(c.website || '').startsWith('mailto:'))).toBe(true);
    // Board contact is optional: general admin inbox is the default; only specific coordinators have contactKeys
    const contactableBoard = STATIC_FALLBACKS.boardMembers.filter(
      (b) => Array.isArray(b.contactKeys) && b.contactKeys.length > 0
    );
    expect(contactableBoard.length).toBeGreaterThan(0);
    expect(contactableBoard.length).toBeLessThan(STATIC_FALLBACKS.boardMembers.length);
  });

  it('searchMembers queries PocketBase members collection and normalizes results', async () => {
    vi.spyOn(pb, 'collection').mockReturnValue({
      getList: vi.fn().mockResolvedValue({
        items: [
          { id: 'pb_1', full_name: 'Andres Vargas', member_number: '8147', active: true },
        ],
      }),
    });

    const res = await searchMembers('8147');
    expect(res.source).toBe('pocketbase');
    expect(res.data).toEqual([{ id: '8147', name: 'Andres Vargas', pbId: 'pb_1' }]);
  });

  it('searchMembers falls back cleanly to real 723-member static roster when PocketBase fails', async () => {
    vi.spyOn(pb, 'collection').mockReturnValue({
      getList: vi.fn().mockRejectedValue(new Error('offline')),
    });

    const res = await searchMembers('8147');
    expect(res.source).toBe('static');
    expect(res.data.some((m) => m.id === '8147' && m.name === 'Andres Vargas')).toBe(true);
  });

  it('fetchResources normalizes PocketBase documents, volunteer shifts, standings, and organizations', async () => {
    vi.spyOn(pb, 'collection').mockImplementation((name) => {
      if (name === 'resources_documents') {
        return {
          getFullList: vi.fn().mockResolvedValue([
            {
              id: 'doc1',
              collectionId: 'col_docs',
              title: '2026 Constitution',
              subtitle: 'Effective Nov 9, 2026',
              category: 'governance',
              file_format: 'PDF',
              file: '2026-constitution.pdf',
              active: true,
            },
            {
              id: 'doc2',
              collectionId: 'col_docs',
              title: 'Race Director Guide',
              description: 'Handbook',
              category: 'race_director',
              file_format: 'PDF',
              fallback_url: './documents/ac-road-race-director-guide.pdf',
              active: true,
            },
          ]),
        };
      }
      if (name === 'resources_volunteers') {
        return {
          getFullList: vi.fn().mockResolvedValue([
            {
              id: 'vol1',
              title: 'Bagel Run Support',
              dates_label: 'Spring 2026',
              description: 'Help welcome runners',
              signup_url: 'https://forms.gle/example',
              active: true,
            },
          ]),
        };
      }
      if (name === 'events_standings') {
        return {
          getFullList: vi.fn().mockResolvedValue([
            {
              id: 'st1',
              season_label: '2026',
              series: 'Road Race Series',
              division: 'Male',
              external_url: 'https://docs.google.com/spreadsheets/d/male2026',
              is_current_season: true,
            },
            {
              id: 'st2',
              season_label: '2025',
              series: 'Road Race Series',
              division: 'Female',
              external_url: 'https://docs.google.com/spreadsheets/d/female2025',
              is_current_season: false,
            },
          ]),
        };
      }
      if (name === 'community_directory') {
        return {
          getFullList: vi.fn().mockResolvedValue([
            {
              id: 'org1',
              entry_type: 'running_organization',
              name: 'Athletics Nova Scotia',
              region_group: 'Nova Scotia',
              website: 'http://www.athleticsnovascotia.ca/',
              description: 'Provincial governing body',
              active: true,
            },
          ]),
        };
      }
      return { getFullList: vi.fn().mockResolvedValue([]) };
    });

    const res = await fetchResources();
    expect(res.source).toBe('pocketbase');
    expect(res.governanceDocuments).toHaveLength(1);
    expect(res.governanceDocuments[0].url).toContain('/api/files/col_docs/doc1/2026-constitution.pdf');
    expect(res.raceDirectorDocuments).toHaveLength(1);
    expect(res.volunteerOpportunities[0].title).toBe('Bagel Run Support');
    expect(res.currentSeasonStandings.roadRace).toHaveLength(1);
    expect(res.previousStatisticsArchive.roadRaceSeries[0].year).toBe('2025');
    expect(res.runningOrganizations[0].region).toBe('Nova Scotia');
  });

  it('fetchResources returns full static fallback datasets when PocketBase is unreachable', async () => {
    vi.spyOn(pb, 'collection').mockImplementation(() => ({
      getFullList: vi.fn().mockRejectedValue(new Error('503')),
    }));

    const res = await fetchResources();
    expect(res.source).toBe('static');
    expect(res.governanceDocuments.length).toBeGreaterThanOrEqual(2);
    expect(res.raceDirectorDocuments.length).toBeGreaterThanOrEqual(5);
    expect(res.runningOrganizations.length).toBe(3);
    expect(STATIC_FALLBACKS.resources.governanceDocuments.length).toBeGreaterThanOrEqual(2);
  });

  it('submits public forms directly to PocketBase and blocks honeypot spam', async () => {
    const createMock = vi.fn().mockResolvedValue({ id: 'rec_123' });
    vi.spyOn(pb, 'collection').mockReturnValue({ create: createMock });

    const r1 = await submitEventCalendar({
      title: 'Harbour 5K',
      location: 'Halifax, NS',
      date: '2026-09-12',
      startTime: '9:00 AM',
      firstName: 'Alex',
      lastName: 'Runner',
      email: 'alex@example.com',
    });
    expect(r1).toEqual({ saved: true, id: 'rec_123', source: 'pocketbase' });

    const r2 = await submitSeriesApplication({
      raceName: 'Harbour 5K',
      location: 'Halifax, NS',
      startFinish: 'Waterfront',
      avgParticipants: '200',
      raceDate: '2026-09-12',
      startTime: '9:00 AM',
      distances: '5K',
      seriesDistances: '5K',
      courseType: 'Single Loop',
      yearsHeld: '5',
      runnerInfo: 'Washrooms available',
      associatedEvents: 'None',
      timingMethod: 'Chip Timed',
      registrationFee: '$35',
      contactPerson: 'Alex Runner',
      streetAddress: '123 Main St',
      city: 'Halifax',
      province: 'Nova Scotia',
      postalCode: 'B3J 1G6',
      phone: '902-555-0100',
      email: 'alex@example.com',
      website: 'https://example.com',
      applyRoadRace: 'Yes',
      applyPerformance: 'No',
      isCertified: 'No',
      agreed: true,
    });
    expect(r2.saved).toBe(true);

    const r3 = await submitContactMessage({
      name: 'Alex',
      email: 'alex@example.com',
      message: 'Hello!',
      recipientBoardMemberId: 'bm_katie',
      contactKey: 'volunteer_management',
      recipientLabel: 'Katie Reynolds — Volunteer & Communications Coordinator',
    });
    expect(r3.saved).toBe(true);
    expect(createMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        type: 'contact',
        board_member: 'bm_katie',
        contact_key: 'volunteer_management',
        recipient_label: 'Katie Reynolds — Volunteer & Communications Coordinator',
        status: 'new',
      })
    );

    // Honeypot filled -> silently rejected without calling PB
    const callsBefore = createMock.mock.calls.length;
    const spamRes = await submitContactMessage({
      name: 'Bot',
      email: 'bot@spam.example',
      message: 'Buy links',
      honeypot: 'http://spam.example',
    });
    expect(spamRes.saved).toBe(false);
    expect(createMock.mock.calls.length).toBe(callsBefore);

    const sub = await subscribeNewsletter('runner@example.com');
    expect(sub.saved).toBe(true);
  });

  it('gracefully falls back when PocketBase is offline on form submission', async () => {
    vi.spyOn(pb, 'collection').mockReturnValue({
      create: vi.fn().mockRejectedValue(new Error('network error')),
    });

    const res = await submitContactMessage({
      name: 'Alex',
      email: 'alex@example.com',
      message: 'Hello!',
    });
    expect(res.saved).toBe(false);
    expect(res.source).toBe('fallback');
  });

  it('normalizes and sorts multiple timed volunteer opportunities soonest-first', async () => {
    vi.spyOn(pb, 'collection').mockImplementation((name) => {
      if (name === 'resources_volunteers') {
        return {
          getFullList: vi.fn().mockResolvedValue([
            {
              id: 'vol_later',
              title: 'Fall Expo Booth',
              event_date: '2027-10-15 12:00:00.000Z',
              shift_time: '9:00 AM – 11:00 AM',
              location: 'Halifax, NS',
              spots_needed: 4,
              roles_summary: 'Booth & merchandise',
              status: 'open',
              signup_url: 'https://forms.gle/fall',
              active: true,
            },
            {
              id: 'vol_soon',
              title: 'Spring Race Booth',
              event_date: '2027-04-18 12:00:00.000Z',
              shift_time: '7:30 AM – 9:30 AM',
              location: 'Port Williams, NS',
              spots_needed: 6,
              roles_summary: 'Registration & water station',
              status: 'open',
              signup_url: 'https://forms.gle/spring',
              active: true,
            },
            {
              id: 'vol_ongoing',
              title: 'Bagel Run Support',
              dates_label: 'Various dates throughout the season',
              shift_time: '2-hour morning shifts',
              location: 'Halifax, NS',
              status: 'open',
              signup_url: 'https://forms.gle/bagel',
              active: true,
            },
          ]),
        };
      }
      return { getFullList: vi.fn().mockResolvedValue([]) };
    });

    const res = await fetchResources();
    expect(res.volunteerOpportunities).toHaveLength(3);
    expect(res.volunteerOpportunities[0].title).toBe('Spring Race Booth');
    expect(res.volunteerOpportunities[0].isoDate).toBe('2027-04-18');
    expect(res.volunteerOpportunities[0].shiftTime).toBe('7:30 AM – 9:30 AM');
    expect(res.volunteerOpportunities[0].spotsNeeded).toBe(6);
    expect(res.volunteerOpportunities[1].title).toBe('Fall Expo Booth');
    expect(res.volunteerOpportunities[2].title).toBe('Bagel Run Support');
  });

  it('provides 5 upcoming volunteer events and submits single-shift volunteer signup linked to board coordinator', async () => {
    expect(STATIC_FALLBACKS.resources.volunteerOpportunities).toHaveLength(5);

    const createMock = vi.fn().mockResolvedValue({ id: 'vs_1' });
    vi.spyOn(pb, 'collection').mockReturnValue({ create: createMock });

    const res = await submitVolunteerSignup({
      fullName: 'Jamie Runner',
      email: 'jamie@example.com',
      phone: '902-555-0199',
      memberNumber: '8147',
      eventTitle: "3rd Annual Santa's Resolution Fun Run / Walk",
      opportunityId: 'vol_1',
      coordinatorId: 'bm_katie',
      contactKey: 'volunteer_management',
      preferredRole: 'Registration & Member Booth',
      shirtSize: 'Unisex M',
      notes: 'Happy to help early morning!',
    });

    expect(res).toEqual({ saved: true, id: 'vs_1', source: 'pocketbase' });
    expect(createMock).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'volunteer_signup',
        name: 'Jamie Runner',
        summary: "3rd Annual Santa's Resolution Fun Run / Walk",
        opportunity: 'vol_1',
        board_member: 'bm_katie',
        contact_key: 'volunteer_management',
        status: 'new',
        details: expect.objectContaining({
          member_number: '8147',
          event_title: "3rd Annual Santa's Resolution Fun Run / Walk",
        }),
      })
    );

    const spam = await submitVolunteerSignup({
      fullName: 'Bot',
      email: 'bot@example.com',
      eventTitle: 'Event 1',
      honeypot: 'http://spam.example',
    });
    expect(spam).toEqual({ saved: false, source: 'honeypot' });
  });
});
