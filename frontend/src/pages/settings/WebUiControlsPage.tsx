import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  BarChart3,
  Briefcase,
  ClipboardList,
  Compass,
  Database,
  LayoutGrid,
  Lock,
  PanelLeft,
  PenTool,
  Sliders,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { PageHeader } from '../../components/UI/PageHeader';
import { CustomizeDashboardModulesPage } from '../dashboard/CustomizeDashboardModulesPage';
import { CustomizeExamCardsPage } from '../exams/CustomizeExamCardsPage';
import { ScopeVisualCustomizer } from '../../components/Settings/ScopeVisualCustomizer';
import { useGlobalVisuals } from '../../contexts/GlobalVisualsContext';
import {
  GLOBAL_VISUAL_SCOPES,
  getVisualScopeMeta,
  type VisualScopeId,
} from '../../config/globalVisualsCatalog';

export type StudioSectionId = 'dashboard' | 'exam-cards' | VisualScopeId;

interface WebUiControlsPageProps {
  initialTab?: StudioSectionId;
}

const LIVE_STUDIO_TABS: {
  id: StudioSectionId;
  label: string;
  sub: string;
  sizeBadge: string;
  icon: React.ElementType;
  scopeKey?: VisualScopeId;
}[] = [
  {
    id: 'dashboard',
    label: 'Main Dashboard Modules',
    sub: '14 Cards • 7-Col Grid',
    sizeBadge: '640 × 360 px',
    icon: LayoutGrid,
  },
  {
    id: 'exam-cards',
    label: 'Examination Hub Cards',
    sub: '9 Cards • Full-Bleed',
    sizeBadge: '720 × 340 px',
    icon: ClipboardList,
  },
  {
    id: 'sidebar',
    label: 'Sidebar Menu Icons',
    sub: 'All Navigation Links',
    sizeBadge: '128 × 128 px',
    icon: PanelLeft,
    scopeKey: 'sidebar',
  },
  {
    id: 'finance-hub',
    label: 'Finance Hub Cards',
    sub: '14 Cards • 5-Col Grid',
    sizeBadge: '520 × 300 px',
    icon: Wallet,
    scopeKey: 'finance-hub',
  },
  {
    id: 'question-bank',
    label: 'Question Bank & AI Studio',
    sub: '9 Cards • Hub & Quick Actions',
    sizeBadge: '680 × 360 px',
    icon: Database,
    scopeKey: 'question-bank',
  },
  {
    id: 'online-exams',
    label: 'Online Exam Module',
    sub: '12 Tiles • Actions & Subjects',
    sizeBadge: '480 × 320 px',
    icon: PenTool,
    scopeKey: 'online-exams',
  },
  {
    id: 'office-tools',
    label: 'Office Tools Cards',
    sub: '4 Cards • 4-Col Grid',
    sizeBadge: '600 × 360 px',
    icon: Briefcase,
    scopeKey: 'office-tools',
  },
  {
    id: 'reports-hub',
    label: 'Reports Hub Icons',
    sub: '9 Export Cards • 1:1 Icons',
    sizeBadge: '256 × 256 px',
    icon: BarChart3,
    scopeKey: 'reports-hub',
  },
];

const UPCOMING_SCOPES = GLOBAL_VISUAL_SCOPES.filter((s) => s.phase > 2);

const LIVE_SCOPE_SET = new Set<string>(LIVE_STUDIO_TABS.map((t) => t.id));

export const WebUiControlsPage: React.FC<WebUiControlsPageProps> = ({
  initialTab = 'dashboard',
}) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const { visualsByScope } = useGlobalVisuals();
  const urlTab = searchParams.get('tab') as StudioSectionId | null;

  const isValidSection = (val: string | null): val is StudioSectionId => {
    if (!val) return false;
    if (val === 'dashboard' || val === 'exam-cards') return true;
    return GLOBAL_VISUAL_SCOPES.some((s) => s.scope === val);
  };

  const [activeSection, setActiveSection] = useState<StudioSectionId>(() =>
    isValidSection(urlTab) ? urlTab : initialTab
  );

  useEffect(() => {
    if (isValidSection(urlTab)) {
      setActiveSection(urlTab);
    }
  }, [urlTab]);

  const selectSection = (id: StudioSectionId) => {
    setActiveSection(id);
    setSearchParams({ tab: id }, { replace: true });
  };

  const isLiveScope =
    activeSection !== 'dashboard' &&
    activeSection !== 'exam-cards' &&
    LIVE_SCOPE_SET.has(activeSection);

  const upcomingMeta =
    !isLiveScope &&
    activeSection !== 'dashboard' &&
    activeSection !== 'exam-cards'
      ? getVisualScopeMeta(activeSection)
      : undefined;

  return (
    <div className="h-[calc(100vh-64px)] flex flex-col bg-[#F4F7FC] text-slate-800 overflow-hidden">
      <PageHeader
        title="Dashboard Controls — Global Visual Studio"
        icon={<Sliders className="w-5 h-5" />}
        action={
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 border border-white/20 text-white text-xs font-extrabold">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Phase 2 Live: 8 Modules Active</span>
            </span>
          </div>
        }
      />

      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
        {/* Left Studio Rail (Desktop Vertical + Mobile Horizontal Scroll) */}
        <aside className="lg:w-72 shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col overflow-hidden">
          <div className="p-2.5 lg:p-3 overflow-x-auto lg:overflow-y-auto flex lg:flex-col gap-2 lg:gap-1.5">
            <div className="hidden lg:flex items-center justify-between px-2 pt-1 pb-1.5">
              <span className="text-[10.5px] font-black uppercase tracking-wider text-emerald-700">
                Live Modules ({LIVE_STUDIO_TABS.length})
              </span>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            </div>

            {LIVE_STUDIO_TABS.map((item) => {
              const Icon = item.icon;
              const isSelected = activeSection === item.id;
              const customCount = item.scopeKey
                ? Object.keys(visualsByScope[item.scopeKey] || {}).length
                : 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectSection(item.id)}
                  className={`shrink-0 lg:w-full text-left px-3 py-2.5 rounded-xl border transition-all cursor-pointer flex items-center gap-2.5 ${
                    isSelected
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                      : 'bg-slate-50/70 hover:bg-indigo-50/70 text-slate-800 border-slate-200/80'
                  }`}
                >
                  <div
                    className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-white text-indigo-600 border border-slate-200'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-black truncate">{item.label}</span>
                      {customCount > 0 && (
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[9.5px] font-black shrink-0 ${
                            isSelected ? 'bg-white text-indigo-700' : 'bg-emerald-100 text-emerald-700'
                          }`}
                        >
                          {customCount}
                        </span>
                      )}
                    </div>
                    <div
                      className={`text-[10px] font-semibold truncate ${
                        isSelected ? 'text-indigo-100' : 'text-slate-500'
                      }`}
                    >
                      {item.sizeBadge} &bull; {item.sub}
                    </div>
                  </div>
                </button>
              );
            })}

            <div className="hidden lg:flex items-center justify-between px-2 pt-3 pb-1 border-t border-slate-100 mt-1">
              <span className="text-[10.5px] font-black uppercase tracking-wider text-slate-400">
                Phase 3 Roadmap ({UPCOMING_SCOPES.length})
              </span>
            </div>

            {UPCOMING_SCOPES.map((meta) => {
              const isSelected = activeSection === meta.scope;
              return (
                <button
                  key={meta.scope}
                  type="button"
                  onClick={() => selectSection(meta.scope)}
                  className={`shrink-0 lg:w-full text-left px-3 py-2 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'bg-slate-800 text-white border-slate-800'
                      : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200/70'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-[11.5px] font-extrabold truncate">{meta.title}</div>
                    <div className={`text-[10px] font-semibold truncate ${isSelected ? 'text-slate-300' : 'text-slate-400'}`}>
                      {meta.items.length} items &bull; {meta.sizeLabel}
                    </div>
                  </div>
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[9.5px] font-black shrink-0 ${
                      isSelected
                        ? 'bg-white/15 text-white'
                        : 'bg-amber-50 text-amber-700 border border-amber-200'
                    }`}
                  >
                    Phase {meta.phase}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Workspace */}
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {activeSection === 'dashboard' && <CustomizeDashboardModulesPage embedded />}
          {activeSection === 'exam-cards' && <CustomizeExamCardsPage embedded />}
          {isLiveScope && <ScopeVisualCustomizer scope={activeSection as VisualScopeId} />}

          {upcomingMeta && (
            <div className="flex-1 min-h-0 overflow-y-auto p-5 sm:p-8 flex items-center justify-center">
              <div className="max-w-2xl w-full bg-white rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-5">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                      <Compass className="w-6 h-6" />
                    </div>
                    <div>
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-[10.5px] font-black mb-1">
                        <Lock className="w-3 h-3" />
                        <span>Planned in Phase {upcomingMeta.phase}</span>
                      </div>
                      <h2 className="text-lg font-black text-slate-900">{upcomingMeta.title}</h2>
                    </div>
                  </div>
                  <span className="px-3 py-1 rounded-xl bg-indigo-50 border border-indigo-200 text-xs font-black text-indigo-700 shrink-0">
                    {upcomingMeta.sizeLabel}
                  </span>
                </div>

                <p className="text-sm font-medium text-slate-600 leading-relaxed">
                  {upcomingMeta.description} Backend global storage is already active — once Phase {upcomingMeta.phase} UI wiring is enabled, all uploaded custom designs will render automatically on this module&apos;s cards.
                </p>

                <div className="bg-slate-50 rounded-2xl border border-slate-200/80 p-4">
                  <div className="text-[11px] font-black uppercase tracking-wider text-slate-500 mb-2.5">
                    Included Cards / Tiles ({upcomingMeta.items.length}) &bull; {upcomingMeta.aspectLabel}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {upcomingMeta.items.map((item) => (
                      <span
                        key={item.key}
                        className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700"
                      >
                        {item.label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
