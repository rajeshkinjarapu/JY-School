import React, { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Building2,
  Clock,
  Cloud,
  ExternalLink,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Receipt,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';

interface SidebarItem {
  id: string;
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  isActive: boolean;
}

export const SaasOwnerLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const searchParams = new URLSearchParams(location.search);
  const currentSection = searchParams.get('section') || 'overview';
  const path = location.pathname;

  const groups: { title: string; items: SidebarItem[] }[] = [
    {
      title: 'Platform',
      items: [
        {
          id: 'overview',
          label: 'Executive Overview',
          to: '/saas-admin',
          icon: LayoutDashboard,
          isActive: path === '/saas-admin' && currentSection === 'overview',
        },
      ],
    },
    {
      title: 'School Tenants',
      items: [
        {
          id: 'schools',
          label: 'All Client Schools',
          to: '/saas-admin?section=schools',
          icon: Building2,
          isActive: path === '/saas-admin' && currentSection === 'schools',
        },
        {
          id: 'trials',
          label: 'Trials & Expiring',
          to: '/saas-admin?section=trials',
          icon: Clock,
          isActive: path === '/saas-admin' && currentSection === 'trials',
        },
        {
          id: 'onboard',
          label: 'Onboard School',
          to: '/saas-admin/schools/new',
          icon: Plus,
          isActive: path.startsWith('/saas-admin/schools'),
        },
      ],
    },
    {
      title: 'Monetization',
      items: [
        {
          id: 'plans',
          label: 'Plans & Pricing',
          to: '/saas-admin?section=plans',
          icon: Layers,
          isActive: path === '/saas-admin' && currentSection === 'plans',
        },
        {
          id: 'invoices',
          label: 'Billing & Invoices',
          to: '/saas-admin?section=invoices',
          icon: Receipt,
          isActive: path === '/saas-admin' && currentSection === 'invoices',
        },
        {
          id: 'record-payment',
          label: 'Record Payment',
          to: '/saas-admin/payments/new',
          icon: Receipt,
          isActive: path.startsWith('/saas-admin/payments'),
        },
      ],
    },
    {
      title: 'Security & Audit',
      items: [
        {
          id: 'logs',
          label: 'Activity Audit Log',
          to: '/saas-admin?section=logs',
          icon: Activity,
          isActive: path === '/saas-admin' && currentSection === 'logs',
        },
      ],
    },
  ];

  const renderSidebarBody = () => (
    <div className="flex flex-col h-full bg-white border-r border-slate-200 select-none">
      {/* Brand Header */}
      <div className="px-4 py-4 border-b border-slate-100 flex items-center justify-between gap-2">
        <Link
          to="/saas-admin"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-2.5 min-w-0"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 flex items-center justify-center text-white shadow-sm shadow-indigo-500/25 shrink-0">
            <Cloud className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-black text-slate-900 tracking-tight flex items-center gap-1.5">
              <span className="truncate">Rajesh SaaS Cloud</span>
            </div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
              Control Plane
            </div>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
          aria-label="Close SaaS menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Live Guard Pill */}
      <div className="px-3.5 pt-3">
        <div className="px-3 py-2 rounded-xl bg-emerald-50/80 border border-emerald-200/80 flex items-center gap-2 text-[11px] font-semibold text-emerald-700">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-emerald-600" />
          <span className="truncate">Trial &amp; Expiry Guard On</span>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {groups.map((group) => (
          <div key={group.title}>
            <div className="px-3 mb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
              {group.title}
            </div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      navigate(item.to);
                      setMobileOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs sm:text-[13px] font-semibold transition cursor-pointer ${
                      item.isActive
                        ? 'bg-indigo-50 text-indigo-700 border border-indigo-200/80 shadow-2xs'
                        : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-transparent'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        item.isActive ? 'text-indigo-600' : 'text-slate-400'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom Founder Profile & Controls */}
      <div className="p-3 border-t border-slate-100 bg-slate-50/70 space-y-2.5">
        <div className="px-2.5 py-2 rounded-xl bg-white border border-slate-200/80 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-black shrink-0">
            {(user?.name || 'RO').slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-slate-900 truncate">
              {user?.name || 'Platform Owner'}
            </div>
            <div className="text-[10px] font-medium text-emerald-600 flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              SaaS Owner
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Link
            to="/dashboard"
            onClick={() => localStorage.removeItem('saas_portal_mode')}
            className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-[11px] font-bold transition"
            title="Switch to School ERP"
          >
            <span>School ERP</span>
            <ExternalLink className="w-3 h-3 text-slate-400" />
          </Link>

          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold transition cursor-pointer"
          >
            <LogOut className="w-3 h-3" />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Desktop Sticky Left Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {renderSidebarBody()}
      </aside>

      {/* Mobile Top Bar */}
      <div className="lg:hidden sticky top-0 z-30 bg-white border-b border-slate-200 px-4 h-14 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="p-2 -ml-1 rounded-xl text-slate-600 hover:bg-slate-100 cursor-pointer"
            aria-label="Open SaaS menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-600 to-blue-600 flex items-center justify-center text-white">
              <Cloud className="w-4 h-4" />
            </div>
            <span className="text-sm font-black text-slate-900">Rajesh SaaS Cloud</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('/saas-admin/schools/new')}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 text-white text-xs font-bold cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Onboard</span>
        </button>
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/30 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[80vw] h-full shadow-2xl">
            {renderSidebarBody()}
          </div>
        </div>
      )}

      {/* Main SaaS Workspace Content */}
      <main className="flex-1 min-w-0 flex flex-col">
        <Outlet />
      </main>
    </div>
  );
};

export default SaasOwnerLayout;
