import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { RnsDataProvider } from '../src/context/RnsDataContext';
import Navbar from '../src/components/Navbar';
import Footer from '../src/components/Footer';
import HeroBanner from '../src/components/HeroBanner';
import TickerMarquee from '../src/components/TickerMarquee';
import StatsSection from '../src/components/StatsSection';
import SponsorsMarquee from '../src/components/SponsorsMarquee';
import SubscribeCalendarModal from '../src/components/SubscribeCalendarModal';
import * as rnsApi from '../src/services/rnsApi';

describe('PocketBase-wired React components (TDD)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders PocketBase site_settings ticker items and stats when backend responds', async () => {
    vi.spyOn(rnsApi, 'fetchEvents').mockResolvedValue({ data: rnsApi.STATIC_FALLBACKS.events, source: 'pocketbase' });
    vi.spyOn(rnsApi, 'fetchCommunity').mockResolvedValue({
      clubs: rnsApi.STATIC_FALLBACKS.clubs,
      boardMembers: rnsApi.STATIC_FALLBACKS.boardMembers,
      lifeMembers: rnsApi.STATIC_FALLBACKS.lifeMembers,
      source: 'pocketbase',
    });
    vi.spyOn(rnsApi, 'fetchSponsors').mockResolvedValue({
      data: [
        {
          id: 'pb-sponsor',
          name: 'PocketBase Live Sponsor',
          tier: 'Title Partner',
          category: 'Timing',
          location: 'Halifax, NS',
          logo: 'http://127.0.0.1:8090/api/files/col/rec/logo.png',
          website: 'https://example.com',
          description: 'Live from PB',
        },
      ],
      source: 'pocketbase',
    });
    vi.spyOn(rnsApi, 'fetchMembership').mockResolvedValue({
      plans: rnsApi.STATIC_FALLBACKS.membershipPlans,
      benefits: rnsApi.STATIC_FALLBACKS.membershipBenefits,
      source: 'pocketbase',
    });
    vi.spyOn(rnsApi, 'fetchSiteSettings').mockResolvedValue({
      data: {
        ...rnsApi.DEFAULT_SITE_SETTINGS,
        tickerItems: ['LIVE POCKETBASE TICKER ITEM'],
        statsItems: [
          { value: '99+', label: 'Live PB Stat', subtext: 'From SQLite', icon: 'Award' },
        ],
      },
      source: 'pocketbase',
    });

    render(
      <RnsDataProvider>
        <TickerMarquee />
        <StatsSection />
        <SponsorsMarquee />
      </RnsDataProvider>
    );

    await waitFor(() => {
      expect(screen.getAllByText('LIVE POCKETBASE TICKER ITEM').length).toBeGreaterThan(0);
      expect(screen.getByText('Live PB Stat')).toBeInTheDocument();
      expect(screen.getByText('PocketBase Live Sponsor')).toBeInTheDocument();
    });
  });

  it('shows live PocketBase /api/events.ics URL in SubscribeCalendarModal when PocketBase is live', async () => {
    vi.spyOn(rnsApi, 'fetchEvents').mockResolvedValue({
      data: rnsApi.STATIC_FALLBACKS.events.slice(0, 5),
      source: 'pocketbase',
    });
    vi.spyOn(rnsApi, 'fetchCommunity').mockRejectedValue(new Error('skip'));
    vi.spyOn(rnsApi, 'fetchSponsors').mockRejectedValue(new Error('skip'));
    vi.spyOn(rnsApi, 'fetchMembership').mockRejectedValue(new Error('skip'));
    vi.spyOn(rnsApi, 'fetchSiteSettings').mockRejectedValue(new Error('skip'));

    render(
      <RnsDataProvider>
        <SubscribeCalendarModal isOpen={true} onClose={() => {}} />
      </RnsDataProvider>
    );

    await waitFor(() => {
      expect(screen.getByText(/All 5 events across Nova Scotia/i)).toBeInTheDocument();
      const input = screen.getByRole('textbox');
      expect(input.value).toContain('/api/events.ics');
    });
  });

  it('guards Navbar logo onError against infinite reload flicker loops', () => {
    render(<Navbar theme="dark" onToggleTheme={() => {}} onOpenJoinModal={() => {}} />);
    const logo = screen.getByAltText('Run Nova Scotia');
    // First error tries root fallback once
    fireEvent.error(logo);
    expect(logo.dataset.fallbackApplied).toBe('1');
    expect(logo.getAttribute('src')).toBe('/images/rns-logo.png');
    // Second error hides image instead of endlessly reloading
    fireEvent.error(logo);
    expect(logo.style.display).toBe('none');
    // Third error stays hidden and does not mutate src again
    fireEvent.error(logo);
    expect(logo.getAttribute('src')).toBe('/images/rns-logo.png');
  });

  it('applies sticky header scroll hysteresis without changing header vertical padding', () => {
    render(<Navbar theme="dark" onToggleTheme={() => {}} onOpenJoinModal={() => {}} />);
    const header = document.getElementById('main-header');
    expect(header.className).toContain('py-3.5');
    expect(header.className).not.toContain('transition-all');

    // Scroll down past 50px -> enters scrolled state
    Object.defineProperty(window, 'scrollY', { value: 60, writable: true, configurable: true });
    fireEvent.scroll(window);
    expect(header.className).toContain('backdrop-blur-md');
    expect(header.className).toContain('py-3.5');

    // Scroll to 35px (inside hysteresis band 20..50) -> stays scrolled, no flicker
    Object.defineProperty(window, 'scrollY', { value: 35, writable: true, configurable: true });
    fireEvent.scroll(window);
    expect(header.className).toContain('backdrop-blur-md');

    // Scroll below 20px -> exits scrolled state
    Object.defineProperty(window, 'scrollY', { value: 10, writable: true, configurable: true });
    fireEvent.scroll(window);
    expect(header.className).toContain('backdrop-blur-sm');
  });

  it('guards Footer logo onError against infinite reload loops', () => {
    render(<Footer onJoinClick={() => {}} />);
    const logo = screen.getByAltText('Run Nova Scotia');
    fireEvent.error(logo);
    expect(logo.dataset.fallbackApplied).toBe('1');
    expect(logo.getAttribute('src')).toBe('/images/rns-logo.png');
    fireEvent.error(logo);
    expect(logo.style.display).toBe('none');
  });

  it('guards HeroBanner flag onError handlers so fallback only applies once', () => {
    render(
      <RnsDataProvider>
        <HeroBanner onExploreRaces={() => {}} onJoinClick={() => {}} onSelectEvent={() => {}} />
      </RnsDataProvider>
    );
    const nsFlag = screen.getByAltText('Flag of Nova Scotia');
    fireEvent.error(nsFlag);
    expect(nsFlag.dataset.fallbackApplied).toBe('1');
    expect(nsFlag.getAttribute('src')).toContain('Flag_of_Nova_Scotia.svg');

    // Subsequent error does not loop or alter fallback
    const srcAfterFirst = nsFlag.getAttribute('src');
    fireEvent.error(nsFlag);
    expect(nsFlag.getAttribute('src')).toBe(srcAfterFirst);
  });
});
