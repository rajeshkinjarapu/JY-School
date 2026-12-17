import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  BedDouble,
  Briefcase,
  Bus,
  ClipboardList,
  Database,
  GraduationCap,
  LayoutGrid,
  PanelLeft,
  PenTool,
  Sliders,
  Sparkles,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader } from '../../components/UI/PageHeader';
import { CustomizeDashboardModulesPage } from '../dashboard/CustomizeDashboardModulesPage';
import { CustomizeExamCardsPage } from '../exams/CustomizeExamCardsPage';
import { ScopeVisualCustomizer } from '../../components/Settings/ScopeVisualCustomizer';
import { useGlobalVisuals } from '../../contexts/GlobalVisualsContext';
import {
  GLOBAL_VISUAL_SCOPES,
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
  {
    id: 'hr-hub',
    label: 'HR & Staff Hub',
    sub: '9 Nav Dock Icons • 1:1',
    sizeBadge: '256 × 256 px',
    icon: Users,
    scopeKey: 'hr-hub',
  },
  {
    id: 'transport',
    label: 'Transport & Fleet',
    sub: '4 Section Cards',
    sizeBadge: '560 × 320 px',
    icon: Bus,
    scopeKey: 'transport',
  },
  {
    id: 'hostel',
    label: 'Hostel & Mess',
    sub: '3 Section Cards',
    sizeBadge: '680 × 340 px',
    icon: BedDouble,
    scopeKey: 'hostel',
  },
  {
    id: 'teacher-dashboard',
    label: 'Teacher Dashboard Tiles',
    sub: '9 Quick Tiles • 3×3 Grid',
    sizeBadge: '480 × 320 px',
    icon: UserCheck,
    scopeKey: 'teacher-dashboard',
  },
  {
    id: 'student-dashboard',
    label: 'Student Dashboard Tiles',
    sub: '10 Quick Tiles • 5×2 Grid',
    sizeBadge: '480 × 320 px',
    icon: GraduationCap,
    scopeKey: 'student-dashboard',
  },
];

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

  return (
    <div className="h-[calc(100vh-64px)] flex flex-col bg-[#F4F7FC] text-slate-800 overflow-hidden">
      <PageHeader
        title="Dashboard Controls — Global Visual Studio"
        icon={<Sliders className="w-5 h-5" />}
        action={
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 border border-white/20 text-white text-xs font-extrabold">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>All {LIVE_STUDIO_TABS.length} School ERP Modules Live</span>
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
                All Modules Live ({LIVE_STUDIO_TABS.length})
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
          </div>
        </aside>

        {/* Right Workspace */}
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          {activeSection === 'dashboard' && <CustomizeDashboardModulesPage embedded />}
          {activeSection === 'exam-cards' && <CustomizeExamCardsPage embedded />}
          {activeSection !== 'dashboard' && activeSection !== 'exam-cards' && (
            <ScopeVisualCustomizer scope={activeSection as VisualScopeId} />
          )}
        </div>
      </div>
    </div>
  );
};
