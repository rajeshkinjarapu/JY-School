import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Banknote,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  CreditCard,
  Crown,
  IndianRupee,
  Landmark,
  Layers,
  Plus,
  Printer,
  Receipt,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import type {
  SaasInvoice,
  SaasOverviewResponse,
  SaasPlan,
  SaasSchool,
} from './saasTypes';
import {
  formatDate,
  formatINR,
  getPlanBadge,
  getStatusPill,
  printSaasInvoiceReceipt,
} from './saasTypes';

const PAYMENT_METHODS = [
  { id: 'UPI', label: 'UPI / QR Code', icon: Smartphone, activeCls: 'bg-gradient-to-r from-violet-600 to-purple-600 text-white border-violet-600 shadow-sm' },
  { id: 'BANK_TRANSFER', label: 'NEFT / IMPS', icon: Landmark, activeCls: 'bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-blue-600 shadow-sm' },
  { id: 'RAZORPAY', label: 'Razorpay', icon: CreditCard, activeCls: 'bg-gradient-to-r from-sky-600 to-cyan-600 text-white border-sky-600 shadow-sm' },
  { id: 'CASH', label: 'Cash', icon: Banknote, activeCls: 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white border-emerald-600 shadow-sm' },
];

export const SaasRecordPaymentPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedSchoolId = searchParams.get('schoolId') || '';

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [schools, setSchools] = useState<SaasSchool[]>([]);
  const [plans, setPlans] = useState<SaasPlan[]>([]);
  const [recordedInvoice, setRecordedInvoice] = useState<SaasInvoice | null>(null);

  const [form, setForm] = useState({
    schoolId: '',
    planCode: 'PRO',
    billingCycle: 'MONTHLY' as 'MONTHLY' | 'ANNUAL',
    amount: 3999,
    paymentMethod: 'UPI',
    transactionRef: '',
    status: 'PAID' as 'PAID' | 'PENDING',
    extendDays: 30,
    notes: '',
  });

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const res = await api.get<SaasOverviewResponse>('/api/saas/overview');
        const loadedSchools = res.data?.schools || [];
        const loadedPlans = res.data?.plans || [];
        setSchools(loadedSchools);
        setPlans(loadedPlans);

        const targetSchool =
          (preselectedSchoolId ? loadedSchools.find((s) => s.id === preselectedSchoolId) : undefined) ||
          loadedSchools.find((s) => !s.isPrimary) ||
          loadedSchools[0];

        if (targetSchool) {
          const matchedPlan = loadedPlans.find((p) => p.code === (targetSchool.planCode || 'PRO')) || loadedPlans[0];
          const isAnnual = targetSchool.billingCycle === 'ANNUAL';
          const defaultAmt = isAnnual
            ? matchedPlan?.annualPrice || targetSchool.monthlyFee || 3999
            : targetSchool.monthlyFee || matchedPlan?.monthlyPrice || 3999;

          setForm((prev) => ({
            ...prev,
            schoolId: targetSchool.id,
            planCode: targetSchool.planCode || matchedPlan?.code || 'PRO',
            billingCycle: targetSchool.billingCycle || 'MONTHLY',
            amount: defaultAmt,
            extendDays: isAnnual ? 365 : 30,
          }));
        }
      } catch (err: any) {
        toast.error(err?.response?.data?.message || 'Failed to load schools & plans');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [preselectedSchoolId]);

  const selectedSchool = useMemo(
    () => schools.find((s) => s.id === form.schoolId) || null,
    [schools, form.schoolId]
  );

  const previewPeriod = useMemo(() => {
    const start = new Date();
    const existingEnd = selectedSchool?.subscriptionEndsAt ? new Date(selectedSchool.subscriptionEndsAt) : null;
    const base = existingEnd && existingEnd > start ? existingEnd : start;
    const end = new Date(base.getTime() + Math.max(1, Number(form.extendDays || 30)) * 86400000);
    return {
      startIso: start.toISOString(),
      endIso: end.toISOString(),
    };
  }, [form.extendDays, selectedSchool?.subscriptionEndsAt]);

  const handleSchoolChange = (schoolId: string) => {
    const sch = schools.find((s) => s.id === schoolId);
    const pl = plans.find((p) => p.code === (sch?.planCode || form.planCode));
    const cyc = sch?.billingCycle || form.billingCycle;
    const amt =
      cyc === 'ANNUAL'
        ? pl?.annualPrice || sch?.monthlyFee || form.amount
        : sch?.monthlyFee || pl?.monthlyPrice || form.amount;

    setForm((prev) => ({
      ...prev,
      schoolId,
      planCode: sch?.planCode || prev.planCode,
      billingCycle: cyc,
      extendDays: cyc === 'ANNUAL' ? 365 : 30,
      amount: amt,
    }));
  };

  const handlePlanChange = (planCode: string) => {
    const pl = plans.find((p) => p.code === planCode);
    const amt =
      form.billingCycle === 'ANNUAL'
        ? pl?.annualPrice || form.amount
        : pl?.monthlyPrice || form.amount;
    setForm((prev) => ({ ...prev, planCode, amount: amt }));
  };

  const handleCycleChange = (cyc: 'MONTHLY' | 'ANNUAL') => {
    const pl = plans.find((p) => p.code === form.planCode);
    const amt =
      cyc === 'ANNUAL'
        ? pl?.annualPrice || form.amount
        : pl?.monthlyPrice || form.amount;
    setForm((prev) => ({
      ...prev,
      billingCycle: cyc,
      extendDays: cyc === 'ANNUAL' ? 365 : 30,
      amount: amt,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.schoolId) {
      toast.error('Please select a client school');
      return;
    }
    try {
      setSubmitting(true);
      const res = await api.post('/api/saas/invoices', form);
      toast.success('Subscription payment recorded & school activated');
      window.dispatchEvent(new Event('saasOverviewUpdated'));
      const serverInv: SaasInvoice | undefined = res.data?.invoice;
      setRecordedInvoice(
        serverInv || {
          id: 'new',
          invoiceNo: `INV-${new Date().getFullYear()}-NEW`,
          schoolId: form.schoolId,
          schoolName: selectedSchool?.schoolName || 'Client School',
          planCode: form.planCode,
          amount: Number(form.amount),
          billingCycle: form.billingCycle,
          paymentMethod: form.paymentMethod,
          transactionRef: form.transactionRef,
          status: form.status,
          periodStart: previewPeriod.startIso,
          periodEnd: previewPeriod.endIso,
          notes: form.notes || 'Cloud ERP License & Support',
          createdAt: new Date().toISOString(),
        }
      );
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to record subscription payment');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-full flex-1 bg-[#F4F7FC] flex flex-col">
        <div className="bg-white border-b border-slate-200 px-4 sm:px-8 py-3.5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0E2666] to-[#143A8C] text-[#F5C542] flex items-center justify-center shadow-sm">
            <Receipt className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-black text-[#0B1F54]">Record SaaS Subscription Payment</h1>
            <p className="text-xs text-slate-500 mt-0.5">Select tenant school, plan tier &amp; generate receipt</p>
          </div>
        </div>
        <div className="flex-1 flex items-center justify-center">
          <LoadingSpinner />
        </div>
      </div>
    );
  }

  if (recordedInvoice) {
    return (
      <div className="min-h-full flex-1 bg-[#F4F7FC] flex flex-col">
        <div className="bg-white border-b border-slate-200 px-4 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0E2666] to-[#143A8C] text-[#F5C542] flex items-center justify-center shadow-sm">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-black text-[#0B1F54]">Payment Recorded &amp; Verified</h1>
              <p className="text-xs text-slate-500 mt-0.5">Official subscription invoice generated</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/saas-admin?section=invoices')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-[#0B1F54] text-xs sm:text-sm font-bold border border-slate-200 transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Billing</span>
          </button>
        </div>

        <div className="flex-1 w-full px-4 sm:px-8 py-8 flex items-center justify-center">
          <div className="w-full max-w-xl bg-white rounded-3xl border border-emerald-200 shadow-lg overflow-hidden">
            <div className="px-6 py-6 bg-gradient-to-r from-emerald-50 via-teal-50 to-sky-50 border-b border-emerald-100 flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-white border border-emerald-200 shadow-sm flex items-center justify-center text-emerald-600 shrink-0">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <div>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                  {recordedInvoice.invoiceNo}
                </span>
                <h2 className="text-xl font-black text-slate-900 mt-1">{recordedInvoice.schoolName}</h2>
                <p className="text-xs text-slate-600">Subscription activated &amp; official receipt generated.</p>
              </div>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-2 gap-3 text-xs">
                <div>
                  <span className="text-slate-500 block">Plan &amp; Cycle</span>
                  <span className="font-bold text-slate-900 mt-0.5 inline-block">
                    {recordedInvoice.planCode} ({recordedInvoice.billingCycle})
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Amount Received</span>
                  <span className="text-base font-black text-emerald-700 mt-0.5 inline-block">
                    {formatINR(recordedInvoice.amount)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">Method &amp; Reference</span>
                  <span className="font-bold text-slate-800 mt-0.5 inline-block">
                    {recordedInvoice.paymentMethod}{' '}
                    {recordedInvoice.transactionRef ? `• ${recordedInvoice.transactionRef}` : ''}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">New Validity Period</span>
                  <span className="font-bold text-slate-800 mt-0.5 inline-block">
                    {formatDate(recordedInvoice.periodStart)} — {formatDate(recordedInvoice.periodEnd)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => printSaasInvoiceReceipt(recordedInvoice)}
                  className="flex-1 min-w-[180px] py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Print Official Receipt
                </button>
                <button
                  type="button"
                  onClick={() => setRecordedInvoice(null)}
                  className="py-3 px-4 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-bold flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Record Another
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/saas-admin')}
                  className="py-3 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold transition cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-full flex-1 bg-[#F4F7FC] flex flex-col">
      <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-4 sm:px-8 py-3 flex flex-wrap items-center justify-between gap-3 shadow-[0_1px_3px_rgba(11,31,84,0.04)]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0E2666] to-[#143A8C] text-[#F5C542] flex items-center justify-center shadow-sm shrink-0">
            <Receipt className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-black text-[#0B1F54]">Record SaaS Subscription Payment</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Record renewal/onboarding payment &amp; activate tenant validity immediately
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/saas-admin?section=invoices')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-[#0B1F54] text-xs sm:text-sm font-bold border border-slate-200 transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <button
            type="submit"
            form="saas-payment-form"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#0E2666] to-[#153C92] hover:from-[#0B1F54] hover:to-[#0E2666] text-white text-xs sm:text-sm font-bold shadow-sm disabled:opacity-60 transition cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4 text-[#F5C542]" />
            <span>{submitting ? 'Recording...' : 'Save & Activate School'}</span>
          </button>
        </div>
      </div>

      <div className="flex-1 w-full px-3 sm:px-8 py-5">
        <form id="saas-payment-form" onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* LEFT COLUMN — PAYMENT CONFIGURATION */}
          <div className="xl:col-span-7 space-y-5">
            {/* Step 1: Select Tenant & Plan */}
            <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 bg-[#0B2B5E] text-white flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-[#F5C542]">
                  <Building2 className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold">1. Client School &amp; Subscription Plan</h2>
                  <p className="text-[11px] text-blue-200">Choose institution, tier, and billing cycle</p>
                </div>
              </div>

              <div className="p-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Client School *</label>
                  <select
                    value={form.schoolId}
                    onChange={(e) => handleSchoolChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    required
                  >
                    {schools.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.schoolName} [{s.schoolCode}] — {s.status}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedSchool && (
                  <div className="p-3.5 rounded-2xl bg-gradient-to-r from-[#EEF3FF] via-white to-amber-50/60 border border-blue-200/80 flex flex-wrap items-center justify-between gap-2.5 text-xs">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#0E2666] to-[#1D4ED8] text-[#F5C542] flex items-center justify-center font-black text-[11px] shrink-0">
                        {selectedSchool.schoolCode.slice(0, 3)}
                      </span>
                      {getStatusPill(selectedSchool.status)}
                      {getPlanBadge(selectedSchool.planCode)}
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 font-bold flex items-center gap-1.5 shadow-2xs">
                      <Calendar className="w-3.5 h-3.5 text-amber-600" />
                      {selectedSchool.isPrimary
                        ? 'Lifetime Flagship'
                        : selectedSchool.expiryDate
                        ? `Current Expiry: ${formatDate(selectedSchool.expiryDate)}`
                        : 'No active expiry'}
                    </span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-2">Subscription Plan</label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {plans.map((p) => {
                      const active = form.planCode === p.code;
                      const codeUpper = (p.code || '').toUpperCase();
                      const tierStyle =
                        codeUpper === 'AI'
                          ? {
                              activeBg: 'bg-gradient-to-br from-violet-700 via-purple-700 to-indigo-800 text-white border-violet-700 shadow-md shadow-violet-500/20',
                              idleBg: 'bg-gradient-to-br from-violet-50/70 via-white to-white border-violet-200 hover:border-violet-400 text-slate-900',
                              codeTxt: active ? 'text-[#F5C542]' : 'text-violet-700',
                              checkBg: 'bg-[#F5C542] text-[#08193A]',
                            }
                          : codeUpper === 'PRO'
                          ? {
                              activeBg: 'bg-gradient-to-br from-[#0B2B5E] via-indigo-700 to-blue-700 text-white border-[#0B2B5E] shadow-md shadow-indigo-500/20',
                              idleBg: 'bg-gradient-to-br from-indigo-50/70 via-white to-white border-indigo-200 hover:border-indigo-400 text-slate-900',
                              codeTxt: active ? 'text-[#F5C542]' : 'text-indigo-700',
                              checkBg: 'bg-[#F5C542] text-[#08193A]',
                            }
                          : {
                              activeBg: 'bg-gradient-to-br from-sky-600 to-cyan-700 text-white border-sky-600 shadow-md shadow-sky-500/20',
                              idleBg: 'bg-gradient-to-br from-sky-50/70 via-white to-white border-sky-200 hover:border-sky-400 text-slate-900',
                              codeTxt: active ? 'text-amber-200' : 'text-sky-700',
                              checkBg: 'bg-white text-sky-700',
                            };

                      return (
                        <button
                          type="button"
                          key={p.code}
                          onClick={() => handlePlanChange(p.code)}
                          className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                            active ? tierStyle.activeBg : tierStyle.idleBg
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className={`text-[11px] font-black tracking-wide ${tierStyle.codeTxt}`}>
                              {p.code}
                            </span>
                            {active && (
                              <span className={`w-5 h-5 rounded-full flex items-center justify-center ${tierStyle.checkBg}`}>
                                <Check className="w-3 h-3" />
                              </span>
                            )}
                          </div>
                          <div className={`text-sm font-extrabold mt-1 ${active ? 'text-white' : 'text-slate-900'}`}>
                            {p.name}
                          </div>
                          <div className={`text-xs font-bold mt-1 ${active ? 'text-white/85' : 'text-slate-600'}`}>
                            {formatINR(form.billingCycle === 'ANNUAL' ? p.annualPrice : p.monthlyPrice)}
                            {form.billingCycle === 'ANNUAL' ? '/yr' : '/mo'}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-2">Billing Cycle</label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => handleCycleChange('MONTHLY')}
                      className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                        form.billingCycle === 'MONTHLY'
                          ? 'bg-gradient-to-r from-[#0E2666] to-indigo-700 text-white border-[#0E2666] shadow-md'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-extrabold">Monthly Plan</span>
                        {form.billingCycle === 'MONTHLY' && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-[#F5C542] text-[#08193A]">
                            SELECTED
                          </span>
                        )}
                      </div>
                      <div className={`text-xs mt-0.5 ${form.billingCycle === 'MONTHLY' ? 'text-blue-100' : 'text-slate-500'}`}>
                        Extends access by +30 Days
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCycleChange('ANNUAL')}
                      className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                        form.billingCycle === 'ANNUAL'
                          ? 'bg-gradient-to-r from-emerald-600 to-teal-700 text-white border-emerald-600 shadow-md'
                          : 'bg-emerald-50/40 text-slate-700 border-emerald-200 hover:bg-emerald-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-extrabold">Annual Plan</span>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                            form.billingCycle === 'ANNUAL'
                              ? 'bg-[#F5C542] text-[#08193A]'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          2 MONTHS FREE
                        </span>
                      </div>
                      <div className={`text-xs mt-0.5 ${form.billingCycle === 'ANNUAL' ? 'text-emerald-100' : 'text-slate-500'}`}>
                        Extends access by +365 Days
                      </div>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Step 2: Payment & Validity Details */}
            <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 bg-gradient-to-r from-emerald-700 via-teal-700 to-cyan-700 text-white flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-white/15 border border-white/20 flex items-center justify-center text-[#F5C542]">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-extrabold">2. Payment Settlement &amp; Reference</h2>
                  <p className="text-[11px] text-emerald-100">Enter received amount, mode, and optional UTR number</p>
                </div>
              </div>

              <div className="p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Amount Received (₹) *</label>
                    <div className="relative">
                      <IndianRupee className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="number"
                        value={form.amount}
                        onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })}
                        className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 text-base font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Extend Validity (Days)</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        value={form.extendDays}
                        onChange={(e) => setForm({ ...form, extendDays: Number(e.target.value) })}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                      />
                      {[30, 90, 365].map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setForm({ ...form, extendDays: d })}
                          className={`px-2.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer shrink-0 ${
                            form.extendDays === d
                              ? 'bg-indigo-50 border-indigo-400 text-indigo-700'
                              : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          +{d}d
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-2">Payment Method</label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {PAYMENT_METHODS.map((m) => {
                      const MethodIcon = m.icon;
                      const active = form.paymentMethod === m.id;
                      return (
                        <button
                          type="button"
                          key={m.id}
                          onClick={() => setForm({ ...form, paymentMethod: m.id })}
                          className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center justify-center gap-1.5 ${
                            active
                              ? m.activeCls
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          <MethodIcon className="w-3.5 h-3.5 shrink-0" />
                          <span>{m.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Transaction / UTR Reference</label>
                    <input
                      type="text"
                      value={form.transactionRef}
                      onChange={(e) => setForm({ ...form, transactionRef: e.target.value })}
                      placeholder="UTR / Payment ID (optional)"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1.5">Notes</label>
                    <input
                      type="text"
                      value={form.notes}
                      onChange={(e) => setForm({ ...form, notes: e.target.value })}
                      placeholder="e.g. Onboarding + 1st Month Subscription"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Action Bar */}
            <div className="bg-white border border-slate-200 rounded-2xl px-5 py-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-500 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Recording a PAID invoice immediately unlocks &amp; activates the client tenant.
              </p>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => navigate('/saas-admin')}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-bold hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#0E2666] to-[#153C92] hover:from-[#0B1F54] hover:to-[#0E2666] text-white text-sm font-bold shadow-sm disabled:opacity-60 flex items-center gap-2 transition cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4 text-[#F5C542]" />
                  <span>{submitting ? 'Recording...' : 'Save & Activate School'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN — LIVE SUBSCRIPTION RECEIPT PREVIEW & ACTIVATION IMPACT */}
          <div className="xl:col-span-5 xl:sticky xl:top-5 space-y-4">
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 bg-gradient-to-r from-[#08193A] via-[#0B2B5E] to-[#17469C] text-white flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#F5C542]" />
                  Live Subscription Receipt Preview
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-[#F5C542] text-[#08193A]">
                  {form.status}
                </span>
              </div>

              <div className="p-5 space-y-5">
                <div className="flex items-start justify-between pb-4 border-b border-slate-100">
                  <div className="flex items-center gap-2.5">
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#F5C542] to-[#D99E12] text-[#08193A] flex items-center justify-center shadow-xs shrink-0">
                      <Crown className="w-5 h-5" strokeWidth={2.3} />
                    </div>
                    <div>
                      <div className="text-base font-black text-[#0B1F54]">Rajesh SaaS Cloud</div>
                      <div className="text-xs text-slate-500">Official Subscription &amp; License Receipt</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Issued Date</div>
                    <div className="text-xs font-extrabold text-slate-800">{formatDate(previewPeriod.startIso)}</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Billed To</div>
                    <div className="text-sm font-extrabold text-slate-900 mt-0.5 truncate">
                      {selectedSchool?.schoolName || 'Select a School'}
                    </div>
                    {selectedSchool && (
                      <span className="inline-block mt-1 px-2 py-0.5 rounded bg-[#EEF3FF] border border-blue-200 text-[11px] font-mono font-bold text-[#0E2666]">
                        {selectedSchool.schoolCode}
                      </span>
                    )}
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Subscription Tier</div>
                    <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                      {getPlanBadge(form.planCode)}
                      <span className="text-slate-700 font-bold">{form.billingCycle}</span>
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Payment Mode</div>
                    <div className="font-extrabold text-slate-800 mt-1">
                      {form.paymentMethod}
                      {form.transactionRef ? ` • ${form.transactionRef}` : ''}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-700">New Validity Period</div>
                    <div className="font-extrabold text-emerald-900 mt-1">
                      {formatDate(previewPeriod.startIso)} — {formatDate(previewPeriod.endIso)}
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 text-white flex items-center justify-between gap-3 shadow-md">
                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-100 flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5 text-[#F5C542]" />
                      Total Subscription Amount
                    </div>
                    <div className="text-xs text-white/90 mt-0.5">
                      {form.notes || 'Cloud ERP License & Priority Support'}
                    </div>
                  </div>
                  <div className="text-2xl sm:text-3xl font-black text-[#F5C542] shrink-0 tabular-nums">
                    {formatINR(form.amount)}
                  </div>
                </div>

                <div className="pt-2 border-t border-dashed border-slate-200 text-center text-[11px] text-slate-500">
                  Printable tax receipt &amp; invoice number will be generated automatically upon saving.
                </div>
              </div>
            </div>

            {/* Instant Activation Impact Card */}
            <div className="bg-gradient-to-br from-indigo-50 via-white to-violet-50/60 border border-indigo-200 rounded-2xl p-4 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-800 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Instant Activation Checklist
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800">
                  +{form.extendDays} Days
                </span>
              </div>
              <div className="space-y-2 text-xs text-slate-700">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    School status switches immediately to <strong className="text-emerald-700">ACTIVE PAID</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>
                    Campus portal unlocked until <strong>{formatDate(previewPeriod.endIso)}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-violet-600 shrink-0" />
                  <span>Official tax receipt ready for 1-click PDF print &amp; download</span>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SaasRecordPaymentPage;
