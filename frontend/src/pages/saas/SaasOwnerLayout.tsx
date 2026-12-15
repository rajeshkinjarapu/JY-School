import React, { useEffect, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Building2,
  Clock,
  Crown,
  ExternalLink,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Receipt,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../hooks/useAuth';
import type { SaasOverviewResponse } from './saasTypes';

interface SidebarItem {
  id: string;
  label: string;
  to: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  isActive: boolean;
  badge?: number;
  badgeTone?: 'amber' | 'blue' | 'emerald';
}

interface SidebarCounts {
  totalSchools: number;
  trialsAttention: number;
  invoicesCount: number;
  plansCount: number;
}

export const SaasOwnerLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [counts, setCounts] = useState<SidebarCounts>({
    totalSchools: 0,
    trialsAttention: 0,
    invoicesCount: 0,
    plansCount: 0,
  });

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = 'Rajesh SaaS Cloud — Control Plane';
      const icon = document.querySelector('link[rel="icon"]');
      if (icon) {
        icon.setAttribute('type', 'image/jpeg');
        icon.setAttribute('href', '/saas-logo.jpg');
      }
      return () => {
        if (icon) {
          icon.setAttribute('type', 'image/png');
          icon.setAttribute('href', '/logo.png');
        }
      };
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    const loadCounts = async () => {
      try {
        const res = await api.get<SaasOverviewResponse>('/api/saas/overview');
        if (!mounted || !res.data) return;
        const schools = res.data.schools || [];
        const trialsAttention = schools.filter(
          (s) => !s.isPrimary && (s.status === 'TRIAL' || s.isExpiringSoon || s.isExpired)
        ).length;
        setCounts({
          totalSchools: schools.length,
          trialsAttention,
          invoicesCount: (res.data.invoices || []).length,
          plansCount: (res.data.plans || []).length,
        });
      } catch {
        // Keep silent fallback counts if request fails
      }
    };

    loadCounts();
    const handleRefresh = () => {
      loadCounts();
    };
    window.addEventListener('saasOverviewUpdated', handleRefresh);
    return () => {
      mounted = false;
      window.removeEventListener('saasOverviewUpdated', handleRefresh);
    };
  }, []);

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
          isActive:
            (path === '/saas-admin' && currentSection === 'schools') ||
            /^\/saas-admin\/schools\/[^/]+\/edit/.test(path),
          badge: counts.totalSchools > 0 ? counts.totalSchools : undefined,
          badgeTone: 'blue',
        },
        {
          id: 'trials',
          label: 'Trials & Expiring',
          to: '/saas-admin?section=trials',
          icon: Clock,
          isActive: path === '/saas-admin' && currentSection === 'trials',
          badge: counts.trialsAttention > 0 ? counts.trialsAttention : undefined,
          badgeTone: 'amber',
        },
        {
          id: 'demo',
          label: 'Sales Demo (DEMO)',
          to: '/saas-admin?section=demo',
          icon: Sparkles,
          isActive: path === '/saas-admin' && currentSection === 'demo',
        },
        {
          id: 'onboard',
          label: 'Onboard School',
          to: '/saas-admin/schools/new',
          icon: Plus,
          isActive: path === '/saas-admin/schools/new',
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
          badge: counts.plansCount > 0 ? counts.plansCount : undefined,
          badgeTone: 'blue',
        },
        {
          id: 'invoices',
          label: 'Billing & Invoices',
          to: '/saas-admin?section=invoices',
          icon: Receipt,
          isActive: path === '/saas-admin' && currentSection === 'invoices',
          badge: counts.invoicesCount > 0 ? counts.invoicesCount : undefined,
          badgeTone: 'emerald',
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

  const getBadgeClasses = (isActive: boolean, tone?: 'amber' | 'blue' | 'emerald') => {
    if (isActive) {
      if (tone === 'amber') return 'bg-amber-100 text-amber-800 border border-amber-200';
      if (tone === 'emerald') return 'bg-emerald-100 text-emerald-800 border border-emerald-200';
      return 'bg-[#E8F0FF] text-[#0E2666] border border-blue-200';
    }
    if (tone === 'amber') return 'bg-amber-400/20 text-amber-200 border border-amber-300/30';
    if (tone === 'emerald') return 'bg-emerald-400/20 text-emerald-200 border border-emerald-300/30';
    return 'bg-white/15 text-blue-100 border border-white/15';
  };

  const renderSidebarBody = () => (
    <div className="flex flex-col h-full bg-gradient-to-b from-[#0E2666] via-[#0B1F54] to-[#081742] text-white select-none relative overflow-hidden">
      {/* Subtle Top-Left Gold Ambient Glow */}
      <div
        className="absolute -top-16 -left-16 w-44 h-44 rounded-full opacity-20 pointer-events-none blur-2xl"
        style={{ background: 'radial-gradient(circle, #f5c542 0%, transparent 70%)' }}
      />

      {/* Brand Crest Header */}
      <div className="relative z-10 px-4 pt-4 pb-3.5 border-b border-white/12 bg-white/[0.04] backdrop-blur-xs flex items-center justify-between gap-2">
        <Link
          to="/saas-admin"
          onClick={() => setMobileOpen(false)}
          className="flex items-center gap-3 min-w-0 group"
        >
          <div className="w-11 h-11 rounded-full overflow-hidden bg-white shadow-[0_6px_18px_rgba(245,197,66,0.32)] ring-2 ring-white/40 shrink-0 transition-transform duration-200 group-hover:scale-105">
            <img
              src="/saas-logo.jpg"
              alt="Rajesh SaaS Cloud"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <div className="text-[14px] font-black text-white tracking-tight leading-tight flex items-center gap-1.5">
              <span>RAJESH SAAS</span>
            </div>
            <div className="mt-0.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#F5C542] flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
              <span>Cloud Control Plane</span>
            </div>
          </div>
        </Link>

        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1.5 rounded-xl bg-white/10 text-white hover:bg-white/20 cursor-pointer shrink-0"
          aria-label="Close SaaS menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Live Guard Pill */}
      <div className="relative z-10 px-3 pt-3">
        <div className="px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-between gap-2 text-[11px] font-bold text-emerald-200 shadow-inner">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-emerald-300" />
            <span className="truncate">Trial &amp; Expiry Guard</span>
          </div>
          <span className="px-1.5 py-0.5 rounded-md bg-emerald-400/20 text-[9px] font-black uppercase tracking-wider text-emerald-100 shrink-0">
            ON
          </span>
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="relative z-10 flex-1 overflow-y-auto px-3 py-3.5 space-y-4">
        {groups.map((group) => (
          <div key={group.title}>
            <div className="px-2.5 mb-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-blue-200/55">
              {group.title}
            </div>
            <div className="space-y-1">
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
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-[12.5px] font-bold transition-all duration-200 cursor-pointer group border ${
                      item.isActive
                        ? 'bg-white text-[#0B1F54] border-white shadow-[0_8px_20px_-4px_rgba(4,12,40,0.55)]'
                        : 'bg-transparent border-transparent text-blue-100/90 hover:text-white hover:bg-white/10 hover:border-white/15'
                    }`}
                  >
                    <span
                      className={`flex items-center justify-center w-7 h-7 rounded-lg shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                        item.isActive
                          ? 'bg-[#E8F0FF] text-[#143D99]'
                          : 'bg-white/12 text-blue-100 group-hover:bg-white/20 group-hover:text-white'
                      }`}
                    >
                      <Icon className="w-4 h-4" strokeWidth={item.isActive ? 2.4 : 2} />
                    </span>
                    <span className="flex-1 text-left truncate tracking-tight">
                      {item.label}
                    </span>
                    {typeof item.badge === 'number' && (
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold leading-none shrink-0 ${getBadgeClasses(
                          item.isActive,
                          item.badgeTone
                        )}`}
                      >
                        {item.badge}
                      </span>
                    )}
                    {item.isActive && (
                      <span className="w-1 h-3.5 rounded-full bg-[#143D99] shrink-0" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom Founder Profile & Controls */}
      <div className="relative z-10 p-3 border-t border-white/12 bg-[#07143A]/60 backdrop-blur-xs space-y-2">
        <div className="px-2.5 py-2 rounded-xl bg-white/10 border border-white/15 flex items-center gap-2.5 shadow-sm">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#F5C542] to-[#D99E12] text-[#08193A] flex items-center justify-center text-xs font-black shrink-0 shadow-xs">
            {(user?.name || 'RK').slice(0, 2).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-xs font-extrabold text-white truncate">
              {user?.name || 'Platform Owner'}
            </div>
            <div className="text-[10px] font-bold text-[#F5C542] flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
              <span>Platform Founder</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Link
            to="/dashboard"
            onClick={() => localStorage.removeItem('saas_portal_mode')}
            className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/15 text-[11px] font-bold transition"
            title="Switch to School ERP"
          >
            <span>School ERP</span>
            <ExternalLink className="w-3 h-3 text-blue-200" />
          </Link>

          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500 text-rose-100 hover:text-white border border-rose-400/25 text-[11px] font-bold transition cursor-pointer"
          >
            <LogOut className="w-3 h-3" />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="h-full min-h-0 flex-1 bg-[#F4F7FC] flex flex-col lg:flex-row overflow-hidden">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 h-full bg-[#0B1F54] border-r border-blue-950/60 shadow-[4px_0_24px_rgba(8,23,66,0.18)]">
        {renderSidebarBody()}
      </aside>

      {/* Mobile Top Bar */}
      <div className="lg:hidden shrink-0 z-30 bg-gradient-to-r from-[#0E2666] to-[#0B1F54] border-b border-blue-900/50 text-white px-4 h-14 flex items-center justify-between gap-3 shadow-md">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="p-2 -ml-1 rounded-xl text-blue-100 hover:bg-white/15 cursor-pointer"
            aria-label="Open SaaS menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#F5C542] to-[#D99E12] flex items-center justify-center text-[#08193A] shadow-xs">
              <Crown className="w-4 h-4" strokeWidth={2.3} />
            </div>
            <div>
              <span className="text-xs font-black tracking-tight text-white block leading-none">
                RAJESH SAAS
              </span>
              <span className="text-[9px] font-bold uppercase tracking-widest text-[#F5C542]">
                Cloud Control
              </span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => navigate('/saas-admin/schools/new')}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#F5C542] hover:bg-amber-300 text-[#08193A] text-xs font-extrabold cursor-pointer shadow-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Onboard</span>
        </button>
      </div>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-blue-950/50 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 w-64 max-w-[82vw] h-full shadow-2xl">
            {renderSidebarBody()}
          </div>
        </div>
      )}

      {/* Main SaaS Workspace Content */}
      <main className="flex-1 min-w-0 min-h-0 lg:h-full overflow-y-auto overflow-x-hidden">
        <Outlet />
      </main>
    </div>
  );
};

export default SaasOwnerLayout;
