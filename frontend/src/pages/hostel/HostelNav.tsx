import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, Hotel } from 'lucide-react';

const PAGE_LABELS: Record<string, string> = {
  '/hostel/allocations/new': 'New Allocation',
  '/hostel/allocations/transfer': 'Room Transfer',
  '/hostel/allocations': 'Allocations',
  '/hostel/attendance': 'Roll Call Attendance',
  '/hostel/mess': 'Smart QR Mess',
  '/hostel/complaints': 'Complaints Desk',
  '/hostel/gate-pass/new': 'New Gate Pass',
  '/hostel/gate-pass': 'Gate Pass',
  '/hostel/reports': 'Reports & Analytics',
};

/**
 * Clean minimal breadcrumb bar (zero tabs) shared across Hostel & Mess sub-pages.
 */
export const HostelNav: React.FC = () => {
  const { pathname } = useLocation();
  if (pathname === '/hostel') return null;

  const matchedKey = Object.keys(PAGE_LABELS).find((k) => pathname.startsWith(k));
  const currentLabel = matchedKey ? PAGE_LABELS[matchedKey] : 'Module';

  return (
    <div className="w-full px-4 sm:px-6 lg:px-8 pt-3.5 print:hidden">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/hostel"
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white hover:bg-indigo-50 text-slate-700 hover:text-[#0E2666] border border-slate-200/80 shadow-2xs text-xs font-extrabold transition-all group"
        >
          <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
          <Hotel className="w-3.5 h-3.5 text-indigo-600" />
          <span>Hostel &amp; Mess</span>
        </Link>
        <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
          {currentLabel}
        </span>
      </div>
    </div>
  );
};

export default HostelNav;
