import React from 'react';
import { Briefcase, FileText, Database, Server, ChevronRight, Award } from 'lucide-react';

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
  shortTitle: string;
  description: string;
  icon: React.ElementType;
  gradient: string;
  shadow: string;
  pattern: string;
}

const tools: Tool[] = [
  {
    title: 'STUDY CERTIFICATE',
    shortTitle: 'Study Certificate',
    description: 'Generate study certificates for students',
    icon: FileText,
    gradient: 'from-sky-500 via-blue-500 to-cyan-400',
    shadow: 'shadow-blue-500/30',
    pattern: 'radial-gradient(circle at 20% 20%, rgba(255,255,255,0.35) 0%, transparent 45%)',
  },
  {
    title: 'ACADEMIC PROGRESS CARD',
    shortTitle: 'Academic Progress Card',
    description: 'Annual CCE Progress Card (FA1-FA4, SA1-SA2)',
    icon: Database,
    gradient: 'from-violet-600 via-purple-600 to-indigo-500',
    shadow: 'shadow-purple-500/30',
    pattern: 'radial-gradient(circle at 80% 15%, rgba(255,255,255,0.3) 0%, transparent 50%)',
  },
  {
    title: 'TRANSFER CERTIFICATE',
    shortTitle: 'Transfer Certificate',
    description: 'Nur–V: A4 Sheet · VI–X: Legal Transfer Certificate',
    icon: Server,
    gradient: 'from-rose-500 via-orange-500 to-amber-400',
    shadow: 'shadow-orange-500/30',
    pattern: 'radial-gradient(circle at 30% 80%, rgba(255,255,255,0.3) 0%, transparent 50%)',
  },
  {
    title: 'SRINIVASA RAMANUJAN TALENT TEST',
    shortTitle: 'Ramanujan Talent Test',
    description: 'Registrations, Hall Tickets & Merit ranks',
    icon: Award,
    gradient: 'from-indigo-600 via-blue-600 to-violet-500',
    shadow: 'shadow-indigo-500/30',
    pattern: 'radial-gradient(circle at 70% 70%, rgba(255,255,255,0.3) 0%, transparent 50%)',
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
      <div className="p-4 md:p-6 lg:p-8">
        <div>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-5 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {tools.map((tool, index) => {
              const Icon = tool.icon;
              const customUrl = getCustomUrl(visualKeyMap[tool.title]);
              if (customUrl) {
                return (
                  <button
                    key={tool.title}
                    type="button"
                    title={tool.title}
                    onClick={() => navigate(routeMap[tool.title])}
                    className="group relative bg-white rounded-3xl shadow-sm hover:shadow-2xl border border-slate-200/80 transition-all duration-300 hover:-translate-y-1.5 cursor-pointer overflow-hidden text-left min-h-[205px]"
                    style={{ animationDelay: `${index * 60}ms` }}
                  >
                    <img
                      src={customUrl}
                      alt={tool.title}
                      decoding="async"
                      className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  </button>
                );
              }
              return (
                <button
                  key={tool.title}
                  onClick={() => navigate(routeMap[tool.title])}
                  className="group relative bg-white rounded-3xl border border-slate-200/70 shadow-[0_2px_12px_-4px_rgba(15,23,42,0.12)] hover:shadow-2xl hover:border-transparent transition-all duration-300 hover:-translate-y-1.5 cursor-pointer overflow-hidden text-left flex flex-col"
                  style={{ animationDelay: `${index * 60}ms` }}
                >
                  {/* Gradient banner header */}
                  <div
                    className={`relative h-28 md:h-32 bg-gradient-to-br ${tool.gradient} overflow-hidden`}
                  >
                    {/* Soft colour blobs */}
                    <div className="absolute -top-10 -left-8 w-32 h-32 rounded-full bg-white/25 blur-2xl" />
                    <div className="absolute -bottom-12 -right-6 w-36 h-36 rounded-full bg-white/20 blur-2xl" />
                    {/* Decorative light pattern */}
                    <div className="absolute inset-0" style={{ background: tool.pattern }} />
                    {/* Dot grid texture */}
                    <div
                      className="absolute inset-0 opacity-20"
                      style={{
                        backgroundImage:
                          'radial-gradient(circle, rgba(255,255,255,0.6) 1px, transparent 1px)',
                        backgroundSize: '12px 12px',
                      }}
                    />
                    {/* Icon badge */}
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div
                        className={`relative p-4 rounded-[22px] bg-white/20 backdrop-blur-md border border-white/40 shadow-lg ${tool.shadow} group-hover:scale-110 group-hover:-rotate-3 transition-transform duration-300`}
                      >
                        <div className="absolute inset-0 rounded-[22px] ring-1 ring-inset ring-white/30" />
                        <Icon
                          className="w-8 h-8 md:w-9 md:h-9 text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.25)]"
                          strokeWidth={1.9}
                        />
                      </div>
                    </div>
                    {/* Chevron pill */}
                    <div className="absolute top-3 right-3 w-7 h-7 rounded-full bg-white/20 backdrop-blur border border-white/40 flex items-center justify-center group-hover:bg-white transition-colors duration-300">
                      <ChevronRight className="w-4 h-4 text-white group-hover:text-slate-700 group-hover:translate-x-px transition-all" />
                    </div>
                  </div>

                  {/* Body */}
                  <div className="p-4 flex-1 flex flex-col">
                    {/* Title — never wraps, single line with ellipsis */}
                    <h3
                      className="font-bold text-slate-800 text-[13px] leading-tight tracking-tight whitespace-nowrap overflow-hidden text-ellipsis"
                      title={tool.title}
                    >
                      {tool.title}
                    </h3>
                    {/* Description */}
                    <p className="mt-1.5 text-slate-500 text-[11px] font-medium leading-snug line-clamp-2 flex-1">
                      {tool.description}
                    </p>
                    {/* Footer accent + Open hint */}
                    <div className="mt-3.5 flex items-center justify-between">
                      <div className={`h-1 w-12 rounded-full bg-gradient-to-r ${tool.gradient}`} />
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 group-hover:text-slate-600 transition-colors">
                        Open
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default OfficeToolsDashboard;
