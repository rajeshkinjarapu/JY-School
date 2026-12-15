import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Building2,
  Clock,
  Cloud,
  Crown,
  Eye,
  EyeOff,
  Globe,
  IndianRupee,
  KeyRound,
  Layers,
  Link2,
  Lock,
  LogIn,
  Receipt,
  Server,
  ShieldCheck,
  User,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { login as loginApi } from '../../api/auth';
import { useAuth } from '../../hooks/useAuth';

const NAVY = '#0b2b5e';
const NAVY_LIGHT = '#123a80';
const GOLD = '#f5c542';

const SAAS_MODULES = [
  { icon: Building2, label: 'Multi-School\nOnboarding' },
  { icon: Clock, label: '14-Day Trial\nEngine' },
  { icon: IndianRupee, label: 'Billing, MRR\n& Invoices' },
  { icon: Layers, label: 'Plans & Seat\nQuotas' },
  { icon: Globe, label: 'Branded School\nPortals' },
  { icon: Link2, label: 'Custom Domain\nRouting' },
  { icon: KeyRound, label: 'Tenant Access\nControls' },
  { icon: Receipt, label: 'Official Tax\nReceipts PDF' },
  { icon: Server, label: 'Cloud Server\nMonitoring' },
  { icon: Activity, label: 'Control Plane\nAudit Log' },
];

const SAAS_SECURITY_ITEMS = [
  { icon: ShieldCheck, label: 'Owner-Only Auth' },
  { icon: Cloud, label: 'Isolated Control' },
  { icon: Activity, label: 'Real-time Audit' },
];

export const SaasLoginPage: React.FC = () => {
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isEligibleOwner = Boolean(
    isAuthenticated &&
      user &&
      (user.role === 'SUPER_ADMIN' || user.role === 'GROUP_CHAIRMAN') &&
      (!user.tenant || user.tenant.isPrimary)
  );

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = 'Rajesh SaaS Cloud — Platform Owner Login';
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
    if (isEligibleOwner && localStorage.getItem('saas_portal_mode') === 'true') {
      navigate('/saas-admin', { replace: true });
    }
  }, [isEligibleOwner, navigate]);

  const enterDirectlyAsOwner = () => {
    localStorage.setItem('saas_portal_mode', 'true');
    localStorage.removeItem('tenant_branding');
    navigate('/saas-admin', { replace: true });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      toast.error('Please enter founder email and password');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await loginApi({
        email: email.trim(),
        password: password.trim(),
        portalMode: 'saas',
      } as any);
      const { accessToken, refreshToken, user: loggedUser } = response.data || response;
      login(accessToken, refreshToken, loggedUser, true);
      toast.success('Welcome to Rajesh SaaS Cloud');
      navigate('/saas-admin', { replace: true });
    } catch (err: any) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Sign in failed. Please check founder credentials.';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen lg:h-screen w-full grid grid-cols-1 lg:grid-cols-[minmax(0,65fr)_minmax(380px,35fr)] font-sans bg-slate-50 lg:overflow-hidden">
      {/* ══════════════════════════════════════════════════════
          LEFT PANEL (65%) — Navy & Gold SaaS Control Plane Brand
      ══════════════════════════════════════════════════════ */}
      <div
        className="flex flex-col justify-center relative overflow-hidden px-6 sm:px-8 xl:px-12 py-8 lg:py-6 pb-20 lg:pb-24 text-white order-2 lg:order-1 lg:h-full"
        style={{ background: `linear-gradient(135deg, #08193a 0%, ${NAVY} 45%, ${NAVY_LIGHT} 100%)` }}
      >
        {/* Gold & Blue Ribbon Accents */}
        <div
          className="absolute -top-20 -left-24 w-64 h-36 xl:w-80 xl:h-44 rotate-[-38deg] opacity-95 pointer-events-none"
          style={{ background: `linear-gradient(90deg, #fbe38a 0%, ${GOLD} 55%, #d99e12 100%)` }}
        />
        <div
          className="absolute -top-24 right-20 w-32 h-32 xl:w-40 xl:h-40 rotate-[-38deg] opacity-80 pointer-events-none"
          style={{ background: `linear-gradient(90deg, #cfe0ff 0%, #7aa8ff 100%)` }}
        />

        {/* Dotted Grid */}
        <div
          className="absolute top-6 right-10 w-24 h-20 xl:top-10 xl:right-14 xl:w-32 xl:h-24 opacity-50 pointer-events-none"
          style={{ backgroundImage: 'radial-gradient(#4f8bff 1.6px, transparent 1.6px)', backgroundSize: '13px 13px' }}
        />

        {/* Brand Header */}
        <div className="relative z-10 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-5">
            <div className="w-24 h-24 xl:w-28 xl:h-28 rounded-full overflow-hidden bg-white border-2 border-amber-300/80 ring-4 ring-white/15 shadow-2xl shrink-0">
              <img
                src="/saas-logo.jpg"
                alt="Rajesh SaaS Cloud"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="w-px h-20 xl:h-24 bg-white/35" />
            <div>
              <div className="text-xs xl:text-sm font-bold tracking-[0.22em] uppercase text-white/85">
                PLATFORM CONTROL PLANE
              </div>
              <div className="text-3xl sm:text-4xl xl:text-5xl font-black tracking-tight leading-tight" style={{ color: GOLD }}>
                RAJESH SAAS CLOUD
              </div>
              <div className="flex items-center gap-2 text-white/90 text-sm xl:text-base mt-1">
                <span className="w-6 h-px bg-white/60" />
                <span>Multi-Tenant School ERP Engine</span>
                <span className="w-6 h-px bg-white/60" />
              </div>
            </div>
          </div>
        </div>

        {/* Heading + Iconic Gold Swoosh */}
        <div className="relative z-10 mt-5 xl:mt-7">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold text-emerald-300 mb-2.5 backdrop-blur-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>SaaS Infrastructure Online</span>
          </div>
          <h1 className="text-2xl xl:text-3xl font-black leading-tight">Centralized Multi-School</h1>
          <h1 className="text-2xl sm:text-3xl xl:text-4xl font-black leading-tight" style={{ color: GOLD }}>
            SaaS Owner Command
          </h1>
          <svg width="210" height="14" viewBox="0 0 230 16" className="mt-1.5 xl:w-[240px]" fill="none">
            <path d="M3 9 Q 115 -8 227 7" stroke={GOLD} strokeWidth="6" strokeLinecap="round" />
          </svg>
        </div>

        {/* 5×2 SaaS Capability Cards (10 Cards — 5 per line) */}
        <div className="relative z-10 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5 xl:gap-3 mt-5 xl:mt-7">
          {SAAS_MODULES.map((item) => (
            <div
              key={item.label}
              className="bg-white/10 border border-white/15 rounded-2xl px-2.5 py-3.5 xl:py-5 flex flex-col items-center justify-center text-center gap-2 backdrop-blur-sm hover:bg-white/15 transition-colors"
            >
              <div className="w-9 h-9 xl:w-10 xl:h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center">
                <item.icon className="w-4 h-4 xl:w-5 xl:h-5" style={{ color: GOLD }} strokeWidth={1.8} />
              </div>
              <span className="text-[11px] xl:text-xs font-bold leading-snug whitespace-pre-line">{item.label}</span>
            </div>
          ))}
        </div>

        {/* Bottom Waves */}
        <svg
          className="absolute bottom-0 left-0 w-full h-16 xl:h-24 pointer-events-none"
          viewBox="0 0 600 120"
          preserveAspectRatio="none"
        >
          <path d="M0 92 C 150 42, 360 132, 600 62 L600 120 L0 120 Z" fill="#3b82f6" opacity="0.5" />
          <path d="M0 106 C 180 62, 380 140, 600 88 L600 120 L0 120 Z" fill={GOLD} />
        </svg>
      </div>

      {/* ══════════════════════════════════════════════════════
          RIGHT PANEL (35%) — Full-Height Founder Sign In Card
      ══════════════════════════════════════════════════════ */}
      <div className="bg-[#eef2fb] p-3 sm:p-4 order-1 lg:order-2 lg:h-full flex flex-col">
        <div className="w-full flex-1 bg-white rounded-3xl shadow-2xl ring-1 ring-slate-200/70 px-6 sm:px-8 py-5 xl:py-7 flex flex-col justify-between overflow-y-auto">
          {/* Top Brand Crest */}
          <div className="flex flex-col items-center text-center pt-1">
            <div className="w-24 h-24 xl:w-28 xl:h-28 rounded-full overflow-hidden bg-white border-2 border-indigo-200 ring-4 ring-indigo-50 shadow-lg">
              <img
                src="/saas-logo.jpg"
                alt="Rajesh SaaS Cloud"
                className="w-full h-full object-cover"
              />
            </div>
            <span className="mt-2.5 px-3 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200">
              SaaS Founder Access
            </span>
            <h2 className="text-xl xl:text-2xl font-black mt-2 leading-tight" style={{ color: NAVY }}>
              Platform Owner Sign In
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Manage onboarded schools, plans &amp; billing
            </p>
          </div>

          {/* Center Form Block */}
          <div className="my-auto py-4 w-full max-w-md mx-auto">
            {isEligibleOwner && (
              <div className="mb-4 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold uppercase text-emerald-700">Active Founder Session</div>
                  <div className="text-xs font-semibold text-slate-800 truncate">
                    {user?.name} ({user?.email})
                  </div>
                </div>
                <button
                  type="button"
                  onClick={enterDirectlyAsOwner}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0 cursor-pointer"
                >
                  <span>Open Hub</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                  Founder Email or Username
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <User className="h-4 w-4 xl:h-5 xl:w-5 text-slate-400" />
                  </div>
                  <input
                    type="text"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="founder@rajeshcloud.in"
                    className="w-full pl-10 xl:pl-12 pr-4 py-3 border-2 border-slate-200 rounded-xl text-sm font-medium text-slate-800 placeholder-slate-400 bg-white outline-none focus:border-[#0b2b5e] focus:ring-4 focus:ring-[#0b2b5e]/10 transition-all"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 uppercase tracking-wider mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                    <Lock className="h-4 w-4 xl:h-5 xl:w-5 text-slate-400" />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter founder password"
                    className="w-full pl-10 xl:pl-12 pr-11 py-3 border-2 border-slate-200 rounded-xl text-sm font-medium text-slate-800 placeholder-slate-400 bg-white outline-none focus:border-[#0b2b5e] focus:ring-4 focus:ring-[#0b2b5e]/10 transition-all"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-[#0b2b5e] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4 xl:h-5 xl:w-5" /> : <Eye className="h-4 w-4 xl:h-5 xl:w-5" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 px-6 rounded-xl text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 disabled:opacity-60 cursor-pointer"
                style={{ background: NAVY }}
              >
                <LogIn className="w-4 h-4 xl:w-5 xl:h-5" />
                <span>{isSubmitting ? 'Verifying Founder...' : 'Sign In to SaaS Command Center'}</span>
              </button>
            </form>
          </div>

          {/* Bottom Security & School Portal Footer */}
          <div className="w-full max-w-md mx-auto pt-2">
            <div className="flex items-center gap-3">
              <span className="flex-1 h-px bg-slate-200" />
              <span className="text-[10px] font-bold tracking-[0.22em] text-slate-400">SECURE SAAS ACCESS</span>
              <span className="flex-1 h-px bg-slate-200" />
            </div>
            <div className="grid grid-cols-3 mt-3 divide-x divide-slate-200">
              {SAAS_SECURITY_ITEMS.map((item) => (
                <div key={item.label} className="flex flex-col items-center gap-1 px-1.5">
                  <item.icon className="w-4 h-4 xl:w-5 xl:h-5" strokeWidth={1.7} style={{ color: NAVY }} />
                  <span className="text-[10px] xl:text-[11px] font-bold text-center leading-tight" style={{ color: NAVY }}>
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 text-center">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-slate-50 border border-slate-200 hover:border-indigo-300 text-xs font-bold text-slate-700 hover:text-indigo-700 transition"
              >
                <span>Looking for School / Student ERP Login?</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SaasLoginPage;
