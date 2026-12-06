import React, { useState } from 'react';
import { Trophy, Flag, Sparkles, Award, ArrowRight, ShieldCheck, ExternalLink, Mail } from 'lucide-react';
import { organizationContact } from '../data/resourcesData';
import { useResources } from '../hooks/useResources';
import { getActiveSeasonYear, getSeasonRangeLabel } from '../utils/seasonUtils';

const AGE_CATEGORIES = [
  ['A', 'Under 20'], ['B', '20–24'], ['C', '25–29'], ['D', '30–34'],
  ['E', '35–39'], ['F', '40–44'], ['G', '45–49'], ['H', '50–54'],
  ['I', '55–59'], ['J', '60–64'], ['K', '65–69'], ['L', '70–74'],
  ['M', '75–79'], ['N', '80–84'], ['O', '85–89'], ['P', '90–94'],
  ['Q', '95–99']
];

const PERFORMANCE_PRIZES = [
  { category: 'Open (Male & Female)', place: '1st Place', prize: '$650' },
  { category: 'Open (Male & Female)', place: '2nd Place', prize: '$450' },
  { category: 'Open (Male & Female)', place: '3rd Place', prize: '$350' },
  { category: 'Open (Male & Female)', place: '4th Place', prize: '$250' },
  { category: 'Open (Male & Female)', place: '5th Place', prize: '$200' },
  { category: '40–49 Masters', place: '1st Place', prize: '$200' },
  { category: '50–59 Senior Masters', place: '1st Place', prize: '$200' },
  { category: '60–69 Golden Masters', place: '1st Place', prize: '$200' },
  { category: '70+ Platinum Masters', place: '1st Place', prize: '$200' },
  { category: 'Youth Performance (18 & under)', place: '1st Place', prize: '2027 Membership + Gift Certificate' },
  { category: 'Random Draw (Qualifiers)', place: 'Draw', prize: '2027 Membership + Gift Certificate' }
];

export default function SeriesTabs({ onExploreRaces, onExplorePerformance, onJoinClick, onOpenContact }) {
  const { currentSeasonStandings } = useResources();
  const [activeTab, setActiveTab] = useState('road-race');
  const seasonRange = getSeasonRangeLabel();
  const activeSeasonYear = getActiveSeasonYear();
  const standingsSeason = currentSeasonStandings.season || String(new Date().getFullYear());

  const tabs = [
    { id: 'road-race', label: 'Road Race Series', icon: Flag },
    { id: 'performance', label: 'Performance Series', icon: Trophy },
    { id: 'youth', label: 'Youth Running Series', icon: Sparkles },
    { id: 'scoring', label: 'Points & Scoring Rules', icon: Award }
  ];

  return (
    <section id="series-info" className="py-24 bg-slate-50 dark:bg-[#081426] border-y border-slate-200 dark:border-dark-750 relative transition-colors duration-300">
      <div id="series-container" className="max-w-7xl mx-auto px-4 sm:px-8">
        
        {/* Section Header */}
        <div id="series-header" className="text-center max-w-3xl mx-auto mb-14 space-y-3">
          <div className="inline-flex items-center space-x-2 text-ocean dark:text-volt text-xs sm:text-sm font-athletic font-bold uppercase tracking-widest">
            <span className="w-6 h-0.5 bg-ocean dark:bg-volt" />
            <span>Provincial Series Programs</span>
            <span className="w-6 h-0.5 bg-ocean dark:bg-volt" />
          </div>
          <h2 id="series-title" className="text-3xl sm:text-5xl font-athletic font-bold uppercase tracking-tight text-slate-900 dark:text-white">
            Racing Programs For <span className="text-ocean dark:text-volt">Every Athlete</span>
          </h2>
          <p id="series-subtitle" className="text-slate-600 dark:text-slate-400 text-sm sm:text-base">
            Whether you want to challenge yourself over 5K, qualify for Boston, or get your kids active, 
            Run Nova Scotia coordinates sanctioned road racing across the province.
          </p>
        </div>

        {/* Tab Navigation Buttons */}
        <div id="series-tab-buttons" className="flex flex-wrap justify-center gap-2 sm:gap-4 mb-12">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`series-tab-btn-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2.5 px-5 py-3 rounded-lg font-athletic text-sm sm:text-base tracking-wider uppercase font-semibold transition-all duration-200 cursor-pointer ${
                  isActive 
                    ? 'bg-volt text-black shadow-lg font-bold' 
                    : 'bg-white dark:bg-dark-850 text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-300 dark:border-dark-750 shadow-sm'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-black' : 'text-ocean dark:text-volt'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Display Panel */}
        <div id="series-tab-content-panel" className="bg-white dark:bg-dark-850 border border-slate-200 dark:border-dark-750 rounded-2xl p-6 sm:p-10 shadow-xl dark:shadow-2xl">
          
          {/* Tab 1: Road Race Series */}
          {activeTab === 'road-race' && (
            <div id="tab-content-road-race" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-5">
                <div className="inline-block bg-ocean/15 dark:bg-volt/10 text-ocean dark:text-volt border border-ocean/30 dark:border-volt/40 px-3 py-1 rounded text-xs font-athletic uppercase tracking-wider font-bold">
                  Open to All Runners &amp; Walkers
                </div>
                <h3 className="text-2xl sm:text-4xl font-athletic font-bold uppercase text-slate-900 dark:text-white">
                  The Road Race Series
                </h3>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed text-sm sm:text-base">
                  The cornerstone of Run Nova Scotia since 1983. Spanning distances from one mile to the full marathon, 
                  the series connects community races from Barrington to Louisbourg into one unified provincial calendar.
                </p>
                <div className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
                  <div className="flex items-center space-x-2">
                    <ShieldCheck className="w-4 h-4 text-ocean dark:text-volt flex-shrink-0" />
                    <span>Best 8 finishes count (or 7 finishes + 1 volunteer shift worth 60 points)</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <ShieldCheck className="w-4 h-4 text-ocean dark:text-volt flex-shrink-0" />
                    <span>Run Nova Scotia members receive at least 5% off race entries</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <ShieldCheck className="w-4 h-4 text-ocean dark:text-volt flex-shrink-0" />
                    <span>Age categories A–Q (Under 20 through 95–99) — top 5 awarded per bracket</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button 
                    id="road-race-explore-btn"
                    onClick={onExploreRaces}
                    className="bg-volt hover:bg-[#E5D800] text-black font-athletic font-bold px-6 py-3 rounded text-sm uppercase tracking-wider flex items-center space-x-2 cursor-pointer shadow-md hover:shadow-lg transition-all"
                  >
                    <span>Browse {seasonRange} Calendar</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  {currentSeasonStandings.roadRace.map((sheet, idx) => (
                    <a
                      key={idx}
                      href={sheet.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="bg-slate-100 hover:bg-slate-200 dark:bg-dark-800 dark:hover:bg-dark-750 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-dark-700 font-athletic font-semibold px-4 py-3 rounded text-xs uppercase tracking-wider inline-flex items-center space-x-1.5 transition-colors"
                    >
                      <span>{idx === 0 ? `${standingsSeason} Male Standings` : `${standingsSeason} Female Standings`}</span>
                      <ExternalLink className="w-3.5 h-3.5 text-ocean dark:text-volt" />
                    </a>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5">
                <div id="road-race-stats-card" className="bg-slate-50 dark:bg-dark-900 border border-slate-200 dark:border-dark-700/80 rounded-xl p-6 text-center space-y-4 shadow-sm">
                  <div className="w-16 h-16 rounded-full bg-ocean/15 dark:bg-volt/10 border border-ocean/30 dark:border-volt/30 text-ocean dark:text-volt mx-auto flex items-center justify-center">
                    <Flag className="w-8 h-8" />
                  </div>
                  <h4 className="text-lg font-athletic font-bold text-slate-900 dark:text-white uppercase">
                    20+ Sanctioned Races Annually
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                    From scenic coastal 5Ks in Port Williams and Lunenburg to historic classics like Dartmouth Natal Day, Nova Scotia Marathon, and Cape Breton Fiddlers Run.
                  </p>
                  <div className="pt-2">
                    <span className="text-xs text-ocean dark:text-volt font-bold uppercase tracking-wider">
                      1 Mile • 5K • 5 Mile • 10K • Half • Marathon
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 2: Performance Series (Dr. Jeff Ratushny) */}
          {activeTab === 'performance' && (
            <div id="tab-content-performance" className="space-y-8">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-7 space-y-5">
                  <div className="inline-block bg-ocean/15 dark:bg-volt/10 text-ocean dark:text-volt border border-ocean/30 dark:border-volt/40 px-3 py-1 rounded text-xs font-athletic uppercase tracking-wider font-bold">
                    Brought to you by Dr. Jeff Ratushny
                  </div>
                  <h3 className="text-2xl sm:text-4xl font-athletic font-bold uppercase text-slate-900 dark:text-white">
                    Run Nova Scotia <span className="text-ocean dark:text-volt">Performance Series</span>
                  </h3>
                  <p className="text-slate-700 dark:text-slate-300 leading-relaxed text-sm sm:text-base">
                    Ten races. Three distances. Fast times. Compete across Athletics Canada certified <strong>5K, 10K, and 21.1K</strong> courses throughout Nova Scotia.
                  </p>
                  <div className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
                    <div className="flex items-start space-x-2.5">
                      <ShieldCheck className="w-4 h-4 text-ocean dark:text-volt flex-shrink-0 mt-1" />
                      <span><strong>Three-Distance Qualification (19+):</strong> Complete at least one designated 5K, one 10K (Dartmouth Natal Day 6-Mile is time-adjusted to 10K), and one Half Marathon. Fastest combined <strong>Gun Time</strong> wins.</span>
                    </div>
                    <div className="flex items-start space-x-2.5">
                      <ShieldCheck className="w-4 h-4 text-ocean dark:text-volt flex-shrink-0 mt-1" />
                      <span><strong>Youth Performance Series (18 &amp; Under):</strong> Complete two of three designated 5K races (Bee Hive Fives, Ulnooweg Summer Solstice, Annapolis Royal 5K). Fastest combined time wins a 2027 membership + gift certificate.</span>
                    </div>
                    <div className="flex items-start space-x-2.5">
                      <ShieldCheck className="w-4 h-4 text-ocean dark:text-volt flex-shrink-0 mt-1" />
                      <span><strong>Fine Print:</strong> 7-day post-race membership grace period. Open prize winners are ineligible for Masters age-group cash prizes. Ties broken by head-to-head results, then 10K time.</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-2">
                    <button 
                      id="performance-explore-btn"
                      onClick={onExplorePerformance || onExploreRaces}
                      className="bg-volt hover:bg-[#E5D800] text-black font-athletic font-bold px-5 py-3 rounded text-xs sm:text-sm uppercase tracking-wider flex items-center space-x-2 cursor-pointer shadow-md transition-all"
                    >
                      <span>View Qualifying Races</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    {currentSeasonStandings.performance.slice(0, 2).map((sheet, idx) => (
                      <a
                        key={idx}
                        href={sheet.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="bg-slate-100 hover:bg-slate-200 dark:bg-dark-800 dark:hover:bg-dark-750 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-dark-700 font-athletic font-semibold px-4 py-3 rounded text-xs uppercase tracking-wider inline-flex items-center space-x-1.5 transition-colors"
                      >
                        <span>{idx === 0 ? `${standingsSeason} Male Results` : `${standingsSeason} Female Results`}</span>
                        <ExternalLink className="w-3.5 h-3.5 text-ocean dark:text-volt" />
                      </a>
                    ))}
                    <a
                      href="#statistics"
                      className="text-xs font-athletic uppercase font-bold text-ocean dark:text-volt hover:underline px-2 py-2"
                    >
                      Youth &amp; Archive →
                    </a>
                  </div>
                </div>

                {/* Official Prize Breakdown Table */}
                <div className="lg:col-span-5">
                  <div id="performance-prizes-card" className="bg-slate-50 dark:bg-dark-900 border border-slate-200 dark:border-dark-700/80 rounded-xl p-5 space-y-3 shadow-sm">
                    <div className="flex items-center justify-between border-b border-slate-200 dark:border-dark-800 pb-2.5">
                      <h4 className="text-sm font-athletic font-bold uppercase text-slate-900 dark:text-white flex items-center space-x-2">
                        <Trophy className="w-4 h-4 text-ocean dark:text-volt" />
                        <span>Official Prize Breakdown</span>
                      </h4>
                      <span className="text-[10px] font-mono uppercase text-ocean dark:text-volt font-bold">Male &amp; Female</span>
                    </div>
                    <div className="divide-y divide-slate-200/70 dark:divide-dark-800 text-xs">
                      {PERFORMANCE_PRIZES.map((row, idx) => (
                        <div key={idx} className="py-1.5 flex items-center justify-between gap-2">
                          <div>
                            <span className="font-semibold text-slate-800 dark:text-slate-200">{row.category}</span>
                            <span className="text-slate-500 dark:text-slate-400 ml-1.5">• {row.place}</span>
                          </div>
                          <span className="font-athletic font-bold text-ocean dark:text-volt text-right">{row.prize}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 3: Youth Running Series */}
          {activeTab === 'youth' && (
            <div id="tab-content-youth" className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-5">
                <div className="inline-block bg-ocean/15 dark:bg-volt/10 text-ocean dark:text-volt border border-ocean/30 dark:border-volt/40 px-3 py-1 rounded text-xs font-athletic uppercase tracking-wider font-bold">
                  Launched in 1996 • Inspiring Nova Scotia Youth
                </div>
                <h3 className="text-2xl sm:text-4xl font-athletic font-bold uppercase text-slate-900 dark:text-white">
                  Youth Running Series (YRS)
                </h3>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed text-sm sm:text-base">
                  Launched in 1996 by volunteers and participating Race Directors with the backing of Run Nova Scotia, 
                  the Youth Running Series gives young Nova Scotians a fun, encouraging way to embrace running as part of a healthy, active lifestyle.
                </p>
                <div className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
                  <div className="flex items-center space-x-2">
                    <ShieldCheck className="w-4 h-4 text-ocean dark:text-volt flex-shrink-0" />
                    <span>Tailored youth distances from 0.5 km to 2.2 km welcoming all abilities</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <ShieldCheck className="w-4 h-4 text-ocean dark:text-volt flex-shrink-0" />
                    <span>Parents, guardians, and family members are welcome to run or walk alongside</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <ShieldCheck className="w-4 h-4 text-ocean dark:text-volt flex-shrink-0" />
                    <span>Supported by dedicated volunteer parents, coaches, and local race directors</span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  <a 
                    id="youth-official-site-btn"
                    href={organizationContact.youthSeriesUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center space-x-2 bg-volt hover:bg-[#E5D800] text-black font-athletic font-bold px-6 py-3 rounded text-sm uppercase tracking-wider cursor-pointer shadow"
                  >
                    <span>Visit Youth Running Series Website</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                  <button
                    id="youth-email-btn"
                    type="button"
                    onClick={() => onOpenContact?.({
                      boardMemberName: 'Leah Jabbour',
                      recipientLabel: 'Leah Jabbour — Youth Running Series Representative',
                      contactKey: organizationContact.youthSeriesContactKey,
                    })}
                    className="inline-flex items-center space-x-2 bg-slate-100 hover:bg-slate-200 dark:bg-dark-800 dark:hover:bg-dark-750 text-slate-800 dark:text-slate-200 border border-slate-300 dark:border-dark-700 font-athletic font-semibold px-5 py-3 rounded text-sm uppercase tracking-wider transition-colors cursor-pointer"
                  >
                    <Mail className="w-4 h-4 text-ocean dark:text-volt" />
                    <span>Contact YRS Representative</span>
                  </button>
                </div>
              </div>

              <div className="lg:col-span-5">
                <div id="youth-highlights-card" className="bg-slate-50 dark:bg-dark-900 border border-slate-200 dark:border-dark-700/80 rounded-xl p-6 text-center space-y-4 shadow-sm">
                  <div className="w-16 h-16 rounded-full bg-ocean/15 dark:bg-volt/10 border border-ocean/30 dark:border-volt/30 text-ocean dark:text-volt mx-auto flex items-center justify-center">
                    <Sparkles className="w-8 h-8" />
                  </div>
                  <h4 className="text-lg font-athletic font-bold text-slate-900 dark:text-white uppercase">
                    Every Kid Crosses The Line A Champion
                  </h4>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                    View the full season lineup of Youth Running Series races across Nova Scotia.
                  </p>
                  <a
                    href={organizationContact.youthSeriesEventsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center space-x-1.5 text-xs font-athletic uppercase font-bold text-ocean dark:text-volt hover:underline"
                  >
                    <span>View {activeSeasonYear} YRS Events</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* Tab 4: Official Points & Scoring Rules */}
          {activeTab === 'scoring' && (
            <div id="tab-content-scoring" className="space-y-6">
              <div className="max-w-3xl">
                <div className="inline-block bg-ocean/15 dark:bg-volt/10 text-ocean dark:text-volt border border-ocean/30 dark:border-volt/40 px-3 py-1 rounded text-xs font-athletic uppercase tracking-wider mb-2 font-bold">
                  Official Road Race Series Scoring
                </div>
                <h3 className="text-2xl sm:text-3xl font-athletic font-bold uppercase text-slate-900 dark:text-white">
                  How Points Accumulation Works
                </h3>
                <p className="text-slate-700 dark:text-slate-300 text-sm sm:text-base mt-2">
                  Members earn points based on their finish position{' '}
                  <strong className="text-ocean dark:text-volt">relative to other Run Nova Scotia members in their age and gender class</strong>{' '}
                  (age as of December 31 of the race year).
                </p>
              </div>

              {/* Official Point Scale */}
              <div id="scoring-points-table" className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 pt-1">
                {[
                  { place: "Volunteer Shift", pts: "60 Pts" },
                  { place: "1st Place", pts: "55 Pts" },
                  { place: "2nd Place", pts: "49 Pts" },
                  { place: "3rd Place", pts: "48 Pts" },
                  { place: "4th Place", pts: "47 Pts" },
                  { place: "5th–49th", pts: "46–2 Pts" },
                  { place: "50th Place+", pts: "1 Pt" }
                ].map((item, idx) => (
                  <div key={idx} id={`scoring-point-item-${idx}`} className={`border p-3 rounded-xl text-center shadow-sm ${idx === 0 ? 'bg-volt/15 dark:bg-volt/10 border-volt/50' : 'bg-slate-50 dark:bg-dark-900 border-slate-200 dark:border-dark-700'}`}>
                    <div className="text-[11px] text-slate-600 dark:text-slate-400 uppercase font-semibold">{item.place}</div>
                    <div className="text-lg font-athletic font-bold text-ocean dark:text-volt mt-1">{item.pts}</div>
                  </div>
                ))}
              </div>

              {/* Qualification & Tiebreaker Rules */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm text-slate-700 dark:text-slate-300">
                <div className="bg-slate-50 dark:bg-dark-900 border border-slate-200 dark:border-dark-750 p-4 rounded-xl space-y-2">
                  <h4 className="text-xs font-athletic font-bold uppercase tracking-wider text-ocean dark:text-volt">
                    Qualification &amp; Volunteer Bonus
                  </h4>
                  <ul className="space-y-1.5 text-xs">
                    <li>• <strong>Best 8 Finishes:</strong> Final standings count your best 8 race scores (or 7 races + 1 volunteer shift).</li>
                    <li>• <strong>Minimum to Qualify:</strong> Complete at least <strong>5 races</strong> (or <strong>4 races + 1 volunteer shift</strong>).</li>
                    <li>• <strong>Volunteer Points:</strong> Earn up to <strong>60 points/year</strong> for volunteering at a series event.</li>
                    <li>• <strong>Year-End Awards:</strong> Top 5 males and top 5 females in each age category receive awards in November.</li>
                  </ul>
                </div>

                <div className="bg-slate-50 dark:bg-dark-900 border border-slate-200 dark:border-dark-750 p-4 rounded-xl space-y-2">
                  <h4 className="text-xs font-athletic font-bold uppercase tracking-wider text-ocean dark:text-volt">
                    Masters Tiers &amp; Fine Print
                  </h4>
                  <ul className="space-y-1.5 text-xs">
                    <li>• <strong>7-Day Grace Period:</strong> New members have 7 days after a race to join and have that result count.</li>
                    <li>• <strong>Tiebreakers:</strong> Decided by head-to-head race results, then average pace per race.</li>
                    <li>• <strong>Masters Divisions:</strong> Open (all), Masters (40–49), Senior (50–59), Golden (60–69), Platinum (70–79), Titanium (80–89), Rhodium (90–99).</li>
                  </ul>
                </div>
              </div>

              {/* Age Categories A–Q */}
              <div className="bg-slate-50 dark:bg-dark-900 border border-slate-200 dark:border-dark-750 p-4 rounded-xl space-y-2.5">
                <div className="text-xs font-athletic font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Official Age Categories (Age as of December 31)
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {AGE_CATEGORIES.map(([code, range]) => (
                    <span key={code} className="px-2.5 py-1 rounded-md bg-white dark:bg-dark-850 border border-slate-200 dark:border-dark-700 text-[11px] font-mono text-slate-800 dark:text-slate-200">
                      <strong className="text-ocean dark:text-volt">{code}</strong> {range}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

        </div>

      </div>
    </section>
  );
}
