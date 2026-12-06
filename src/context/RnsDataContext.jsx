import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  fetchEvents,
  fetchCommunity,
  fetchSponsors,
  fetchMembership,
  fetchSiteSettings,
  fetchResources,
  STATIC_FALLBACKS,
} from '../services/rnsApi';
import { isPocketBaseEnabled } from '../lib/pocketbase';

const RnsDataContext = createContext(null);

export function RnsDataProvider({ children }) {
  const [events, setEvents] = useState(STATIC_FALLBACKS.events);
  const [clubs, setClubs] = useState(STATIC_FALLBACKS.clubs);
  const [boardMembers, setBoardMembers] = useState(STATIC_FALLBACKS.boardMembers);
  const [lifeMembers, setLifeMembers] = useState(STATIC_FALLBACKS.lifeMembers);
  const [sponsors, setSponsors] = useState(STATIC_FALLBACKS.sponsors);
  const [membershipPlans, setMembershipPlans] = useState(STATIC_FALLBACKS.membershipPlans);
  const [membershipBenefits, setMembershipBenefits] = useState(STATIC_FALLBACKS.membershipBenefits);
  const [siteSettings, setSiteSettings] = useState(STATIC_FALLBACKS.siteSettings);
  const [resources, setResources] = useState(STATIC_FALLBACKS.resources);

  const [isPocketBaseLive, setIsPocketBaseLive] = useState(false);
  const [loading, setLoading] = useState(isPocketBaseEnabled());

  const loadAll = useCallback(async () => {
    if (!isPocketBaseEnabled()) {
      setLoading(false);
      return;
    }

    setLoading(true);
    let anyLive = false;

    const results = await Promise.allSettled([
      fetchEvents(),
      fetchCommunity(),
      fetchSponsors(),
      fetchMembership(),
      fetchSiteSettings(),
      fetchResources(),
    ]);

    const [eventsRes, communityRes, sponsorsRes, membershipRes, settingsRes, resourcesRes] = results;

    if (eventsRes.status === 'fulfilled' && eventsRes.value) {
      setEvents(eventsRes.value.data);
      if (eventsRes.value.source === 'pocketbase') anyLive = true;
    }
    if (communityRes.status === 'fulfilled' && communityRes.value) {
      setClubs(communityRes.value.clubs);
      setBoardMembers(communityRes.value.boardMembers);
      setLifeMembers(communityRes.value.lifeMembers);
      if (communityRes.value.source === 'pocketbase') anyLive = true;
    }
    if (sponsorsRes.status === 'fulfilled' && sponsorsRes.value) {
      setSponsors(sponsorsRes.value.data);
      if (sponsorsRes.value.source === 'pocketbase') anyLive = true;
    }
    if (membershipRes.status === 'fulfilled' && membershipRes.value) {
      setMembershipPlans(membershipRes.value.plans);
      setMembershipBenefits(membershipRes.value.benefits);
      if (membershipRes.value.source === 'pocketbase') anyLive = true;
    }
    if (settingsRes.status === 'fulfilled' && settingsRes.value) {
      setSiteSettings(settingsRes.value.data);
      if (settingsRes.value.source === 'pocketbase') anyLive = true;
    }
    if (resourcesRes.status === 'fulfilled' && resourcesRes.value) {
      setResources(resourcesRes.value);
      if (resourcesRes.value.source === 'pocketbase') anyLive = true;
    }

    setIsPocketBaseLive(anyLive);
    setLoading(false);
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  return (
    <RnsDataContext.Provider
      value={{
        events,
        clubs,
        boardMembers,
        lifeMembers,
        sponsors,
        membershipPlans,
        membershipBenefits,
        siteSettings,
        resources,
        isPocketBaseLive,
        loading,
        refresh: loadAll,
      }}
    >
      {children}
    </RnsDataContext.Provider>
  );
}

export function useRnsData() {
  const ctx = useContext(RnsDataContext);
  if (!ctx) {
    return {
      ...STATIC_FALLBACKS,
      isPocketBaseLive: false,
      loading: false,
      refresh: () => {},
    };
  }
  return ctx;
}
