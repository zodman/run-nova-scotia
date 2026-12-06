import React, { useState, useEffect } from 'react';
import {
  HeartHandshake,
  ClipboardList,
  BarChart,
  PartyPopper,
  ExternalLink,
  Download,
  Mail,
  MapPin,
  Calendar,
  Clock,
  CheckCircle2,
  Award,
  Ruler,
  FileText,
  PlusCircle,
  Trophy,
  Users
} from 'lucide-react';
import {
  volunteerData,
  raceDirectorData,
  yearEndCelebrationData
} from '../data/resourcesData';
import { isEventPending, getEventRelativeTimeCompact } from '../data/eventsData';
import { useResources } from '../hooks/useResources';

export default function ResourcesSection({
  onOpenSubmitRace,
  onOpenSeriesApp,
  onOpenVolunteerSignup,
  onOpenContact
}) {
  const {
    volunteerOpportunities,
    raceDirectorDocuments,
    currentSeasonStandings,
    previousStatisticsArchive
  } = useResources();
  const [activeTab, setActiveTab] = useState('volunteer');
  const [statsCategory, setStatsCategory] = useState('roadRace');

  useEffect(() => {
    const syncHash = () => {
      const hash = window.location.hash;
      if (hash === '#volunteer') setActiveTab('volunteer');
      else if (hash === '#race-directors') setActiveTab('race-directors');
      else if (hash === '#statistics') setActiveTab('statistics');
      else if (hash === '#celebration') setActiveTab('celebration');
    };
    syncHash();
    window.addEventListener('hashchange', syncHash);
    return () => window.removeEventListener('hashchange', syncHash);
  }, []);

  const tabs = [
    { id: 'volunteer', label: 'Volunteer With Us', icon: HeartHandshake },
    { id: 'race-directors', label: 'Race Directors & Guides', icon: ClipboardList },
    { id: 'statistics', label: 'Standings & Archive', icon: BarChart },
    { id: 'celebration', label: 'Year-End Celebration', icon: PartyPopper }
  ];

  return (
    <section
      id="resources"
      className="py-24 bg-white dark:bg-[#060f1e] border-t border-slate-200 dark:border-dark-750 relative transition-colors duration-300"
    >
      <div id="volunteer" className="absolute -top-16" />
      <div id="race-directors" className="absolute -top-16" />
      <div id="statistics" className="absolute -top-16" />
      <div id="celebration" className="absolute -top-16" />

      <div className="max-w-7xl mx-auto px-4 sm:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-12 space-y-3">
          <div className="inline-flex items-center space-x-2 text-ocean dark:text-volt text-xs sm:text-sm font-athletic font-bold uppercase tracking-widest">
            <span className="w-6 h-0.5 bg-ocean dark:bg-volt" />
            <span>Programs, Resources & Archives</span>
            <span className="w-6 h-0.5 bg-ocean dark:bg-volt" />
          </div>
          <h2 className="text-3xl sm:text-5xl font-athletic font-bold uppercase tracking-tight text-slate-900 dark:text-white">
            Get Involved &amp; <span className="text-ocean dark:text-volt">Race Resources</span>
          </h2>
          <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base">
            Everything volunteers, race directors, and runners need — shift sign-ups, official handbooks,
            course measurers, 25 years of provincial standings, and our annual Year-End Celebration.
          </p>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap justify-center gap-2 sm:gap-3 mb-10">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`resources-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-5 py-3 rounded-xl font-athletic text-xs sm:text-sm tracking-wider uppercase font-bold transition-all cursor-pointer ${
                  isActive
                    ? 'bg-volt text-black shadow-lg'
                    : 'bg-slate-100 dark:bg-dark-850 text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white border border-slate-200 dark:border-dark-750'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-black' : 'text-ocean dark:text-volt'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Panel Container */}
        <div className="bg-slate-50 dark:bg-dark-850 border border-slate-200 dark:border-dark-750 rounded-2xl p-6 sm:p-10 shadow-xl">

          {/* TAB 1: VOLUNTEER HUB */}
          {activeTab === 'volunteer' && (
            <div id="resources-panel-volunteer" className="space-y-8">
              {/* Top Header + Volunteer Points Callout */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                <div className="lg:col-span-7 space-y-3">
                  <div className="inline-block bg-ocean/15 dark:bg-volt/10 text-ocean dark:text-volt border border-ocean/30 dark:border-volt/40 px-3 py-1 rounded text-xs font-athletic uppercase tracking-wider font-bold">
                    Road Running Is For Everyone — And So Is Volunteering
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-athletic font-bold uppercase text-slate-900 dark:text-white">
                    Volunteer With Run Nova Scotia
                  </h3>
                  <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    Run Nova Scotia is 100% volunteer-driven. Pick an upcoming race-day shift below to register with our Volunteer Coordinator.
                  </p>
                </div>

                <div className="lg:col-span-5">
                  <div className="bg-volt/15 dark:bg-volt/10 border border-volt/50 dark:border-volt/30 rounded-xl p-5 flex items-start space-x-3.5">
                    <Award className="w-6 h-6 text-ocean dark:text-volt shrink-0 mt-0.5" />
                    <div>
                      <h4 className="font-athletic text-sm uppercase font-bold text-slate-950 dark:text-volt">
                        Earn Up to {volunteerData.volunteerPoints.maxPoints} Series Volunteer Points
                      </h4>
                      <p className="text-xs text-slate-700 dark:text-slate-300 mt-1 leading-relaxed">
                        {volunteerData.volunteerPoints.summary}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Upcoming Volunteer Opportunities Grid */}
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h4 className="text-sm font-athletic font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center space-x-2">
                    <Calendar className="w-4 h-4 text-ocean dark:text-volt" />
                    <span>Upcoming Volunteer Opportunities ({volunteerOpportunities.length})</span>
                  </h4>
                </div>

                <div
                  id="volunteer-opportunities-grid"
                  className={`grid grid-cols-1 gap-5 ${
                    volunteerOpportunities.length >= 3
                      ? 'md:grid-cols-2 lg:grid-cols-3'
                      : volunteerOpportunities.length === 2
                        ? 'md:grid-cols-2'
                        : ''
                  }`}
                >
                  {volunteerOpportunities.map((opp, idx) => {
                    const hasDate = Boolean(opp.isoDate);
                    const isUpcoming = !hasDate || isEventPending(opp.isoDate);
                    const isFilled = opp.status === 'filled';
                    const isCompleted = opp.status === 'completed' || (hasDate && !isUpcoming);

                    return (
                      <div
                        key={opp.pbId || idx}
                        id={`volunteer-opportunity-card-${idx + 1}`}
                        className="bg-white dark:bg-dark-900 border border-slate-200 dark:border-dark-700 hover:border-ocean/60 dark:hover:border-volt/60 rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-sm transition-all"
                      >
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span
                              className={`px-2.5 py-0.5 rounded text-[10px] font-athletic font-bold uppercase tracking-wider ${
                                isCompleted
                                  ? 'bg-slate-200 dark:bg-dark-800 text-slate-500 dark:text-slate-400'
                                  : isFilled
                                    ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700/50'
                                    : 'bg-volt text-black'
                              }`}
                            >
                              {isCompleted ? 'Completed' : isFilled ? 'Shift Filled' : hasDate ? getEventRelativeTimeCompact(opp.isoDate) : 'Open Shifts'}
                            </span>

                            {opp.spotsNeeded > 0 && !isCompleted && !isFilled && (
                              <span className="inline-flex items-center space-x-1 text-[11px] font-mono font-semibold text-ocean dark:text-volt">
                                <Users className="w-3.5 h-3.5" />
                                <span>{opp.spotsNeeded} spots</span>
                              </span>
                            )}
                          </div>

                          <h5 className="text-lg font-athletic font-bold uppercase text-slate-900 dark:text-white leading-snug">
                            {opp.title}
                          </h5>

                          <div className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                            <div className="flex items-center space-x-2">
                              <Calendar className="w-3.5 h-3.5 text-ocean dark:text-volt shrink-0" />
                              <span className="font-medium">{opp.dates}</span>
                            </div>
                            {opp.shiftTime && (
                              <div className="flex items-center space-x-2">
                                <Clock className="w-3.5 h-3.5 text-ocean dark:text-volt shrink-0" />
                                <span>{opp.shiftTime}</span>
                              </div>
                            )}
                            {opp.location && (
                              <div className="flex items-center space-x-2">
                                <MapPin className="w-3.5 h-3.5 text-ocean dark:text-volt shrink-0" />
                                <span>{opp.location}</span>
                              </div>
                            )}
                          </div>

                          {opp.rolesSummary && (
                            <div className="text-[11px] px-2.5 py-1.5 rounded-lg bg-slate-50 dark:bg-dark-850 border border-slate-200 dark:border-dark-750 text-slate-700 dark:text-slate-300">
                              <strong>Roles:</strong> {opp.rolesSummary}
                            </div>
                          )}

                          {opp.description && (
                            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                              {opp.description}
                            </p>
                          )}
                        </div>

                        <div className="pt-2 border-t border-slate-100 dark:border-dark-800">
                          {isCompleted || isFilled ? (
                            <div className="w-full py-2.5 px-4 bg-slate-100 dark:bg-dark-800 text-slate-500 dark:text-slate-400 font-athletic font-bold text-xs uppercase tracking-wider rounded-lg text-center">
                              {isFilled ? 'All Shifts Filled — Thank You!' : 'Event Concluded'}
                            </div>
                          ) : onOpenVolunteerSignup ? (
                            <button
                              type="button"
                              onClick={() => onOpenVolunteerSignup(opp.title)}
                              className="w-full py-2.5 px-4 bg-volt hover:bg-[#e5d800] text-black font-athletic font-bold text-xs uppercase tracking-wider rounded-lg flex items-center justify-center space-x-2 shadow cursor-pointer transition-colors"
                            >
                              <span>Sign Up for This Shift</span>
                              <HeartHandshake className="w-3.5 h-3.5" />
                            </button>
                          ) : opp.signupUrl ? (
                            <a
                              href={opp.signupUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-full py-2.5 px-4 bg-volt hover:bg-[#e5d800] text-black font-athletic font-bold text-xs uppercase tracking-wider rounded-lg flex items-center justify-center space-x-2 shadow transition-colors"
                            >
                              <span>Sign Up for This Shift</span>
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onOpenContact?.({
                                boardMemberId: opp.coordinatorId || '',
                                boardMemberName: opp.coordinatorName || volunteerData.coordinatorName,
                                recipientLabel: `${opp.coordinatorName || volunteerData.coordinatorName} — ${opp.coordinatorRole || volunteerData.coordinatorRole}`,
                                contactKey: opp.contactKey || volunteerData.contactKey,
                              })}
                              className="w-full py-2.5 px-4 bg-volt hover:bg-[#e5d800] text-black font-athletic font-bold text-xs uppercase tracking-wider rounded-lg flex items-center justify-center space-x-2 shadow cursor-pointer transition-colors"
                            >
                              <span>Contact Volunteer Coordinator</span>
                              <Mail className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Roles, Shift Details & Coordinator Row */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                <div className="bg-white dark:bg-dark-900 border border-slate-200 dark:border-dark-750 rounded-xl p-5 space-y-2.5">
                  <h4 className="text-xs font-athletic font-bold uppercase tracking-wider text-ocean dark:text-volt">
                    What Volunteers Do
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                    {volunteerData.roles.map((r, i) => (
                      <li key={i} className="flex items-start space-x-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-ocean dark:text-volt shrink-0 mt-0.5" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-white dark:bg-dark-900 border border-slate-200 dark:border-dark-750 rounded-xl p-5 space-y-2.5">
                  <h4 className="text-xs font-athletic font-bold uppercase tracking-wider text-ocean dark:text-volt">
                    Shift Details
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                    {volunteerData.shiftDetails.map((s, i) => (
                      <li key={i} className="flex items-start space-x-2">
                        <Clock className="w-3.5 h-3.5 text-ocean dark:text-volt shrink-0 mt-0.5" />
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="bg-white dark:bg-dark-900 border border-slate-200 dark:border-dark-750 rounded-xl p-5 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <div className="text-xs font-athletic font-bold uppercase tracking-wider text-ocean dark:text-volt">
                      Volunteer Coordinator
                    </div>
                    <div className="text-lg font-athletic font-bold uppercase text-slate-900 dark:text-white">
                      {volunteerData.coordinatorName}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      Have a group, want to help at an upcoming race, or have questions about volunteer points?
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenContact?.({
                      boardMemberName: volunteerData.coordinatorName,
                      recipientLabel: `${volunteerData.coordinatorName} — ${volunteerData.coordinatorRole}`,
                      contactKey: volunteerData.contactKey,
                    })}
                    className="inline-flex items-center space-x-2 text-xs text-ocean dark:text-volt hover:underline font-athletic font-bold uppercase tracking-wider cursor-pointer"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Message {volunteerData.coordinatorName}</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: RACE DIRECTORS & GUIDES */}
          {activeTab === 'race-directors' && (
            <div id="resources-panel-race-directors" className="space-y-8">
              {/* Top Action Bar for Forms */}
              <div className="bg-white dark:bg-dark-900 border border-ocean/30 dark:border-volt/30 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1">
                  <span className="text-[11px] font-athletic font-bold uppercase tracking-widest text-ocean dark:text-volt">
                    For Nova Scotia Race Organizers
                  </span>
                  <h3 className="text-xl sm:text-2xl font-athletic font-bold uppercase text-slate-900 dark:text-white">
                    List Your Event or Apply for the Series
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 max-w-2xl">
                    Submit any community race to the provincial Events Calendar, or apply to join the official Run Nova Scotia Road Race &amp; Performance Series.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3 shrink-0">
                  <button
                    id="btn-open-submit-race"
                    onClick={onOpenSubmitRace}
                    className="px-5 py-2.5 bg-volt hover:bg-[#e5d800] text-black font-athletic font-bold text-xs uppercase tracking-wider rounded-lg flex items-center space-x-2 shadow cursor-pointer transition-colors"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>Submit Race to Calendar</span>
                  </button>
                  <button
                    id="btn-open-series-application"
                    onClick={onOpenSeriesApp}
                    className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 dark:bg-dark-800 dark:hover:bg-dark-700 text-white border border-slate-700 font-athletic font-bold text-xs uppercase tracking-wider rounded-lg flex items-center space-x-2 cursor-pointer transition-colors"
                  >
                    <ClipboardList className="w-4 h-4 text-volt" />
                    <span>Road Race Series Application</span>
                  </button>
                </div>
              </div>

              {/* Official Downloads Grid */}
              <div className="space-y-3">
                <h4 className="text-sm font-athletic font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center space-x-2">
                  <FileText className="w-4 h-4 text-ocean dark:text-volt" />
                  <span>Official Race Director Downloads</span>
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {raceDirectorDocuments.map((doc, idx) => (
                    <a
                      key={idx}
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      download
                      className="bg-white dark:bg-dark-900 border border-slate-200 dark:border-dark-750 hover:border-ocean dark:hover:border-volt rounded-xl p-4 flex flex-col justify-between gap-3 transition-all hover:-translate-y-0.5 shadow-sm group"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="px-2 py-0.5 rounded bg-ocean/10 dark:bg-volt/15 text-ocean dark:text-volt font-mono text-[10px] font-bold">
                            {doc.format}
                          </span>
                          <Download className="w-4 h-4 text-slate-400 group-hover:text-ocean dark:group-hover:text-volt transition-colors" />
                        </div>
                        <div className="font-athletic font-bold text-sm uppercase text-slate-900 dark:text-white group-hover:text-ocean dark:group-hover:text-volt transition-colors">
                          {doc.title}
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {doc.description}
                        </p>
                      </div>
                    </a>
                  ))}
                </div>
              </div>

              {/* Contacts & Course Measurers */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white dark:bg-dark-900 border border-slate-200 dark:border-dark-750 rounded-xl p-5 space-y-4">
                  <h4 className="text-sm font-athletic font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center space-x-2">
                    <Mail className="w-4 h-4 text-ocean dark:text-volt" />
                    <span>Media &amp; Run NS Series Contacts</span>
                  </h4>
                  <div className="divide-y divide-slate-100 dark:divide-dark-800">
                    {raceDirectorData.mediaAndSeriesContacts.map((c, i) => (
                      <div key={i} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-white">{c.name}</div>
                          <div className="text-slate-500 dark:text-slate-400">{c.role} • {c.org}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenContact?.({
                            boardMemberName: c.boardMemberName || '',
                            recipientLabel: `${c.name} — ${c.role} (${c.org})`,
                            contactKey: c.contactKey || 'general',
                          })}
                          className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-ocean/10 hover:bg-ocean/20 dark:bg-volt/10 dark:hover:bg-volt/20 text-ocean dark:text-volt font-athletic font-bold uppercase text-[11px] shrink-0 cursor-pointer transition-colors"
                        >
                          <Mail className="w-3 h-3" />
                          <span>Contact</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white dark:bg-dark-900 border border-slate-200 dark:border-dark-750 rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-athletic font-bold uppercase tracking-wider text-slate-900 dark:text-white flex items-center space-x-2">
                      <Ruler className="w-4 h-4 text-ocean dark:text-volt" />
                      <span>Certified NS Course Measurers</span>
                    </h4>
                    <a
                      href={raceDirectorData.courseMeasurementUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] font-athletic uppercase font-bold text-ocean dark:text-volt hover:underline inline-flex items-center space-x-1"
                    >
                      <span>AC Info</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-dark-800">
                    {raceDirectorData.courseMeasurers.map((m, i) => (
                      <div key={i} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-white">{m.name}</div>
                          <div className="text-slate-500 dark:text-slate-400">{m.area}</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenContact?.({
                            boardMemberName: m.boardMemberName || '',
                            recipientLabel: `${m.name} — Certified Course Measurer`,
                            contactKey: m.contactKey || 'course_measurement',
                          })}
                          className="inline-flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-ocean/10 hover:bg-ocean/20 dark:bg-volt/10 dark:hover:bg-volt/20 text-ocean dark:text-volt font-athletic font-bold uppercase text-[11px] shrink-0 cursor-pointer transition-colors"
                        >
                          <Mail className="w-3 h-3" />
                          <span>Request</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: LIVE STANDINGS & PREVIOUS STATISTICS ARCHIVE */}
          {activeTab === 'statistics' && (
            <div id="resources-panel-statistics" className="space-y-8">
              {/* Current 2026 Season Standings */}
              <div className="space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div>
                    <span className="text-[11px] font-athletic font-bold uppercase tracking-widest text-ocean dark:text-volt">
                      Live Official Spreadsheets
                    </span>
                    <h3 className="text-xl sm:text-2xl font-athletic font-bold uppercase text-slate-900 dark:text-white">
                      {currentSeasonStandings.season} Season Standings
                    </h3>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {[...currentSeasonStandings.roadRace, ...currentSeasonStandings.performance].map((sheet, idx) => (
                    <a
                      key={idx}
                      href={sheet.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-4 bg-white dark:bg-dark-900 border border-slate-200 dark:border-dark-750 hover:border-ocean dark:hover:border-volt rounded-xl flex items-center justify-between gap-3 transition-all hover:-translate-y-0.5 shadow-sm group"
                    >
                      <div className="flex items-center space-x-2.5 min-w-0">
                        <Trophy className="w-4 h-4 text-ocean dark:text-volt shrink-0" />
                        <span className="text-xs font-semibold text-slate-900 dark:text-white group-hover:text-ocean dark:group-hover:text-volt truncate">
                          {sheet.label}
                        </span>
                      </div>
                      <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-ocean dark:group-hover:text-volt shrink-0" />
                    </a>
                  ))}
                </div>
              </div>

              {/* Historical Archive Sub-Filter */}
              <div className="space-y-4 pt-4 border-t border-slate-200 dark:border-dark-750">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h4 className="text-lg font-athletic font-bold uppercase text-slate-900 dark:text-white">
                      Previous Statistics Archive (2001 – 2025)
                    </h4>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Official historical results across Road Race, Performance / Timex, and Participation Series.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { id: 'roadRace', label: 'Road Race (2008–2025)' },
                      { id: 'performance', label: 'Performance / Timex (2002–2025)' },
                      { id: 'other', label: 'Participation & 2001–2006' }
                    ].map((cat) => (
                      <button
                        key={cat.id}
                        onClick={() => setStatsCategory(cat.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-athletic uppercase font-bold transition-colors cursor-pointer ${
                          statsCategory === cat.id
                            ? 'bg-slate-900 text-white dark:bg-volt dark:text-black'
                            : 'bg-white dark:bg-dark-900 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-dark-750'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Road Race Archive Grid */}
                {statsCategory === 'roadRace' && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {previousStatisticsArchive.roadRaceSeries.map((row) => (
                      <div key={row.year} className="bg-white dark:bg-dark-900 border border-slate-200 dark:border-dark-750 rounded-xl p-3.5 space-y-2">
                        <div className="font-athletic font-bold text-base text-slate-900 dark:text-white">{row.year}</div>
                        <div className="flex gap-2">
                          {row.male && (
                            <a href={row.male} target="_blank" rel="noopener noreferrer" className="flex-1 text-center py-1 px-2 rounded bg-slate-100 hover:bg-volt hover:text-black dark:bg-dark-800 dark:hover:bg-volt dark:hover:text-black text-[11px] font-athletic font-bold uppercase text-slate-700 dark:text-slate-200 transition-colors">
                              Male
                            </a>
                          )}
                          {row.female && (
                            <a href={row.female} target="_blank" rel="noopener noreferrer" className="flex-1 text-center py-1 px-2 rounded bg-slate-100 hover:bg-volt hover:text-black dark:bg-dark-800 dark:hover:bg-volt dark:hover:text-black text-[11px] font-athletic font-bold uppercase text-slate-700 dark:text-slate-200 transition-colors">
                              Female
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Performance / Timex Archive Grid */}
                {statsCategory === 'performance' && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {previousStatisticsArchive.performanceSeries.map((row) => (
                      <div key={row.year} className="bg-white dark:bg-dark-900 border border-slate-200 dark:border-dark-750 rounded-xl p-3.5 space-y-2">
                        <div className="font-athletic font-bold text-sm text-slate-900 dark:text-white">{row.year}</div>
                        <div className="flex flex-wrap gap-1.5">
                          {row.male && (
                            <a href={row.male} target="_blank" rel="noopener noreferrer" className="py-1 px-2.5 rounded bg-slate-100 hover:bg-volt hover:text-black dark:bg-dark-800 dark:hover:bg-volt dark:hover:text-black text-[11px] font-athletic font-bold uppercase text-slate-700 dark:text-slate-200 transition-colors">
                              Male
                            </a>
                          )}
                          {row.female && (
                            <a href={row.female} target="_blank" rel="noopener noreferrer" className="py-1 px-2.5 rounded bg-slate-100 hover:bg-volt hover:text-black dark:bg-dark-800 dark:hover:bg-volt dark:hover:text-black text-[11px] font-athletic font-bold uppercase text-slate-700 dark:text-slate-200 transition-colors">
                              Female
                            </a>
                          )}
                          {row.maleYouth && (
                            <a href={row.maleYouth} target="_blank" rel="noopener noreferrer" className="py-1 px-2.5 rounded bg-ocean/10 hover:bg-volt hover:text-black dark:bg-ocean/20 dark:hover:bg-volt dark:hover:text-black text-[11px] font-athletic font-bold uppercase text-ocean dark:text-volt transition-colors">
                              M Youth
                            </a>
                          )}
                          {row.femaleYouth && (
                            <a href={row.femaleYouth} target="_blank" rel="noopener noreferrer" className="py-1 px-2.5 rounded bg-ocean/10 hover:bg-volt hover:text-black dark:bg-ocean/20 dark:hover:bg-volt dark:hover:text-black text-[11px] font-athletic font-bold uppercase text-ocean dark:text-volt transition-colors">
                              F Youth
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* Participation & Other Early Seasons */}
                {statsCategory === 'other' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-white dark:bg-dark-900 border border-slate-200 dark:border-dark-750 rounded-xl p-5 space-y-3">
                      <h5 className="text-xs font-athletic font-bold uppercase tracking-wider text-ocean dark:text-volt">
                        Participation Series
                      </h5>
                      <div className="flex flex-wrap gap-2">
                        {previousStatisticsArchive.participationSeries.map((p) => (
                          <a key={p.year} href={p.url} target="_blank" rel="noopener noreferrer" className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-volt hover:text-black dark:bg-dark-800 dark:hover:bg-volt dark:hover:text-black text-xs font-athletic font-bold uppercase text-slate-800 dark:text-slate-200 inline-flex items-center space-x-1.5 transition-colors">
                            <span>{p.year} Standings</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ))}
                      </div>
                    </div>

                    <div className="bg-white dark:bg-dark-900 border border-slate-200 dark:border-dark-750 rounded-xl p-5 space-y-3">
                      <h5 className="text-xs font-athletic font-bold uppercase tracking-wider text-ocean dark:text-volt">
                        Early Historical Archives (2001 – 2006)
                      </h5>
                      <div className="space-y-2">
                        {previousStatisticsArchive.otherStatistics.map((item) => (
                          <div key={item.label} className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-slate-800 dark:text-slate-200">{item.label}</span>
                            <div className="flex gap-1.5">
                              <a href={item.male} target="_blank" rel="noopener noreferrer" className="px-2.5 py-1 rounded bg-slate-100 hover:bg-volt hover:text-black dark:bg-dark-800 dark:hover:bg-volt dark:hover:text-black font-athletic font-bold uppercase text-[11px] transition-colors">Male PDF</a>
                              <a href={item.female} target="_blank" rel="noopener noreferrer" className="px-2.5 py-1 rounded bg-slate-100 hover:bg-volt hover:text-black dark:bg-dark-800 dark:hover:bg-volt dark:hover:text-black font-athletic font-bold uppercase text-[11px] transition-colors">Female PDF</a>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: YEAR-END CELEBRATION */}
          {activeTab === 'celebration' && (
            <div id="resources-panel-celebration" className="space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                {/* Details & Schedule */}
                <div className="lg:col-span-7 space-y-5">
                  <div className="inline-block bg-ocean/15 dark:bg-volt/10 text-ocean dark:text-volt border border-ocean/30 dark:border-volt/40 px-3 py-1 rounded text-xs font-athletic uppercase tracking-wider font-bold">
                    Annual Awards &amp; Community Gathering
                  </div>
                  <h3 className="text-2xl sm:text-3xl font-athletic font-bold uppercase text-slate-900 dark:text-white">
                    {yearEndCelebrationData.title}
                  </h3>
                  <div className="space-y-2 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                    <div className="flex items-center space-x-2">
                      <Calendar className="w-4 h-4 text-ocean dark:text-volt shrink-0" />
                      <span className="font-semibold">{yearEndCelebrationData.date}</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <MapPin className="w-4 h-4 text-ocean dark:text-volt shrink-0" />
                      <span>{yearEndCelebrationData.venue}</span>
                    </div>
                  </div>

                  {/* Schedule */}
                  <div className="bg-white dark:bg-dark-900 border border-slate-200 dark:border-dark-750 rounded-xl p-5 space-y-3">
                    <h4 className="text-xs font-athletic font-bold uppercase tracking-wider text-ocean dark:text-volt">
                      Schedule of Events
                    </h4>
                    <div className="space-y-2">
                      {yearEndCelebrationData.schedule.map((row, idx) => (
                        <div key={idx} className="flex items-baseline gap-3 text-xs">
                          <span className="font-mono font-bold text-ocean dark:text-volt w-20 shrink-0">{row.time}</span>
                          <span className="text-slate-700 dark:text-slate-300">{row.item}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Tickets & Registration */}
                <div className="lg:col-span-5 space-y-5">
                  <div className="bg-white dark:bg-dark-900 border border-slate-200 dark:border-dark-700 rounded-2xl p-6 space-y-4">
                    <h4 className="text-sm font-athletic font-bold uppercase tracking-wider text-slate-900 dark:text-white">
                      Tickets &amp; 2027 Membership Bundles
                    </h4>
                    <div className="space-y-2.5">
                      {yearEndCelebrationData.tickets.map((t, idx) => (
                        <div key={idx} className="p-3 bg-slate-50 dark:bg-dark-850 border border-slate-200 dark:border-dark-750 rounded-lg">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-900 dark:text-white">{t.label}</span>
                            <span className="font-athletic font-extrabold text-sm text-ocean dark:text-volt whitespace-nowrap">{t.price}</span>
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{t.note}</p>
                        </div>
                      ))}
                    </div>

                    <a
                      href={yearEndCelebrationData.registrationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-3 px-4 bg-volt hover:bg-[#e5d800] text-black font-athletic font-bold text-xs uppercase tracking-wider rounded-lg flex items-center justify-center space-x-2 shadow transition-colors"
                    >
                      <span>Register on Route 541</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>

                    <div className="pt-2 border-t border-slate-200 dark:border-dark-800 text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between gap-2">
                      <span>Questions? Contact {yearEndCelebrationData.contactName}</span>
                      <button
                        type="button"
                        onClick={() => onOpenContact?.({
                          boardMemberName: yearEndCelebrationData.contactBoardMemberName,
                          recipientLabel: `${yearEndCelebrationData.contactName} — Year-End Celebration`,
                          contactKey: yearEndCelebrationData.contactKey || 'year_end_celebration',
                        })}
                        className="inline-flex items-center space-x-1 text-ocean dark:text-volt hover:underline font-athletic font-bold uppercase text-[11px] cursor-pointer"
                      >
                        <Mail className="w-3 h-3" />
                        <span>Send Message</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Silent Auction Donors */}
              <div className="pt-4 border-t border-slate-200 dark:border-dark-750 space-y-3">
                <h4 className="text-xs font-athletic font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Thank You to Our Silent Auction Donors
                </h4>
                <div className="flex flex-wrap gap-2">
                  {yearEndCelebrationData.silentAuctionDonors.map((donor, idx) =>
                    donor.url ? (
                      <a
                        key={idx}
                        href={donor.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1 rounded-lg bg-white dark:bg-dark-900 border border-slate-200 dark:border-dark-750 hover:border-ocean dark:hover:border-volt text-xs text-slate-800 dark:text-slate-200 inline-flex items-center space-x-1 transition-colors"
                      >
                        <span>{donor.name}</span>
                        <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                      </a>
                    ) : (
                      <span
                        key={idx}
                        className="px-3 py-1 rounded-lg bg-white dark:bg-dark-900 border border-slate-200 dark:border-dark-750 text-xs text-slate-700 dark:text-slate-300"
                      >
                        {donor.name}
                      </span>
                    )
                  )}
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </section>
  );
}
