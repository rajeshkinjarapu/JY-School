import React from 'react';
import { Briefcase, FileText, Database, Server, ChevronRight, Award } from 'lucide-react';

import { useNavigate } from 'react-router-dom';
import { PageHeader } from '../../components/UI/PageHeader';

type ToolKey = 'STUDY CERTIFICATE' | 'ACADEMIC PROGRESS CARD' | 'TRANSFER CERTIFICATE' | 'SRINIVASA RAMANUJAN TALENT TEST';

const routeMap: Record<ToolKey, string> = {
  'STUDY CERTIFICATE': '/office-tools/study-certificate',
  'ACADEMIC PROGRESS CARD': '/office-tools/academic-progress-card',
  'TRANSFER CERTIFICATE': '/office-tools/transfer-certificate',
  'SRINIVASA RAMANUJAN TALENT TEST': '/office-tools/ramanujan-talent-test',
};

const tools: { title: ToolKey; description: string; icon: React.ElementType; gradient: string; shadow: string }[] = [
  {
    title: 'STUDY CERTIFICATE',
    description: 'Generate study certificates',
    icon: FileText,
    gradient: 'from-blue-500 to-cyan-400',
    shadow: 'shadow-blue-500/25',
  },
  {
    title: 'ACADEMIC PROGRESS CARD',
    description: 'CCE Progress Card (FA1-FA4, SA1-SA2)',
    icon: Database,
    gradient: 'from-purple-600 to-indigo-600',
    shadow: 'shadow-purple-500/25',
  },
  {
    title: 'TRANSFER CERTIFICATE',
    description: 'A4 Record Sheet & Legal TC',
    icon: Server,
    gradient: 'from-rose-500 to-orange-400',
    shadow: 'shadow-rose-500/25',
  },
  {
    title: 'SRINIVASA RAMANUJAN TALENT TEST',
    description: 'Registrations, Hall Tickets & Merit',
    icon: Award,
    gradient: 'from-indigo-600 to-violet-500',
    shadow: 'shadow-indigo-500/25',
  },
];

export const OfficeToolsDashboard = () => {
  const navigate = useNavigate();

  return (
    <div className="flex-1 overflow-auto bg-[#F4F7FC]" style={{ minHeight: 'calc(100vh - 64px)' }}>
      <PageHeader title="Office Tools" icon={<Briefcase className="w-5 h-5" />} />
      <div className="p-4 md:p-6 lg:p-8">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4 md:gap-5 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {tools.map((tool, index) => {
              const Icon = tool.icon;
              return (
                <button
                  key={tool.title}
                  onClick={() => navigate(routeMap[tool.title])}
                  className="group relative bg-white border border-slate-200/80 p-4 md:p-5 rounded-2xl shadow-sm hover:shadow-lg hover:border-indigo-200 transition-all duration-300 hover:-translate-y-0.5 cursor-pointer overflow-hidden flex flex-col items-center text-center gap-3 text-left"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  {/* Top accent */}
                  <div className={`absolute top-0 left-0 w-full h-1 bg-gradient-to-r ${tool.gradient} opacity-80`} />

                  {/* Icon */}
                  <div
                    className={`relative z-10 p-2.5 md:p-3 rounded-xl bg-gradient-to-br ${tool.gradient} shadow-md ${tool.shadow} text-white group-hover:scale-110 transition-transform duration-300`}
                  >
                    <Icon className="w-4 h-4 md:w-5 md:h-5" strokeWidth={2} />
                  </div>

                  {/* Text */}
                  <div className="relative z-10 w-full flex flex-col items-center gap-1">
                    <h3 className="font-bold text-slate-800 text-[11px] md:text-xs leading-tight tracking-tight">
                      {tool.title}
                    </h3>
                    <p className="text-slate-400 text-[10px] md:text-[11px] font-medium leading-snug line-clamp-2">
                      {tool.description}
                    </p>
                  </div>

                  {/* Chevron */}
                  <ChevronRight className="absolute top-3 right-3 w-3.5 h-3.5 text-slate-300 group-hover:text-indigo-500 group-hover:translate-x-0.5 transition-all" />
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
