import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  BookOpen,
  LayoutDashboard,
  ShieldCheck,
  BarChart3,
  FileText,
  Layers,
  LayoutTemplate,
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
  { label: 'Paper Templates', to: '/question-bank/academic/templates', Icon: LayoutTemplate },
  { label: 'Saved Papers', to: '/question-bank/academic/papers', Icon: FileText },
  { label: 'Paper Builder', to: '/question-bank/academic/builder', Icon: Layers },
  { label: 'Bulk Import', to: '/question-bank/academic/bulk-import', Icon: Upload },
];

export const QuestionBankNav: React.FC = () => {
  const { pathname } = useLocation();
  // "Add Question" belongs to the Question Bank (index) tab only.
  const showAdd = pathname === '/question-bank/academic';

  return (
    <nav className="bg-white border-b border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.06)] print:hidden">
      <div className="w-full max-w-[1600px] mx-auto px-2 sm:px-6 flex items-stretch">
        <div className="flex-1 flex items-stretch overflow-x-auto">
          {NAV_ITEMS.map(({ label, to, Icon }) => {
            const active = pathname === to;
            return (
              <Link
                key={to}
                to={to}
                aria-current={active ? 'page' : undefined}
                className={`flex-1 flex items-center justify-center gap-2 px-3 py-3 text-[13px] font-bold whitespace-nowrap border-b-2 transition-colors ${
                  active
                    ? 'border-indigo-600 text-indigo-700 bg-indigo-50/60'
                    : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </Link>
            );
          })}
        </div>

        {showAdd && (
          <div className="flex items-center shrink-0 py-1.5 pl-2">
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
    </nav>
  );
};
