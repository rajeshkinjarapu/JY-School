import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BarChart3,
  Briefcase,
  CalendarCheck,
  ClipboardCheck,
  FolderOpen,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';

const HR_SUB_ROUTES = [
  '/hr/staff',
  '/teacher-attendance',
  '/leave',
  '/hr/salary',
  '/hr/setup',
  '/hr/biometric',
  '/hr/pf-esi',
  '/hr/resignations',
  '/hr/performance',
  '/hr/communication',
  '/hr/reports',
];

const HR_TABS = [
  { label: 'HR Hub', path: '/hr', icon: Briefcase },
  { label: 'Staff Directory', path: '/hr/staff', icon: Users },
  { label: 'Attendance', path: '/teacher-attendance', icon: CalendarCheck },
  { label: 'Leaves', path: '/leave', icon: ClipboardCheck },
  { label: 'Payroll & Salary', path: '/hr/salary', icon: Wallet },
  { label: 'Depts & Docs', path: '/hr/setup', icon: FolderOpen },
  { label: 'Biometric', path: '/hr/biometric', icon: UserCheck },
  { label: 'PF & ESI', path: '/hr/pf-esi', icon: ShieldCheck },
  { label: 'Performance', path: '/hr/performance', icon: TrendingUp },
  { label: 'Reports', path: '/hr/reports', icon: BarChart3 },
];

export const HRNavBar: React.FC<{ role?: string }> = ({ role }) => {
  const location = useLocation();
  const navigate = useNavigate();

  if (role !== 'SUPER_ADMIN' && role !== 'ADMIN') return null;

  const path = location.pathname;
  if (path === '/hr' || path.startsWith('/leave/gate-pass')) return null;

  const isHrSubPage = HR_SUB_ROUTES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
  if (!isHrSubPage) return null;

  return (
    <div className="print:hidden bg-white border-b border-slate-200 px-3 sm:px-6 py-2 flex items-center gap-2 overflow-x-auto shadow-2xs shrink-0">
      <button
        type="button"
        onClick={() => navigate('/hr')}
        className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0E2666] hover:bg-[#0B1F54] text-white text-xs font-extrabold shadow-2xs cursor-pointer transition"
      >
        <ArrowLeft className="w-3.5 h-3.5 text-[#F5C542]" />
        <span>HR &amp; Staff Hub</span>
      </button>

      <span className="h-5 w-px bg-slate-200 shrink-0" />

      <div className="flex items-center gap-1">
        {HR_TABS.slice(1).map((tab) => {
          const Icon = tab.icon;
          const active = path === tab.path || path.startsWith(`${tab.path}/`);
          return (
            <button
              key={tab.path}
              type="button"
              onClick={() => navigate(tab.path)}
              className={`shrink-0 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer transition ${
                active
                  ? 'bg-indigo-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-indigo-700'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${active ? 'text-white' : 'text-indigo-600'}`} />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default HRNavBar;
