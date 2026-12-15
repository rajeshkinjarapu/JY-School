import React, { useRef } from 'react';
import {
  Globe,
  Image as ImageIcon,
  Layers,
  Palette,
  Plus,
  ShieldCheck,
  Sliders,
  Trash2,
  Upload,
} from 'lucide-react';
import type {
  DynamicCustomFieldDef,
  DynamicFormConfig,
  TalentTestConfigData,
} from './talentTestPdf';
import { getSchoolBranding } from '../../config/branding';

interface EventStudioSettingsTabProps {
  settingsForm: TalentTestConfigData;
  setSettingsForm: React.Dispatch<React.SetStateAction<TalentTestConfigData>>;
  savingConfig: boolean;
  uploadingAsset: string | null;
  onUploadAsset: (
    file: File,
    field: 'qrCodeUrl' | 'posterUrl' | 'heroImageUrl' | 'convenorSignatureUrl'
  ) => void;
  onSaveSettings: (e: React.FormEvent) => void;
  onDeleteEvent?: () => void;
  resolveFileUrl: (url?: string | null) => string;
  schoolPrincipalSignatureUrl?: string;
}

const THEME_OPTIONS = [
  { id: 'royal-indigo', label: 'Royal Indigo', swatch: 'from-[#4F46E5] to-[#3730A3]' },
  { id: 'emerald-teal', label: 'Emerald Green', swatch: 'from-[#059669] to-[#0D9488]' },
  { id: 'amber-gold', label: 'Amber Gold', swatch: 'from-[#D97706] to-[#B45309]' },
  { id: 'rose-crimson', label: 'Rose Crimson', swatch: 'from-[#E11D48] to-[#BE123C]' },
  { id: 'violet-plum', label: 'Violet Plum', swatch: 'from-[#7C3AED] to-[#5B21B6]' },
];

const slugify = (val: string) =>
  val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

export const EventStudioSettingsTab: React.FC<EventStudioSettingsTabProps> = ({
  settingsForm,
  setSettingsForm,
  savingConfig,
  uploadingAsset,
  onUploadAsset,
  onSaveSettings,
  onDeleteEvent,
  resolveFileUrl,
  schoolPrincipalSignatureUrl,
}) => {
  const qrInputRef = useRef<HTMLInputElement>(null);
  const posterInputRef = useRef<HTMLInputElement>(null);
  const heroInputRef = useRef<HTMLInputElement>(null);
  const convenorSigInputRef = useRef<HTMLInputElement>(null);

  const formCfg: DynamicFormConfig = {
    showMedium: true,
    showDob: true,
    showVillage: true,
    showSchoolName: true,
    showReferenceTeacher: true,
    showGender: false,
    showMotherName: false,
    showPhotoUpload: false,
    showHallTicketDownload: true,
    enableMarksAndRanks: true,
    defaultSchoolName: getSchoolBranding().schoolName,
    convenorSignatureUrl: '',
    convenorSignatureLabel: 'Exam Convenor',
    customFields: [],
    ...(settingsForm.formConfig || {}),
  };

  const updateFormCfg = (patch: Partial<DynamicFormConfig>) => {
    setSettingsForm((prev) => ({
      ...prev,
      formConfig: {
        ...formCfg,
        ...(prev.formConfig || {}),
        ...patch,
      },
    }));
  };

  const customFields = formCfg.customFields || [];

  const handleAddCustomField = () => {
    const idx = customFields.length + 1;
    const next: DynamicCustomFieldDef = {
      key: `field_${Date.now()}`,
      label: `Custom Field ${idx}`,
      type: 'TEXT',
      required: false,
      placeholder: '',
      options: [],
    };
    updateFormCfg({ customFields: [...customFields, next] });
  };

  const handleUpdateCustomField = (
    idx: number,
    patch: Partial<DynamicCustomFieldDef>
  ) => {
    const updated = customFields.map((f, i) => {
      if (i !== idx) return f;
      const merged = { ...f, ...patch };
      if (patch.label !== undefined) {
        const autoKey = patch.label
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '_')
          .replace(/^_+|_+$/g, '');
        if (autoKey) merged.key = autoKey;
      }
      return merged;
    });
    updateFormCfg({ customFields: updated });
  };

  const handleRemoveCustomField = (idx: number) => {
    updateFormCfg({
      customFields: customFields.filter((_, i) => i !== idx),
    });
  };

  const domainBase = (
    settingsForm.publicWebsiteUrl ||
    (typeof window !== 'undefined' ? window.location.origin : 'https://jyschool.vercel.app')
  ).replace(
    /\/+$/,
    ''
  );
  const isPrimaryRamanujan = settingsForm.id === '1';
  const currentSlug = settingsForm.slug || 'srinivasa-ramanujan-talent-test';
  const resolvedPreviewLink = isPrimaryRamanujan && currentSlug === 'srinivasa-ramanujan-talent-test'
    ? `${domainBase}/#/srinivasa-ramanujan-talent-test`
    : `${domainBase}/#/events/${currentSlug}`;

  return (
    <form onSubmit={onSaveSettings} className="space-y-4">
      {/* SECTION 1: Identity, Custom URL & Visibility */}
      <div className="bg-white rounded-[20px] border border-indigo-100/90 shadow-[0_12px_32px_-8px_rgba(79,70,229,0.08)] p-5 md:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
              <Sliders className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">
                1. Event Identity, Schedule &amp; Custom Public URL
              </h3>
              <p className="text-xs font-medium text-slate-500">
                Changes update the Website Registration Page, Hall Tickets &amp; QR instantly.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-indigo-50/70 border border-indigo-200 cursor-pointer">
              <input
                type="checkbox"
                checked={settingsForm.isPublishedToWebsite !== false}
                onChange={(e) =>
                  setSettingsForm((p) => ({ ...p, isPublishedToWebsite: e.target.checked }))
                }
                className="w-4 h-4 accent-indigo-600"
              />
              <span className="text-xs font-black text-indigo-900">Listed on Website Portal</span>
            </label>
            <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-50/70 border border-emerald-200 cursor-pointer">
              <input
                type="checkbox"
                checked={settingsForm.isRegistrationOpen !== false}
                onChange={(e) =>
                  setSettingsForm((p) => ({
                    ...p,
                    isRegistrationOpen: e.target.checked,
                    status: e.target.checked ? 'OPEN' : 'CLOSED',
                  }))
                }
                className="w-4 h-4 accent-emerald-600"
              />
              <span className="text-xs font-black text-emerald-900">Registrations Open</span>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
              Event / Exam Title
            </label>
            <input
              type="text"
              value={settingsForm.title || ''}
              onChange={(e) => setSettingsForm((p) => ({ ...p, title: e.target.value }))}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:bg-white focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
              Event Category
            </label>
            <select
              value={settingsForm.eventType || 'TALENT_TEST'}
              onChange={(e) => setSettingsForm((p) => ({ ...p, eventType: e.target.value }))}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:bg-white focus:border-indigo-500"
            >
              <option value="TALENT_TEST">Talent Test / Exam</option>
              <option value="SCHOLARSHIP">Scholarship Test</option>
              <option value="SCIENCE_FAIR">Science Expo / Project</option>
              <option value="SPORTS">Sports / Games</option>
              <option value="WORKSHOP">Workshop / Camp</option>
              <option value="CUSTOM">Custom School Event</option>
            </select>
          </div>

          <div className="lg:col-span-2">
            <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
              Subtitle / Tagline
            </label>
            <input
              type="text"
              value={settingsForm.subtitle || ''}
              onChange={(e) => setSettingsForm((p) => ({ ...p, subtitle: e.target.value }))}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:bg-white focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
              Hero Pill Badge
            </label>
            <input
              type="text"
              value={settingsForm.badgeText || ''}
              onChange={(e) => setSettingsForm((p) => ({ ...p, badgeText: e.target.value }))}
              placeholder="e.g. CLASS 5 TO CLASS 10"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:bg-white focus:border-indigo-500"
            />
          </div>

          <div className="md:col-span-2 lg:col-span-2">
            <label className="block text-[11px] font-black text-indigo-700 uppercase mb-1">
              Custom URL Slug
            </label>
            <div className="flex items-center bg-indigo-50/40 border border-indigo-200 rounded-xl overflow-hidden">
              <span className="px-3 py-2.5 bg-indigo-100/70 text-indigo-800 font-mono text-xs font-bold border-r border-indigo-200">
                {isPrimaryRamanujan ? '/#/' : '/#/events/'}
              </span>
              <input
                type="text"
                value={settingsForm.slug || ''}
                disabled={isPrimaryRamanujan}
                onChange={(e) => setSettingsForm((p) => ({ ...p, slug: slugify(e.target.value) }))}
                className="flex-1 px-3 py-2.5 bg-transparent font-mono text-xs font-black text-indigo-900 outline-none disabled:opacity-70"
              />
            </div>
            <p className="text-[11px] font-semibold text-slate-500 mt-1 flex items-center gap-1">
              <Globe className="w-3 h-3 text-indigo-500" />
              <span className="truncate">{resolvedPreviewLink}</span>
            </p>
          </div>

          <div>
            <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
              Public Website Domain
            </label>
            <input
              type="url"
              value={settingsForm.publicWebsiteUrl || (typeof window !== 'undefined' ? window.location.origin : '')}
              onChange={(e) => setSettingsForm((p) => ({ ...p, publicWebsiteUrl: e.target.value }))}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:bg-white focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">Exam / Event Date</label>
            <input
              type="text"
              value={settingsForm.examDate || ''}
              onChange={(e) => setSettingsForm((p) => ({ ...p, examDate: e.target.value }))}
              placeholder="e.g. 22 Dec 2026"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:bg-white focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">Timing</label>
            <input
              type="text"
              value={settingsForm.examTime || ''}
              onChange={(e) => setSettingsForm((p) => ({ ...p, examTime: e.target.value }))}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:bg-white focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">Reporting Time</label>
            <input
              type="text"
              value={settingsForm.reportingTime || ''}
              onChange={(e) => setSettingsForm((p) => ({ ...p, reportingTime: e.target.value }))}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:bg-white focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">Academic Year</label>
            <input
              type="text"
              value={settingsForm.academicYear || ''}
              onChange={(e) => setSettingsForm((p) => ({ ...p, academicYear: e.target.value }))}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:bg-white focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">Helpdesk Phone</label>
            <input
              type="text"
              value={settingsForm.contactPhone || ''}
              onChange={(e) => setSettingsForm((p) => ({ ...p, contactPhone: e.target.value }))}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:bg-white focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
              Max Seat Limit (0 = Unlimited)
            </label>
            <input
              type="number"
              min={0}
              value={settingsForm.maxRegistrations ?? 0}
              onChange={(e) =>
                setSettingsForm((p) => ({ ...p, maxRegistrations: parseInt(e.target.value, 10) || 0 }))
              }
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:bg-white focus:border-indigo-500"
            />
          </div>

          <div className="md:col-span-2">
            <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">Venue / Campus</label>
            <input
              type="text"
              value={settingsForm.venue || ''}
              onChange={(e) => setSettingsForm((p) => ({ ...p, venue: e.target.value }))}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:bg-white focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
              Eligible Classes Summary
            </label>
            <input
              type="text"
              value={settingsForm.eligibleClasses || ''}
              onChange={(e) => setSettingsForm((p) => ({ ...p, eligibleClasses: e.target.value }))}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:bg-white focus:border-indigo-500"
            />
          </div>

          <div className="md:col-span-2 lg:col-span-3">
            <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
              Class / Group Dropdown Options (Comma Separated)
            </label>
            <input
              type="text"
              value={(settingsForm.classOptions || []).join(', ')}
              onChange={(e) =>
                setSettingsForm((p) => ({
                  ...p,
                  classOptions: e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                }))
              }
              placeholder="Class 3, Class 4, Class 5, Class 6, Class 7, Class 8, Class 9, Class 10"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:bg-white focus:border-indigo-500"
            />
          </div>
        </div>
      </div>

      {/* SECTION 2: Visual Branding, Hero Portrait/Banner & Theme */}
      <div className="bg-white rounded-[20px] border border-indigo-100/90 shadow-[0_12px_32px_-8px_rgba(79,70,229,0.08)] p-5 md:p-6 space-y-5">
        <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100">
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
            <Palette className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-base font-black text-slate-900">
              2. Visual Hero Portrait, Theme Accent &amp; Pass Branding
            </h3>
            <p className="text-xs font-medium text-slate-500">
              Customize the hero portrait (e.g. Ramanujan, Abdul Kalam, Sports photo), accent theme &amp; Hall Ticket prefix.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-black text-slate-600 uppercase mb-1.5">
              Color Theme Accent
            </label>
            <div className="flex flex-wrap gap-2">
              {THEME_OPTIONS.map((t) => {
                const active = (settingsForm.themeAccent || 'royal-indigo') === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSettingsForm((p) => ({ ...p, themeAccent: t.id }))}
                    className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                      active
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-900 ring-2 ring-indigo-200'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-white'
                    }`}
                  >
                    <span className={`w-3.5 h-3.5 rounded-full bg-gradient-to-br ${t.swatch}`} />
                    {t.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
              Pass / Admit Card Label
            </label>
            <input
              type="text"
              value={settingsForm.passTitle || 'HALL TICKET'}
              onChange={(e) => setSettingsForm((p) => ({ ...p, passTitle: e.target.value }))}
              placeholder="HALL TICKET / ENTRY PASS"
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold uppercase outline-none focus:bg-white focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
              Hall Ticket Number Prefix
            </label>
            <input
              type="text"
              value={settingsForm.hallTicketPrefix || 'EVT-2026-'}
              onChange={(e) => setSettingsForm((p) => ({ ...p, hallTicketPrefix: e.target.value }))}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold font-mono uppercase outline-none focus:bg-white focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Hero Image Upload Card */}
        <div className="p-4 rounded-2xl bg-[#FAF9FF] border border-indigo-100 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          <div className="flex items-center gap-3 md:col-span-2">
            {settingsForm.heroImageUrl ? (
              <img
                src={
                  settingsForm.heroImageUrl === 'ramanujan-tribute.svg'
                    ? 'https://upload.wikimedia.org/wikipedia/commons/c/c1/Srinivasa_Ramanujan_-_OPC_-_1.jpg'
                    : resolveFileUrl(settingsForm.heroImageUrl)
                }
                alt="Hero Preview"
                className="w-16 h-20 object-cover rounded-xl border border-indigo-200 bg-white shrink-0"
              />
            ) : (
              <div className="w-16 h-20 rounded-xl border border-dashed border-indigo-200 bg-white flex items-center justify-center text-indigo-400 shrink-0">
                <ImageIcon className="w-6 h-6" />
              </div>
            )}
            <div className="space-y-2 flex-1">
              <div className="text-xs font-black text-slate-900">Hero Portrait / Feature Image</div>
              <input
                type="text"
                value={settingsForm.heroImageCaption || ''}
                onChange={(e) => setSettingsForm((p) => ({ ...p, heroImageCaption: e.target.value }))}
                placeholder="Caption pill below image (e.g. 1887 - 1920 or ANNUAL EVENT)"
                className="w-full px-3 py-2 bg-white border border-indigo-100 rounded-xl text-xs font-bold outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap md:justify-end items-center gap-2">
            <input
              type="file"
              ref={heroInputRef}
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onUploadAsset(f, 'heroImageUrl');
              }}
            />
            {settingsForm.heroImageUrl && (
              <button
                type="button"
                onClick={() => setSettingsForm((p) => ({ ...p, heroImageUrl: '' }))}
                className="px-3 py-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer"
              >
                Remove
              </button>
            )}
            <button
              type="button"
              onClick={() => heroInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-indigo-200 text-xs font-bold text-indigo-700 hover:bg-indigo-50 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              {uploadingAsset === 'heroImageUrl' ? 'Uploading...' : 'Upload Image'}
            </button>
          </div>
        </div>

        {/* Official Hall Ticket Authority Signature Upload Card */}
        <div className="p-4 rounded-2xl bg-[#FAF9FF] border border-indigo-100 grid grid-cols-1 md:grid-cols-3 gap-4 items-center">
          <div className="flex items-center gap-3 md:col-span-2">
            {formCfg.convenorSignatureUrl ? (
              <div className="w-32 h-16 rounded-xl border border-indigo-200 bg-white flex items-center justify-center p-1.5 shrink-0">
                <img
                  src={resolveFileUrl(formCfg.convenorSignatureUrl)}
                  alt="Exam Convenor Signature"
                  className="max-w-full max-h-full object-contain"
                />
              </div>
            ) : (
              <div className="w-32 h-16 rounded-xl border border-dashed border-indigo-200 bg-white flex flex-col items-center justify-center text-indigo-400 shrink-0 text-[10px] font-bold">
                <span>NO SIGNATURE</span>
              </div>
            )}
            <div className="space-y-2 flex-1">
              <div className="text-xs font-black text-slate-900">
                Hall Ticket Digital Signature (Printed Above Exam Convenor)
              </div>
              <input
                type="text"
                value={formCfg.convenorSignatureLabel ?? 'Exam Convenor'}
                onChange={(e) => updateFormCfg({ convenorSignatureLabel: e.target.value })}
                placeholder="Signature Designation (e.g. Exam Convenor / Principal)"
                className="w-full px-3 py-2 bg-white border border-indigo-100 rounded-xl text-xs font-bold outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap md:justify-end items-center gap-2">
            <input
              type="file"
              ref={convenorSigInputRef}
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onUploadAsset(f, 'convenorSignatureUrl');
              }}
            />
            {schoolPrincipalSignatureUrl && !formCfg.convenorSignatureUrl && (
              <button
                type="button"
                onClick={() => updateFormCfg({ convenorSignatureUrl: schoolPrincipalSignatureUrl })}
                className="px-3 py-2 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold cursor-pointer hover:bg-emerald-100"
              >
                Use Principal Sign
              </button>
            )}
            {formCfg.convenorSignatureUrl && (
              <button
                type="button"
                onClick={() => updateFormCfg({ convenorSignatureUrl: '' })}
                className="px-3 py-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer"
              >
                Remove
              </button>
            )}
            <button
              type="button"
              onClick={() => convenorSigInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-indigo-200 text-xs font-bold text-indigo-700 hover:bg-indigo-50 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              {uploadingAsset === 'convenorSignatureUrl' ? 'Uploading...' : 'Upload Signature'}
            </button>
          </div>
        </div>
      </div>

      {/* SECTION 3: Fee, UPI QR & Instructions */}
      <div className="bg-white rounded-[20px] border border-indigo-100/90 shadow-[0_12px_32px_-8px_rgba(79,70,229,0.08)] p-5 md:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">3. Registration Fee, UPI Payment &amp; Instructions</h3>
              <p className="text-xs font-medium text-slate-500">
                Switch seamlessly between Paid UPI Events and Free Open Registrations.
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(settingsForm.isFreeEvent)}
              onChange={(e) =>
                setSettingsForm((p) => ({
                  ...p,
                  isFreeEvent: e.target.checked,
                  registrationFee: e.target.checked ? 0 : p.registrationFee || 100,
                }))
              }
              className="w-4 h-4 accent-emerald-600"
            />
            <span className="text-xs font-black text-emerald-900">Free Event (Hide UPI Section)</span>
          </label>
        </div>

        {!settingsForm.isFreeEvent && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
                Registration Fee (₹)
              </label>
              <input
                type="number"
                min={0}
                value={settingsForm.registrationFee ?? 100}
                onChange={(e) => {
                  const val = parseInt(e.target.value, 10) || 0;
                  setSettingsForm((p) => ({
                    ...p,
                    registrationFee: val,
                    isFreeEvent: val === 0,
                  }));
                }}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-black text-emerald-700 outline-none focus:bg-white focus:border-indigo-500"
              />
            </div>

            <div className="lg:col-span-2">
              <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
                UPI ID (Leave blank to use School Default UPI)
              </label>
              <input
                type="text"
                value={settingsForm.upiId || ''}
                onChange={(e) => setSettingsForm((p) => ({ ...p, upiId: e.target.value }))}
                placeholder={getSchoolBranding().upiId || 'e.g. school@upi'}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold outline-none focus:bg-white focus:border-indigo-500"
              />
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
              Prizes / Highlights Info
            </label>
            <textarea
              rows={2}
              value={settingsForm.prizesInfo || ''}
              onChange={(e) => setSettingsForm((p) => ({ ...p, prizesInfo: e.target.value }))}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:bg-white focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
              Hall Ticket / Pass Instructions
            </label>
            <textarea
              rows={2}
              value={settingsForm.instructions || ''}
              onChange={(e) => setSettingsForm((p) => ({ ...p, instructions: e.target.value }))}
              className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:bg-white focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {!settingsForm.isFreeEvent && (
            <div className="p-4 rounded-2xl bg-[#FAF9FF] border border-indigo-100 flex items-center justify-between gap-4">
              <div>
                <h4 className="text-xs font-black text-slate-800 uppercase">Custom UPI QR Image (Optional)</h4>
                <p className="text-[11px] text-slate-500">Leave blank to auto-generate dynamic UPI QR.</p>
              </div>
              <input
                type="file"
                ref={qrInputRef}
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) onUploadAsset(f, 'qrCodeUrl');
                }}
              />
              <div className="flex items-center gap-2 shrink-0">
                {settingsForm.qrCodeUrl && (
                  <button
                    type="button"
                    onClick={() => setSettingsForm((p) => ({ ...p, qrCodeUrl: '' }))}
                    className="text-xs font-bold text-rose-600 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => qrInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-indigo-200 text-xs font-bold text-indigo-700 hover:bg-indigo-50 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingAsset === 'qrCodeUrl' ? 'Uploading...' : 'Upload QR'}
                </button>
              </div>
            </div>
          )}

          <div className="p-4 rounded-2xl bg-[#FAF9FF] border border-indigo-100 flex items-center justify-between gap-4">
            <div>
              <h4 className="text-xs font-black text-slate-800 uppercase">Event Poster / Flyer (Optional)</h4>
              <p className="text-[11px] text-slate-500">Extra banner image shown on public registration page.</p>
            </div>
            <input
              type="file"
              ref={posterInputRef}
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) onUploadAsset(f, 'posterUrl');
              }}
            />
            <div className="flex items-center gap-2 shrink-0">
              {settingsForm.posterUrl && (
                <button
                  type="button"
                  onClick={() => setSettingsForm((p) => ({ ...p, posterUrl: '' }))}
                  className="text-xs font-bold text-rose-600 cursor-pointer"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => posterInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white border border-indigo-200 text-xs font-bold text-indigo-700 hover:bg-indigo-50 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                {uploadingAsset === 'posterUrl' ? 'Uploading...' : 'Upload Poster'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* SECTION 4: Dynamic Form Fields Builder */}
      <div className="bg-white rounded-[20px] border border-indigo-100/90 shadow-[0_12px_32px_-8px_rgba(79,70,229,0.08)] p-5 md:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-violet-50 text-violet-700 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">
                4. Dynamic Registration Form Field Builder
              </h3>
              <p className="text-xs font-medium text-slate-500">
                Toggle standard fields ON/OFF and add custom event-specific questions (Sport, Project Title, T-Shirt Size, etc.).
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddCustomField}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-200 text-xs font-black cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Custom Question
          </button>
        </div>

        {/* Standard Field Checkboxes */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
          {[
            { key: 'showSchoolName', label: 'Ask School Name' },
            { key: 'showMedium', label: 'Ask Study Medium' },
            { key: 'showVillage', label: 'Ask Village / Town' },
            { key: 'showReferenceTeacher', label: 'Ask Reference Teacher' },
            { key: 'showDob', label: 'Ask Date of Birth' },
            { key: 'showGender', label: 'Ask Gender' },
            { key: 'showMotherName', label: 'Ask Mother Name' },
            { key: 'showHallTicketDownload', label: 'Instant Pass Download' },
            { key: 'enableMarksAndRanks', label: 'Marks & Merit Ranking' },
          ].map((item) => {
            const checked = Boolean((formCfg as any)[item.key]);
            return (
              <label
                key={item.key}
                className={`flex items-center gap-2 p-3 rounded-xl border text-xs font-bold cursor-pointer transition-all ${
                  checked
                    ? 'bg-indigo-50/70 border-indigo-200 text-indigo-900'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => updateFormCfg({ [item.key]: e.target.checked })}
                  className="w-4 h-4 accent-indigo-600"
                />
                <span>{item.label}</span>
              </label>
            );
          })}
        </div>

        <div>
          <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
            Default School Name Pre-fill
          </label>
          <input
            type="text"
            value={formCfg.defaultSchoolName || ''}
            onChange={(e) => updateFormCfg({ defaultSchoolName: e.target.value })}
            placeholder={SCHOOL_NAME}
            className="w-full max-w-md px-3.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:bg-white focus:border-indigo-500"
          />
        </div>

        {/* Custom Questions Editor */}
        {customFields.length > 0 && (
          <div className="space-y-3 pt-2">
            <div className="text-[11px] font-black text-slate-500 uppercase">Custom Extra Questions</div>
            {customFields.map((cf, idx) => (
              <div
                key={`${cf.key}-${idx}`}
                className="p-3.5 rounded-2xl bg-[#FAF9FF] border border-indigo-100 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
              >
                <div className="sm:col-span-4">
                  <input
                    type="text"
                    value={cf.label}
                    onChange={(e) => handleUpdateCustomField(idx, { label: e.target.value })}
                    placeholder="Question Label (e.g. Project Title)"
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-indigo-500"
                  />
                </div>
                <div className="sm:col-span-2">
                  <select
                    value={cf.type}
                    onChange={(e) =>
                      handleUpdateCustomField(idx, {
                        type: e.target.value as DynamicCustomFieldDef['type'],
                      })
                    }
                    className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  >
                    <option value="TEXT">Short Text</option>
                    <option value="NUMBER">Number</option>
                    <option value="SELECT">Dropdown</option>
                    <option value="TEXTAREA">Long Text</option>
                  </select>
                </div>
                <div className="sm:col-span-4">
                  {cf.type === 'SELECT' ? (
                    <input
                      type="text"
                      value={(cf.options || []).join(', ')}
                      onChange={(e) =>
                        handleUpdateCustomField(idx, {
                          options: e.target.value
                            .split(',')
                            .map((s) => s.trim())
                            .filter(Boolean),
                        })
                      }
                      placeholder="Options comma-separated (e.g. Chess, Kho-Kho)"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-indigo-500"
                    />
                  ) : (
                    <input
                      type="text"
                      value={cf.placeholder || ''}
                      onChange={(e) => handleUpdateCustomField(idx, { placeholder: e.target.value })}
                      placeholder="Hint text (optional)"
                      className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-indigo-500"
                    />
                  )}
                </div>
                <div className="sm:col-span-2 flex items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(cf.required)}
                      onChange={(e) => handleUpdateCustomField(idx, { required: e.target.checked })}
                      className="accent-indigo-600"
                    />
                    Required
                  </label>
                  <button
                    type="button"
                    onClick={() => handleRemoveCustomField(idx)}
                    className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                    title="Remove Field"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          {!isPrimaryRamanujan && onDeleteEvent ? (
            <button
              type="button"
              onClick={onDeleteEvent}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete This Event
            </button>
          ) : (
            <span className="text-[11px] font-semibold text-slate-400">
              Primary school flagship event cannot be deleted (you can close or customize it anytime).
            </span>
          )}

          <button
            type="submit"
            disabled={savingConfig}
            className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#4F46E5] to-[#6D28D9] hover:opacity-95 text-white text-xs font-black shadow-sm cursor-pointer disabled:opacity-60"
          >
            {savingConfig ? 'Saving Studio Configuration...' : 'Save Event Studio Configuration'}
          </button>
        </div>
      </div>
    </form>
  );
};
