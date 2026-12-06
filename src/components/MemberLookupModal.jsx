import React, { useState, useEffect } from 'react';
import { X, Search, ShieldAlert, Mail, ArrowRight } from 'lucide-react';
import { searchMembers } from '../services/rnsApi';
import { useSiteSettings } from '../hooks/useSiteSettings';
import { getSeasonRangeLabel } from '../utils/seasonUtils';

export default function MemberLookupModal({ isOpen, onClose, onJoinClick, onOpenContact }) {
  const { siteSettings } = useSiteSettings();
  const seasonRange = getSeasonRangeLabel();
  const [query, setQuery] = useState('');
  const [searched, setSearched] = useState(false);
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [source, setSource] = useState('static');

  useEffect(() => {
    if (!isOpen) return;
    const q = query.trim();
    if (q.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }

    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(async () => {
      const res = await searchMembers(q);
      if (!cancelled) {
        setResults(res.data || []);
        setSource(res.source || 'static');
        setSearching(false);
      }
    }, 180);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, isOpen]);

  if (!isOpen) return null;

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearched(true);
  };

  return (
    <div
      id="member-lookup-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        id="member-lookup-modal-dialog"
        className="relative w-full max-w-xl bg-white dark:bg-dark-900 border border-slate-200 dark:border-dark-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div id="member-lookup-modal-header" className="p-6 bg-slate-50 dark:bg-dark-850 border-b border-slate-200 dark:border-dark-750 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-lg bg-ocean/10 dark:bg-volt/10 border border-ocean/25 dark:border-volt/30 flex items-center justify-center text-ocean dark:text-volt">
              <Search className="w-5 h-5" />
            </div>
            <div>
              <h3 id="member-lookup-modal-title" className="text-xl font-athletic font-bold uppercase text-slate-900 dark:text-white">
                Find Your Member #
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Official Run Nova Scotia Roster {source === 'pocketbase' ? '• Live Database' : `• ${seasonRange} Roster`}
              </p>
            </div>
          </div>

          <button
            id="member-lookup-modal-close-btn"
            onClick={onClose}
            aria-label="Close Member Lookup"
            className="w-8 h-8 rounded-full bg-slate-200 dark:bg-dark-800 hover:bg-volt hover:text-black text-slate-700 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div id="member-lookup-modal-body" className="p-6 space-y-5 overflow-y-auto">
          <form id="member-lookup-modal-form" onSubmit={handleSearchSubmit} className="relative">
            <input
              id="member-lookup-modal-input"
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearched(true);
              }}
              placeholder="Enter your first name, last name, or member #..."
              autoFocus
              className="w-full pl-10 pr-24 py-3 bg-slate-50 dark:bg-dark-950 border border-slate-300 dark:border-dark-700 rounded-xl text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-ocean dark:focus:border-volt transition-colors"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <button
              id="member-lookup-modal-submit-btn"
              type="submit"
              className="absolute right-2 top-1/2 -translate-y-1/2 bg-volt text-black font-athletic font-bold text-xs uppercase tracking-wider px-3.5 py-1.5 rounded hover:bg-[#E5D800] transition-colors cursor-pointer"
            >
              Search
            </button>
          </form>

          {/* Search Hint */}
          <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between flex-wrap gap-2">
            <span>
              Type at least 2 characters (e.g.{' '}
              <button type="button" onClick={() => { setQuery('MacDonald'); setSearched(true); }} className="text-ocean dark:text-volt hover:underline cursor-pointer">MacDonald</button>
              {' '}or{' '}
              <button type="button" onClick={() => { setQuery('8147'); setSearched(true); }} className="text-ocean dark:text-volt hover:underline cursor-pointer">8147</button>)
            </span>
            <span className="font-mono text-[11px]">{siteSettings.activeSeasonLabel || `${seasonRange} Season`}</span>
          </div>

          {/* Search Results */}
          {searched && query.trim().length >= 2 && (
            <div id="member-lookup-modal-results" className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {searching ? (
                <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400 font-athletic uppercase tracking-wider">
                  Searching official roster...
                </div>
              ) : results.length > 0 ? (
                results.map((member) => (
                  <div
                    key={`${member.id}-${member.name}`}
                    id={`member-result-${member.id}`}
                    className="p-3.5 bg-slate-50 dark:bg-dark-850 hover:bg-slate-100 dark:hover:bg-dark-800 border border-slate-200 dark:border-dark-750 hover:border-ocean/50 dark:hover:border-volt/50 rounded-xl transition-all flex items-center justify-between gap-3"
                  >
                    <span className="font-semibold text-slate-900 dark:text-white text-sm">
                      {member.name}
                    </span>
                    <span className="text-xs px-2.5 py-1 bg-volt/25 dark:bg-volt/15 text-slate-950 dark:text-volt border border-volt/50 dark:border-volt/30 rounded font-mono font-bold whitespace-nowrap">
                      Member #{member.id}
                    </span>
                  </div>
                ))
              ) : (
                <div id="member-lookup-no-match" className="p-6 bg-slate-50 dark:bg-dark-850/50 border border-slate-200 dark:border-dark-750 rounded-xl text-center space-y-2">
                  <ShieldAlert className="w-6 h-6 text-amber-500 dark:text-amber-400 mx-auto" />
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">No match found for "{query}"</p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 max-w-sm mx-auto">
                    Recent registrations via e-Transfer or Race Roster may take 24–48 hours to appear on the official roster.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Registrar Assistance Box */}
          <div id="member-lookup-assistance-box" className="bg-slate-50 dark:bg-dark-850 p-4 rounded-xl border border-slate-200 dark:border-dark-750 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
            <div className="flex items-center space-x-2 font-semibold text-slate-900 dark:text-white">
              <Mail className="w-4 h-4 text-ocean dark:text-volt" />
              <span>Can't find your number or need an update?</span>
            </div>
            <p>
              Contact Registrar <strong>{siteSettings.registrarName}</strong> via our{' '}
              <button
                type="button"
                onClick={() => onOpenContact?.({
                  boardMemberName: siteSettings.registrarName,
                  recipientLabel: `${siteSettings.registrarName} — Registrar`,
                  contactKey: 'registrar',
                })}
                className="text-ocean dark:text-volt font-semibold hover:underline cursor-pointer"
              >
                private contact form
              </button>{' '}
              with your full name, date of birth, and payment confirmation.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div id="member-lookup-modal-footer" className="p-4 bg-slate-50 dark:bg-dark-950 border-t border-slate-200 dark:border-dark-750 flex items-center justify-between">
          <button
            id="member-lookup-modal-join-btn"
            onClick={() => {
              onClose();
              onJoinClick();
            }}
            className="text-xs uppercase font-athletic font-bold text-ocean dark:text-volt hover:underline flex items-center space-x-1 cursor-pointer"
          >
            <span>Not a member yet? Join Run NS</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <button
            id="member-lookup-modal-done-btn"
            onClick={onClose}
            className="px-4 py-2 text-xs font-athletic uppercase tracking-wider text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white border border-slate-300 dark:border-dark-700 rounded transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
