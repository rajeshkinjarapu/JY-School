import React from 'react';
import { Menu, Home, PanelLeft, ArrowLeft } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

const HR_SUB_ROUTES = [
  '/teacher-attendance',
  '/leave',
  '/hr/salary',
];

interface PageHeaderProps {
  title: React.ReactNode;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  showDesktopSidebarToggle?: boolean;
}

export const PageHeader: React.FC<PageHeaderProps> = ({
  title,
  icon,
  action,
  showDesktopSidebarToggle = false,
}) => {
  const { pathname } = useLocation();
  const { user } = useAuth();

  // Hide redundant web PageHeader when rendered inside the App Module Icon Studio phone simulator
  const isPhoneEmbed =
    typeof window !== 'undefined' &&
    (new URLSearchParams(window.location.search).get('embed') === '1' ||
      window.name === 'jy-phone-preview');
  if (isPhoneEmbed) return null;

  const isHrAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';
  const showHrHubBtn =
    isHrAdmin &&
    pathname !== '/hr' &&
    !pathname.startsWith('/leave/gate-pass') &&
    HR_SUB_ROUTES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

  return (
    <div className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-gradient-to-r from-[#0E2666] via-[#0B1F54] to-[#081742] px-3 py-3 sm:px-8 sm:py-3 shadow-md border-b border-blue-950/60 shrink-0 print:hidden">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl -mr-20 -mt-20 pointer-events-none"></div>
      </div>

      <div className="relative z-10 flex items-center gap-2 sm:gap-3 w-full sm:w-auto min-w-0">
        {/* Hamburger Menu - Mobile Only */}
        <button
          onClick={() => window.dispatchEvent(new CustomEvent('toggleSidebar'))}
          className="p-1.5 -ml-1 rounded-lg text-white/90 hover:text-white hover:bg-white/20 transition-all duration-200 cursor-pointer lg:hidden shrink-0"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Desktop Sidebar Toggle (for full-width studio pages) */}
        {showDesktopSidebarToggle && (
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('toggleDesktopSidebar'))}
            className="hidden lg:inline-flex p-1.5 rounded-lg text-white/90 hover:text-white hover:bg-white/20 transition-all duration-200 cursor-pointer shrink-0 items-center justify-center border border-white/20 bg-white/10"
            title="Show / Hide Navigation Sidebar"
            aria-label="Show / Hide Navigation Sidebar"
          >
            <PanelLeft className="w-4 h-4 text-white" />
          </button>
        )}

        {/* Home Button */}
        <Link
          to="/dashboard"
          className="p-1.5 rounded-lg text-white/90 hover:text-white hover:bg-white/20 transition-all duration-200 cursor-pointer shrink-0 flex items-center justify-center border border-white/20 bg-white/10"
          title="Go to Dashboard"
          aria-label="Go to Dashboard"
        >
          <Home className="w-4 h-4 text-white" />
        </Link>

        {icon && (
          <div className="p-1.5 sm:p-2 bg-white/10 backdrop-blur-md text-white rounded-lg sm:rounded-xl border border-white/20 shadow-inner flex items-center justify-center shrink-0">
            {icon}
          </div>
        )}

        <h1 className="text-sm sm:text-lg font-black text-white tracking-tight drop-shadow-md truncate">
          {title}
        </h1>
      </div>

      {(action || showHrHubBtn) && (
        <div className="relative z-10 flex items-center flex-wrap shrink-0 w-full sm:w-auto justify-end sm:justify-start gap-2 mt-2 sm:mt-0">
          {showHrHubBtn && (
            <Link
              to="/hr"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-extrabold transition"
              title="Back to HR & Staff Hub"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-amber-300" />
              <span>HR Hub</span>
            </Link>
          )}
          {action}
        </div>
      )}
    </div>
  );
};
