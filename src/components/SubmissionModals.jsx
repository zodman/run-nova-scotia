import React, { useState } from 'react';
import {
  X,
  Send,
  Copy,
  Check,
  Mail,
  MapPin,
  Download,
  ClipboardList,
  PlusCircle,
  MessageSquare,
  ExternalLink
} from 'lucide-react';
import { organizationContact, raceDirectorData } from '../data/resourcesData';

const CANADIAN_PROVINCES = [
  'Nova Scotia',
  'New Brunswick',
  'Prince Edward Island',
  'Newfoundland and Labrador',
  'Quebec',
  'Ontario',
  'Manitoba',
  'Saskatchewan',
  'Alberta',
  'British Columbia',
  'Yukon',
  'Northwest Territories',
  'Nunavut'
];

export default function SubmissionModals({ mode, onClose, onSwitchMode }) {
  const [submittedPayload, setSubmittedPayload] = useState(null);
  const [copied, setCopied] = useState(false);

  // Submit Race state
  const [raceForm, setRaceForm] = useState({
    title: '',
    location: '',
    date: '',
    startTime: '',
    description: '',
    website: '',
    firstName: '',
    lastName: '',
    email: ''
  });

  // Series Application state
  const [seriesForm, setSeriesForm] = useState({
    raceName: '',
    location: '',
    startFinish: '',
    avgParticipants: '',
    participantCap: '',
    raceDate: '',
    startTime: '',
    distances: '',
    seriesDistances: '',
    courseType: 'Single Loop',
    yearsHeld: '',
    runnerInfo: '',
    associatedEvents: '',
    timingMethod: 'Chip Timed',
    registrationFee: '',
    contactPerson: '',
    streetAddress: '',
    city: '',
    province: 'Nova Scotia',
    postalCode: '',
    phone: '',
    email: '',
    website: '',
    applyRoadRace: 'Yes',
    applyPerformance: 'No',
    isCertified: 'No',
    certExplanation: '',
    agreed: false
  });

  // Contact Us state
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    message: ''
  });

  if (!mode) return null;

  const resetAndClose = () => {
    setSubmittedPayload(null);
    setCopied(false);
    onClose();
  };

  const handleCopy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore clipboard restrictions
    }
  };

  const handleSubmitRace = (e) => {
    e.preventDefault();
    const subject = `Calendar Submission: ${raceForm.title}`;
    const body = [
      `Race Title: ${raceForm.title}`,
      `Location: ${raceForm.location}`,
      `Date: ${raceForm.date}`,
      `Start Time: ${raceForm.startTime}`,
      `Website / Social: ${raceForm.website || 'N/A'}`,
      `Short Description: ${raceForm.description || 'N/A'}`,
      `Contact Name: ${raceForm.firstName} ${raceForm.lastName}`,
      `Contact Email: ${raceForm.email}`
    ].join('\n');
    setSubmittedPayload({
      to: organizationContact.generalEmail,
      subject,
      body
    });
  };

  const handleSubmitSeries = (e) => {
    e.preventDefault();
    const subject = `Road Race Series Application: ${seriesForm.raceName}`;
    const body = [
      `Race Name: ${seriesForm.raceName}`,
      `Location: ${seriesForm.location}`,
      `Start / Finish: ${seriesForm.startFinish}`,
      `Date & Start Time: ${seriesForm.raceDate} at ${seriesForm.startTime}`,
      `Average Participants: ${seriesForm.avgParticipants} (Cap: ${seriesForm.participantCap || 'None'})`,
      `All Distances: ${seriesForm.distances}`,
      `Distances for Series: ${seriesForm.seriesDistances}`,
      `Course Type: ${seriesForm.courseType} | Years Held: ${seriesForm.yearsHeld}`,
      `Timing: ${seriesForm.timingMethod} | Fee: ${seriesForm.registrationFee}`,
      `Runner Amenities: ${seriesForm.runnerInfo}`,
      `Associated Events: ${seriesForm.associatedEvents}`,
      `Contact: ${seriesForm.contactPerson} (${seriesForm.phone}, ${seriesForm.email})`,
      `Address: ${seriesForm.streetAddress}, ${seriesForm.city}, ${seriesForm.province} ${seriesForm.postalCode}`,
      `Website: ${seriesForm.website}`,
      `Apply to Road Race Series: ${seriesForm.applyRoadRace}`,
      `Apply to Performance Series (5K/10K/21.1K): ${seriesForm.applyPerformance}`,
      `Athletics Canada Certified: ${seriesForm.isCertified}`,
      `Certification Notes: ${seriesForm.certExplanation || 'N/A'}`,
      `Agreed to Road Race Series Agreement: YES`
    ].join('\n');
    setSubmittedPayload({
      to: organizationContact.raceSeriesEmail,
      subject,
      body
    });
  };

  const handleSubmitContact = (e) => {
    e.preventDefault();
    const subject = `Run Nova Scotia Inquiry from ${contactForm.name}`;
    const body = [
      `Name: ${contactForm.name}`,
      `Email: ${contactForm.email}`,
      '',
      'Message:',
      contactForm.message
    ].join('\n');
    setSubmittedPayload({
      to: organizationContact.generalEmail,
      subject,
      body
    });
  };

  const inputClass =
    'w-full px-3.5 py-2.5 bg-slate-50 dark:bg-dark-950 border border-slate-300 dark:border-dark-700 rounded-lg text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:border-ocean dark:focus:border-volt transition-colors';
  const labelClass = 'block text-xs font-athletic font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1';

  const headerConfig = {
    'submit-race': {
      icon: PlusCircle,
      eyebrow: 'Events Calendar Submission',
      title: 'Submit Race to Events Calendar'
    },
    'series-application': {
      icon: ClipboardList,
      eyebrow: 'Sanctioned Provincial Series',
      title: 'Road Race Series Application'
    },
    contact: {
      icon: MessageSquare,
      eyebrow: 'Get In Touch',
      title: 'Contact Run Nova Scotia'
    }
  }[mode];

  const HeaderIcon = headerConfig.icon;

  return (
    <div
      id="submission-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fadeIn"
      onClick={resetAndClose}
    >
      <div
        id="submission-modal-dialog"
        className="relative w-full max-w-2xl bg-white dark:bg-dark-900 border border-slate-200 dark:border-dark-700 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 sm:p-6 bg-slate-50 dark:bg-dark-850 border-b border-slate-200 dark:border-dark-750 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-ocean/10 dark:bg-volt/15 border border-ocean/25 dark:border-volt/30 flex items-center justify-center text-ocean dark:text-volt">
              <HeaderIcon className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] uppercase font-athletic font-bold text-ocean dark:text-volt tracking-widest block">
                {headerConfig.eyebrow}
              </span>
              <h3 className="text-xl font-athletic font-bold uppercase text-slate-900 dark:text-white">
                {headerConfig.title}
              </h3>
            </div>
          </div>

          <button
            onClick={resetAndClose}
            aria-label="Close modal"
            className="w-8 h-8 rounded-full bg-slate-200 dark:bg-dark-800 hover:bg-volt hover:text-black text-slate-700 dark:text-slate-300 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-5 text-sm">
          {submittedPayload ? (
            <div className="space-y-5">
              <div className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/50 space-y-1.5">
                <div className="font-athletic text-base font-bold uppercase text-emerald-800 dark:text-emerald-300">
                  Your Submission Is Ready to Send
                </div>
                <p className="text-xs text-emerald-700 dark:text-emerald-200/80">
                  Click below to open your email app pre-addressed to <strong>{submittedPayload.to}</strong>, or copy the formatted details if you prefer webmail.
                </p>
              </div>

              <pre className="p-4 rounded-xl bg-slate-100 dark:bg-dark-950 border border-slate-200 dark:border-dark-750 text-xs text-slate-800 dark:text-slate-200 whitespace-pre-wrap font-mono max-h-60 overflow-y-auto">
                {submittedPayload.body}
              </pre>

              <div className="flex flex-wrap gap-3">
                <a
                  href={`mailto:${submittedPayload.to}?subject=${encodeURIComponent(submittedPayload.subject)}&body=${encodeURIComponent(submittedPayload.body)}`}
                  className="flex-1 py-3 px-4 bg-volt hover:bg-[#e5d800] text-black font-athletic font-bold text-xs uppercase tracking-wider rounded-lg flex items-center justify-center space-x-2 shadow transition-colors"
                >
                  <Mail className="w-4 h-4" />
                  <span>Open Email to {submittedPayload.to}</span>
                </a>
                <button
                  type="button"
                  onClick={() => handleCopy(`To: ${submittedPayload.to}\nSubject: ${submittedPayload.subject}\n\n${submittedPayload.body}`)}
                  className="py-3 px-4 bg-slate-100 hover:bg-slate-200 dark:bg-dark-800 dark:hover:bg-dark-700 text-slate-800 dark:text-white border border-slate-300 dark:border-dark-600 font-athletic font-bold text-xs uppercase tracking-wider rounded-lg flex items-center space-x-2 cursor-pointer transition-colors"
                >
                  {copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                  <span>{copied ? 'Copied!' : 'Copy Details'}</span>
                </button>
              </div>
            </div>
          ) : mode === 'submit-race' ? (
            <form onSubmit={handleSubmitRace} className="space-y-4">
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                Submit any Nova Scotia road race for inclusion on the general Events Calendar, whether or not it is part of a Run NS series.{' '}
                <button
                  type="button"
                  onClick={() => onSwitchMode('series-application')}
                  className="text-ocean dark:text-volt font-semibold hover:underline cursor-pointer"
                >
                  Applying for the Road Race Series instead?
                </button>
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className={labelClass}>Race Title *</label>
                  <input required className={inputClass} value={raceForm.title} onChange={(e) => setRaceForm({ ...raceForm, title: e.target.value })} placeholder="e.g. Coastal Harbour 5K" />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Location *</label>
                  <input required className={inputClass} value={raceForm.location} onChange={(e) => setRaceForm({ ...raceForm, location: e.target.value })} placeholder="Venue & Town, NS" />
                </div>
                <div>
                  <label className={labelClass}>Date *</label>
                  <input required type="date" className={inputClass} value={raceForm.date} onChange={(e) => setRaceForm({ ...raceForm, date: e.target.value })} />
                </div>
                <div>
                  <label className={labelClass}>Start Time *</label>
                  <input required className={inputClass} value={raceForm.startTime} onChange={(e) => setRaceForm({ ...raceForm, startTime: e.target.value })} placeholder="e.g. 9:00 AM" />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Web or Social Media Site</label>
                  <input type="url" className={inputClass} value={raceForm.website} onChange={(e) => setRaceForm({ ...raceForm, website: e.target.value })} placeholder="https://..." />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Short Description</label>
                  <textarea rows={3} className={inputClass} value={raceForm.description} onChange={(e) => setRaceForm({ ...raceForm, description: e.target.value })} placeholder="Distances, charity beneficiary, highlights..." />
                </div>
                <div>
                  <label className={labelClass}>Contact First Name *</label>
                  <input required className={inputClass} value={raceForm.firstName} onChange={(e) => setRaceForm({ ...raceForm, firstName: e.target.value })} />
                </div>
                <div>
                  <label className={labelClass}>Contact Last Name *</label>
                  <input required className={inputClass} value={raceForm.lastName} onChange={(e) => setRaceForm({ ...raceForm, lastName: e.target.value })} />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Contact Email *</label>
                  <input required type="email" className={inputClass} value={raceForm.email} onChange={(e) => setRaceForm({ ...raceForm, email: e.target.value })} />
                </div>
              </div>

              <button type="submit" className="w-full py-3 bg-volt hover:bg-[#e5d800] text-black font-athletic font-bold text-sm uppercase tracking-wider rounded-lg flex items-center justify-center space-x-2 shadow cursor-pointer transition-colors">
                <Send className="w-4 h-4" />
                <span>Prepare Calendar Submission</span>
              </button>
            </form>
          ) : mode === 'series-application' ? (
            <form onSubmit={handleSubmitSeries} className="space-y-4">
              <div className="p-3.5 rounded-xl bg-ocean/10 dark:bg-volt/10 border border-ocean/25 dark:border-volt/30 flex items-center justify-between gap-3">
                <div className="text-xs text-slate-700 dark:text-slate-200">
                  <strong>Important:</strong> Review the official 2026 Road Race Series Agreement before applying.
                </div>
                <a
                  href={raceDirectorData.seriesAgreementPdf}
                  target="_blank"
                  rel="noopener noreferrer"
                  download
                  className="px-3 py-1.5 bg-white dark:bg-dark-900 border border-slate-300 dark:border-dark-600 rounded-lg text-[11px] font-athletic font-bold uppercase text-ocean dark:text-volt inline-flex items-center space-x-1 shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Agreement PDF</span>
                </a>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className={labelClass}>Race Name *</label>
                  <input required className={inputClass} value={seriesForm.raceName} onChange={(e) => setSeriesForm({ ...seriesForm, raceName: e.target.value })} />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Race Location (Civic Address / Park) *</label>
                  <input required className={inputClass} value={seriesForm.location} onChange={(e) => setSeriesForm({ ...seriesForm, location: e.target.value })} />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Start / Finish Location *</label>
                  <input required className={inputClass} value={seriesForm.startFinish} onChange={(e) => setSeriesForm({ ...seriesForm, startFinish: e.target.value })} />
                </div>
                <div>
                  <label className={labelClass}>Average # Participants *</label>
                  <input required className={inputClass} value={seriesForm.avgParticipants} onChange={(e) => setSeriesForm({ ...seriesForm, avgParticipants: e.target.value })} />
                </div>
                <div>
                  <label className={labelClass}>Participant Cap (If Any)</label>
                  <input className={inputClass} value={seriesForm.participantCap} onChange={(e) => setSeriesForm({ ...seriesForm, participantCap: e.target.value })} />
                </div>
                <div>
                  <label className={labelClass}>Race Day &amp; Date *</label>
                  <input required type="date" className={inputClass} value={seriesForm.raceDate} onChange={(e) => setSeriesForm({ ...seriesForm, raceDate: e.target.value })} />
                </div>
                <div>
                  <label className={labelClass}>Start Time *</label>
                  <input required className={inputClass} value={seriesForm.startTime} onChange={(e) => setSeriesForm({ ...seriesForm, startTime: e.target.value })} placeholder="e.g. 9:00 AM" />
                </div>
                <div>
                  <label className={labelClass}>Race Distance(s) *</label>
                  <input required className={inputClass} value={seriesForm.distances} onChange={(e) => setSeriesForm({ ...seriesForm, distances: e.target.value })} placeholder="e.g. 5K, 10K, Half" />
                </div>
                <div>
                  <label className={labelClass}>Distances Considered for Series *</label>
                  <input required className={inputClass} value={seriesForm.seriesDistances} onChange={(e) => setSeriesForm({ ...seriesForm, seriesDistances: e.target.value })} />
                </div>
                <div>
                  <label className={labelClass}>Course Type *</label>
                  <select className={inputClass} value={seriesForm.courseType} onChange={(e) => setSeriesForm({ ...seriesForm, courseType: e.target.value })}>
                    <option>Out &amp; Back</option>
                    <option>Single Loop</option>
                    <option>Multiple Loops</option>
                    <option>Point to Point</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Years Race Has Been Held *</label>
                  <input required className={inputClass} value={seriesForm.yearsHeld} onChange={(e) => setSeriesForm({ ...seriesForm, yearsHeld: e.target.value })} />
                </div>
                <div>
                  <label className={labelClass}>Timing Method *</label>
                  <select className={inputClass} value={seriesForm.timingMethod} onChange={(e) => setSeriesForm({ ...seriesForm, timingMethod: e.target.value })}>
                    <option>Chip Timed</option>
                    <option>Manual Timing</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Registration Fee *</label>
                  <input required className={inputClass} value={seriesForm.registrationFee} onChange={(e) => setSeriesForm({ ...seriesForm, registrationFee: e.target.value })} placeholder="e.g. $35–$50" />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Things Runners Should Know (Lockers/Showers) *</label>
                  <textarea required rows={2} className={inputClass} value={seriesForm.runnerInfo} onChange={(e) => setSeriesForm({ ...seriesForm, runnerInfo: e.target.value })} />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Associated Events (Festivals, etc.) *</label>
                  <input required className={inputClass} value={seriesForm.associatedEvents} onChange={(e) => setSeriesForm({ ...seriesForm, associatedEvents: e.target.value })} />
                </div>
                <div>
                  <label className={labelClass}>Contact Person *</label>
                  <input required className={inputClass} value={seriesForm.contactPerson} onChange={(e) => setSeriesForm({ ...seriesForm, contactPerson: e.target.value })} />
                </div>
                <div>
                  <label className={labelClass}>Phone *</label>
                  <input required className={inputClass} value={seriesForm.phone} onChange={(e) => setSeriesForm({ ...seriesForm, phone: e.target.value })} />
                </div>
                <div>
                  <label className={labelClass}>Email *</label>
                  <input required type="email" className={inputClass} value={seriesForm.email} onChange={(e) => setSeriesForm({ ...seriesForm, email: e.target.value })} />
                </div>
                <div>
                  <label className={labelClass}>Website *</label>
                  <input required type="url" className={inputClass} value={seriesForm.website} onChange={(e) => setSeriesForm({ ...seriesForm, website: e.target.value })} placeholder="https://..." />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelClass}>Street Address *</label>
                  <input required className={inputClass} value={seriesForm.streetAddress} onChange={(e) => setSeriesForm({ ...seriesForm, streetAddress: e.target.value })} />
                </div>
                <div>
                  <label className={labelClass}>City *</label>
                  <input required className={inputClass} value={seriesForm.city} onChange={(e) => setSeriesForm({ ...seriesForm, city: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className={labelClass}>Province *</label>
                    <select className={inputClass} value={seriesForm.province} onChange={(e) => setSeriesForm({ ...seriesForm, province: e.target.value })}>
                      {CANADIAN_PROVINCES.map((p) => <option key={p}>{p}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className={labelClass}>Postal Code *</label>
                    <input required className={inputClass} value={seriesForm.postalCode} onChange={(e) => setSeriesForm({ ...seriesForm, postalCode: e.target.value })} />
                  </div>
                </div>
                <div>
                  <label className={labelClass}>Apply to Road Race Series? *</label>
                  <select className={inputClass} value={seriesForm.applyRoadRace} onChange={(e) => setSeriesForm({ ...seriesForm, applyRoadRace: e.target.value })}>
                    <option>Yes</option>
                    <option>No</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Apply to Performance Series? *</label>
                  <select className={inputClass} value={seriesForm.applyPerformance} onChange={(e) => setSeriesForm({ ...seriesForm, applyPerformance: e.target.value })}>
                    <option>No</option>
                    <option>Yes</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Athletics Canada Certified? *</label>
                  <select className={inputClass} value={seriesForm.isCertified} onChange={(e) => setSeriesForm({ ...seriesForm, isCertified: e.target.value })}>
                    <option>No</option>
                    <option>Yes</option>
                  </select>
                </div>
                <div>
                  <label className={labelClass}>Certification Timeline / Notes</label>
                  <input className={inputClass} value={seriesForm.certExplanation} onChange={(e) => setSeriesForm({ ...seriesForm, certExplanation: e.target.value })} placeholder="Required if applying for Performance Series" />
                </div>
              </div>

              <label className="flex items-start space-x-2.5 text-xs text-slate-700 dark:text-slate-300 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  required
                  checked={seriesForm.agreed}
                  onChange={(e) => setSeriesForm({ ...seriesForm, agreed: e.target.checked })}
                  className="mt-0.5 accent-volt"
                />
                <span>I have read and agree to the Run Nova Scotia Road Race Series Agreement. *</span>
              </label>

              <button type="submit" className="w-full py-3 bg-volt hover:bg-[#e5d800] text-black font-athletic font-bold text-sm uppercase tracking-wider rounded-lg flex items-center justify-center space-x-2 shadow cursor-pointer transition-colors">
                <Send className="w-4 h-4" />
                <span>Prepare Series Application</span>
              </button>
            </form>
          ) : (
            <form onSubmit={handleSubmitContact} className="space-y-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-dark-850 border border-slate-200 dark:border-dark-750 space-y-2 text-xs">
                <div className="flex items-center space-x-2 text-slate-700 dark:text-slate-300">
                  <MapPin className="w-4 h-4 text-ocean dark:text-volt shrink-0" />
                  <span><strong>Mailing Address Only:</strong> {organizationContact.mailingAddress}</span>
                </div>
                <div className="flex items-center space-x-2 text-slate-700 dark:text-slate-300">
                  <Mail className="w-4 h-4 text-ocean dark:text-volt shrink-0" />
                  <a href={`mailto:${organizationContact.generalEmail}`} className="text-ocean dark:text-volt hover:underline font-medium">
                    {organizationContact.generalEmail}
                  </a>
                </div>
              </div>

              <div>
                <label className={labelClass}>Your Name *</label>
                <input required className={inputClass} value={contactForm.name} onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })} />
              </div>
              <div>
                <label className={labelClass}>Your Email *</label>
                <input required type="email" className={inputClass} value={contactForm.email} onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })} />
              </div>
              <div>
                <label className={labelClass}>How Can We Help? *</label>
                <textarea required rows={4} className={inputClass} value={contactForm.message} onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })} placeholder="Questions about membership, races, volunteering, or sponsorship..." />
              </div>

              <button type="submit" className="w-full py-3 bg-volt hover:bg-[#e5d800] text-black font-athletic font-bold text-sm uppercase tracking-wider rounded-lg flex items-center justify-center space-x-2 shadow cursor-pointer transition-colors">
                <Send className="w-4 h-4" />
                <span>Prepare Inquiry</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
