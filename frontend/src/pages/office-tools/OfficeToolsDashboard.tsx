import React from 'react';
import {
  Briefcase,
  FileCheck2,
  ClipboardList,
  FileOutput,
  Trophy,
  ArrowUpRight,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/UI/PageHeader';
import { useModuleVisuals } from '../../contexts/GlobalVisualsContext';

type ToolKey =
  | 'STUDY CERTIFICATE'
  | 'ACADEMIC PROGRESS CARD'
  | 'TRANSFER CERTIFICATE'
  | 'SRINIVASA RAMANUJAN TALENT TEST';

const routeMap: Record<ToolKey, string> = {
  'STUDY CERTIFICATE': '/office-tools/study-certificate',
  'ACADEMIC PROGRESS CARD': '/office-tools/academic-progress-card',
  'TRANSFER CERTIFICATE': '/office-tools/transfer-certificate',
  'SRINIVASA RAMANUJAN TALENT TEST': '/office-tools/ramanujan-talent-test',
};

interface Tool {
  title: ToolKey;
  displayTitle: string;
  badge: string;
  description: string;
  actionLabel: string;
  icon: React.ElementType;
  cardSurface: string;
  topAccent: string;
  iconBg: string;
  badgeClass: string;
  actionClass: string;
  glowClass: string;
}

const tools: Tool[] = [
  {
    title: 'STUDY CERTIFICATE',
    displayTitle: 'Study Certificate',
    badge: 'Certificate',
    description: 'Generate bonafide & study certificates with instant A4 print preview.',
    actionLabel: 'Generate Certificate',
    icon: FileCheck2,
    cardSurface: 'from-sky-50/95 via-white to-white border-sky-200/80 hover:border-sky-400',
    topAccent: 'from-sky-400 via-blue-500 to-cyan-400',
    iconBg: 'from-sky-500 to-blue-600 shadow-sky-500/30',
    badgeClass: 'bg-sky-100/90 text-sky-700 border-sky-200/80',
    actionClass: 'text-sky-700 group-hover:text-sky-800',
    glowClass: 'bg-sky-400/15',
  },
  {
    title: 'ACADEMIC PROGRESS CARD',
    displayTitle: 'Academic Progress Card',
    badge: 'CCE Report',
    description: 'Annual CCE progress cards covering FA1–FA4 and SA1–SA2 assessments.',
    actionLabel: 'Open Progress Cards',
    icon: ClipboardList,
    cardSurface: 'from-violet-50/95 via-white to-white border-violet-200/80 hover:border-violet-400',
    topAccent: 'from-violet-500 via-purple-500 to-indigo-500',
    iconBg: 'from-violet-500 to-purple-600 shadow-violet-500/30',
    badgeClass: 'bg-violet-100/90 text-violet-700 border-violet-200/80',
    actionClass: 'text-violet-700 group-hover:text-violet-800',
    glowClass: 'bg-violet-400/15',
  },
  {
    title: 'TRANSFER CERTIFICATE',
    displayTitle: 'Transfer Certificate',
    badge: 'Official TC',
    description: 'Nursery–V A4 sheets and VI–X legal format transfer certificates.',
    actionLabel: 'Issue Certificate',
    icon: FileOutput,
    cardSurface: 'from-amber-50/95 via-white to-white border-amber-200/80 hover:border-amber-400',
    topAccent: 'from-amber-400 via-orange-500 to-rose-400',
    iconBg: 'from-amber-500 to-orange-500 shadow-orange-500/30',
    badgeClass: 'bg-amber-100/90 text-amber-800 border-amber-200/80',
    actionClass: 'text-amber-700 group-hover:text-amber-800',
    glowClass: 'bg-amber-400/20',
  },
  {
    title: 'SRINIVASA RAMANUJAN TALENT TEST',
    displayTitle: 'Ramanujan Talent Test',
    badge: 'Exam Event',
    description: 'Manage candidate registrations, hall tickets, exams & merit ranks.',
    actionLabel: 'Open Test Studio',
    icon: Trophy,
    cardSurface: 'from-emerald-50/95 via-white to-white border-emerald-200/80 hover:border-emerald-400',
    topAccent: 'from-emerald-400 via-teal-500 to-cyan-500',
    iconBg: 'from-emerald-500 to-teal-600 shadow-emerald-500/30',
    badgeClass: 'bg-emerald-100/90 text-emerald-700 border-emerald-200/80',
    actionClass: 'text-emerald-700 group-hover:text-emerald-800',
    glowClass: 'bg-emerald-400/15',
  },
];

const visualKeyMap: Record<ToolKey, string> = {
  'STUDY CERTIFICATE': 'study-certificate',
  'ACADEMIC PROGRESS CARD': 'academic-progress-card',
  'TRANSFER CERTIFICATE': 'transfer-certificate',
  'SRINIVASA RAMANUJAN TALENT TEST': 'ramanujan-talent-test',
};

export const OfficeToolsDashboard = () => {
  const navigate = useNavigate();
  const { getCustomUrl } = useModuleVisuals('office-tools');

  return (
    <div className="flex-1 overflow-auto bg-[#F4F7FC]" style={{ minHeight: 'calc(100vh - 64px)' }}>
      <PageHeader title="Office Tools" icon={<Briefcase className="w-5 h-5" />} />

      <div className="w-full px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5">
          {tools.map((tool, index) => {
            const Icon = tool.icon;
            const customUrl = getCustomUrl(visualKeyMap[tool.title]);
            if (customUrl) {
              return (
                <button
                  key={tool.title}
                  type="button"
                  title={tool.displayTitle}
                  onClick={() => navigate(routeMap[tool.title])}
                  className="group relative bg-white rounded-2xl shadow-sm hover:shadow-xl border border-slate-200/80 transition-all duration-300 hover:-translate-y-1 cursor-pointer overflow-hidden text-left min-h-[210px]"
                  style={{ animationDelay: `${index * 60}ms` }}
                >
                  <img
                    src={customUrl}
                    alt={tool.displayTitle}
                    decoding="async"
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </button>
              );
            }
            return (
              <button
                key={tool.title}
                type="button"
                onClick={() => navigate(routeMap[tool.title])}
                className={`group relative bg-gradient-to-br ${tool.cardSurface} rounded-2xl border shadow-[0_4px_20px_-10px_rgba(15,23,42,0.14)] hover:shadow-[0_18px_36px_-14px_rgba(15,23,42,0.22)] transition-all duration-300 hover:-translate-y-1.5 cursor-pointer overflow-hidden text-left flex flex-col min-h-[218px]`}
                style={{ animationDelay: `${index * 60}ms` }}
              >
                {/* Top Vibrant Accent Strip */}
                <div className={`h-1.5 w-full bg-gradient-to-r ${tool.topAccent}`} />

                {/* Subtle Ambient Corner Glow */}
                <div
                  className={`pointer-events-none absolute -top-10 -right-10 w-32 h-32 rounded-full blur-2xl transition-opacity duration-300 opacity-70 group-hover:opacity-100 ${tool.glowClass}`}
                />

                <div className="relative p-5 flex-1 flex flex-col">
                  {/* Top Row: Icon Badge + Category Pill */}
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${tool.iconBg} text-white flex items-center justify-center shadow-lg transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-3 shrink-0`}
                    >
                      <Icon className="w-6 h-6" strokeWidth={2.1} />
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full border text-[10px] font-black uppercase tracking-wider whitespace-nowrap ${tool.badgeClass}`}
                    >
                      {tool.badge}
                    </span>
                  </div>

                  {/* Title & Description */}
                  <div className="mt-4 flex-1">
                    <h3
                      className="text-[15px] sm:text-base font-black text-slate-900 leading-snug tracking-tight"
                      title={tool.title}
                    >
                      {tool.displayTitle}
                    </h3>
                    <p className="mt-1.5 text-xs font-medium text-slate-500 leading-relaxed line-clamp-2">
                      {tool.description}
                    </p>
                  </div>

                  {/* Clean Action Footer */}
                  <div className="mt-5 pt-3 border-t border-slate-200/70 flex items-center justify-between gap-2">
                    <span className={`text-xs font-extrabold tracking-tight ${tool.actionClass}`}>
                      {tool.actionLabel}
                    </span>
                    <span className="w-7 h-7 rounded-full bg-white border border-slate-200/90 text-slate-500 flex items-center justify-center shadow-2xs group-hover:bg-slate-900 group-hover:border-slate-900 group-hover:text-white transition-all duration-300">
                      <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default OfficeToolsDashboard;
