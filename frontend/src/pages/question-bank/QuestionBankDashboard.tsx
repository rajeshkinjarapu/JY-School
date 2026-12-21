import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle,
  ChevronRight,
  Database,
  FileText,
  Library,
  List,
  Sparkles,
} from 'lucide-react';
import { PageHeader } from '../../components/UI/PageHeader';
import { useModuleVisuals } from '../../contexts/GlobalVisualsContext';

export const QuestionBankDashboard = () => {
  const navigate = useNavigate();
  const { getCustomUrl } = useModuleVisuals('question-bank');

  const tools = [
    {
      visualKey: 'saved-papers',
      title: 'Saved AI Papers',
      description: 'Browse, edit, re-export, and print previously saved examination papers.',
      badge: 'Archive',
      icon: FileText,
      route: '/question-bank/saved-papers',
      cardBg: 'from-[#E0F2FE] via-[#F0F9FF] to-white border-[#BAE6FD]',
      iconBg: 'from-[#0284C7] to-[#0369A1]',
      badgeCls: 'bg-sky-50 text-sky-700 border-sky-200',
    },
    {
      visualKey: 'question-paper-generator',
      title: 'Question Paper Generator',
      description: 'Dynamic 80M / Board & Academic paper studio with MCQs, 2M/4M/8M, Blanks, Assertion-Reason & Diagrams.',
      badge: 'Print Ready',
      icon: CheckCircle,
      route: '/question-bank/question-paper-generator',
      cardBg: 'from-[#FEF3C7] via-[#FFFBEB] to-white border-[#FDE68A]',
      iconBg: 'from-[#F59E0B] to-[#D97706]',
      badgeCls: 'bg-amber-50 text-amber-800 border-amber-200',
    },
    {
      visualKey: 'mcq-generator',
      title: 'MCQ Paper Generator',
      description: 'Custom A4 LaTeX math-enabled MCQ question papers with live print preview.',
      badge: 'LaTeX + A4',
      icon: List,
      route: '/question-bank/mcq-generator',
      cardBg: 'from-[#D1FAE5] via-[#ECFDF5] to-white border-[#A7F3D0]',
      iconBg: 'from-[#10B981] to-[#059669]',
      badgeCls: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    {
      visualKey: 'academic-qb',
      title: 'Academic Question Bank',
      description: 'Subject-wise multi-type question bank — MCQ, 2M/4M/8M, Assertion-Reason, Match, Passage & more. Build reusable question libraries.',
      badge: 'Multi-Type',
      icon: Library,
      route: '/question-bank/academic',
      cardBg: 'from-[#EDE9FE] via-[#F5F3FF] to-white border-[#DDD6FE]',
      iconBg: 'from-[#7C3AED] to-[#6D28D9]',
      badgeCls: 'bg-violet-50 text-violet-700 border-violet-200',
    },
  ];

  return (
    <div className="min-h-screen bg-[#F4F7FC] pb-12">
      <PageHeader
        title="Question Bank Hub"
        icon={<Database className="w-5 h-5" />}
        action={
          <button
            type="button"
            onClick={() => navigate('/question-bank/mcq-generator')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-[#5B21B6] hover:bg-[#F5F3FF] text-xs sm:text-sm font-bold shadow-md transition-all cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Open MCQ Generator</span>
          </button>
        }
      />

      <div className="px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {tools.map((tool) => {
            const Icon = tool.icon;
            const customUrl = getCustomUrl(tool.visualKey);
            if (customUrl) {
              return (
                <button
                  key={tool.title}
                  type="button"
                  title={tool.title}
                  onClick={() => navigate(tool.route)}
                  className="group relative rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 cursor-pointer overflow-hidden min-h-[152px] text-left bg-white"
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
                type="button"
                onClick={() => navigate(tool.route)}
                className={`group text-left rounded-2xl p-4 sm:p-5 bg-gradient-to-br ${tool.cardBg} border shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 cursor-pointer flex flex-col justify-between min-h-[152px]`}
              >
                <div className="flex items-start justify-between w-full gap-2.5">
                  <div
                    className={`w-10 h-10 rounded-xl bg-gradient-to-br ${tool.iconBg} text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform shrink-0`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap ${tool.badgeCls}`}
                  >
                    {tool.badge}
                  </span>
                </div>

                <div className="mt-4 w-full">
                  <div className="flex items-center justify-between gap-1.5">
                    <h3 className="font-extrabold text-slate-800 text-sm sm:text-base tracking-tight group-hover:text-[#5B21B6] transition-colors truncate">
                      {tool.title}
                    </h3>
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#5B21B6] group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>
                  <p className="text-slate-600 text-xs font-medium leading-relaxed mt-1 line-clamp-3">
                    {tool.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default QuestionBankDashboard;
