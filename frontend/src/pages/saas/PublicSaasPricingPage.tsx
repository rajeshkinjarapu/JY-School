import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Crown,
  LogIn,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import api from '../../api/axios';

interface PublicSaasPlan {
  id: string;
  code: string;
  name: string;
  tagline: string;
  monthlyPrice: number;
  annualPrice: number;
  maxStudents: number;
  maxTeachers: number;
  features: string[];
}

export const PublicSaasPricingPage: React.FC = () => {
  const [plans, setPlans] = useState<PublicSaasPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [billingCycle, setBillingCycle] = useState<'MONTHLY' | 'ANNUAL'>('MONTHLY');

  useEffect(() => {
    let cancelled = false;
    const loadPlans = async () => {
      try {
        const res: any = await api.get('/api/saas/public-plans');
        const list = res?.data?.plans || res?.plans || [];
        if (!cancelled) setPlans(Array.isArray(list) ? list : []);
      } catch {
        if (!cancelled) setPlans([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    loadPlans();
    return () => {
      cancelled = true;
    };
  }, []);

  const formatINR = (val: number) => `₹${Number(val || 0).toLocaleString('en-IN')}`;

  return (
    <div className="min-h-screen bg-[#F4F7FC] text-slate-800 flex flex-col">
      {/* Top Brand Header */}
      <header className="sticky top-0 z-30 bg-gradient-to-r from-[#071B4B] via-[#0B2A6B] to-[#0E3380] text-white shadow-lg border-b border-white/10">
        <div className="w-full px-4 sm:px-6 lg:px-10 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-white p-0.5 shadow-md overflow-hidden shrink-0">
              <img src="/saas-logo.jpg" alt="Rajesh SaaS Cloud" className="w-full h-full object-cover rounded-full" />
            </div>
            <div>
              <div className="text-base sm:text-lg font-black tracking-tight text-white">
                RAJESH SAAS CLOUD
              </div>
              <div className="text-[11px] font-bold text-[#F5C542] uppercase tracking-wider">
                School ERP Plans &amp; Pricing
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/site/DEMO"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/15 transition"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Demo Website</span>
            </Link>
            <Link
              to="/s/DEMO"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#F5C542] hover:bg-amber-300 text-[#08193A] text-xs font-black shadow-md transition"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Try Live Demo</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
        {/* Hero Title & Billing Toggle */}
        <div className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-extrabold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            Transparent Institutional Licensing
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-[#0B1F54] tracking-tight">
            Choose the Right ERP Plan for Your School
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            All plans include isolated school database, role-based access, mobile apps, and branded login portal.
          </p>

          {/* Monthly / Annual Toggle */}
          <div className="inline-flex items-center p-1 rounded-2xl bg-white border border-slate-200 shadow-sm mt-2">
            <button
              type="button"
              onClick={() => setBillingCycle('MONTHLY')}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                billingCycle === 'MONTHLY'
                  ? 'bg-[#0E2666] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Monthly Billing
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('ANNUAL')}
              className={`px-4 py-2 rounded-xl text-xs font-extrabold transition cursor-pointer flex items-center gap-1.5 ${
                billingCycle === 'ANNUAL'
                  ? 'bg-[#0E2666] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>Annual Billing</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-black">
                2 Months Free
              </span>
            </button>
          </div>
        </div>

        {/* 3 Pricing Cards */}
        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="h-[520px] rounded-3xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {plans.map((plan) => {
              const code = String(plan.code || '').toUpperCase();
              const isPro = code === 'PRO';
              const isAi = code === 'AI';
              const displayPrice =
                billingCycle === 'ANNUAL' ? plan.annualPrice : plan.monthlyPrice;
              const priceSuffix = billingCycle === 'ANNUAL' ? '/ year' : '/ month';
              const waMessage = encodeURIComponent(
                `Hello! I am interested in the ${plan.name} (${formatINR(displayPrice)} ${priceSuffix}) for our school.`
              );

              return (
                <div
                  key={plan.id}
                  className={`rounded-3xl border shadow-lg flex flex-col overflow-hidden transition-transform hover:-translate-y-1 ${
                    isPro
                      ? 'bg-white border-[#0E2666] ring-2 ring-[#0E2666]/20 shadow-xl'
                      : 'bg-white border-slate-200'
                  }`}
                >
                  {/* Top Header */}
                  <div
                    className={`p-6 ${
                      isPro
                        ? 'bg-gradient-to-br from-[#071B4B] via-[#0B2A6B] to-[#0E3380] text-white'
                        : 'bg-white text-slate-900 border-b border-slate-100'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider ${
                          isPro
                            ? 'bg-[#F5C542] text-[#08193A]'
                            : isAi
                              ? 'bg-purple-100 text-purple-700'
                              : 'bg-sky-100 text-sky-700'
                        }`}
                      >
                        {isPro ? <Crown className="w-3.5 h-3.5" /> : isAi ? <Zap className="w-3.5 h-3.5" /> : <ShieldCheck className="w-3.5 h-3.5" />}
                        {isPro ? 'Most Popular • PRO' : isAi ? 'AI Suite' : code}
                      </span>
                    </div>

                    <h2 className={`text-xl font-black ${isPro ? 'text-white' : 'text-slate-900'}`}>
                      {plan.name}
                    </h2>
                    <p className={`text-xs mt-1 ${isPro ? 'text-blue-100' : 'text-slate-500'}`}>
                      {plan.tagline}
                    </p>

                    <div className="mt-5 flex items-baseline gap-1.5">
                      <span className={`text-4xl font-black tracking-tight ${isPro ? 'text-[#F5C542]' : 'text-slate-900'}`}>
                        {formatINR(displayPrice)}
                      </span>
                      <span className={`text-xs font-bold ${isPro ? 'text-blue-100' : 'text-slate-500'}`}>
                        {priceSuffix}
                      </span>
                    </div>
                    <div className={`text-xs font-bold mt-1.5 ${isPro ? 'text-emerald-300' : 'text-indigo-600'}`}>
                      {billingCycle === 'MONTHLY'
                        ? `Annual Plan: ${formatINR(plan.annualPrice)} / year (2 months free)`
                        : `Equivalent to ${formatINR(Math.round(plan.annualPrice / 12))} / month`}
                    </div>
                  </div>

                  {/* Seat Limits + Features */}
                  <div className="p-6 flex-1 flex flex-col justify-between space-y-5 bg-white">
                    <div className="space-y-4">
                      <div className="px-4 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs font-extrabold text-slate-700">
                        <span className="inline-flex items-center gap-1.5">
                          <Users className="w-3.5 h-3.5 text-indigo-600" />
                          Up to {plan.maxStudents.toLocaleString('en-IN')} Students
                        </span>
                        <span>Up to {plan.maxTeachers} Staff</span>
                      </div>

                      <ul className="space-y-2.5">
                        {plan.features.map((feat, idx) => (
                          <li key={idx} className="flex items-start gap-2.5 text-xs sm:text-[13px] text-slate-700 font-medium leading-snug">
                            <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <a
                      href={`https://wa.me/919502924437?text=${waMessage}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`w-full py-3 px-4 rounded-2xl text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 transition shadow-sm ${
                        isPro
                          ? 'bg-[#0E2666] hover:bg-[#081742] text-white'
                          : isAi
                            ? 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white'
                            : 'bg-slate-900 hover:bg-slate-800 text-white'
                      }`}
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Get {plan.name} on WhatsApp</span>
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};

export default PublicSaasPricingPage;
