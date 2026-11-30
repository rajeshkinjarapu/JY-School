import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle,
  ChevronRight,
  Database,
  FileText,
  FileUp,
  Key,
  List,
  Sparkles,
} from 'lucide-react';
import { PageHeader } from '../../components/UI/PageHeader';

export const QuestionBankDashboard = () => {
  const navigate = useNavigate();

  const tools = [
    {
      title: 'Master Question Bank',
      description: 'Centralized repository of class-wise and subject-wise curated questions.',
      badge: 'Repository',
      icon: Database,
      route: '/question-bank/master-bank',
      cardBg: 'from-[#EDE9FE] via-[#F5F3FF] to-white border-[#DDD6FE]',
      iconBg: 'from-[#7C3AED] to-[#5B21B6]',
      badgeCls: 'bg-[#EDE9FE] text-[#5B21B6] border-[#DDD6FE]',
    },
    {
      title: 'AI Paper Generator',
      description: 'Dual-layout smart examination paper creator powered by syllabus tags.',
      badge: 'AI Studio',
      icon: FileUp,
      route: '/question-bank/generator',
      cardBg: 'from-[#E0E7FF] via-[#EEF2FF] to-white border-[#C7D2FE]',
      iconBg: 'from-[#4F46E5] to-[#4338CA]',
      badgeCls: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    },
    {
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
      title: 'Question Paper Generator',
      description: 'Dynamic 80M / Board & Navodaya paper studio with MCQs, 2M/4M/8M, Blanks, Assertion-Reason & Diagrams.',
      badge: 'Print Ready',
      icon: CheckCircle,
      route: '/question-bank/navodaya-generator',
      cardBg: 'from-[#FEF3C7] via-[#FFFBEB] to-white border-[#FDE68A]',
      iconBg: 'from-[#F59E0B] to-[#D97706]',
      badgeCls: 'bg-amber-50 text-amber-800 border-amber-200',
    },
    {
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
      title: 'Answer Key Studio',
      description: 'Manage, verify, and print synchronized answer keys for all exam sets.',
      badge: 'Solutions',
      icon: Key,
      route: '/answer-key',
      cardBg: 'from-[#FCE7F3] via-[#FDF2F8] to-white border-[#FBCFE8]',
      iconBg: 'from-[#EC4899] to-[#BE185D]',
      badgeCls: 'bg-rose-50 text-rose-700 border-rose-200',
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

      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {tools.map((tool) => {
            const Icon = tool.icon;
            return (
              <button
                key={tool.title}
                type="button"
                onClick={() => navigate(tool.route)}
                className={`group text-left rounded-2xl p-6 bg-gradient-to-br ${tool.cardBg} border shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-200 cursor-pointer flex flex-col justify-between min-h-[180px]`}
              >
                <div className="flex items-start justify-between w-full gap-3">
                  <div
                    className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${tool.iconBg} text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${tool.badgeCls}`}
                  >
                    {tool.badge}
                  </span>
                </div>

                <div className="mt-5 w-full">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-extrabold text-slate-800 text-lg tracking-tight group-hover:text-[#5B21B6] transition-colors">
                      {tool.title}
                    </h3>
                    <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-[#5B21B6] group-hover:translate-x-0.5 transition-all shrink-0" />
                  </div>
                  <p className="text-slate-600 text-xs sm:text-sm font-medium leading-relaxed mt-1.5">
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
