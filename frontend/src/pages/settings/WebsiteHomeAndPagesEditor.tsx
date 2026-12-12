import React, { useState } from 'react';
import {
  BookOpen,
  CreditCard,
  Eye,
  EyeOff,
  HelpCircle,
  Layers,
  Plus,
  RotateCcw,
  Save,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  DEFAULT_HOME_CONFIG,
  DEFAULT_PAGES_CONFIG,
  type DockShortcutCard,
  type FeeStructureCard,
  type HeroSlideItem,
  type PageFaqItem,
  type WebsiteHomeConfig,
  type WebsitePagesConfig,
} from './websiteCmsTypes';
import { SCHOOL_NAME, SCHOOL_SHORT_NAME } from '../../config/branding';

interface HomeEditorProps {
  homeConfig: WebsiteHomeConfig;
  setHomeConfig: (cfg: WebsiteHomeConfig) => void;
  saving: boolean;
  onSave: () => void;
  onReset: () => void;
  onUploadFile: (file: File) => Promise<string | null>;
}

export const WebsiteHomeEditor: React.FC<HomeEditorProps> = ({
  homeConfig,
  setHomeConfig,
  saving,
  onSave,
  onReset,
  onUploadFile,
}) => {
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  const updateSlide = (id: string, patch: Partial<HeroSlideItem>) => {
    setHomeConfig({
      ...homeConfig,
      slides: homeConfig.slides.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    });
  };

  const addSlide = () => {
    const sl: HeroSlideItem = {
      id: `slide-${Date.now()}`,
      titleLine1: 'Discover',
      titleHighlight: 'Excellence',
      titleLine3: `At ${SCHOOL_SHORT_NAME}`,
      subtitle: 'Academic Excellence with IIT-JEE, NEET & Olympiad Foundation',
      ctaTopLabel: 'Explore Now',
      ctaBottomLabel: 'Admission 2027',
      ctaRoute: '/admission/register',
      imageUrl: '',
      visible: true,
    };
    setHomeConfig({ ...homeConfig, slides: [...homeConfig.slides, sl] });
  };

  const deleteSlide = (id: string) => {
    if (homeConfig.slides.length <= 1) return;
    setHomeConfig({ ...homeConfig, slides: homeConfig.slides.filter((s) => s.id !== id) });
  };

  const updateCard = (id: string, patch: Partial<DockShortcutCard>) => {
    setHomeConfig({
      ...homeConfig,
      dockCards: homeConfig.dockCards.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    });
  };

  const addDockCard = () => {
    const dc: DockShortcutCard = {
      id: `dc-${Date.now()}`,
      title: 'New Shortcut',
      route: '/home',
      icon: 'fa-star',
      accent: 'sky',
      visible: true,
    };
    setHomeConfig({ ...homeConfig, dockCards: [...homeConfig.dockCards, dc] });
  };

  const deleteDockCard = (id: string) => {
    setHomeConfig({ ...homeConfig, dockCards: homeConfig.dockCards.filter((c) => c.id !== id) });
  };

  return (
    <div className="space-y-5 text-xs">
      {/* Carousel Slides Studio */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-black text-slate-900">
                Home Hero Carousel Slides ({homeConfig.slides.length})
              </h3>
              <p className="text-[11px] font-medium text-slate-500">
                Edit headings, button labels, routes, or upload background photos for every slider banner on the Home page.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={addSlide}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200 font-black cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Hero Slide
            </button>
            <button
              type="button"
              onClick={() => {
                if (confirm('Reset Home Slides & Dock Cards to factory defaults?')) {
                  setHomeConfig(DEFAULT_HOME_CONFIG);
                  onReset();
                }
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Default
            </button>
            <button
              type="button"
              onClick={onSave}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-black shadow-xs cursor-pointer disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : 'Save Home Studio Live'}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {homeConfig.slides.map((sl, idx) => (
            <div
              key={sl.id}
              className={`rounded-2xl border p-4 space-y-2.5 ${
                sl.visible !== false ? 'bg-white border-slate-200' : 'bg-slate-50 border-slate-200 opacity-65'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-600 text-white font-black text-[10px]">
                  Slide #{idx + 1}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => updateSlide(sl.id, { visible: sl.visible === false })}
                    className={`p-1.5 rounded-lg border cursor-pointer ${
                      sl.visible !== false
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        : 'bg-rose-50 border-rose-200 text-rose-600'
                    }`}
                  >
                    {sl.visible !== false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                  {homeConfig.slides.length > 1 && (
                    <button
                      type="button"
                      onClick={() => deleteSlide(sl.id)}
                      className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Line 1 (White)"
                  value={sl.titleLine1}
                  onChange={(e) => updateSlide(sl.id, { titleLine1: e.target.value })}
                  className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl font-bold outline-none"
                />
                <input
                  type="text"
                  placeholder="Highlight (Gold)"
                  value={sl.titleHighlight}
                  onChange={(e) => updateSlide(sl.id, { titleHighlight: e.target.value })}
                  className="px-2.5 py-1.5 bg-amber-50 border border-amber-200 rounded-xl font-black text-amber-900 outline-none"
                />
              </div>
              <input
                type="text"
                placeholder="Line 3 (Underlined)"
                value={sl.titleLine3}
                onChange={(e) => updateSlide(sl.id, { titleLine3: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl font-bold outline-none"
              />
              <textarea
                rows={2}
                placeholder="Subtitle line"
                value={sl.subtitle}
                onChange={(e) => updateSlide(sl.id, { subtitle: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl font-medium outline-none"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="CTA Top Label"
                  value={sl.ctaTopLabel}
                  onChange={(e) => updateSlide(sl.id, { ctaTopLabel: e.target.value })}
                  className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl font-bold outline-none"
                />
                <input
                  type="text"
                  placeholder="CTA Highlight Label"
                  value={sl.ctaBottomLabel}
                  onChange={(e) => updateSlide(sl.id, { ctaBottomLabel: e.target.value })}
                  className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl font-black text-rose-700 outline-none"
                />
              </div>
              <input
                type="text"
                placeholder="Button Route (/admission/register)"
                value={sl.ctaRoute}
                onChange={(e) => updateSlide(sl.id, { ctaRoute: e.target.value })}
                className="w-full px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl font-mono text-[11px] outline-none"
              />
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  placeholder="Background Photo URL (optional)"
                  value={sl.imageUrl}
                  onChange={(e) => updateSlide(sl.id, { imageUrl: e.target.value })}
                  className="flex-1 px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl font-mono text-[10.5px] outline-none"
                />
                <label className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-indigo-600 text-white font-black cursor-pointer shrink-0">
                  <Upload className="w-3 h-3" />
                  {uploadingId === sl.id ? '...' : 'Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setUploadingId(sl.id);
                      const url = await onUploadFile(f);
                      if (url) updateSlide(sl.id, { imageUrl: url });
                      setUploadingId(null);
                    }}
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Floating 6+ Shortcut Dock Cards Studio */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-black text-slate-900">
                Home Floating Shortcut Cards ({homeConfig.dockCards.length})
              </h3>
              <p className="text-[11px] font-medium text-slate-500">
                Customize the quick shortcut dock cards below the hero banner (Vision, Academics, Infrastructure, etc.).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <label className="inline-flex items-center gap-1.5 font-black text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={homeConfig.showDockCards}
                onChange={(e) => setHomeConfig({ ...homeConfig, showDockCards: e.target.checked })}
                className="w-4 h-4 accent-indigo-600"
              />
              <span>Show Shortcut Dock</span>
            </label>
            <button
              type="button"
              onClick={addDockCard}
              className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-black cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Card
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {homeConfig.dockCards.map((card) => (
            <div
              key={card.id}
              className={`rounded-2xl border p-3.5 space-y-2 ${
                card.visible !== false ? 'bg-white border-slate-200' : 'bg-slate-50 border-slate-200 opacity-60'
              }`}
            >
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => updateCard(card.id, { visible: card.visible === false })}
                  className={`p-1.5 rounded-lg border cursor-pointer ${
                    card.visible !== false
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : 'bg-rose-50 border-rose-200 text-rose-600'
                  }`}
                >
                  {card.visible !== false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                </button>
                <input
                  type="text"
                  value={card.title}
                  onChange={(e) => updateCard(card.id, { title: e.target.value })}
                  className="flex-1 px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl font-black outline-none"
                />
                <button
                  type="button"
                  onClick={() => deleteDockCard(card.id)}
                  className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={card.route}
                  onChange={(e) => updateCard(card.id, { route: e.target.value })}
                  placeholder="/about/vision"
                  className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg font-mono text-[10.5px] outline-none"
                />
                <select
                  value={card.accent}
                  onChange={(e) => updateCard(card.id, { accent: e.target.value as DockShortcutCard['accent'] })}
                  className="px-2 py-1 bg-white border border-slate-200 rounded-lg font-bold outline-none"
                >
                  <option value="sky">Sky Blue</option>
                  <option value="violet">Violet</option>
                  <option value="emerald">Emerald</option>
                  <option value="amber">Amber Gold</option>
                  <option value="purple">Purple</option>
                  <option value="rose">Crimson Rose</option>
                </select>
              </div>
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  value={card.icon}
                  onChange={(e) => updateCard(card.id, { icon: e.target.value })}
                  placeholder="fa-bullseye"
                  className="flex-1 px-2.5 py-1 bg-white border border-slate-200 rounded-lg font-mono text-[10.5px] outline-none"
                />
                <label className="inline-flex items-center gap-1 text-[10.5px] font-bold text-rose-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(card.highlighted)}
                    onChange={(e) => updateCard(card.id, { highlighted: e.target.checked })}
                  />
                  Highlight Card
                </label>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

interface BuiltInPagesEditorProps {
  pagesConfig: WebsitePagesConfig;
  setPagesConfig: (cfg: WebsitePagesConfig) => void;
  saving: boolean;
  onSave: () => void;
  onReset: () => void;
}

export const WebsiteBuiltInPagesEditor: React.FC<BuiltInPagesEditorProps> = ({
  pagesConfig,
  setPagesConfig,
  saving,
  onSave,
  onReset,
}) => {
  const [subTab, setSubTab] = useState<'VISION' | 'FEES' | 'FAQS' | 'HISTORY'>('VISION');

  const addFaq = () => {
    const item: PageFaqItem = {
      id: `faq-${Date.now()}`,
      category: 'ADMISSIONS',
      question: 'New Frequently Asked Question?',
      answer: 'Detailed institutional answer here.',
      visible: true,
    };
    setPagesConfig({ ...pagesConfig, faqs: [...pagesConfig.faqs, item] });
  };

  const updateFaq = (id: string, patch: Partial<PageFaqItem>) => {
    setPagesConfig({
      ...pagesConfig,
      faqs: pagesConfig.faqs.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    });
  };

  const deleteFaq = (id: string) => {
    setPagesConfig({ ...pagesConfig, faqs: pagesConfig.faqs.filter((f) => f.id !== id) });
  };

  const addFeeCard = () => {
    const fc: FeeStructureCard = {
      id: `fc-${Date.now()}`,
      wingBadge: 'NEW WING',
      wingTitle: 'Wing Name',
      description: 'Program description',
      highlightNote: 'Installment Plan Eligible',
      annualFeeText: 'Contact Office',
      ctaLabel: 'Apply Now',
      ctaRoute: '/admission/register',
      color: 'blue',
      visible: true,
    };
    setPagesConfig({ ...pagesConfig, feeCards: [...pagesConfig.feeCards, fc] });
  };

  const updateFeeCard = (id: string, patch: Partial<FeeStructureCard>) => {
    setPagesConfig({
      ...pagesConfig,
      feeCards: pagesConfig.feeCards.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    });
  };

  const deleteFeeCard = (id: string) => {
    setPagesConfig({ ...pagesConfig, feeCards: pagesConfig.feeCards.filter((f) => f.id !== id) });
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6 space-y-5 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
        <div className="flex items-center gap-2.5">
          <span className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
            <BookOpen className="w-5 h-5" />
          </span>
          <div>
            <h3 className="text-base font-black text-slate-900">
              Built-In Website Pages Editor (Vision, History, Fee Structure, FAQs &amp; Privacy)
            </h3>
            <p className="text-[11px] font-medium text-slate-500">
              Edit any built-in page section without touching website source code.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (confirm('Reset Built-In Pages content back to defaults?')) {
                setPagesConfig(DEFAULT_PAGES_CONFIG);
                onReset();
              }
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Default
          </button>
          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white font-black shadow-xs cursor-pointer disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? 'Saving...' : 'Save Pages Content Live'}
          </button>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: 'VISION', label: 'Vision, Mission & Pillars', icon: ShieldCheck },
          { key: 'FEES', label: `Fee Structure Cards (${pagesConfig.feeCards.length})`, icon: CreditCard },
          { key: 'FAQS', label: `Admissions FAQs (${pagesConfig.faqs.length})`, icon: HelpCircle },
          { key: 'HISTORY', label: 'History & Privacy Policy', icon: BookOpen },
        ].map((t) => {
          const Icon = t.icon;
          const active = subTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setSubTab(t.key as any)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl font-extrabold border cursor-pointer transition ${
                active
                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {subTab === 'VISION' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                School Vision Statement
              </label>
              <textarea
                rows={3}
                value={pagesConfig.visionText}
                onChange={(e) => setPagesConfig({ ...pagesConfig, visionText: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition"
              />
            </div>
            <div>
              <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
                School Mission Statement
              </label>
              <textarea
                rows={3}
                value={pagesConfig.missionText}
                onChange={(e) => setPagesConfig({ ...pagesConfig, missionText: e.target.value })}
                className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {pagesConfig.pillars.map((pil, idx) => (
              <div key={pil.id} className="p-3.5 rounded-2xl bg-slate-50/70 border border-slate-200 space-y-2">
                <div className="font-black text-indigo-700 text-[10.5px]">Institutional Pillar #{idx + 1}</div>
                <input
                  type="text"
                  value={pil.title}
                  onChange={(e) =>
                    setPagesConfig({
                      ...pagesConfig,
                      pillars: pagesConfig.pillars.map((p) =>
                        p.id === pil.id ? { ...p, title: e.target.value } : p
                      ),
                    })
                  }
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl font-black outline-none"
                />
                <textarea
                  rows={2}
                  value={pil.description}
                  onChange={(e) =>
                    setPagesConfig({
                      ...pagesConfig,
                      pillars: pagesConfig.pillars.map((p) =>
                        p.id === pil.id ? { ...p, description: e.target.value } : p
                      ),
                    })
                  }
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl font-medium outline-none"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'FEES' && (
        <div className="space-y-3.5">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={addFeeCard}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white font-black cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Fee Wing Card
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {pagesConfig.feeCards.map((fc) => (
              <div key={fc.id} className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={fc.wingBadge}
                    onChange={(e) => updateFeeCard(fc.id, { wingBadge: e.target.value })}
                    className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg font-black uppercase text-[10px] outline-none"
                  />
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateFeeCard(fc.id, { visible: fc.visible === false })}
                      className={`p-1.5 rounded-lg border cursor-pointer ${
                        fc.visible !== false
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                          : 'bg-rose-50 border-rose-200 text-rose-600'
                      }`}
                    >
                      {fc.visible !== false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteFeeCard(fc.id)}
                      className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  value={fc.wingTitle}
                  onChange={(e) => updateFeeCard(fc.id, { wingTitle: e.target.value })}
                  placeholder="Classes Title"
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl font-black outline-none"
                />
                <input
                  type="text"
                  value={fc.description}
                  onChange={(e) => updateFeeCard(fc.id, { description: e.target.value })}
                  placeholder="Description"
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-xl font-medium outline-none"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={fc.highlightNote}
                    onChange={(e) => updateFeeCard(fc.id, { highlightNote: e.target.value })}
                    placeholder="Highlight Note"
                    className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl font-bold outline-none"
                  />
                  <input
                    type="text"
                    value={fc.annualFeeText}
                    onChange={(e) => updateFeeCard(fc.id, { annualFeeText: e.target.value })}
                    placeholder="Fee Display Text"
                    className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl font-black text-indigo-700 outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={fc.ctaLabel}
                    onChange={(e) => updateFeeCard(fc.id, { ctaLabel: e.target.value })}
                    placeholder="Button Text"
                    className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl font-bold outline-none"
                  />
                  <input
                    type="text"
                    value={fc.ctaRoute}
                    onChange={(e) => updateFeeCard(fc.id, { ctaRoute: e.target.value })}
                    placeholder="/pay-fees"
                    className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl font-mono text-[11px] outline-none"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'FAQS' && (
        <div className="space-y-3">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={addFaq}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 text-white font-black cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add FAQ Question
            </button>
          </div>
          <div className="space-y-3">
            {pagesConfig.faqs.map((faq) => (
              <div key={faq.id} className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={faq.category}
                    onChange={(e) => updateFaq(faq.id, { category: e.target.value as PageFaqItem['category'] })}
                    className="px-2.5 py-1.5 bg-white border border-slate-200 rounded-xl font-black outline-none"
                  >
                    <option value="ADMISSIONS">ADMISSIONS</option>
                    <option value="FEES">FEES</option>
                    <option value="ACADEMICS">ACADEMICS</option>
                    <option value="TRANSPORT">TRANSPORT</option>
                  </select>
                  <input
                    type="text"
                    value={faq.question}
                    onChange={(e) => updateFaq(faq.id, { question: e.target.value })}
                    className="flex-1 min-w-[200px] px-3 py-1.5 bg-white border border-slate-200 rounded-xl font-black outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => updateFaq(faq.id, { visible: faq.visible === false })}
                    className={`p-1.5 rounded-lg border cursor-pointer ${
                      faq.visible !== false
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        : 'bg-rose-50 border-rose-200 text-rose-600'
                    }`}
                  >
                    {faq.visible !== false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteFaq(faq.id)}
                    className="p-1.5 rounded-lg bg-rose-50 text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={faq.answer}
                  onChange={(e) => updateFaq(faq.id, { answer: e.target.value })}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl font-medium outline-none"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === 'HISTORY' && (
        <div className="space-y-4">
          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
              School History Heading
            </label>
            <input
              type="text"
              value={pagesConfig.historyHeading}
              onChange={(e) => setPagesConfig({ ...pagesConfig, historyHeading: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition"
            />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
              School History Narrative
            </label>
            <textarea
              rows={4}
              value={pagesConfig.historyText}
              onChange={(e) => setPagesConfig({ ...pagesConfig, historyText: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition"
            />
          </div>
          <div>
            <label className="block text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1.5">
              Privacy Policy Text (Website #/privacy Page)
            </label>
            <textarea
              rows={4}
              value={pagesConfig.privacyPolicyText}
              onChange={(e) => setPagesConfig({ ...pagesConfig, privacyPolicyText: e.target.value })}
              className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl font-semibold text-slate-800 placeholder:text-slate-400 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20 transition"
            />
          </div>
        </div>
      )}
    </div>
  );
};
