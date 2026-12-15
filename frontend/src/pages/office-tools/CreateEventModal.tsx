import React, { useState } from 'react';
import { Award, Copy, FlaskConical, Globe, Layers, Sparkles, Trophy, Users, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import type { DynamicCustomFieldDef, TalentTestConfigData } from './talentTestPdf';
import { SCHOOL_NAME, SCHOOL_SHORT_NAME } from '../../config/branding';

interface CreateEventModalProps {
  existingEvents: TalentTestConfigData[];
  defaultWebsiteUrl: string;
  onClose: () => void;
  onCreated: (createdEvent: TalentTestConfigData) => void;
}

const EVENT_PRESETS: Array<{
  id: string;
  label: string;
  desc: string;
  icon: React.FC<{ className?: string }>;
  themeAccent: string;
  passTitle: string;
  badgeText: string;
  classOptions: string[];
  customFields: DynamicCustomFieldDef[];
}> = [
  {
    id: 'TALENT_TEST',
    label: 'Talent Test / Exam',
    desc: 'Olympiad, Maths/Science Hunt',
    icon: Award,
    themeAccent: 'royal-indigo',
    passTitle: 'HALL TICKET',
    badgeText: 'CLASS 3 TO CLASS 10',
    classOptions: ['Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'],
    customFields: [],
  },
  {
    id: 'SCIENCE_FAIR',
    label: 'Science Expo / Project',
    desc: 'Exhibitions & Innovation',
    icon: FlaskConical,
    themeAccent: 'emerald-teal',
    passTitle: 'PARTICIPATION PASS',
    badgeText: 'INNOVATION & EXPO',
    classOptions: ['Sub-Junior (3-5)', 'Junior (6-7)', 'Senior (8-10)'],
    customFields: [
      { key: 'projectTitle', label: 'Project / Model Title', type: 'TEXT', required: true, placeholder: 'Enter working model name' },
      { key: 'partnerName', label: 'Team Partner (Optional)', type: 'TEXT', required: false, placeholder: 'Partner student name' },
    ],
  },
  {
    id: 'SPORTS',
    label: 'Sports Meet / Games',
    desc: 'Track, Kabaddi, Chess, Kho-Kho',
    icon: Trophy,
    themeAccent: 'amber-gold',
    passTitle: 'ATHLETE PASS',
    badgeText: 'ANNUAL SPORTS MEET',
    classOptions: ['Under-10', 'Under-12', 'Under-14', 'Under-17'],
    customFields: [
      { key: 'sportName', label: 'Primary Sport / Game', type: 'SELECT', required: true, options: ['100m Sprint', 'Long Jump', 'Chess', 'Carroms', 'Kabaddi', 'Kho-Kho'] },
      { key: 'jerseySize', label: 'Jersey / T-Shirt Size', type: 'SELECT', required: false, options: ['Small (S)', 'Medium (M)', 'Large (L)', 'XL'] },
    ],
  },
  {
    id: 'SCHOLARSHIP',
    label: 'Scholarship Admission Test',
    desc: 'Merit Fee Waiver Screening',
    icon: Sparkles,
    themeAccent: 'violet-plum',
    passTitle: 'ADMIT CARD',
    badgeText: 'SCHOLARSHIP SCREENING',
    classOptions: ['Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'],
    customFields: [
      { key: 'lastYearPercentage', label: 'Previous Class Percentage (%)', type: 'NUMBER', required: false, placeholder: 'e.g. 92' },
    ],
  },
  {
    id: 'WORKSHOP',
    label: 'Camp / Workshop / Event',
    desc: 'Coding, Robotics, Summer Camp',
    icon: Users,
    themeAccent: 'rose-crimson',
    passTitle: 'ENTRY PASS',
    badgeText: 'LIMITED SEATS',
    classOptions: ['Class 1-3', 'Class 4-6', 'Class 7-10'],
    customFields: [
      { key: 'batchSlot', label: 'Preferred Session Slot', type: 'SELECT', required: true, options: ['Morning (9 AM - 12 PM)', 'Afternoon (2 PM - 5 PM)'] },
    ],
  },
  {
    id: 'CUSTOM',
    label: 'Blank Custom Event',
    desc: 'Full Manual Control',
    icon: Layers,
    themeAccent: 'royal-indigo',
    passTitle: 'ENTRY PASS',
    badgeText: 'OPEN FOR REGISTRATION',
    classOptions: ['Class 3', 'Class 4', 'Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10'],
    customFields: [],
  },
];

const slugify = (val: string) =>
  val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export const CreateEventModal: React.FC<CreateEventModalProps> = ({
  existingEvents,
  defaultWebsiteUrl,
  onClose,
  onCreated,
}) => {
  const [selectedPreset, setSelectedPreset] = useState('TALENT_TEST');
  const [cloneFromId, setCloneFromId] = useState('');
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [subtitle, setSubtitle] = useState('');
  const [examDate, setExamDate] = useState('');
  const [examTime, setExamTime] = useState('10:00 AM - 12:00 PM');
  const [eligibleClasses, setEligibleClasses] = useState('Class 3 to Class 10');
  const [isFreeEvent, setIsFreeEvent] = useState(false);
  const [registrationFee, setRegistrationFee] = useState<number>(100);
  const [submitting, setSubmitting] = useState(false);

  const presetObj = EVENT_PRESETS.find((p) => p.id === selectedPreset) || EVENT_PRESETS[0];

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!slugTouched) {
      setSlug(slugify(val));
    }
  };

  const previewBase = (
    defaultWebsiteUrl ||
    (typeof window !== 'undefined' ? window.location.origin : 'https://jyschool.vercel.app')
  ).replace(/\/+$/, '');
  const liveSlug = slug || 'your-event-link';
  const liveLinkPreview = `${previewBase}/#/events/${liveSlug}`;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error('Please enter Event / Test Title');
      return;
    }

    setSubmitting(true);
    try {
      const payload: Record<string, any> = {
        eventType: selectedPreset,
        title: title.trim(),
        slug: liveSlug,
        subtitle: subtitle.trim(),
        badgeText: presetObj.badgeText,
        examDate: examDate.trim(),
        examTime: examTime.trim(),
        eligibleClasses: eligibleClasses.trim(),
        isFreeEvent,
        registrationFee: isFreeEvent ? 0 : Math.max(0, registrationFee),
        publicWebsiteUrl: previewBase,
        isRegistrationOpen: true,
        isPublishedToWebsite: true,
      };

      if (cloneFromId) {
        payload.cloneFromEventId = cloneFromId;
      } else {
        payload.themeAccent = presetObj.themeAccent;
        payload.passTitle = presetObj.passTitle;
        payload.classOptions = presetObj.classOptions;
        payload.heroImageUrl = '';
        payload.heroImageCaption = '';
        payload.formConfig = {
          showMedium: selectedPreset === 'TALENT_TEST' || selectedPreset === 'SCHOLARSHIP',
          showDob: true,
          showVillage: true,
          showSchoolName: true,
          showGender: selectedPreset === 'SPORTS',
          showMotherName: false,
          showPhotoUpload: false,
          showHallTicketDownload: true,
          enableMarksAndRanks: selectedPreset === 'TALENT_TEST' || selectedPreset === 'SCHOLARSHIP',
          defaultSchoolName: SCHOOL_NAME,
          customFields: presetObj.customFields,
        };
      }

      const res: any = await api.post('/api/talent-test/events', payload);
      const created = res.data;
      toast.success(`Created "${created.title}"! Live URL: #/events/${created.slug}`);
      onCreated(created);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create event');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-600/30 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border border-indigo-100 shadow-2xl max-w-2xl w-full max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-indigo-100 flex items-center justify-between bg-[#FAF9FF] shrink-0">
          <div>
            <h3 className="text-base font-black text-slate-900">Create New Test / Registration Event</h3>
            <p className="text-xs font-medium text-slate-500">
              Generates an independent public link, QR code, registration database &amp; passes instantly.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleCreate} className="p-6 space-y-5 overflow-y-auto flex-1">
          {/* 1. Event Preset Selector */}
          <div>
            <label className="block text-[11px] font-black text-slate-600 uppercase mb-2">
              1. Choose Event Template Preset
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {EVENT_PRESETS.map((p) => {
                const Icon = p.icon;
                const active = selectedPreset === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setSelectedPreset(p.id);
                      setEligibleClasses(p.classOptions.join(', '));
                    }}
                    className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                      active
                        ? 'bg-indigo-50/90 border-indigo-500 ring-2 ring-indigo-200'
                        : 'bg-slate-50/70 border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Icon className={`w-4 h-4 ${active ? 'text-indigo-700' : 'text-slate-500'}`} />
                      <span className={`text-xs font-black ${active ? 'text-indigo-900' : 'text-slate-800'}`}>
                        {p.label}
                      </span>
                    </div>
                    <p className="text-[10.5px] font-medium text-slate-500 mt-1">{p.desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Clone From Existing */}
          {existingEvents.length > 0 && (
            <div className="p-3.5 rounded-2xl bg-indigo-50/50 border border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex items-center gap-2">
                <Copy className="w-4 h-4 text-indigo-600 shrink-0" />
                <div>
                  <div className="text-xs font-black text-indigo-950">Or Clone Settings From Previous Event</div>
                  <div className="text-[10.5px] text-slate-500">
                    Copies branding, UPI QR, custom fields &amp; instructions automatically.
                  </div>
                </div>
              </div>
              <select
                value={cloneFromId}
                onChange={(e) => setCloneFromId(e.target.value)}
                className="px-3 py-2 bg-white border border-indigo-200 rounded-xl text-xs font-bold text-slate-800 outline-none sm:max-w-[230px]"
              >
                <option value="">Use Fresh Template Above</option>
                {existingEvents.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    Clone: {ev.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* 2. Event Title & Auto URL Slug */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="sm:col-span-2">
              <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
                Event / Exam Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="e.g. National Science Talent Test 2027"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:bg-white focus:border-indigo-500"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-black text-indigo-700 uppercase mb-1">
                Custom Public URL Slug (Auto-updates from title)
              </label>
              <div className="flex items-center bg-indigo-50/40 border border-indigo-200 rounded-xl overflow-hidden">
                <span className="px-3 py-2.5 bg-indigo-100/70 text-indigo-800 font-mono text-xs font-bold border-r border-indigo-200">
                  /#/events/
                </span>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(slugify(e.target.value));
                  }}
                  placeholder="science-talent-test-2027"
                  className="flex-1 px-3 py-2.5 bg-transparent font-mono text-xs font-black text-indigo-900 outline-none"
                />
              </div>
              <div className="flex items-center gap-1.5 mt-1 text-[11px] font-semibold text-slate-500">
                <Globe className="w-3 h-3 text-indigo-500" />
                <span className="truncate">Live Link: {liveLinkPreview}</span>
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
                Subtitle / Description
              </label>
              <input
                type="text"
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="e.g. Inter-School Science Exhibition & Merit Awards"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:bg-white focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">Event / Exam Date</label>
              <input
                type="text"
                value={examDate}
                onChange={(e) => setExamDate(e.target.value)}
                placeholder="e.g. 28 Feb 2027"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:bg-white focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">Timing</label>
              <input
                type="text"
                value={examTime}
                onChange={(e) => setExamTime(e.target.value)}
                placeholder="10:00 AM - 12:00 PM"
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:bg-white focus:border-indigo-500"
              />
            </div>

            <div className="sm:col-span-2 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFreeEvent}
                  onChange={(e) => setIsFreeEvent(e.target.checked)}
                  className="w-4 h-4 accent-emerald-600"
                />
                <span className="text-xs font-black text-slate-800">
                  Free Registration (Hide UPI Payment Box on Form)
                </span>
              </label>

              {!isFreeEvent && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-slate-600">Fee (₹):</span>
                  <input
                    type="number"
                    min={0}
                    value={registrationFee}
                    onChange={(e) => setRegistrationFee(parseInt(e.target.value, 10) || 0)}
                    className="w-24 px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-black text-emerald-700 outline-none focus:border-indigo-500"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#4F46E5] to-[#6D28D9] text-white text-xs font-black shadow-sm cursor-pointer disabled:opacity-60"
            >
              {submitting ? 'Creating Event...' : 'Create Event & Customize Studio'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
