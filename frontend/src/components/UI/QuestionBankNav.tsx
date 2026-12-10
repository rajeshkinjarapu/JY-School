import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  BookOpen,
  LayoutDashboard,
  ShieldCheck,
  BarChart3,
  FileText,
  Layers,
  Upload,
  Plus,
} from 'lucide-react';

interface NavItem {
  label: string;
  to: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Question Bank', to: '/question-bank/academic', Icon: BookOpen },
  { label: 'Dashboard', to: '/question-bank/academic/dashboard', Icon: LayoutDashboard },
  { label: 'Review', to: '/question-bank/academic/review', Icon: ShieldCheck },
  { label: 'Reports', to: '/question-bank/academic/reports', Icon: BarChart3 },
  { label: 'Saved Papers', to: '/question-bank/academic/papers', Icon: FileText },
  { label: 'Paper Builder', to: '/question-bank/academic/builder', Icon: Layers },
  { label: 'Bulk Import', to: '/question-bank/academic/bulk-import', Icon: Upload },
];

interface QuestionBankNavProps {
  /** When set, the primary "Add Question" action is hidden (e.g. on the form pages). */
  hideAdd?: boolean;
}

export const QuestionBankNav: React.FC<QuestionBankNavProps> = ({ hideAdd = false }) => {
  const { pathname } = useLocation();

  return (
    <nav className="bg-white border-b border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.06)] print:hidden">
      <div className="max-w-[1600px] mx-auto px-2 sm:px-6">
        <div className="flex items-stretch overflow-x-auto">
          {NAV_ITEMS.map(({ label, to, Icon }) => {
            const active = pathname === to;
            return (
              <Link
                key={to}
                to={to}
                aria-current={active ? 'page' : undefined}
                className={`relative flex items-center gap-2 px-3 py-3 text-[13px] font-bold whitespace-nowrap border-b-2 transition-colors ${
                  active
                    ? 'border-indigo-600 text-indigo-700'
                    : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </Link>
            );
          })}

          {!hideAdd && (
            <div className="ml-auto pl-3 flex items-center shrink-0">
              <Link
                to="/question-bank/academic/add"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[13px] font-bold shadow-sm transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span className="hidden sm:inline">Add Question</span>
                <span className="sm:hidden">Add</span>
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};
