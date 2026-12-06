import React, { useState, useEffect, Suspense, lazy } from 'react';
import Navbar from './components/Navbar';
import HeroBanner from './components/HeroBanner';
import TickerMarquee from './components/TickerMarquee';
import StatsSection from './components/StatsSection';
import AboutSection from './components/AboutSection';
import SeriesTabs from './components/SeriesTabs';
import EventExplorer from './components/EventExplorer';
import MembershipPricing from './components/MembershipPricing';
import CtaBanner from './components/CtaBanner';
import Footer from './components/Footer';
import { RnsDataProvider } from './context/RnsDataContext';

// Code-split dynamic imports for production performance
const EventModal = lazy(() => import('./components/EventModal'));
const MembershipModal = lazy(() => import('./components/MembershipModal'));
const MemberLookupModal = lazy(() => import('./components/MemberLookupModal'));
const SubmissionModals = lazy(() => import('./components/SubmissionModals'));
const CommunitySection = lazy(() => import('./components/CommunitySection'));
const ResourcesSection = lazy(() => import('./components/ResourcesSection'));
const SponsorsMarquee = lazy(() => import('./components/SponsorsMarquee'));

export default function App() {
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [isMemberLookupOpen, setIsMemberLookupOpen] = useState(false);
  const [submissionModalMode, setSubmissionModalMode] = useState(null); // 'submit-race' | 'series-application' | 'volunteer-signup' | 'contact' | null
  const [preselectedVolunteerEvent, setPreselectedVolunteerEvent] = useState('');
  const [contactTarget, setContactTarget] = useState(null);

  const handleOpenContact = (target = null) => {
    setContactTarget(target);
    setSubmissionModalMode('contact');
  };

  // Theme state: default to 'dark', or retrieve saved choice
  const [theme, setTheme] = useState(() => {
    try {
      const saved = localStorage.getItem('rns_theme');
      return saved === 'light' ? 'light' : 'dark';
    } catch (e) {
      return 'dark';
    }
  });

  // Sync theme with <html> class and localStorage
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.classList.add('light');
    }
    try {
      localStorage.setItem('rns_theme', theme);
    } catch (e) {
      // ignore
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'dark' ? 'light' : 'dark'));
  };

  const [selectedCategory, setSelectedCategory] = useState('ALL');

  const handleOpenJoinModal = (plan = null) => {
    setSelectedPlan(plan);
    setIsJoinModalOpen(true);
  };

  const handleScrollToEvents = () => {
    const el = document.getElementById('events');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleExplorePerformance = () => {
    setSelectedCategory('PERFORMANCE');
    handleScrollToEvents();
  };

  return (
    <RnsDataProvider>
    <div id="app-root" className="min-h-screen bg-slate-50 dark:bg-[#000000] text-slate-900 dark:text-slate-100 flex flex-col selection:bg-volt selection:text-black transition-colors duration-300">

      {/* Navigation Header */}
      <Navbar
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenJoinModal={() => handleOpenJoinModal()}
        onExplorePerformance={handleExplorePerformance}
        onOpenMemberLookup={() => setIsMemberLookupOpen(true)}
        onOpenSubmitRace={() => setSubmissionModalMode('submit-race')}
        onOpenSeriesApp={() => setSubmissionModalMode('series-application')}
        onOpenContact={() => handleOpenContact()}
      />

      {/* Main Content Area */}
      <main id="main-content" className="flex-1">
        {/* Athletic Hero Banner */}
        <HeroBanner
          onExploreRaces={handleScrollToEvents}
          onJoinClick={() => handleOpenJoinModal()}
          onSelectEvent={(event) => setSelectedEvent(event)}
        />

        {/* Dynamic Running Ticker */}
        <TickerMarquee />

        {/* 4-Stat Impact Counters */}
        <StatsSection />

        {/* About, Mission & Official Governance PDFs */}
        <AboutSection
          onJoinClick={() => handleOpenJoinModal()}
        />

        {/* Provincial Series Tabs (Road Race vs Performance vs Youth vs Points) */}
        <SeriesTabs
          onExploreRaces={handleScrollToEvents}
          onExplorePerformance={handleExplorePerformance}
          onJoinClick={() => handleOpenJoinModal()}
          onOpenContact={handleOpenContact}
        />

        {/* 2026/2027 Interactive Race Calendar & Filter */}
        <EventExplorer
          selectedCategory={selectedCategory}
          onSelectCategory={setSelectedCategory}
          onSelectEvent={(event) => setSelectedEvent(event)}
          onJoinClick={() => handleOpenJoinModal()}
          onOpenSubmitRace={() => setSubmissionModalMode('submit-race')}
        />

        {/* Membership Tiers, Member # Lookup & Benefits */}
        <MembershipPricing
          onSelectPlan={(plan) => handleOpenJoinModal(plan)}
          onOpenMemberLookup={() => setIsMemberLookupOpen(true)}
        />

        {/* Run Clubs, 2027 Board, Life Members & Running Organizations */}
        <Suspense fallback={<div className="py-16 text-center text-slate-400 font-athletic tracking-widest text-sm uppercase">Loading Community...</div>}>
          <CommunitySection onOpenContact={handleOpenContact} />
        </Suspense>

        {/* Volunteer Hub, Race Directors, 2001–2026 Standings Archive & Year-End Celebration */}
        <Suspense fallback={<div className="py-16 text-center text-slate-400 font-athletic tracking-widest text-sm uppercase">Loading Resources...</div>}>
          <ResourcesSection
            onOpenSubmitRace={() => setSubmissionModalMode('submit-race')}
            onOpenSeriesApp={() => setSubmissionModalMode('series-application')}
            onOpenVolunteerSignup={(eventTitle = '') => {
              setPreselectedVolunteerEvent(eventTitle);
              setSubmissionModalMode('volunteer-signup');
            }}
            onOpenContact={handleOpenContact}
          />
        </Suspense>

        {/* Sponsors & Partners Grid */}
        <Suspense fallback={null}>
          <SponsorsMarquee />
        </Suspense>

        {/* Call to Action Banner */}
        <CtaBanner
          onJoinClick={() => handleOpenJoinModal()}
          onOpenContact={handleOpenContact}
        />
      </main>

      {/* Footer */}
      <Footer
        onJoinClick={() => handleOpenJoinModal()}
        onOpenMemberLookup={() => setIsMemberLookupOpen(true)}
        onOpenSubmitRace={() => setSubmissionModalMode('submit-race')}
        onOpenSeriesApp={() => setSubmissionModalMode('series-application')}
        onOpenContact={() => handleOpenContact()}
      />

      {/* Interactive Modals (Code-Split / Loaded on Demand) */}
      <Suspense fallback={null}>
        {selectedEvent && (
          <EventModal
            event={selectedEvent}
            onClose={() => setSelectedEvent(null)}
            onJoinClick={() => handleOpenJoinModal()}
          />
        )}

        {isJoinModalOpen && (
          <MembershipModal
            plan={selectedPlan}
            isOpen={isJoinModalOpen}
            onClose={() => {
              setIsJoinModalOpen(false);
              setSelectedPlan(null);
            }}
            onOpenContact={(target) => {
              setIsJoinModalOpen(false);
              setSelectedPlan(null);
              handleOpenContact(target);
            }}
          />
        )}

        {isMemberLookupOpen && (
          <MemberLookupModal
            isOpen={isMemberLookupOpen}
            onClose={() => setIsMemberLookupOpen(false)}
            onJoinClick={() => handleOpenJoinModal()}
            onOpenContact={(target) => {
              setIsMemberLookupOpen(false);
              handleOpenContact(target);
            }}
          />
        )}

        {submissionModalMode && (
          <SubmissionModals
            key={`${submissionModalMode}-${preselectedVolunteerEvent}-${contactTarget?.contactKey || ''}-${contactTarget?.boardMemberName || ''}`}
            mode={submissionModalMode}
            preselectedVolunteerEvent={preselectedVolunteerEvent}
            contactTarget={contactTarget}
            onClose={() => {
              setSubmissionModalMode(null);
              setPreselectedVolunteerEvent('');
              setContactTarget(null);
            }}
            onSwitchMode={(nextMode) => setSubmissionModalMode(nextMode)}
          />
        )}
      </Suspense>

    </div>
    </RnsDataProvider>
  );
}
