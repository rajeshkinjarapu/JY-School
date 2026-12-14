import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Building2,
  CheckCircle2,
  Cloud,
  Crown,
  Database,
  Eye,
  EyeOff,
  IndianRupee,
  Layers,
  Lock,
  LogIn,
  ShieldCheck,
  Sparkles,
  User,
  Zap,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { login as loginApi } from '../../api/auth';
import { useAuth } from '../../hooks/useAuth';

const SAAS_PREVIEW_TIERS = [
  {
    code: 'STARTER',
    name: 'Starter School ERP',
    price: '₹1,999/mo',
    seats: '500 seats',
    badgeCls: 'bg-sky-50 text-sky-700 border-sky-200',
    dotCls: 'bg-sky-500',
  },
  {
    code: 'GROWTH PRO',
    name: 'Growth Pro Suite',
    price: '₹3,999/mo',
    seats: '1,500 seats',
    badgeCls: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    dotCls: 'bg-indigo-600',
  },
  {
    code: 'AI SUITE',
    name: 'Enterprise + AI Cloud',
    price: '₹6,999/mo',
    seats: '5,000 seats',
    badgeCls: 'bg-violet-50 text-violet-700 border-violet-200',
    dotCls: 'bg-violet-600',
  },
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
      toast.success('Welcome to JY SaaS Cloud');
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
    <div className="min-h-screen lg:h-screen w-full grid grid-cols-1 lg:grid-cols-12 font-sans bg-slate-50 lg:overflow-hidden">
      {/* LEFT PANEL — Bright Light-Theme Cloud SaaS Control Plane Showcase */}
      <div className="lg:col-span-7 flex flex-col justify-center relative overflow-hidden bg-gradient-to-br from-indigo-50 via-sky-50/80 to-white border-b lg:border-b-0 lg:border-r border-slate-200/80 px-6 sm:px-10 xl:px-14 py-8 lg:py-6 order-2 lg:order-1 lg:h-full">
        {/* Soft decorative ambient blobs */}
        <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-indigo-200/35 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 right-0 w-80 h-80 rounded-full bg-sky-200/40 blur-3xl pointer-events-none" />
        <div
          className="absolute inset-0 opacity-30 pointer-events-none"
          style={{
            backgroundImage: 'radial-gradient(#94a3b8 1px, transparent 1px)',
            backgroundSize: '22px 22px',
          }}
        />

        <div className="relative z-10 max-w-2xl mx-auto w-full space-y-5 xl:space-y-6">
          {/* SaaS Brand Header */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
                <Cloud className="w-6 h-6" />
              </div>
              <div>
                <div className="text-base font-black text-slate-900 tracking-tight flex items-center gap-2">
                  <span>JY SaaS Cloud</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-700 border border-indigo-200">
                    CONTROL PLANE
                  </span>
                </div>
                <div className="text-xs font-medium text-slate-500">Multi-Tenant School ERP Infrastructure</div>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border border-emerald-200 shadow-xs text-[11px] font-bold text-emerald-700">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span>Cloud Engine Online</span>
            </div>
          </div>

          {/* Hero Headline */}
          <div>
            <h1 className="text-2xl sm:text-3xl xl:text-4xl font-black text-slate-900 tracking-tight leading-[1.15]">
              Scale &amp; Govern Every School{' '}
              <span className="bg-gradient-to-r from-indigo-600 via-blue-600 to-sky-600 bg-clip-text text-transparent">
                From One Command Center
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-2 max-w-xl leading-relaxed">
              Dedicated vendor console built for onboarding institutions, managing 14-day trials, automating subscription billing, and monitoring tenant health.
            </p>
          </div>

          {/* Interactive SaaS Telemetry Mockup Card */}
          <div className="bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200/90 shadow-xl shadow-slate-200/60 overflow-hidden">
            <div className="px-4 py-2.5 bg-slate-50/90 border-b border-slate-200/80 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                <span className="ml-2 text-[11px] font-mono font-semibold text-slate-500">
                  saas.jyschool.cloud / control-plane
                </span>
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-bold">
                <Sparkles className="w-3 h-3" />
                Live Telemetry
              </span>
            </div>

            <div className="p-4 space-y-3.5">
              {/* 3 Compact Feature Highlights */}
              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-xl bg-sky-50/80 border border-sky-200/80 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase text-sky-700">Onboarding</span>
                    <Zap className="w-3.5 h-3.5 text-sky-600" />
                  </div>
                  <div className="text-sm font-black text-slate-900 mt-1">1-Click Setup</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Auto login &amp; code</div>
                </div>

                <div className="rounded-xl bg-amber-50/80 border border-amber-200/80 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase text-amber-700">Trial Guard</span>
                    <Activity className="w-3.5 h-3.5 text-amber-600" />
                  </div>
                  <div className="text-sm font-black text-slate-900 mt-1">14-Day Engine</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Auto expiry lock</div>
                </div>

                <div className="rounded-xl bg-emerald-50/80 border border-emerald-200/80 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase text-emerald-700">Billing</span>
                    <IndianRupee className="w-3.5 h-3.5 text-emerald-600" />
                  </div>
                  <div className="text-sm font-black text-slate-900 mt-1">MRR &amp; Receipts</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Instant tax PDF</div>
                </div>
              </div>

              {/* Stylized SaaS Tier Stack */}
              <div className="rounded-xl border border-slate-200/90 bg-slate-50/60 divide-y divide-slate-200/70">
                {SAAS_PREVIEW_TIERS.map((tier) => (
                  <div key={tier.code} className="px-3.5 py-2 flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className={`w-2 h-2 rounded-full shrink-0 ${tier.dotCls}`} />
                      <span className="font-bold text-slate-800 truncate">{tier.name}</span>
                      <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${tier.badgeCls}`}>
                        {tier.code}
                      </span>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-[11px] text-slate-500 hidden sm:inline">{tier.seats}</span>
                      <span className="font-extrabold text-slate-900">{tier.price}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Bottom Trust Indicators */}
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-semibold text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Isolated from School ERP Sidebar
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-indigo-600" />
              Role-Gated Owner Authentication
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-sky-600" />
              Branded School URL Generator
            </span>
          </div>
        </div>
      </div>

      {/* RIGHT PANEL — Crisp SaaS Founder Sign-In Card */}
      <div className="lg:col-span-5 flex items-center justify-center bg-slate-50 px-4 sm:px-8 py-6 order-1 lg:order-2 lg:h-full lg:overflow-y-auto">
        <div className="w-full max-w-md my-auto">
          <div className="bg-white rounded-3xl shadow-xl shadow-slate-200/80 border border-slate-200/90 overflow-hidden">
            {/* Top Vibrant SaaS Accent Strip */}
            <div className="h-1.5 bg-gradient-to-r from-indigo-600 via-blue-500 to-sky-500" />

            <div className="px-6 sm:px-8 py-6 xl:py-7">
              <div className="flex flex-col items-center text-center">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-50 to-sky-50 border border-indigo-200 flex items-center justify-center shadow-xs">
                  <Crown className="w-7 h-7 text-indigo-600" />
                </div>
                <span className="mt-3 px-3 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-indigo-50 text-indigo-700 border border-indigo-200">
                  SaaS Founder Portal
                </span>
                <h2 className="text-2xl font-black text-slate-900 mt-2">Welcome Back, Owner</h2>
                <p className="text-xs sm:text-sm text-slate-500 mt-1">
                  Sign in to access your Multi-School Command Center
                </p>
              </div>

              {isEligibleOwner && (
                <div className="mt-5 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold uppercase text-emerald-700">Active Founder Session</div>
                    <div className="text-xs font-semibold text-slate-800 truncate">
                      {user?.name} ({user?.email})
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={enterDirectlyAsOwner}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0 shadow-xs cursor-pointer"
                  >
                    <span>Open Hub</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">
                    Founder Email or Username
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <User className="h-4 w-4 text-slate-400" />
                    </div>
                    <input
                      type="text"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="founder@jyschool.com"
                      className="w-full pl-10 pr-4 py-3 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 placeholder-slate-400 bg-slate-50/40 focus:bg-white outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Password</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
                      <Lock className="h-4 w-4 text-slate-400" />
                    </div>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter founder password"
                      className="w-full pl-10 pr-11 py-3 border border-slate-200 rounded-xl text-sm font-medium text-slate-800 placeholder-slate-400 bg-slate-50/40 focus:bg-white outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-indigo-700 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full py-3.5 px-6 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/25 transition-all hover:-translate-y-0.5 disabled:opacity-60 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{isSubmitting ? 'Authenticating...' : 'Access SaaS Command Center'}</span>
                </button>
              </form>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-center gap-5 text-xs font-semibold text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Owner-Only Access
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Database className="w-4 h-4 text-indigo-600" />
                  Encrypted Session
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 text-center">
            <Link
              to="/login"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-slate-200 hover:border-indigo-300 text-xs font-bold text-slate-700 hover:text-indigo-700 shadow-xs transition"
            >
              <span>Looking for School / Student ERP Login?</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SaasLoginPage;
