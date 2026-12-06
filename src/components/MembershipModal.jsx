import React, { useState } from 'react';
import { X, ExternalLink, Mail, CheckCircle2, CreditCard, Banknote } from 'lucide-react';
import { useMembership } from '../hooks/useMembership';
import { useSiteSettings } from '../hooks/useSiteSettings';
import { registrationFeesNotice } from '../data/membershipData';
import { organizationContact } from '../data/resourcesData';
import { getActiveSeasonYear } from '../utils/seasonUtils';

export default function MembershipModal({ plan, isOpen, onClose, onOpenContact }) {
  const [paymentMethod, setPaymentMethod] = useState('raceroster');
  const { plans: membershipPlans, racerosterUrl } = useMembership();
  const { siteSettings } = useSiteSettings();
  const activeSeasonYear = getActiveSeasonYear();
  const registrarName = siteSettings.registrarName || organizationContact.registrarName;

  if (!isOpen) return null;

  const registrationHref = plan?.racerosterUrl || racerosterUrl;

  return (
    <div
      id="membership-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm animate-fadeIn"
      onClick={onClose}
    >
      <div
        id="membership-modal-dialog"
        className="relative w-full max-w-2xl bg-white dark:bg-dark-900 border border-slate-200 dark:border-dark-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div id="membership-modal-header" className="p-6 bg-slate-50 dark:bg-dark-850 border-b border-slate-200 dark:border-dark-750 flex items-center justify-between">
          <div>
            <span id="membership-modal-eyebrow" className="text-xs uppercase font-athletic font-bold text-ocean dark:text-volt tracking-widest block mb-1">
              Official Membership Registration
            </span>
            <h3 id="membership-modal-title" className="text-2xl font-athletic font-bold uppercase text-slate-900 dark:text-white">
              {plan ? plan.name : 'Run Nova Scotia Membership'} ({plan ? plan.price : 'From $20'})
            </h3>
          </div>

          <button
            id="membership-modal-close-icon-btn"
            onClick={onClose}
            aria-label="Close membership modal"
            className="w-8 h-8 rounded-full bg-slate-200 dark:bg-dark-800 hover:bg-volt hover:text-black text-slate-700 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div id="membership-modal-body" className="p-6 sm:p-8 overflow-y-auto space-y-6 text-slate-700 dark:text-slate-300 text-sm">

          {/* Method Selection Tabs */}
          <div id="membership-method-tabs">
            <label className="text-xs uppercase font-athletic font-bold text-slate-500 dark:text-slate-400 block mb-3">
              Select Registration Method:
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                id="membership-tab-raceroster"
                type="button"
                onClick={() => setPaymentMethod('raceroster')}
                className={`p-4 rounded-xl border text-left flex items-start space-x-3 transition-all cursor-pointer ${
                  paymentMethod === 'raceroster'
                    ? 'bg-slate-100 dark:bg-dark-800 border-ocean dark:border-volt text-slate-900 dark:text-white shadow-md'
                    : 'bg-slate-50 dark:bg-dark-850 border-slate-200 dark:border-dark-750 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-dark-600'
                }`}
              >
                <CreditCard className={`w-5 h-5 flex-shrink-0 mt-0.5 ${paymentMethod === 'raceroster' ? 'text-ocean dark:text-volt' : 'text-slate-400 dark:text-slate-500'}`} />
                <div>
                  <div className="font-athletic text-sm uppercase font-bold text-slate-900 dark:text-white">Register via Race Roster</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Instant online confirmation &amp; card payment</div>
                </div>
              </button>

              <button
                id="membership-tab-etransfer"
                type="button"
                onClick={() => setPaymentMethod('etransfer')}
                className={`p-4 rounded-xl border text-left flex items-start space-x-3 transition-all cursor-pointer ${
                  paymentMethod === 'etransfer'
                    ? 'bg-slate-100 dark:bg-dark-800 border-ocean dark:border-volt text-slate-900 dark:text-white shadow-md'
                    : 'bg-slate-50 dark:bg-dark-850 border-slate-200 dark:border-dark-750 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-dark-600'
                }`}
              >
                <Banknote className={`w-5 h-5 flex-shrink-0 mt-0.5 ${paymentMethod === 'etransfer' ? 'text-ocean dark:text-volt' : 'text-slate-400 dark:text-slate-500'}`} />
                <div>
                  <div className="font-athletic text-sm uppercase font-bold text-slate-900 dark:text-white">Interac e-Transfer / In-Person</div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Direct e-Transfer or cash at any series race booth</div>
                </div>
              </button>
            </div>
          </div>

          {/* Option 1: Race Roster */}
          {paymentMethod === 'raceroster' && (
            <div id="membership-panel-raceroster" className="bg-slate-50 dark:bg-dark-850 border border-slate-200 dark:border-dark-750 p-5 rounded-xl space-y-4">
              <div className="flex items-center space-x-3">
                <CheckCircle2 className="w-5 h-5 text-ocean dark:text-volt flex-shrink-0" />
                <span className="text-sm font-semibold text-slate-900 dark:text-white">Quickest Way to Register &amp; Receive Member #</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Proceed directly to the official Run Nova Scotia membership portal on RaceRoster.com (processing fees apply).
                Memberships are non-transferable and non-refundable. Individuals under 30 are <strong>$20</strong>; 30+ are <strong>$35</strong>; two at the same address are <strong>$55</strong> (+$5 each additional); 65+/70+ perpetual memberships are available for life.
              </p>

              <a
                id="membership-raceroster-btn"
                href={registrationHref}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 bg-volt hover:bg-[#E5D800] text-black font-athletic font-bold text-sm uppercase tracking-wider rounded-lg transition-colors flex items-center justify-center space-x-2 shadow cursor-pointer"
              >
                <span>Proceed to Race Roster Portal</span>
                <ExternalLink className="w-4 h-4" />
              </a>
            </div>
          )}

          {/* Option 2: e-Transfer & In-Person */}
          {paymentMethod === 'etransfer' && (
            <div id="membership-panel-etransfer" className="bg-slate-50 dark:bg-dark-850 border border-slate-200 dark:border-dark-750 p-5 rounded-xl space-y-5 text-xs">

              {/* Dynamic Registration Fees from membership.json */}
              <div id="membership-etransfer-fees" className="space-y-3">
                <div className="border-b border-slate-200 dark:border-dark-700 pb-2">
                  <h4 className="text-sm font-athletic font-bold uppercase text-slate-900 dark:text-white">
                    {activeSeasonYear} Membership Tiers
                  </h4>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    {registrationFeesNotice} Under-30 Individual rate: $20 (+ fees).
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {membershipPlans.map((tier) => (
                    <div
                      key={tier.id}
                      className={`p-3 bg-white dark:bg-dark-900 border rounded-lg ${
                        tier.id === 'perpetual-senior'
                          ? 'sm:col-span-2 border-ocean/40 dark:border-volt/40'
                          : 'border-slate-200 dark:border-dark-700'
                      }`}
                    >
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-athletic font-bold text-xs uppercase text-slate-900 dark:text-white">{tier.name}</span>
                        <span className="font-athletic font-extrabold text-sm text-ocean dark:text-volt whitespace-nowrap">{tier.price}</span>
                      </div>
                      <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-normal">
                        {tier.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Instructions */}
              <div className="space-y-3 pt-1 border-t border-slate-200 dark:border-dark-700">
                <h4 className="text-sm font-athletic font-bold uppercase text-slate-900 dark:text-white">
                  How to Complete Your e-Transfer (or Join In Person):
                </h4>

                <ol className="list-decimal list-inside space-y-2 text-slate-700 dark:text-slate-300">
                  <li>
                    Message Registrar <strong>{registrarName}</strong> using our secure contact form below to receive current e-Transfer instructions.
                  </li>
                  <li>
                    Include your applicant details below so we can issue your Run Nova Scotia member number and reserve your annual tech shirt.
                  </li>
                  <li>
                    Or join in person at any Road Race Series event at the Run Nova Scotia booth (<strong>cash only</strong>).
                  </li>
                </ol>

                <div className="bg-white dark:bg-dark-900 border border-slate-200 dark:border-dark-700 p-3 rounded-lg text-slate-800 dark:text-slate-300 space-y-1 font-mono text-[11px] shadow-sm">
                  <p>• Full Name(s) &amp; Gender(s)</p>
                  <p>• Date(s) of Birth (YYYY-MM-DD)</p>
                  <p>• Full Mailing Address, Phone &amp; Email</p>
                  <p>• Membership Type (Under-30, Individual, Family 2–6, or Perpetual 65+)</p>
                  <p>• Desired T-Shirt Size(s) &amp; Amount e-Transferred</p>
                </div>

                <div className="pt-2">
                  <button
                    id="membership-etransfer-email-btn"
                    type="button"
                    onClick={() => onOpenContact?.({
                      boardMemberName: registrarName,
                      recipientLabel: `${registrarName} — Registrar`,
                      contactKey: organizationContact.registrarContactKey,
                    })}
                    className="inline-flex items-center space-x-2 text-xs font-athletic font-bold uppercase tracking-wider text-black bg-volt hover:bg-[#E5D800] px-4 py-2.5 rounded transition-colors cursor-pointer shadow"
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Message Registrar ({registrarName})</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Shirt preview callout */}
          <div id="membership-shirt-note" className="bg-slate-50 dark:bg-dark-850 p-4 rounded-xl border border-slate-200 dark:border-dark-750 flex items-center space-x-4 text-xs text-slate-700 dark:text-slate-300 shadow-sm">
            <div className="w-16 h-16 rounded-xl bg-ocean/10 dark:bg-volt/10 p-1.5 flex items-center justify-center flex-shrink-0 border border-slate-200 dark:border-dark-700 shadow-inner">
              <img
                src="./images/tshirt_zoomed.png"
                alt="Member Tech Shirt"
                className="max-h-full max-w-full object-contain drop-shadow hover:scale-110 transition-transform"
              />
            </div>
            <div>
              <span className="font-semibold text-slate-900 dark:text-white block text-xs uppercase font-athletic tracking-wide">
                Iconic Annual Run Nova Scotia Member Tech Shirt
              </span>
              <span className="text-[11px] text-slate-600 dark:text-slate-400">
                Every registered member receives a new-color collector's technical shirt each season. Available at series races or shipped directly.
              </span>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div id="membership-modal-footer" className="p-4 sm:p-6 bg-slate-50 dark:bg-dark-950 border-t border-slate-200 dark:border-dark-750 flex items-center justify-between">
          <button
            id="membership-modal-support-email"
            type="button"
            onClick={() => onOpenContact?.({
              boardMemberName: registrarName,
              recipientLabel: `${registrarName} — Registrar`,
              contactKey: organizationContact.registrarContactKey,
            })}
            className="text-xs text-ocean dark:text-volt hover:underline cursor-pointer"
          >
            Questions? Contact Registrar
          </button>
          <button
            id="membership-modal-close-btn"
            onClick={onClose}
            className="px-5 py-2 text-xs font-athletic uppercase tracking-wider text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white bg-white dark:bg-transparent border border-slate-300 dark:border-dark-700 rounded transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
}
