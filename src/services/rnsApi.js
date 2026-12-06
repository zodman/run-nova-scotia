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
import fallbackMembers from '../data/membersData.json';
import {
  governanceDocuments as fallbackGovernanceDocs,
  raceDirectorData as fallbackRaceDirectorData,
  volunteerData as fallbackVolunteerData,
  currentSeasonStandings as fallbackCurrentStandings,
  previousStatisticsArchive as fallbackPreviousStats,
  runningOrganizationsData as fallbackRunningOrgs,
} from '../data/resourcesData';

import { getCurrentYear, getActiveSeasonYear, getSeasonRangeLabel } from '../utils/seasonUtils';

export const DEFAULT_SITE_SETTINGS = {
  activeSeasonLabel: `${getSeasonRangeLabel()} Season`,
  registrationFeesNotice: fallbackFeesNotice,
  racerosterMembershipUrl:
    'https://raceroster.com/events/2027/141052/2027-run-ns-annual-membership?utm_source=runnovascotia&utm_medium=referral&utm_campaign=membership_registration',
  registrarName: 'Tara Thornton',
  registrarContactKey: 'registrar',
  featuredEventId: '',
  tickerItems: [
    'RUN NOVA SCOTIA',
    `${getActiveSeasonYear()} ROAD RACE SERIES`,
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
    { value: '40+', label: 'Years of Road Running', subtext: 'Guiding runners since 1983', icon: 'Award' },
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
    year: rec.year || Number((isoDate || String(getCurrentYear())).slice(0, 4)),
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
    contactKeys: Array.isArray(rec.contact_keys) ? rec.contact_keys : [],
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
    registrarContactKey: DEFAULT_SITE_SETTINGS.registrarContactKey,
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
    pb.collection('community_clubs').getFullList({ sort: 'display_order,name', filter: 'active = true' }),
    pb.collection('community_board').getFullList({ sort: 'display_order,name', filter: 'active = true' }),
    pb.collection('community_directory').getFullList({
      sort: 'display_order,name',
      filter: 'active = true && entry_type = "life_member"',
    }),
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
  const records = await pb.collection('community_sponsors').getFullList({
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
  const [planRes, settingsRes] = await Promise.allSettled([
    pb.collection('membership_plans').getFullList({ sort: 'display_order,price_cad', filter: 'active = true' }),
    pb.collection('site_settings').getFirstListItem('key = "default"'),
  ]);

  const planRecs = planRes.status === 'fulfilled' ? planRes.value : [];
  const settingsRec = settingsRes.status === 'fulfilled' ? settingsRes.value : null;
  const rawBenefits = Array.isArray(settingsRec?.membership_benefits) ? settingsRec.membership_benefits : [];
  const normalizedBenefits = rawBenefits.map((b, i) => ({
    pbId: b.pbId || `benefit-${i + 1}`,
    title: b.title,
    desc: b.desc || b.description || '',
    icon: b.icon || b.icon_name || 'Award',
  }));

  return {
    plans: planRecs.length ? planRecs.map(normalizeMembershipPlan) : fallbackMembershipPlans,
    benefits: normalizedBenefits.length ? normalizedBenefits : fallbackMembershipBenefits,
    source: planRecs.length || normalizedBenefits.length ? 'pocketbase' : 'static',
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

function normalizeDocument(rec) {
  return {
    pbId: rec.id,
    id: rec.id,
    title: rec.title,
    subtitle: rec.subtitle || '',
    description: rec.description || '',
    category: rec.category || 'race_director',
    format: rec.file_format || 'PDF',
    url: rec.file ? getPbFileUrl(rec, rec.file) : rec.fallback_url || '',
  };
}

function normalizeVolunteerOpportunity(rec) {
  const isoDate = extractIsoDate(rec.event_date);
  const coord = rec.expand?.coordinator || null;
  return {
    pbId: rec.id,
    title: rec.title,
    isoDate,
    dates: rec.dates_label || (isoDate ? formatDisplayDate(isoDate) : 'Various dates'),
    shiftTime: rec.shift_time || '',
    location: rec.location || 'Nova Scotia',
    spotsNeeded: rec.spots_needed || null,
    rolesSummary: rec.roles_summary || '',
    status: rec.status || 'open',
    relatedEventId: rec.related_event || '',
    coordinatorId: rec.coordinator || coord?.id || '',
    coordinatorName: coord?.name || fallbackVolunteerData.coordinatorName,
    coordinatorRole: coord?.role || fallbackVolunteerData.coordinatorRole,
    contactKey: rec.contact_key || fallbackVolunteerData.contactKey,
    description: rec.description || '',
    signupUrl: rec.signup_url || '',
  };
}

function sortVolunteerOpportunities(items) {
  const todayIso = new Date().toISOString().slice(0, 10);
  const rank = (item) => {
    if (item.status === 'completed') return 3;
    if (item.isoDate) {
      return item.isoDate >= todayIso ? 0 : 2;
    }
    return 1; // Ongoing / multi-date opportunities right after upcoming dated events
  };
  return [...items].sort((a, b) => {
    const rDiff = rank(a) - rank(b);
    if (rDiff !== 0) return rDiff;
    if (a.isoDate && b.isoDate) return a.isoDate.localeCompare(b.isoDate);
    return 0;
  });
}

function groupStatisticsRecords(records) {
  const currentRoadRace = [];
  const currentPerformance = [];
  const roadRaceByYear = new Map();
  const perfByYear = new Map();
  const participationSeries = [];
  const otherByLabel = new Map();

  for (const r of records) {
    if (r.is_current_season) {
      const label = `${r.season_label} ${r.series} — ${r.division} Standings`;
      if (r.series === 'Road Race Series') {
        currentRoadRace.push({ label, url: r.external_url });
      } else {
        currentPerformance.push({ label, url: r.external_url });
      }
      continue;
    }

    if (r.series === 'Road Race Series') {
      const entry = roadRaceByYear.get(r.season_label) || { year: r.season_label };
      if (r.division === 'Male') entry.male = r.external_url;
      if (r.division === 'Female') entry.female = r.external_url;
      roadRaceByYear.set(r.season_label, entry);
    } else if (r.series === 'Performance Series' || r.series === 'Youth Performance') {
      const entry = perfByYear.get(r.season_label) || { year: r.season_label };
      if (r.division === 'Male') entry.male = r.external_url;
      if (r.division === 'Female') entry.female = r.external_url;
      if (r.division === 'Male Youth') entry.maleYouth = r.external_url;
      if (r.division === 'Female Youth') entry.femaleYouth = r.external_url;
      perfByYear.set(r.season_label, entry);
    } else if (r.series === 'Participation Series') {
      participationSeries.push({ year: r.season_label, url: r.external_url });
    } else {
      const entry = otherByLabel.get(r.season_label) || { label: r.season_label };
      if (r.division === 'Male') entry.male = r.external_url;
      if (r.division === 'Female') entry.female = r.external_url;
      otherByLabel.set(r.season_label, entry);
    }
  }

  return {
    currentSeasonStandings: {
      season: fallbackCurrentStandings.season,
      roadRace: currentRoadRace.length ? currentRoadRace : fallbackCurrentStandings.roadRace,
      performance: currentPerformance.length ? currentPerformance : fallbackCurrentStandings.performance,
    },
    previousStatisticsArchive: {
      roadRaceSeries: roadRaceByYear.size ? Array.from(roadRaceByYear.values()) : fallbackPreviousStats.roadRaceSeries,
      performanceSeries: perfByYear.size ? Array.from(perfByYear.values()) : fallbackPreviousStats.performanceSeries,
      participationSeries: participationSeries.length ? participationSeries : fallbackPreviousStats.participationSeries,
      otherStatistics: otherByLabel.size ? Array.from(otherByLabel.values()) : fallbackPreviousStats.otherStatistics,
    },
  };
}

function groupRunningOrganizations(records) {
  const order = ['Nova Scotia', 'Canada', 'Worldwide'];
  const map = new Map();
  for (const r of records) {
    const region = r.region_group || 'Canada';
    if (!map.has(region)) map.set(region, []);
    map.get(region).push({
      name: r.name,
      url: r.website,
      desc: r.description || undefined,
    });
  }
  const grouped = [];
  for (const region of order) {
    if (map.has(region)) grouped.push({ region, organizations: map.get(region) });
  }
  for (const [region, organizations] of map.entries()) {
    if (!order.includes(region)) grouped.push({ region, organizations });
  }
  return grouped;
}

const DEFAULT_RESOURCES = {
  governanceDocuments: fallbackGovernanceDocs,
  raceDirectorDocuments: fallbackRaceDirectorData.documents,
  seriesAgreementPdf: fallbackRaceDirectorData.seriesAgreementPdf,
  volunteerOpportunities: fallbackVolunteerData.opportunities,
  currentSeasonStandings: fallbackCurrentStandings,
  previousStatisticsArchive: fallbackPreviousStats,
  runningOrganizations: fallbackRunningOrgs,
};

export async function searchMembers(query) {
  const q = String(query || '').trim();
  if (q.length < 2) return { data: [], source: 'static' };

  const localFilter = () => {
    const lower = q.toLowerCase();
    return fallbackMembers
      .filter((m) => m.name.toLowerCase().includes(lower) || String(m.id).toLowerCase().includes(lower))
      .slice(0, 40);
  };

  if (!isPocketBaseEnabled()) {
    return { data: localFilter(), source: 'static' };
  }

  try {
    const escaped = q.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
    const res = await pb.collection('members').getList(1, 40, {
      filter: `active = true && (full_name ~ "${escaped}" || member_number ~ "${escaped}")`,
      sort: 'full_name',
    });
    return {
      data: (res.items || []).map((rec) => ({
        pbId: rec.id,
        id: rec.member_number,
        name: rec.full_name,
      })),
      source: 'pocketbase',
    };
  } catch {
    return { data: localFilter(), source: 'static' };
  }
}

export async function fetchResources() {
  if (!isPocketBaseEnabled()) {
    return { ...DEFAULT_RESOURCES, source: 'static' };
  }

  const [docsRes, volRes, statsRes, orgsRes] = await Promise.allSettled([
    pb.collection('resources_documents').getFullList({ sort: 'display_order,title', filter: 'active = true' }),
    pb.collection('resources_volunteers').getFullList({
      sort: 'display_order,title',
      filter: 'active = true',
      expand: 'coordinator',
    }),
    pb.collection('events_standings').getFullList({ sort: 'display_order' }),
    pb.collection('community_directory').getFullList({
      sort: 'display_order,name',
      filter: 'active = true && entry_type = "running_organization"',
    }),
  ]);

  const docRecs = docsRes.status === 'fulfilled' ? docsRes.value : [];
  const volRecs = volRes.status === 'fulfilled' ? volRes.value : [];
  const statRecs = statsRes.status === 'fulfilled' ? statsRes.value : [];
  const orgRecs = orgsRes.status === 'fulfilled' ? orgsRes.value : [];

  const anyLive = Boolean(docRecs.length || volRecs.length || statRecs.length || orgRecs.length);
  if (!anyLive) {
    return { ...DEFAULT_RESOURCES, source: 'static' };
  }

  const normalizedDocs = docRecs.map(normalizeDocument);
  const govDocs = normalizedDocs.filter((d) => d.category === 'governance');
  const rdDocs = normalizedDocs.filter((d) => d.category === 'race_director' || d.category === 'series_agreement');
  const agreementDoc = normalizedDocs.find((d) => d.category === 'series_agreement');
  const groupedStats = statRecs.length ? groupStatisticsRecords(statRecs) : null;
  const groupedOrgs = orgRecs.length ? groupRunningOrganizations(orgRecs) : null;

  return {
    governanceDocuments: govDocs.length ? govDocs : DEFAULT_RESOURCES.governanceDocuments,
    raceDirectorDocuments: rdDocs.length ? rdDocs : DEFAULT_RESOURCES.raceDirectorDocuments,
    seriesAgreementPdf: agreementDoc?.url || DEFAULT_RESOURCES.seriesAgreementPdf,
    volunteerOpportunities: volRecs.length
      ? sortVolunteerOpportunities(volRecs.map(normalizeVolunteerOpportunity))
      : DEFAULT_RESOURCES.volunteerOpportunities,
    currentSeasonStandings: groupedStats
      ? groupedStats.currentSeasonStandings
      : DEFAULT_RESOURCES.currentSeasonStandings,
    previousStatisticsArchive: groupedStats
      ? groupedStats.previousStatisticsArchive
      : DEFAULT_RESOURCES.previousStatisticsArchive,
    runningOrganizations: groupedOrgs || DEFAULT_RESOURCES.runningOrganizations,
    source: 'pocketbase',
  };
}

export async function submitEventCalendar(form) {
  if (form?.honeypot) return { saved: false, source: 'honeypot' };
  if (!isPocketBaseEnabled()) return { saved: false, source: 'fallback' };
  try {
    const rec = await pb.collection('inbox_submissions').create({
      type: 'event_submission',
      status: 'pending',
      name: `${form.firstName || ''} ${form.lastName || ''}`.trim(),
      email: form.email,
      summary: form.title,
      message: form.description || '',
      contact_key: 'general',
      recipient_label: 'Run Nova Scotia — Events Calendar Team',
      details: {
        race_title: form.title,
        location: form.location,
        event_date: form.date,
        start_time: form.startTime,
        website_url: form.website || '',
        contact_first_name: form.firstName,
        contact_last_name: form.lastName,
      },
    });
    return { saved: true, id: rec.id, source: 'pocketbase' };
  } catch {
    return { saved: false, source: 'fallback' };
  }
}

export async function submitSeriesApplication(form) {
  if (form?.honeypot) return { saved: false, source: 'honeypot' };
  if (!isPocketBaseEnabled()) return { saved: false, source: 'fallback' };
  try {
    const rec = await pb.collection('inbox_submissions').create({
      type: 'series_application',
      status: 'pending',
      name: form.contactPerson,
      email: form.email,
      summary: form.raceName,
      message: form.runnerInfo || '',
      contact_key: 'road_race_series',
      recipient_label: 'Terrence Sooley — Road Race Series Coordinator',
      details: {
        race_name: form.raceName,
        location: form.location,
        start_finish_location: form.startFinish,
        average_participants: form.avgParticipants,
        participant_cap: form.participantCap || '',
        event_date: form.raceDate,
        start_time: form.startTime,
        distances: form.distances,
        series_distances: form.seriesDistances,
        course_type: form.courseType,
        years_held: form.yearsHeld,
        associated_events: form.associatedEvents,
        timing_method: form.timingMethod,
        registration_fee: form.registrationFee,
        street_address: form.streetAddress,
        city: form.city,
        province: form.province,
        postal_code: form.postalCode,
        phone: form.phone,
        website: form.website,
        apply_road_race: form.applyRoadRace === 'Yes' || form.applyRoadRace === true,
        apply_performance: form.applyPerformance === 'Yes' || form.applyPerformance === true,
        is_certified: form.isCertified === 'Yes' || form.isCertified === true,
        certification_notes: form.certExplanation || '',
        agreed_to_terms: Boolean(form.agreed),
      },
    });
    return { saved: true, id: rec.id, source: 'pocketbase' };
  } catch {
    return { saved: false, source: 'fallback' };
  }
}

export async function submitContactMessage(form) {
  if (form?.honeypot) return { saved: false, source: 'honeypot' };
  if (!isPocketBaseEnabled()) return { saved: false, source: 'fallback' };
  try {
    const rec = await pb.collection('inbox_submissions').create({
      type: 'contact',
      status: 'new',
      name: form.name,
      email: form.email,
      summary: form.recipientLabel || 'Run Nova Scotia Inquiry',
      message: form.message,
      board_member: form.recipientBoardMemberId || '',
      contact_key: form.contactKey || 'general',
      recipient_label: form.recipientLabel || 'Run Nova Scotia',
      details: {},
    });
    return { saved: true, id: rec.id, source: 'pocketbase' };
  } catch {
    return { saved: false, source: 'fallback' };
  }
}

export async function subscribeNewsletter(email, honeypot = '') {
  if (honeypot) return { saved: false, source: 'honeypot' };
  const cleanEmail = String(email || '').trim().toLowerCase();
  if (!cleanEmail) return { saved: false, source: 'invalid' };
  if (!isPocketBaseEnabled()) return { saved: false, source: 'fallback' };
  try {
    const rec = await pb.collection('inbox_submissions').create({
      type: 'newsletter',
      status: 'confirmed',
      email: cleanEmail,
      summary: 'Newsletter Subscription',
      contact_key: 'general',
      details: { active: true },
    });
    return { saved: true, id: rec.id, source: 'pocketbase' };
  } catch (err) {
    if (err?.status === 400 && err?.data?.data?.email?.code === 'validation_not_unique') {
      return { saved: true, alreadySubscribed: true, source: 'pocketbase' };
    }
    return { saved: false, source: 'fallback' };
  }
}

export async function submitVolunteerSignup(form) {
  if (form?.honeypot) return { saved: false, source: 'honeypot' };
  const eventTitle = String(form?.eventTitle || (Array.isArray(form?.selectedEvents) ? form.selectedEvents[0] : '') || '').trim();
  if (!eventTitle) return { saved: false, source: 'invalid' };
  if (!isPocketBaseEnabled()) return { saved: false, source: 'fallback' };
  try {
    const rec = await pb.collection('inbox_submissions').create({
      type: 'volunteer_signup',
      status: 'new',
      name: form.fullName,
      email: form.email,
      summary: eventTitle,
      message: form.notes || '',
      board_member: form.coordinatorId || '',
      opportunity: form.opportunityId || '',
      contact_key: form.contactKey || 'volunteer_management',
      recipient_label: 'Volunteer Management',
      details: {
        phone: form.phone || '',
        member_number: form.memberNumber || '',
        event_title: eventTitle,
        preferred_role: form.preferredRole || 'Anywhere Needed',
        shirt_size: form.shirtSize || 'Already Have RNS Shirt',
      },
    });
    return { saved: true, id: rec.id, source: 'pocketbase' };
  } catch {
    return { saved: false, source: 'fallback' };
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
  resources: DEFAULT_RESOURCES,
};
