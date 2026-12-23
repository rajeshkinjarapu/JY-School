import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  BedDouble,
  CalendarCheck2,
  DoorOpen,
  UtensilsCrossed,
  MessageSquareWarning,
  BarChart3,
} from 'lucide-react';

interface NavItem {
  label: string;
  to: string;
  Icon: React.ComponentType<{ className?: string }>;
  activeCls: string;
  iconBg: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    label: 'Dashboard',
    to: '/hostel',
    Icon: LayoutDashboard,
    activeCls: 'bg-gradient-to-r from-[#0E2666] to-[#1E3A8A] text-white shadow-md shadow-indigo-900/20',
    iconBg: 'bg-indigo-100 text-indigo-700',
  },
  {
    label: 'Allocations',
    to: '/hostel/allocations',
    Icon: BedDouble,
    activeCls: 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-md shadow-violet-600/25',
    iconBg: 'bg-violet-100 text-violet-700',
  },
  {
    label: 'Attendance',
    to: '/hostel/attendance',
    Icon: CalendarCheck2,
    activeCls: 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-600/25',
    iconBg: 'bg-emerald-100 text-emerald-700',
  },
  {
    label: 'Mess (QR)',
    to: '/hostel/mess',
    Icon: UtensilsCrossed,
    activeCls: 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md shadow-orange-600/25',
    iconBg: 'bg-amber-100 text-amber-700',
  },
  {
    label: 'Complaints',
    to: '/hostel/complaints',
    Icon: MessageSquareWarning,
    activeCls: 'bg-gradient-to-r from-rose-600 to-pink-600 text-white shadow-md shadow-rose-600/25',
    iconBg: 'bg-rose-100 text-rose-700',
  },
  {
    label: 'Gate Pass',
    to: '/hostel/gate-pass',
    Icon: DoorOpen,
    activeCls: 'bg-gradient-to-r from-sky-600 to-cyan-600 text-white shadow-md shadow-sky-600/25',
    iconBg: 'bg-sky-100 text-sky-700',
  },
  {
    label: 'Reports',
    to: '/hostel/reports',
    Icon: BarChart3,
    activeCls: 'bg-gradient-to-r from-slate-800 to-indigo-900 text-white shadow-md shadow-slate-800/25',
    iconBg: 'bg-slate-200 text-slate-700',
  },
];

/**
 * Premium floating pill dock navigation shared across all Hostel & Mess pages.
 */
export const HostelNav: React.FC = () => {
  const { pathname } = useLocation();

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 pt-4 print:hidden">
      <nav className="bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-2xl p-1.5 shadow-[0_6px_24px_-10px_rgba(15,23,42,0.12)] flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {NAV_ITEMS.map(({ label, to, Icon, activeCls, iconBg }) => {
          const active = to === '/hostel' ? pathname === '/hostel' : pathname.startsWith(to);
          return (
            <Link
              key={to}
              to={to}
              aria-current={active ? 'page' : undefined}
              className={`flex-1 min-w-[120px] flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-[13px] font-extrabold whitespace-nowrap transition-all duration-200 ${
                active
                  ? activeCls
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
              }`}
            >
              <span
                className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                  active ? 'bg-white/20 text-white' : iconBg
                }`}
              >
                <Icon className="w-4 h-4" />
              </span>
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
};

export default HostelNav;
