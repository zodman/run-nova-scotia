import { pb, getPbFileUrl, isPocketBaseEnabled } from '../lib/pocketbase';
import { eventsData as fallbackEvents } from '../data/eventsData';
import {
  runClubsData as fallbackClubs,
  boardMembersData as fallbackBoard,
  lifeMembers as fallbackLifeMembers,
} from '../data/communityData';
import { sponsorsData as fallbackSponsors } from '../data/sponsorsData';
import {
  membershipPlans as fallbackMembershipPlans,
  membershipBenefitsList as fallbackMembershipBenefits,
  registrationFeesNotice as fallbackFeesNotice,
} from '../data/membershipData';

export const DEFAULT_SITE_SETTINGS = {
  activeSeasonLabel: '2026/2027 Season',
  registrationFeesNotice: fallbackFeesNotice,
  racerosterMembershipUrl:
    'https://raceroster.com/events/2027/141052/2027-run-ns-annual-membership?utm_source=runnovascotia&utm_medium=referral&utm_campaign=membership_registration',
  registrarName: 'Pam Dimock',
  registrarEmail: 'admin@runnovascotia.ca',
  featuredEventId: '',
  tickerItems: [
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
  statsItems: [
    { value: '40+', label: 'Years of Road Running', subtext: 'Guiding runners since 1984', icon: 'Award' },
    { value: '20+', label: 'Sanctioned Series Races', subtext: 'From 1-mile sprints to full marathons', icon: 'Calendar' },
    { value: '3,500+', label: 'Annual Series Finishers', subtext: 'Across every Nova Scotia county', icon: 'Users' },
    { value: '100%', label: 'Volunteer-Driven', subtext: 'By runners, for runners', icon: 'HeartHandshake' },
  ],
};

function formatDisplayDate(isoDate) {
  if (!isoDate) return '';
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function extractIsoDate(eventDate) {
  if (!eventDate) return '';
  const str = String(eventDate).trim();
  const match = str.match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : '';
}

function normalizeEvent(rec) {
  const isoDate = extractIsoDate(rec.event_date || rec.iso_date);
  const uploadedImage = rec.cover_image ? getPbFileUrl(rec, rec.cover_image, '800x520') : '';
  return {
    pbId: rec.id,
    id: rec.slug || rec.id,
    name: rec.name,
    year: rec.year || Number((isoDate || '2026').slice(0, 4)),
    date: rec.custom_date_label || formatDisplayDate(isoDate),
    isoDate,
    location: rec.location || 'Nova Scotia, Canada',
    region: rec.region || 'Province-wide',
    distances: Array.isArray(rec.distances) ? rec.distances : [],
    category: rec.category || 'NORMAL',
    source: rec.event_source || 'Run Nova Scotia',
    type: rec.series_type || '',
    organizer: rec.organizer || '',
    description: rec.description || '',
    courseType: rec.course_surface || '',
    price: rec.registration_price || '',
    registrationUrl: rec.registration_url || '',
    websiteUrl: rec.website_url || '',
    resultsUrl: rec.results_url || '',
    mapsUrl: rec.google_maps_url || '',
    badge: rec.highlight_badge || '',
    elevation: rec.elevation_profile || '',
    driveTimeFromHalifax: rec.drive_time_from_halifax || '',
    image: uploadedImage || rec.cover_image_url || '',
    isFeatured: Boolean(rec.featured_on_homepage),
  };
}

function normalizeRunClub(rec, idx) {
  return {
    pbId: rec.id,
    id: rec.display_order || idx + 1,
    name: rec.name,
    city: rec.city,
    region: rec.region,
    location: rec.location || '',
    meets: rec.meeting_schedule || '',
    focus: rec.club_description || '',
    contact: rec.contact_label || '',
    website: rec.website || '',
    linkType: rec.contact_link_type || 'website',
    tags: Array.isArray(rec.tags) ? rec.tags : [],
    logo: rec.logo ? getPbFileUrl(rec, rec.logo) : '',
  };
}

function normalizeSponsor(rec) {
  return {
    pbId: rec.id,
    id: rec.id,
    name: rec.name,
    tier: rec.tier || '',
    category: rec.category || '',
    location: rec.location || '',
    logo: rec.logo ? getPbFileUrl(rec, rec.logo) : rec.fallback_logo_url || '',
    remoteLogo: rec.fallback_logo_url || '',
    website: rec.website || '',
    description: rec.description || '',
  };
}

function normalizeBoardMember(rec) {
  return {
    pbId: rec.id,
    name: rec.name,
    role: rec.role,
    bio: rec.bio || '',
    email: rec.email || '',
    image: rec.photo ? getPbFileUrl(rec, rec.photo, '400x400') : rec.fallback_photo_url || '',
  };
}

function normalizeMembershipPlan(rec) {
  return {
    pbId: rec.id,
    id: rec.id,
    name: rec.name,
    price: rec.display_price,
    amount: rec.price_cad,
    currency: rec.currency || 'CAD',
    period: rec.period || '',
    badge: rec.badge || '',
    isPopular: Boolean(rec.highlight_as_popular),
    description: rec.description || '',
    features: Array.isArray(rec.features) ? rec.features : [],
    ctaText: rec.button_label || 'Join Now',
    racerosterUrl: rec.raceroster_url || DEFAULT_SITE_SETTINGS.racerosterMembershipUrl,
  };
}

function normalizeMembershipBenefit(rec) {
  return {
    pbId: rec.id,
    title: rec.title,
    desc: rec.description,
    icon: rec.icon_name || 'Award',
  };
}

function normalizeSiteSettings(rec) {
  if (!rec) return DEFAULT_SITE_SETTINGS;
  return {
    activeSeasonLabel: rec.active_season_label || DEFAULT_SITE_SETTINGS.activeSeasonLabel,
    registrationFeesNotice: rec.registration_fees_notice || DEFAULT_SITE_SETTINGS.registrationFeesNotice,
    racerosterMembershipUrl: rec.raceroster_membership_url || DEFAULT_SITE_SETTINGS.racerosterMembershipUrl,
    registrarName: rec.registrar_name || DEFAULT_SITE_SETTINGS.registrarName,
    registrarEmail: rec.registrar_email || DEFAULT_SITE_SETTINGS.registrarEmail,
    featuredEventId: rec.featured_event || '',
    tickerItems:
      Array.isArray(rec.ticker_items) && rec.ticker_items.length > 0
        ? rec.ticker_items
        : DEFAULT_SITE_SETTINGS.tickerItems,
    statsItems:
      Array.isArray(rec.stats_items) && rec.stats_items.length > 0
        ? rec.stats_items
        : DEFAULT_SITE_SETTINGS.statsItems,
  };
}

export async function fetchEvents() {
  if (!isPocketBaseEnabled()) return { data: fallbackEvents, source: 'static' };
  const records = await pb.collection('events').getFullList({
    sort: 'event_date,name',
    filter: 'status = "published"',
  });
  if (!records.length) return { data: fallbackEvents, source: 'static' };
  return { data: records.map(normalizeEvent), source: 'pocketbase' };
}

export async function fetchCommunity() {
  if (!isPocketBaseEnabled()) {
    return {
      clubs: fallbackClubs,
      boardMembers: fallbackBoard,
      lifeMembers: fallbackLifeMembers,
      source: 'static',
    };
  }
  const [clubRecs, boardRecs, lifeRecs] = await Promise.all([
    pb.collection('run_clubs').getFullList({ sort: 'display_order,name', filter: 'active = true' }),
    pb.collection('board_members').getFullList({ sort: 'display_order,name', filter: 'active = true' }),
    pb.collection('life_members').getFullList({ sort: 'display_order,name' }),
  ]);

  return {
    clubs: clubRecs.length ? clubRecs.map(normalizeRunClub) : fallbackClubs,
    boardMembers: boardRecs.length ? boardRecs.map(normalizeBoardMember) : fallbackBoard,
    lifeMembers: lifeRecs.length ? lifeRecs.map((r) => r.name) : fallbackLifeMembers,
    source: clubRecs.length || boardRecs.length || lifeRecs.length ? 'pocketbase' : 'static',
  };
}

export async function fetchSponsors() {
  if (!isPocketBaseEnabled()) return { data: fallbackSponsors, source: 'static' };
  const records = await pb.collection('sponsors').getFullList({
    sort: 'display_order,name',
    filter: 'active = true',
  });
  if (!records.length) return { data: fallbackSponsors, source: 'static' };
  return { data: records.map(normalizeSponsor), source: 'pocketbase' };
}

export async function fetchMembership() {
  if (!isPocketBaseEnabled()) {
    return {
      plans: fallbackMembershipPlans,
      benefits: fallbackMembershipBenefits,
      source: 'static',
    };
  }
  const [planRecs, benefitRecs] = await Promise.all([
    pb.collection('membership_plans').getFullList({ sort: 'display_order,price_cad', filter: 'active = true' }),
    pb.collection('membership_benefits').getFullList({ sort: 'display_order,title' }),
  ]);

  return {
    plans: planRecs.length ? planRecs.map(normalizeMembershipPlan) : fallbackMembershipPlans,
    benefits: benefitRecs.length ? benefitRecs.map(normalizeMembershipBenefit) : fallbackMembershipBenefits,
    source: planRecs.length || benefitRecs.length ? 'pocketbase' : 'static',
  };
}

export async function fetchSiteSettings() {
  if (!isPocketBaseEnabled()) return { data: DEFAULT_SITE_SETTINGS, source: 'static' };
  try {
    const rec = await pb.collection('site_settings').getFirstListItem('key = "default"');
    return { data: normalizeSiteSettings(rec), source: 'pocketbase' };
  } catch {
    return { data: DEFAULT_SITE_SETTINGS, source: 'static' };
  }
}

export const STATIC_FALLBACKS = {
  events: fallbackEvents,
  clubs: fallbackClubs,
  boardMembers: fallbackBoard,
  lifeMembers: fallbackLifeMembers,
  sponsors: fallbackSponsors,
  membershipPlans: fallbackMembershipPlans,
  membershipBenefits: fallbackMembershipBenefits,
  siteSettings: DEFAULT_SITE_SETTINGS,
};
