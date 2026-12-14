import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Building2,
  Clock,
  Crown,
  Database,
  Eye,
  EyeOff,
  IndianRupee,
  Lock,
  LogIn,
  ShieldCheck,
  User,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { login as loginApi } from '../../api/auth';
import { useAuth } from '../../hooks/useAuth';

const NAVY = '#0b2b5e';
const NAVY_LIGHT = '#123a80';
const GOLD = '#f5c542';

const SAAS_CAPABILITIES = [
  {
    icon: Building2,
    title: 'Multi-School Onboarding',
    desc: 'Provision client tenants, custom codes & admin logins in seconds',
  },
  {
    icon: Clock,
    title: '14-Day Trial Engine',
    desc: 'Automated expiry tracking, extensions & lock protection',
  },
  {
    icon: IndianRupee,
    title: 'Billing, Invoices & MRR',
    desc: 'Track monthly/annual revenue and generate tax receipts',
  },
  {
    icon: Activity,
    title: 'Control Plane Audit',
    desc: 'Real-time visibility across every tenant lifecycle event',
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
      toast.success('Welcome to SaaS Command Center');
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
    <div className="min-h-screen lg:h-screen w-full grid grid-cols-1 lg:grid-cols-2 font-sans bg-slate-50 lg:overflow-hidden">
      {/* LEFT PANEL — SaaS Cloud Brand Identity */}
      <div
        className="flex flex-col justify-center relative overflow-hidden px-6 sm:px-10 xl:px-14 py-8 lg:py-6 pb-20 lg:pb-24 text-white order-2 lg:order-1 lg:h-full"
        style={{ background: `linear-gradient(135deg, #08193a 0%, ${NAVY} 45%, ${NAVY_LIGHT} 100%)` }}
      >
        <div
          className="absolute -top-20 -left-24 w-64 h-36 xl:w-80 xl:h-44 rotate-[-38deg] opacity-95 pointer-events-none"
          style={{ background: `linear-gradient(90deg, #fbe38a 0%, ${GOLD} 55%, #d99e12 100%)` }}
        />
        <div
          className="absolute -top-24 right-20 w-32 h-32 xl:w-40 xl:h-40 rotate-[-38deg] opacity-80 pointer-events-none"
          style={{ background: `linear-gradient(90deg, #cfe0ff 0%, #7aa8ff 100%)` }}
        />

        <div className="relative z-10 flex items-center gap-4">
          <div className="w-14 h-14 xl:w-16 xl:h-16 rounded-2xl bg-white/10 border border-white/25 backdrop-blur-md flex items-center justify-center shadow-lg">
            <Crown className="w-8 h-8" style={{ color: GOLD }} />
          </div>
          <div>
            <div className="text-[11px] font-bold tracking-[0.22em] uppercase text-white/75">
              PLATFORM CONTROL PLANE
            </div>
            <div className="text-2xl xl:text-3xl font-black tracking-tight" style={{ color: GOLD }}>
              JY SAAS CLOUD
            </div>
          </div>
        </div>

        <div className="relative z-10 mt-6">
          <h1 className="text-2xl xl:text-3xl font-black leading-tight">Centralized Multi-School</h1>
          <h1 className="text-2xl sm:text-3xl xl:text-4xl font-black leading-tight" style={{ color: GOLD }}>
            SaaS Owner Command
          </h1>
          <p className="text-xs xl:text-sm text-white/80 mt-2 max-w-md">
            Separate vendor administration portal isolated from individual school ERP dashboards.
          </p>
        </div>

        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6">
          {SAAS_CAPABILITIES.map((item) => (
            <div
              key={item.title}
              className="bg-white/10 border border-white/15 rounded-2xl p-4 backdrop-blur-sm hover:bg-white/15 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                  <item.icon className="w-4 h-4" style={{ color: GOLD }} />
                </div>
                <span className="text-sm font-bold">{item.title}</span>
              </div>
              <p className="text-xs text-white/75 mt-2 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>

        <svg
          className="absolute bottom-0 left-0 w-full h-16 xl:h-24 pointer-events-none"
          viewBox="0 0 600 120"
          preserveAspectRatio="none"
        >
          <path d="M0 92 C 150 42, 360 132, 600 62 L600 120 L0 120 Z" fill="#3b82f6" opacity="0.5" />
          <path d="M0 106 C 180 62, 380 140, 600 88 L600 120 L0 120 Z" fill={GOLD} />
        </svg>
      </div>

      {/* RIGHT PANEL — Founder Sign In Form */}
      <div className="flex items-center justify-center bg-[#eef2fb] px-4 py-6 order-1 lg:order-2 lg:h-full lg:overflow-y-auto">
        <div className="w-full max-w-md xl:max-w-lg my-auto">
          <div className="bg-white rounded-3xl shadow-2xl ring-1 ring-slate-200/70 px-6 sm:px-9 py-6 xl:py-8">
            <div className="flex flex-col items-center text-center">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 border border-indigo-200 flex items-center justify-center shadow-xs">
                <Crown className="w-7 h-7 text-indigo-700" />
              </div>
              <span className="mt-3 px-3 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200">
                SaaS Founder Access
              </span>
              <h2 className="text-2xl font-black mt-2" style={{ color: NAVY }}>
                Platform Owner Sign In
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Sign in to manage onboarded schools, subscriptions &amp; billing
              </p>
            </div>

            {isEligibleOwner && (
              <div className="mt-5 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold uppercase text-emerald-700">Active Founder Session</div>
                  <div className="text-xs font-semibold text-slate-800 truncate">{user?.name} ({user?.email})</div>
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

            <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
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
                    className="w-full pl-10 pr-4 py-3 border-2 border-slate-200 rounded-xl text-sm font-medium text-slate-800 placeholder-slate-400 outline-none focus:border-[#0b2b5e] focus:ring-4 focus:ring-[#0b2b5e]/10 transition-all"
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
                    className="w-full pl-10 pr-11 py-3 border-2 border-slate-200 rounded-xl text-sm font-medium text-slate-800 placeholder-slate-400 outline-none focus:border-[#0b2b5e] focus:ring-4 focus:ring-[#0b2b5e]/10 transition-all"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-[#0b2b5e] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 px-6 rounded-xl text-white font-bold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg transition-all hover:-translate-y-0.5 disabled:opacity-60 cursor-pointer"
                style={{ background: NAVY }}
              >
                <LogIn className="w-4 h-4" />
                <span>{isSubmitting ? 'Verifying Founder...' : 'Sign In to SaaS Command Center'}</span>
              </button>
            </form>

            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-center gap-5 text-xs font-semibold text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Authorized Owners Only
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Database className="w-4 h-4 text-indigo-600" />
                Isolated Control Plane
              </span>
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
