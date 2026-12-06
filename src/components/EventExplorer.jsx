import React, { useState, useMemo, useEffect } from 'react';
import { 
  Search, 
  MapPin, 
  Calendar, 
  ChevronRight,
  ChevronLeft,
  ExternalLink, 
  SlidersHorizontal,
  Clock,
  CheckCircle,
  Trophy,
  Flame,
  Layers,
  Car,
  Link,
  CalendarPlus,
  PlusCircle
} from 'lucide-react';
import { isEventPending, getEventDaysDelta, getEventRelativeTime, getEventRelativeTimeCompact, addUtmParams } from '../data/eventsData';
import { useEvents } from '../hooks/useEvents';
import SubscribeCalendarModal from './SubscribeCalendarModal';
import { formatTodayDate } from '../utils/seasonUtils';

export default function EventExplorer({ 
  onSelectEvent, 
  onJoinClick,
  onOpenSubmitRace,
  selectedCategory: externalCategory,
  onSelectCategory
}) {
  const { events: eventsData } = useEvents();
  const todayFormatted = formatTodayDate();

  const availableYears = useMemo(() => {
    const years = Array.from(new Set(eventsData.map((e) => e.year).filter(Boolean))).sort((a, b) => a - b);
    return years.length ? years : [new Date().getFullYear()];
  }, [eventsData]);

  const yearFilters = useMemo(
    () => [
      { value: 'ALL', label: 'All Seasons' },
      ...availableYears.map((y) => ({ value: String(y), label: `${y} Season` })),
    ],
    [availableYears]
  );

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedDistance, setSelectedDistance] = useState('ALL');
  const [selectedRegion, setSelectedRegion] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL'); // Default to 'ALL' (pending first) so full calendar is shown
  const [selectedYear, setSelectedYear] = useState('ALL'); // Default to 'ALL' so all 67 events are complete by default
  const [selectedSource, setSelectedSource] = useState('ALL'); // 'ALL', 'Run Nova Scotia', 'Atlantic Chip', 'Route 541', 'Race Roster'
  const [isSubscribeModalOpen, setIsSubscribeModalOpen] = useState(false);

  const sourceFilters = [
    { value: 'ALL', label: 'All Sources' },
    { value: 'Run Nova Scotia', label: 'Run NS Calendar' },
    { value: 'Atlantic Chip', label: 'Atlantic Chip' },
    { value: 'Route 541', label: 'Route 541' },
    { value: 'Race Roster', label: 'Race Roster' }
  ];
  
  // Controlled or uncontrolled category state ('ALL', 'PERFORMANCE', 'NORMAL', 'EXTRA')
  const [internalCategory, setInternalCategory] = useState('ALL');
  const selectedCategory = externalCategory !== undefined ? externalCategory : internalCategory;
  const setSelectedCategory = onSelectCategory || setInternalCategory;

  const distanceFilters = ['ALL', '5K', '10K', 'Half Marathon', 'Full Marathon'];
  const regionFilters = [
    { value: 'ALL', label: 'All Nova Scotia' },
    { value: 'Halifax Metro', label: 'Halifax Metro' },
    { value: 'South Shore', label: 'South Shore' },
    { value: 'Annapolis Valley', label: 'Annapolis Valley' },
    { value: 'Cape Breton', label: 'Cape Breton' },
    { value: 'Northern NS', label: 'Northern NS' }
  ];

  // Separate and sort events: Pending events first (soonest first), then past events (most recent first)
  const { filteredEvents, pendingCount, pastCount, yearCounts, countPerformance, countNormal, countExtra } = useMemo(() => {
    let pending = [];
    let past = [];
    const countsByYear = {};

    eventsData.forEach(event => {
      if (event.year) {
        countsByYear[event.year] = (countsByYear[event.year] || 0) + 1;
      }

      const isPending = isEventPending(event.isoDate);
      if (isPending) {
        pending.push(event);
      } else {
        past.push(event);
      }
    });

    // Sort pending: soonest date first
    pending.sort((a, b) => new Date(a.isoDate) - new Date(b.isoDate));

    // Sort past: most recently completed first
    past.sort((a, b) => new Date(b.isoDate) - new Date(a.isoDate));

    let combined = [];
    if (statusFilter === 'PENDING') {
      combined = pending;
    } else if (statusFilter === 'PAST') {
      combined = past;
    } else {
      // Default: ALL (Still pending events FIRST, followed by past events)
      combined = [...pending, ...past];
    }

    // Apply filters
    const filtered = combined.filter(event => {
      // Year filter
      const matchYear = selectedYear === 'ALL' || String(event.year) === selectedYear;

      // Category filter ('NORMAL', 'PERFORMANCE', 'EXTRA')
      const matchCategory = selectedCategory === 'ALL' || event.category === selectedCategory;

      // Search text match
      const searchLower = searchTerm.toLowerCase();
      const matchSearch = 
        event.name.toLowerCase().includes(searchLower) ||
        event.location.toLowerCase().includes(searchLower) ||
        event.organizer.toLowerCase().includes(searchLower) ||
        (event.type && event.type.toLowerCase().includes(searchLower)) ||
        (event.description && event.description.toLowerCase().includes(searchLower)) ||
        String(event.year).includes(searchTerm);

      // Distance match
      const matchDistance = selectedDistance === 'ALL' || 
        event.distances.some(d => d.toLowerCase().includes(selectedDistance.toLowerCase()));

      // Region match
      const matchRegion = selectedRegion === 'ALL' || event.region === selectedRegion;

      // Source match (Run NS, Atlantic Chip, Route 541)
      const matchSource = selectedSource === 'ALL' || (event.source || 'Run Nova Scotia') === selectedSource;

      return matchYear && matchCategory && matchSearch && matchDistance && matchRegion && matchSource;
    });

    // Season-scoped counts for status and category buttons
    const seasonEvents = eventsData.filter(e => selectedYear === 'ALL' || String(e.year) === selectedYear);
    const seasonPendingCount = seasonEvents.filter(e => isEventPending(e.isoDate)).length;
    const seasonPastCount = seasonEvents.filter(e => !isEventPending(e.isoDate)).length;
    const perfCount = seasonEvents.filter(e => e.category === 'PERFORMANCE').length;
    const normCount = seasonEvents.filter(e => e.category === 'NORMAL').length;
    const extCount = seasonEvents.filter(e => e.category === 'EXTRA').length;

    return { 
      filteredEvents: filtered, 
      pendingCount: seasonPendingCount, 
      pastCount: seasonPastCount,
      totalPendingCount: pending.length,
      yearCounts: countsByYear,
      countPerformance: perfCount,
      countNormal: normCount,
      countExtra: extCount
    };
  }, [eventsData, searchTerm, selectedDistance, selectedRegion, statusFilter, selectedYear, selectedCategory, selectedSource]);

  // Display mode / Page size: 'ALL' shows complete calendar without truncation, or 12 / 24 per page
  const [pageSize, setPageSize] = useState('ALL');
  const [currentPage, setCurrentPage] = useState(1);

  // Automatically reset to Page 1 when any filter or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedDistance, selectedRegion, statusFilter, selectedYear, selectedCategory, selectedSource, pageSize]);

  const effectivePageSize = pageSize === 'ALL' ? Math.max(filteredEvents.length, 1) : Number(pageSize);
  const totalPages = Math.ceil(filteredEvents.length / effectivePageSize) || 1;
  const clampedPage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (clampedPage - 1) * effectivePageSize;
  const endIndex = Math.min(startIndex + effectivePageSize, filteredEvents.length);
  const paginatedEvents = filteredEvents.slice(startIndex, endIndex);

  const handlePageChange = (newPage) => {
    const target = Math.min(Math.max(1, newPage), totalPages);
    setCurrentPage(target);
    const container = document.getElementById('events');
    if (container) {
      container.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section id="events" className="py-24 bg-white dark:bg-[#040b17] relative transition-colors duration-300">
      <div id="events-container" className="max-w-7xl mx-auto px-4 sm:px-8">
        
        {/* Section Header (Zunzo Style) */}
        <div id="events-header" className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-6">
          <div id="events-header-text">
            <div id="events-header-eyebrow" className="inline-flex items-center space-x-2 text-ocean dark:text-volt text-xs sm:text-sm font-athletic font-bold uppercase tracking-widest mb-2">
              <span className="w-8 h-0.5 bg-ocean dark:bg-volt" />
              <span>Provincial Series Calendar</span>
            </div>
            <h2 id="events-title" className="text-3xl sm:text-5xl font-athletic font-bold uppercase tracking-tight text-slate-900 dark:text-white">
              <a 
                id="events-title-link" 
                href="#events" 
                className="group inline-flex items-center gap-2.5 hover:text-ocean dark:hover:text-volt transition-colors cursor-pointer"
                title="Direct link to Nova Scotia Road Race Calendar section (#events)"
              >
                <span>Nova Scotia Road <span className="text-ocean dark:text-volt">Race Calendar</span></span>
                <Link className="w-5 h-5 sm:w-6 sm:h-6 text-slate-400 group-hover:text-ocean dark:group-hover:text-volt opacity-40 group-hover:opacity-100 transition-opacity flex-shrink-0" />
              </a>
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <a 
                id="events-header-direct-link" 
                href="#events" 
                className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 bg-slate-100 hover:bg-slate-200 dark:bg-dark-800 dark:hover:bg-dark-750 text-slate-600 dark:text-slate-300 hover:text-ocean dark:hover:text-volt rounded text-xs font-mono border border-slate-200 dark:border-dark-700 transition-colors shadow-sm cursor-pointer"
                title="Direct anchor link to Nova Scotia Road Race Calendar section (#events)"
              >
                <Link className="w-3 h-3 text-ocean dark:text-volt" />
                <span>#events</span>
              </a>
              <span
                id="events-today-date-badge"
                className="inline-flex items-center space-x-1.5 px-2.5 py-0.5 bg-slate-100 dark:bg-dark-800 text-slate-700 dark:text-slate-300 rounded text-xs font-mono border border-slate-200 dark:border-dark-700"
              >
                <Calendar className="w-3 h-3 text-ocean dark:text-volt" />
                <span>Today: {todayFormatted}</span>
              </span>
            </div>
            <p id="events-subtitle" className="text-slate-600 dark:text-slate-400 text-sm sm:text-base mt-2 max-w-2xl">
              Sanctioned events across <strong className="text-slate-900 dark:text-white">{availableYears.join(' & ')}</strong>. 
              Ordered with <strong className="text-ocean dark:text-volt">still pending / upcoming races first</strong>, 
              followed by completed events.
            </p>
          </div>

          {/* Status & Season Badges & Subscribe Action */}
          <div id="events-header-badges" className="flex flex-wrap items-center gap-2 text-xs uppercase font-athletic tracking-wider">
            <button
              id="btn-subscribe-calendar"
              onClick={() => setIsSubscribeModalOpen(true)}
              className="px-3.5 py-1.5 bg-volt hover:bg-[#e5d800] text-black border border-volt rounded-lg flex items-center space-x-1.5 font-bold shadow-sm transition-all cursor-pointer hover:scale-[1.02] active:scale-[0.98]"
              title={`Subscribe to all ${eventsData.length} races with automatic live updates in Google, Apple, or Outlook`}
            >
              <CalendarPlus className="w-3.5 h-3.5 text-black" />
              <span>Subscribe to All Races</span>
            </button>
            {onOpenSubmitRace && (
              <button
                id="btn-events-submit-race"
                onClick={onOpenSubmitRace}
                className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 dark:bg-dark-800 dark:hover:bg-dark-700 text-white border border-slate-700 dark:border-dark-600 rounded-lg flex items-center space-x-1.5 font-bold shadow-sm transition-all cursor-pointer"
              >
                <PlusCircle className="w-3.5 h-3.5 text-volt" />
                <span>Submit a Race</span>
              </button>
            )}
            <span id="badge-total-count" className="px-3 py-1.5 bg-slate-100 dark:bg-dark-800 text-slate-900 dark:text-white border border-slate-200 dark:border-dark-700 rounded-lg flex items-center space-x-1.5 font-bold shadow-sm">
              <span>{eventsData.length} Total Races</span>
            </span>
            <span id="badge-upcoming-count" className="px-3 py-1.5 bg-volt/20 text-slate-950 dark:text-volt border border-volt/60 dark:border-volt/40 rounded-lg flex items-center space-x-1.5 font-bold shadow-sm">
              <Flame className="w-3.5 h-3.5 text-ocean dark:text-volt" />
              <span>{pendingCount} Upcoming</span>
            </span>
            {availableYears.map((yr, idx) => (
              <span
                key={yr}
                id={`badge-${yr}-count`}
                className={`px-3 py-1.5 bg-slate-100 dark:bg-dark-800 border border-slate-200 dark:border-dark-700 rounded-lg flex items-center space-x-1.5 font-semibold ${
                  idx === availableYears.length - 1 ? 'text-ocean dark:text-volt' : 'text-slate-700 dark:text-slate-300'
                }`}
              >
                <span>{yearCounts[yr] || 0} Races in {yr}</span>
              </span>
            ))}
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div id="events-filter-bar" className="bg-slate-50 dark:bg-dark-850 border border-slate-200 dark:border-dark-750 p-4 sm:p-5 rounded-2xl mb-10 shadow-lg dark:shadow-2xl space-y-4">
          
          {/* Row 1: Year Selector & Status Filter Tabs */}
          <div id="events-filter-row-1" className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-dark-750">
            
            {/* Season Selector */}
            <div id="events-season-selector" className="flex items-center space-x-2">
              <span className="text-xs uppercase tracking-wider font-athletic text-slate-500 dark:text-slate-400 font-semibold mr-1 flex items-center space-x-1">
                <Layers className="w-3.5 h-3.5 text-ocean dark:text-volt" />
                <span>Season:</span>
              </span>
              {yearFilters.map((y) => (
                <button
                  key={y.value}
                  id={`season-filter-btn-${y.value.toLowerCase()}`}
                  onClick={() => setSelectedYear(y.value)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-athletic uppercase tracking-wider font-bold transition-all cursor-pointer ${
                    selectedYear === y.value
                      ? 'bg-volt text-black shadow-md'
                      : 'bg-white dark:bg-dark-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-300 dark:border-dark-700 shadow-sm'
                  }`}
                >
                  {y.label}
                </button>
              ))}
            </div>

            {/* Status Filter */}
            <div id="events-status-selector" className="flex items-center space-x-2">
              <span className="text-xs uppercase tracking-wider font-athletic text-slate-500 dark:text-slate-400 font-semibold mr-1">
                Status:
              </span>
              <button
                id="status-filter-btn-all"
                onClick={() => setStatusFilter('ALL')}
                className={`px-3 py-1.5 rounded-lg text-xs font-athletic uppercase tracking-wider font-semibold transition-all cursor-pointer ${
                  statusFilter === 'ALL'
                    ? 'bg-volt text-black shadow-md font-bold'
                    : 'bg-white dark:bg-dark-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-300 dark:border-dark-700 shadow-sm'
                }`}
              >
                All (Pending First)
              </button>
              <button
                id="status-filter-btn-pending"
                onClick={() => setStatusFilter('PENDING')}
                className={`px-3 py-1.5 rounded-lg text-xs font-athletic uppercase tracking-wider font-semibold transition-all flex items-center space-x-1.5 cursor-pointer ${
                  statusFilter === 'PENDING'
                    ? 'bg-volt text-black shadow-md font-bold'
                    : 'bg-white dark:bg-dark-800 text-ocean dark:text-volt hover:text-slate-900 dark:hover:text-white border border-slate-300 dark:border-dark-700 shadow-sm'
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-volt" />
                <span>Upcoming ({pendingCount})</span>
              </button>
              <button
                id="status-filter-btn-past"
                onClick={() => setStatusFilter('PAST')}
                className={`px-3 py-1.5 rounded-lg text-xs font-athletic uppercase tracking-wider font-semibold transition-all cursor-pointer ${
                  statusFilter === 'PAST'
                    ? 'bg-slate-800 text-white dark:bg-dark-700 dark:text-white border border-slate-700 dark:border-dark-600 shadow-md font-bold'
                    : 'bg-white dark:bg-dark-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white border border-slate-300 dark:border-dark-700 shadow-sm'
                }`}
              >
                Past ({pastCount})
              </button>
            </div>

            {/* Source Filter */}
            <div id="events-source-selector" className="flex items-center space-x-1.5 flex-wrap gap-y-1">
              <span className="text-xs uppercase tracking-wider font-athletic text-slate-500 dark:text-slate-400 font-semibold mr-1">
                Source:
              </span>
              {sourceFilters.map((s) => (
                <button
                  key={s.value}
                  id={`source-filter-btn-${s.value.toLowerCase().replace(/\s+/g, '-')}`}
                  onClick={() => setSelectedSource(s.value)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-athletic uppercase tracking-wider font-semibold transition-all cursor-pointer ${
                    selectedSource === s.value
                      ? 'bg-volt text-black shadow-md font-bold'
                      : 'bg-white dark:bg-dark-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-300 dark:border-dark-700 shadow-sm'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

          </div>

          {/* Row 2: Search and Region Grid */}
          <div id="events-filter-row-2" className="grid grid-cols-1 md:grid-cols-12 gap-4">
            
            {/* Search Input */}
            <div id="events-search-wrapper" className="md:col-span-6 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="events-search-input"
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search race title, town, year, or organizer..."
                className="w-full pl-10 pr-4 py-2.5 bg-white dark:bg-dark-900 border border-slate-300 dark:border-dark-700 rounded-lg text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:border-ocean dark:focus:border-volt transition-colors shadow-sm"
              />
              {searchTerm && (
                <button 
                  id="events-search-clear-btn"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-800 dark:hover:text-white"
                >
                  Clear
                </button>
              )}
            </div>

            {/* Region Select */}
            <div id="events-region-wrapper" className="md:col-span-6 flex items-center space-x-2">
              <MapPin className="w-4 h-4 text-ocean dark:text-volt flex-shrink-0 hidden sm:block" />
              <select
                id="events-region-select"
                value={selectedRegion}
                onChange={(e) => setSelectedRegion(e.target.value)}
                className="w-full px-3 py-2.5 bg-white dark:bg-dark-900 border border-slate-300 dark:border-dark-700 rounded-lg text-sm text-slate-900 dark:text-white focus:outline-none focus:border-ocean dark:focus:border-volt transition-colors shadow-sm"
              >
                {regionFilters.map((r) => (
                  <option key={r.value} value={r.value} className="bg-white dark:bg-dark-900 text-slate-900 dark:text-white">
                    {r.label}
                  </option>
                ))}
              </select>
            </div>

          </div>

          {/* Row 3: Category / Series Selector */}
          <div id="events-category-filters" className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-200 dark:border-dark-800">
            <span className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 font-athletic mr-2 flex items-center space-x-1">
              <Trophy className="w-3.5 h-3.5 text-ocean dark:text-volt" />
              <span>Series / Category:</span>
            </span>
            {[
              { value: 'ALL', label: 'All Events' },
              { value: 'PERFORMANCE', label: 'Performance Series (Dr. Jeff Ratushny)', count: countPerformance },
              { value: 'NORMAL', label: 'Road Race Series', count: countNormal },
              { value: 'EXTRA', label: 'Special & Fun Events', count: countExtra }
            ].map((cat) => (
              <button
                key={cat.value}
                id={`category-filter-btn-${cat.value.toLowerCase()}`}
                onClick={() => setSelectedCategory(cat.value)}
                className={`px-3 py-1 rounded text-xs font-athletic uppercase tracking-wider font-semibold transition-all cursor-pointer flex items-center space-x-1.5 ${
                  selectedCategory === cat.value
                    ? 'bg-volt text-black shadow-md font-bold'
                    : 'bg-white dark:bg-dark-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-300 dark:border-dark-700 shadow-sm'
                }`}
              >
                {cat.value === 'PERFORMANCE' && <Trophy className="w-3 h-3 text-black" />}
                <span>{cat.label}</span>
                {cat.count !== undefined && (
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono font-bold ${
                    selectedCategory === cat.value ? 'bg-black/15 text-black' : 'bg-slate-100 dark:bg-dark-900 text-slate-500'
                  }`}>
                    {cat.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          {/* Row 4: Distance Filter Badges */}
          <div id="events-distance-filters" className="flex flex-wrap items-center gap-2 pt-1 border-t border-slate-200 dark:border-dark-800">
            <span className="text-xs uppercase tracking-wider text-slate-500 dark:text-slate-400 font-athletic mr-2 flex items-center space-x-1">
              <SlidersHorizontal className="w-3.5 h-3.5 text-ocean dark:text-volt" />
              <span>Distance:</span>
            </span>
            {distanceFilters.map((dist) => (
              <button
                key={dist}
                id={`distance-filter-btn-${dist.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}
                onClick={() => setSelectedDistance(dist)}
                className={`px-3 py-1 rounded text-xs font-athletic uppercase tracking-wider font-semibold transition-all cursor-pointer ${
                  selectedDistance === dist
                    ? 'bg-volt text-black shadow-md'
                    : 'bg-white dark:bg-dark-800 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-300 dark:border-dark-700 shadow-sm'
                }`}
              >
                {dist}
              </button>
            ))}
          </div>
        </div>

        {/* Events Grid */}
        {filteredEvents.length === 0 ? (
          <div id="events-empty-state" className="bg-slate-50 dark:bg-dark-850 border border-slate-200 dark:border-dark-750 rounded-2xl p-12 text-center max-w-lg mx-auto shadow-xl dark:shadow-2xl">
            <p className="text-slate-800 dark:text-slate-300 font-athletic text-lg uppercase">No races match your filters</p>
            <p className="text-xs text-slate-500 mt-1">Try resetting the series, season, status, or search terms.</p>
            <button
              id="events-reset-filters-btn"
              onClick={() => {
                setSearchTerm('');
                setSelectedDistance('ALL');
                setSelectedRegion('ALL');
                setStatusFilter('PENDING');
                setSelectedCategory('ALL');
                setSelectedYear(defaultYear);
              }}
              className="mt-4 px-4 py-2 bg-volt hover:bg-[#e5d800] text-black text-xs font-athletic font-bold uppercase tracking-wider rounded cursor-pointer shadow-md"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="space-y-8">
            <div id="events-grid" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {paginatedEvents.map((race) => {
              const pending = isEventPending(race.isoDate);
              const daysDelta = getEventDaysDelta(race.isoDate);

              return (
                <div 
                  key={race.id}
                  id={`event-card-${race.id}`}
                  onClick={() => onSelectEvent(race)}
                  className={`group relative rounded-2xl overflow-hidden transition-all duration-300 flex flex-col justify-between transform hover:-translate-y-1 border cursor-pointer ${
                    pending 
                      ? 'bg-white hover:bg-slate-50 dark:bg-dark-850 dark:hover:bg-dark-800 border-2 border-ocean/40 hover:border-ocean dark:border-volt/60 dark:hover:border-volt shadow-lg dark:shadow-[0_0_25px_rgba(254,240,0,0.22)]' 
                      : 'bg-slate-50 hover:bg-white dark:bg-dark-900/90 dark:hover:bg-dark-850 border border-slate-200 dark:border-dark-750/80 opacity-90 hover:opacity-100 shadow-md'
                  }`}
                >
                  {/* Top Image & Status Ribbons */}
                  <div id={`event-card-media-${race.id}`} className="relative h-48 rounded-t-2xl overflow-hidden">
                    <img 
                      id={`event-card-image-${race.id}`}
                      src={race.image} 
                      alt={race.name}
                      className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${
                        pending 
                          ? 'filter brightness-90 contrast-110' 
                          : 'filter grayscale-[40%] brightness-75 contrast-100'
                      }`}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-transparent" />

                    {/* Top Left: Date Ribbon with Year */}
                    <div id={`event-card-date-${race.id}`} className="absolute top-3 left-3 bg-[#040b16]/90 backdrop-blur-sm border border-dark-650 text-white px-3 py-1.5 rounded-lg flex items-center space-x-2 shadow-sm">
                      <Calendar className={`w-3.5 h-3.5 ${pending ? 'text-volt' : 'text-slate-400'}`} />
                      <span className="text-xs font-athletic font-bold uppercase tracking-wider">
                        {race.date.split(',')[0]} • {race.date.split(',')[1]}
                      </span>
                    </div>

                    {/* Top Right: Year & Status Badge */}
                    <div className="absolute top-3 right-3 flex flex-col items-end gap-1">
                      {/* Year pill */}
                      <span className="px-2 py-0.5 bg-black/80 text-volt border border-volt/40 rounded text-[10px] font-athletic font-bold tracking-wider uppercase">
                        {race.year} Season
                      </span>

                      {/* Performance Series Ribbon */}
                      {race.category === 'PERFORMANCE' && (
                        <div className="bg-ocean dark:bg-volt text-white dark:text-black font-athletic font-bold px-2 py-0.5 rounded text-[10px] uppercase tracking-wider flex items-center space-x-1 shadow">
                          <Trophy className="w-3 h-3 text-white dark:text-black" />
                          <span>Performance Series</span>
                        </div>
                      )}

                      {pending ? (
                        <div 
                          id={`event-card-countdown-${race.id}`}
                          className="bg-volt text-black px-2.5 py-0.5 rounded text-[11px] font-athletic font-bold uppercase tracking-wider shadow flex items-center space-x-1"
                          title={`Happening ${getEventRelativeTime(race.isoDate)}`}
                        >
                          <span className="w-1.5 h-1.5 rounded-full bg-black animate-pulse" />
                          <span>
                            {getEventRelativeTimeCompact(race.isoDate)}
                          </span>
                        </div>
                      ) : (
                        <div className="bg-dark-900/95 text-slate-400 border border-dark-650 px-2 py-0.5 rounded text-[10px] font-athletic uppercase tracking-wider flex items-center space-x-1 shadow-sm">
                          <CheckCircle className="w-3 h-3 text-slate-500" />
                          <span>Past Event</span>
                        </div>
                      )}

                      {/* Custom Race Badge (BQ, Heritage, etc.) */}
                      {race.badge && race.badge !== 'Past Event' && (
                        <div className="bg-black/80 text-slate-200 border border-dark-700 px-2 py-0.5 rounded text-[10px] font-athletic uppercase tracking-wider">
                          {race.badge}
                        </div>
                      )}
                    </div>

                    {/* Region Location Pill with Google Maps Deeplink */}
                    <a
                      id={`event-card-location-${race.id}`}
                      href={race.mapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(race.location + ', Nova Scotia')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => e.stopPropagation()}
                      className="absolute bottom-2 left-3 flex items-center space-x-1 text-xs text-slate-200 hover:text-volt bg-black/75 hover:bg-black/90 backdrop-blur-sm px-2.5 py-1 rounded transition-colors cursor-pointer border border-white/10"
                      title="Open location in Google Maps"
                    >
                      <MapPin className={`w-3 h-3 ${pending ? 'text-volt' : 'text-slate-400'}`} />
                      <span>{race.location}</span>
                      <ExternalLink className="w-2.5 h-2.5 opacity-60 ml-0.5" />
                    </a>

                    {/* Watermark label for past events */}
                    {!pending && (
                      <div className="absolute bottom-2 right-3 px-2 py-0.5 bg-black/80 text-slate-300 text-[10px] font-athletic uppercase tracking-wider rounded border border-white/10">
                        {race.year} Completed
                      </div>
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <div className="flex items-center justify-between mb-1.5 flex-wrap gap-1">
                        <div className="flex items-center space-x-1.5 flex-wrap">
                          <span className="text-[11px] uppercase font-athletic tracking-wider font-semibold text-ocean dark:text-volt">
                            {race.type}
                          </span>
                          {race.category === 'PERFORMANCE' && (
                            <span className="px-1.5 py-0.2 bg-ocean/10 dark:bg-volt/15 text-ocean dark:text-volt border border-ocean/30 dark:border-volt/30 rounded text-[9px] font-athletic font-bold uppercase tracking-wider flex items-center space-x-1">
                              <span>Dr. Jeff Ratushny</span>
                            </span>
                          )}
                          {race.source === 'Atlantic Chip' && (
                            <span className="px-1.5 py-0.5 bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/30 rounded text-[9px] font-athletic font-bold uppercase tracking-wider">
                              Atlantic Chip
                            </span>
                          )}
                          {race.source === 'Route 541' && (
                            <span className="px-1.5 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 rounded text-[9px] font-athletic font-bold uppercase tracking-wider">
                              Route 541
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                          Year: {race.year}
                        </span>
                      </div>

                      <h3 id={`event-card-title-${race.id}`} className={`text-xl font-athletic font-bold transition-colors uppercase tracking-wide leading-tight ${
                        pending 
                          ? 'text-slate-900 group-hover:text-ocean dark:text-white dark:group-hover:text-volt' 
                          : 'text-slate-800 dark:text-slate-200'
                      }`}>
                        {race.name}
                      </h3>

                      <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2 mt-2 leading-relaxed">
                        {race.description}
                      </p>
                    </div>

                    {/* Distances and Course details */}
                    <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-dark-750">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400">Distances:</span>
                        <div className="flex flex-wrap gap-1 justify-end">
                          {race.distances.map((dist, i) => (
                            <span 
                              key={i} 
                              className={`px-2 py-0.5 text-[11px] font-mono rounded ${
                                pending 
                                  ? 'bg-slate-100 dark:bg-dark-900 border border-slate-200 dark:border-dark-700 text-ocean dark:text-volt font-medium' 
                                  : 'bg-slate-200/80 dark:bg-dark-950 border border-slate-300 dark:border-dark-750 text-slate-600 dark:text-slate-400'
                              }`}
                            >
                              {dist}
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400 flex items-center space-x-1">
                          <Car className="w-3.5 h-3.5 text-ocean dark:text-volt" />
                          <span>Drive (Hfx/Dart):</span>
                        </span>
                        <a
                          id={`event-card-drive-link-${race.id}`}
                          href={race.mapsUrl || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(race.location + ', Nova Scotia')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-slate-700 dark:text-slate-300 hover:text-ocean dark:hover:text-volt font-medium text-right text-[11px] underline decoration-dotted flex items-center space-x-1 cursor-pointer transition-colors"
                          title="Open route in Google Maps"
                        >
                          <span>{race.driveTimeFromHalifax || '1 hr (tentative - needs confirm)'}</span>
                          <ExternalLink className="w-2.5 h-2.5 opacity-70" />
                        </a>
                      </div>

                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400">Course / Elevation:</span>
                        <span className="text-slate-700 dark:text-slate-300 font-medium text-right text-[11px]">{race.elevation}</span>
                      </div>

                      {pending && (
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-slate-500 dark:text-slate-400 flex items-center space-x-1">
                            <Clock className="w-3.5 h-3.5 text-ocean dark:text-volt" />
                            <span>Schedule:</span>
                          </span>
                          <span id={`event-card-relative-time-${race.id}`} className="text-ocean dark:text-volt font-bold text-right text-[11px] font-athletic uppercase tracking-wider">
                            {getEventRelativeTime(race.isoDate)}
                          </span>
                        </div>
                      )}

                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-500 dark:text-slate-400">Status:</span>
                        {pending ? (
                          <span className="text-ocean dark:text-volt font-semibold flex items-center space-x-1">
                            <Clock className="w-3 h-3 text-ocean dark:text-volt" />
                            <span>{race.year} Registration Open</span>
                          </span>
                        ) : (
                          <span className="text-slate-500 dark:text-slate-400 font-medium flex items-center space-x-1">
                            <CheckCircle className="w-3 h-3 text-slate-500" />
                            <span>{race.year} Results Finalized</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="grid grid-cols-2 gap-2 pt-2">
                      <button
                        id={`event-card-details-btn-${race.id}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectEvent(race);
                        }}
                        className="w-full py-2.5 px-3 bg-slate-100 hover:bg-slate-200 dark:bg-dark-750 dark:hover:bg-dark-700 text-slate-800 hover:text-ocean dark:text-white dark:hover:text-volt border border-slate-200 dark:border-dark-650 rounded text-xs font-athletic uppercase tracking-wider transition-colors flex items-center justify-center space-x-1 cursor-pointer"
                      >
                        <span>Details</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>

                      {pending ? (
                        <a
                          id={`event-card-register-btn-${race.id}`}
                          href={addUtmParams(race.registrationUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="w-full py-2.5 px-3 bg-volt hover:bg-[#e5d800] text-black font-athletic font-bold rounded text-xs uppercase tracking-wider transition-colors flex items-center justify-center space-x-1 shadow-md hover:shadow-lg cursor-pointer"
                        >
                          <span>Register</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      ) : (
                        <a
                          id={`event-card-results-btn-${race.id}`}
                          href={race.resultsUrl || "https://atlanticchip.ca"}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="w-full py-2.5 px-3 bg-slate-100 hover:bg-slate-200 dark:bg-dark-800 dark:hover:bg-dark-700 text-slate-700 hover:text-slate-950 dark:text-slate-300 dark:hover:text-white font-athletic font-semibold rounded text-xs uppercase tracking-wider transition-colors flex items-center justify-center space-x-1 border border-slate-200 dark:border-dark-700 cursor-pointer"
                        >
                          <span>View Results</span>
                          <Trophy className="w-3 h-3 text-ocean dark:text-volt" />
                        </a>
                      )}
                    </div>

                  </div>

                </div>
              );
            })}
          </div>

          {/* Pagination & Display Controls */}
          <div id="events-pagination" className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-slate-200 dark:border-dark-750">
            <div className="text-xs font-athletic font-semibold tracking-wider uppercase text-slate-500 dark:text-slate-400 text-center sm:text-left flex items-center flex-wrap gap-2">
              {pageSize === 'ALL' ? (
                <span>Showing all <strong className="text-slate-900 dark:text-white font-bold">{filteredEvents.length}</strong> events across Nova Scotia</span>
              ) : (
                <span>
                  Showing <strong className="text-slate-900 dark:text-white font-bold">{startIndex + 1}–{endIndex}</strong> of <strong className="text-slate-900 dark:text-white font-bold">{filteredEvents.length}</strong> events &bull; Page <strong className="text-ocean dark:text-volt font-bold">{clampedPage}</strong> of {totalPages}
                </span>
              )}
            </div>

            <div className="flex items-center space-x-3 flex-wrap gap-y-2">
              {/* Page size toggle */}
              <div className="flex items-center space-x-1.5 text-xs font-athletic uppercase tracking-wider">
                <span className="text-slate-400 font-semibold mr-1">View:</span>
                {[
                  { label: `All (${filteredEvents.length})`, value: 'ALL' },
                  { label: '24', value: '24' },
                  { label: '12', value: '12' }
                ].map(opt => (
                  <button
                    key={opt.value}
                    id={`page-size-btn-${opt.value.toLowerCase()}`}
                    onClick={() => setPageSize(opt.value)}
                    className={`px-2.5 py-1 rounded-lg transition-all font-bold text-xs cursor-pointer ${
                      pageSize === opt.value
                        ? 'bg-volt text-black shadow-sm'
                        : 'bg-white dark:bg-dark-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-dark-700'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              {/* Prev / Page Numbers / Next when paginated */}
              {totalPages > 1 && (
                <div className="flex items-center space-x-1.5">
                  <button
                    id="events-pagination-prev"
                    onClick={() => handlePageChange(clampedPage - 1)}
                    disabled={clampedPage === 1}
                    className={`inline-flex items-center px-3 py-1 rounded-xl text-xs font-athletic font-bold uppercase tracking-wider transition-all ${
                      clampedPage === 1
                        ? 'opacity-40 cursor-not-allowed bg-slate-100 dark:bg-dark-800 text-slate-400'
                        : 'bg-white dark:bg-dark-850 hover:bg-volt hover:text-black dark:hover:bg-volt dark:hover:text-black text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-dark-750 shadow-xs cursor-pointer'
                    }`}
                    aria-label="Previous Events Page"
                  >
                    <ChevronLeft className="w-3.5 h-3.5 mr-0.5" />
                    Prev
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      id={`events-page-${pageNum}`}
                      onClick={() => handlePageChange(pageNum)}
                      className={`w-8 h-8 rounded-xl text-xs font-athletic font-bold transition-all flex items-center justify-center cursor-pointer ${
                        pageNum === clampedPage
                          ? 'bg-volt text-black shadow-md font-extrabold scale-105'
                          : 'bg-white dark:bg-dark-850 hover:bg-slate-100 dark:hover:bg-dark-750 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-dark-750'
                      }`}
                      aria-label={`Go to page ${pageNum}`}
                      aria-current={pageNum === clampedPage ? 'page' : undefined}
                    >
                      {pageNum}
                    </button>
                  ))}

                  <button
                    id="events-pagination-next"
                    onClick={() => handlePageChange(clampedPage + 1)}
                    disabled={clampedPage === totalPages}
                    className={`inline-flex items-center px-3 py-1 rounded-xl text-xs font-athletic font-bold uppercase tracking-wider transition-all ${
                      clampedPage === totalPages
                        ? 'opacity-40 cursor-not-allowed bg-slate-100 dark:bg-dark-800 text-slate-400'
                        : 'bg-white dark:bg-dark-850 hover:bg-volt hover:text-black dark:hover:bg-volt dark:hover:text-black text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-dark-750 shadow-xs cursor-pointer'
                    }`}
                    aria-label="Next Events Page"
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5 ml-0.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Subscribe to All Events Live Calendar Feed Modal */}
      <SubscribeCalendarModal 
        isOpen={isSubscribeModalOpen} 
        onClose={() => setIsSubscribeModalOpen(false)} 
      />

      </div>
    </section>
  );
}
