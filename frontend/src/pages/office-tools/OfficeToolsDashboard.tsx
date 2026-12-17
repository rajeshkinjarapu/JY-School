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
        <div className="max-w-7xl mx-auto">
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
                    className="group relative bg-white rounded-2xl shadow-sm hover:shadow-xl border border-slate-200/80 transition-all duration-300 hover:-translate-y-1 cursor-pointer overflow-hidden text-left min-h-[205px]"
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
                  className="group relative bg-white rounded-2xl shadow-sm hover:shadow-xl border border-slate-100 hover:border-transparent transition-all duration-300 hover:-translate-y-1 cursor-pointer overflow-hidden text-left flex flex-col"
                  style={{ animationDelay: `${index * 60}ms` }}
                >
                  {/* Gradient banner header (image-like) */}
                  <div
                    className={`relative h-24 md:h-28 bg-gradient-to-br ${tool.gradient} overflow-hidden`}
                  >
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
                        className={`p-3 md:p-3.5 rounded-2xl bg-white/20 backdrop-blur-sm border border-white/40 shadow-lg ${tool.shadow} group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300`}
                      >
                        <Icon className="w-7 h-7 md:w-8 md:h-8 text-white" strokeWidth={2} />
                      </div>
                    </div>
                    {/* Chevron */}
                    <ChevronRight className="absolute top-3 right-3 w-4 h-4 text-white/70 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                  </div>

                  {/* Body */}
                  <div className="p-3.5 md:p-4 flex-1 flex flex-col">
                    {/* Title — never wraps, single line with ellipsis */}
                    <h3
                      className="font-bold text-slate-800 text-sm md:text-[13px] leading-tight tracking-tight whitespace-nowrap overflow-hidden text-ellipsis"
                      title={tool.title}
                    >
                      {tool.title}
                    </h3>
                    {/* Description */}
                    <p className="mt-1.5 text-slate-500 text-[11px] md:text-xs font-medium leading-snug line-clamp-2">
                      {tool.description}
                    </p>
                    {/* Footer accent line */}
                    <div className={`mt-3 h-0.5 w-10 rounded-full bg-gradient-to-r ${tool.gradient} opacity-70`} />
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
