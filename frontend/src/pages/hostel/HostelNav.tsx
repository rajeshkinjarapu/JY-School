import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  BedDouble,
  CalendarCheck2,
  DoorOpen,
  UtensilsCrossed,
  MessageSquareWarning,
} from 'lucide-react';

interface NavItem {
  label: string;
  to: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/hostel', Icon: LayoutDashboard },
  { label: 'Allocations', to: '/hostel/allocations', Icon: BedDouble },
  { label: 'Attendance', to: '/hostel/attendance', Icon: CalendarCheck2 },
  { label: 'Mess (QR)', to: '/hostel/mess', Icon: UtensilsCrossed },
  { label: 'Complaints', to: '/hostel/complaints', Icon: MessageSquareWarning },
  { label: 'Gate Pass', to: '/hostel/gate-pass', Icon: DoorOpen },
];

/**
 * Shared tab navigation for every Hostel & Mess page.
 * Kept visually consistent with the Question Bank module nav.
 */
export const HostelNav: React.FC = () => {
  const { pathname } = useLocation();

  return (
    <nav className="bg-white border-b border-slate-200 shadow-[0_1px_2px_rgba(15,23,42,0.06)] print:hidden">
      <div className="w-full px-2 sm:px-6 flex items-stretch">
        <div className="flex-1 flex items-stretch overflow-x-auto">
          {NAV_ITEMS.map(({ label, to, Icon }) => {
            const active = to === '/hostel' ? pathname === '/hostel' : pathname.startsWith(to);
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
      </div>
    </nav>
  );
};

export default HostelNav;
