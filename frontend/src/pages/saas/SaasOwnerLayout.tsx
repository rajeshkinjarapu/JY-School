import React from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  Building2,
  Crown,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Plus,
  Receipt,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

export const SaasOwnerLayout: React.FC = () => {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Dedicated Top SaaS Founder Navigation Bar (Zero School Sidebar Clutter) */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-3 sm:px-8 h-14 flex items-center justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-4 sm:gap-6 min-w-0">
          <Link to="/saas-admin" className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-indigo-900 to-blue-700 flex items-center justify-center text-amber-300 shadow-xs">
              <Crown className="w-4 h-4" />
            </div>
            <div className="leading-tight">
              <div className="text-sm font-black text-slate-900 tracking-tight flex items-center gap-1.5">
                <span>JY SaaS Cloud</span>
                <span className="hidden sm:inline-block px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200 text-[10px] font-bold text-amber-800">
                  OWNER
                </span>
              </div>
              <div className="text-[10px] font-medium text-slate-500 hidden sm:block">
                Multi-School Control Plane
              </div>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            <NavLink
              to="/saas-admin"
              end
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>Command Center</span>
            </NavLink>

            <NavLink
              to="/saas-admin/schools/new"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Onboard School</span>
            </NavLink>

            <NavLink
              to="/saas-admin/payments/new"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`
              }
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>Record Payment</span>
            </NavLink>
          </nav>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            to="/dashboard"
            onClick={() => localStorage.removeItem('saas_portal_mode')}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition"
            title="Switch to School ERP Dashboard"
          >
            <Building2 className="w-3.5 h-3.5 text-indigo-600" />
            <span>School ERP</span>
            <ExternalLink className="w-3 h-3 text-slate-400" />
          </Link>

          <div className="hidden lg:flex items-center gap-2 px-3 py-1 rounded-xl bg-indigo-50/70 border border-indigo-100 text-xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span className="font-bold text-slate-800">{user?.name || 'Platform Owner'}</span>
          </div>

          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </header>

      {/* Dedicated Full-Width SaaS Workspace */}
      <main className="flex-1 flex flex-col">
        <Outlet />
      </main>
    </div>
  );
};

export default SaasOwnerLayout;
