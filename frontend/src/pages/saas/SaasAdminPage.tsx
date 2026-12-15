import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Activity,
  Ban,
  Building2,
  Calendar,
  CalendarClock,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  CreditCard,
  Crown,
  Edit3,
  ExternalLink,
  Globe,
  KeyRound,
  Layers,
  LayoutDashboard,
  LayoutGrid,
  Link2,
  List,
  Mail,
  MapPin,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  Receipt,
  Search,
  ShieldCheck,
  Trash2,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import { getPhotoUrl } from '../../utils/photo';
import type {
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

type SaasSection = 'overview' | 'schools' | 'trials' | 'demo' | 'plans' | 'invoices' | 'logs';

function SchoolLogoAvatar({
  school,
  fallbackText,
  boxClass,
  fallbackClass,
}: {
  school: Pick<SaasSchool, 'schoolName' | 'logoUrl' | 'isPrimary'>;
  fallbackText: string;
  boxClass: string;
  fallbackClass: string;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const resolvedSrc = getPhotoUrl(school.logoUrl) || (school.isPrimary ? '/logo.png' : undefined);

  useEffect(() => {
    setImgFailed(false);
  }, [school.logoUrl]);

  if (resolvedSrc && !imgFailed) {
    return (
      <div className={`${boxClass} bg-white overflow-hidden p-1 flex items-center justify-center shrink-0`}>
        <img
          src={resolvedSrc}
          alt={school.schoolName}
          className="w-full h-full object-contain"
          onError={() => setImgFailed(true)}
        />
      </div>
    );
  }

  return (
    <div className={`${boxClass} ${fallbackClass} flex items-center justify-center font-black shrink-0`}>
      {fallbackText}
    </div>
  );
}

const SECTION_META: Record<
  SaasSection,
  { title: string; subtitle: string; icon: React.ComponentType<{ className?: string }> }
> = {
  overview: {
    title: 'Executive Overview',
    subtitle: 'Platform health, MRR telemetry, active tenants & trial conversion metrics',
    icon: LayoutDashboard,
  },
  schools: {
    title: 'All Client Schools',
    subtitle: 'Manage onboarded institutions, seat quotas, custom domains & access control',
    icon: Building2,
  },
  trials: {
    title: 'Trials & Expiry Watchlist',
    subtitle: 'Monitor 14-day evaluations, extend trial windows & convert to paid plans',
    icon: Clock,
  },
  demo: {
    title: 'Sales Demo Showroom',
    subtitle: 'All-in-One isolated DEMO tenant (jy_tenant_demo) with instant sample data & quick logins',
    icon: ExternalLink,
  },
  plans: {
    title: 'Plans & Pricing',
    subtitle: 'Configure subscription tiers, monthly/annual pricing & student seat caps',
    icon: Layers,
  },
  invoices: {
    title: 'Billing & Invoices',
    subtitle: 'Verified subscription ledger and printable official tax receipts',
    icon: Receipt,
  },
  logs: {
    title: 'Control Plane Audit Log',
    subtitle: 'Immutable timeline of SaaS owner & tenant lifecycle actions',
    icon: Activity,
  },
};

export const SaasAdminPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const rawSection = searchParams.get('section') || 'overview';
  const activeSection: SaasSection = (
    ['overview', 'schools', 'trials', 'demo', 'plans', 'invoices', 'logs'].includes(rawSection)
      ? rawSection
      : 'overview'
  ) as SaasSection;

  const goToSection = (sec: SaasSection) => {
    if (sec === 'overview') {
      setSearchParams({}, { replace: false });
    } else {
      setSearchParams({ section: sec }, { replace: false });
    }
  };

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [data, setData] = useState<SaasOverviewResponse | null>(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'TRIAL' | 'EXPIRING' | 'SUSPENDED'>('ALL');
  const [planFilter, setPlanFilter] = useState<string>('ALL');
  const [schoolViewMode, setSchoolViewMode] = useState<'cards' | 'table'>('cards');

  // Quick Inline Dialog States
  const [editingPlan, setEditingPlan] = useState<SaasPlan | null>(null);
  const [submittingPlan, setSubmittingPlan] = useState(false);

  const [resetPassSchool, setResetPassSchool] = useState<SaasSchool | null>(null);
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [submittingReset, setSubmittingReset] = useState(false);

  const [extendTrialSchool, setExtendTrialSchool] = useState<SaasSchool | null>(null);
  const [extendTrialDays, setExtendTrialDays] = useState<number>(14);
  const [submittingExtend, setSubmittingExtend] = useState(false);
  const [demoActionLoading, setDemoActionLoading] = useState(false);

  const handleSetupOrResetDemo = async () => {
    try {
      setDemoActionLoading(true);
      const res = await api.post('/api/saas/demo-tenant/setup');
      const summary = res?.data?.seedSummary;
      toast.success(
        summary
          ? `Demo tenant ready (${summary.students} students, ${summary.teachers} teachers, ${summary.questions} questions)`
          : res?.data?.message || 'Live Demo Tenant (DEMO) is ready!'
      );
      await fetchOverview(true);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to setup or reset DEMO tenant');
    } finally {
      setDemoActionLoading(false);
    }
  };

  // Plan Form State
  const [planForm, setPlanForm] = useState({
    name: '',
    tagline: '',
    monthlyPrice: 0,
    annualPrice: 0,
    maxStudents: 500,
    maxStaff: 40,
    featuresText: '',
    isPopular: false,
    isActive: true,
  });

  const fetchOverview = async (silent = false) => {
    try {
      if (silent) setRefreshing(true);
      else setLoading(true);
      const res = await api.get<SaasOverviewResponse>('/api/saas/overview');
      setData(res.data);
      window.dispatchEvent(new Event('saasOverviewUpdated'));
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load SaaS platform metrics');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  const schools = data?.schools || [];
  const plans = data?.plans || [];
  const invoices = data?.invoices || [];
  const logs = data?.activityLogs || [];
  const stats = data?.stats;

  const filteredSchools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return schools.filter((s) => {
      if (activeSection === 'trials') {
        if (s.isPrimary) return false;
        if (s.status !== 'TRIAL' && !s.isExpiringSoon && !s.isExpired) return false;
      } else if (statusFilter === 'EXPIRING') {
        if (s.isPrimary || (!s.isExpiringSoon && !s.isExpired)) return false;
      } else if (statusFilter !== 'ALL' && s.status !== statusFilter) {
        return false;
      }
      if (planFilter !== 'ALL' && s.planCode !== planFilter) return false;
      if (!q) return true;
      return (
        s.schoolName.toLowerCase().includes(q) ||
        s.schoolCode.toLowerCase().includes(q) ||
        (s.city || '').toLowerCase().includes(q) ||
        (s.contactName || '').toLowerCase().includes(q) ||
        (s.contactPhone || '').toLowerCase().includes(q) ||
        (s.adminEmail || '').toLowerCase().includes(q)
      );
    });
  }, [schools, searchQuery, statusFilter, planFilter, activeSection]);

  const handleToggleStatus = async (school: SaasSchool, nextStatus: 'ACTIVE' | 'TRIAL' | 'SUSPENDED') => {
    try {
      await api.patch(`/api/saas/schools/${school.id}/status`, { status: nextStatus });
      toast.success(`${school.schoolName} is now ${nextStatus}`);
      await fetchOverview(true);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update status');
    }
  };

  const handleDeleteSchool = async (school: SaasSchool) => {
    if (school.isPrimary) {
      toast.error('Primary flagship school cannot be deleted');
      return;
    }
    if (!window.confirm(`Remove "${school.schoolName}" (${school.schoolCode}) and disable its tenant admin logins?`)) {
      return;
    }
    try {
      await api.delete(`/api/saas/schools/${school.id}`);
      toast.success('School tenant removed');
      await fetchOverview(true);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to delete school');
    }
  };

  const openPlanEditor = (plan: SaasPlan) => {
    setEditingPlan(plan);
    setPlanForm({
      name: plan.name,
      tagline: plan.tagline,
      monthlyPrice: plan.monthlyPrice,
      annualPrice: plan.annualPrice,
      maxStudents: plan.maxStudents,
      maxStaff: plan.maxStaff,
      featuresText: (plan.features || []).join('\n'),
      isPopular: plan.isPopular,
      isActive: plan.isActive,
    });
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPlan) return;
    try {
      setSubmittingPlan(true);
      await api.put(`/api/saas/plans/${editingPlan.id}`, {
        name: planForm.name,
        tagline: planForm.tagline,
        monthlyPrice: Number(planForm.monthlyPrice),
        annualPrice: Number(planForm.annualPrice),
        maxStudents: Number(planForm.maxStudents),
        maxStaff: Number(planForm.maxStaff),
        features: planForm.featuresText
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean),
        isPopular: planForm.isPopular,
        isActive: planForm.isActive,
      });
      toast.success(`${planForm.name} updated`);
      setEditingPlan(null);
      await fetchOverview(true);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update plan');
    } finally {
      setSubmittingPlan(false);
    }
  };

  const openCredentialsModal = (s: SaasSchool) => {
    setResetPassSchool(s);
    setNewAdminEmail(s.adminEmail || `admin.${s.schoolCode.toLowerCase()}@jyschool.com`);
    setNewAdminName(s.contactName || `${s.schoolName} Admin`);
    setNewAdminPassword('');
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetPassSchool) return;
    const trimmedEmail = newAdminEmail.trim().toLowerCase();
    const trimmedName = newAdminName.trim();
    const trimmedPassword = newAdminPassword.trim();

    if (!trimmedEmail && !trimmedName && !trimmedPassword) {
      toast.error('Enter an admin email, name, or new password');
      return;
    }
    if (trimmedPassword && trimmedPassword.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    try {
      setSubmittingReset(true);
      await api.post(`/api/saas/schools/${resetPassSchool.id}/reset-password`, {
        email: trimmedEmail || undefined,
        name: trimmedName || undefined,
        password: trimmedPassword || undefined,
      });
      toast.success(`Admin credentials updated for ${resetPassSchool.schoolCode}`);
      setResetPassSchool(null);
      setNewAdminEmail('');
      setNewAdminName('');
      setNewAdminPassword('');
      await fetchOverview(true);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update admin credentials');
    } finally {
      setSubmittingReset(false);
    }
  };

  const handleExtendTrial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!extendTrialSchool) return;
    try {
      setSubmittingExtend(true);
      await api.post(`/api/saas/schools/${extendTrialSchool.id}/extend-trial`, {
        days: Number(extendTrialDays || 14),
      });
      toast.success(`Extended trial by +${extendTrialDays} days for ${extendTrialSchool.schoolCode}`);
      setExtendTrialSchool(null);
      await fetchOverview(true);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to extend trial');
    } finally {
      setSubmittingExtend(false);
    }
  };

  const copyText = (text: string, label = 'Copied') => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard`);
  };

  const trialWatchlist = useMemo(
    () => schools.filter((s) => !s.isPrimary && (s.status === 'TRIAL' || s.isExpiringSoon || s.isExpired)),
    [schools]
  );

  const trialMetrics = useMemo(() => {
    const activeCount = trialWatchlist.filter((s) => !s.isExpired).length;
    const expiringCount = trialWatchlist.filter((s) => !s.isExpired && s.isExpiringSoon).length;
    const expiredCount = trialWatchlist.filter((s) => s.isExpired).length;
    const potentialMrr = trialWatchlist.reduce((sum, s) => sum + Number(s.monthlyFee || 0), 0);
    return { activeCount, expiringCount, expiredCount, potentialMrr };
  }, [trialWatchlist]);

  const sectionMeta = SECTION_META[activeSection];
  const SectionIcon = sectionMeta.icon;

  if (loading && !data) {
    return (
      <div className="flex-1 flex flex-col bg-[#F4F7FC]">
        <div className="bg-white border-b border-slate-200 px-4 sm:px-8 py-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0E2666] text-[#F5C542] flex items-center justify-center shadow-xs">
            <SectionIcon className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-black text-slate-900">{sectionMeta.title}</h1>
            <p className="text-xs text-slate-500 mt-0.5">{sectionMeta.subtitle}</p>
          </div>
        </div>
        <div className="flex-1 flex items-center justify-center py-20">
          <LoadingSpinner />
        </div>
      </div>
    );
  }

  const totalSeats = stats?.totalAllocatedSeats ?? 0;
  const activeStudents = stats?.totalActiveStudents ?? 0;
  const seatUtilPct = totalSeats > 0 ? Math.min(100, Math.round((activeStudents / totalSeats) * 100)) : 0;

  return (
    <div className="flex-1 bg-[#F4F7FC] flex flex-col">
      {/* Executive Top Bar */}
      <header className="bg-white border-b border-slate-200/90 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2.5 shrink-0 shadow-[0_1px_3px_rgba(11,31,84,0.04)]">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0E2666] to-[#143A8C] text-[#F5C542] flex items-center justify-center shadow-sm shrink-0">
            <SectionIcon className="w-4.5 h-4.5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-base sm:text-lg font-black text-[#0B1F54] tracking-tight truncate">
                {sectionMeta.title}
              </h1>
              <span className="hidden md:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EEF3FF] text-[#0E2666] border border-blue-200">
                <ShieldCheck className="w-3 h-3 text-emerald-600" />
                {schools.length} Tenants
              </span>
            </div>
            <p className="text-[11px] text-slate-500 truncate">{sectionMeta.subtitle}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => goToSection('demo')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
              activeSection === 'demo'
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200'
            }`}
            title="Manage & Launch All-in-One Sales Demo (DEMO)"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            <span>Demo Showroom</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/saas-admin/payments/new')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-[#0B1F54] text-xs font-bold border border-slate-200 shadow-2xs transition cursor-pointer"
          >
            <Receipt className="w-3.5 h-3.5 text-indigo-600" />
            <span className="hidden sm:inline">Record Payment</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/saas-admin/schools/new')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#0E2666] to-[#153C92] hover:from-[#0B1F54] hover:to-[#0E2666] text-white text-xs font-bold shadow-sm transition cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#F5C542]" />
            <span>Onboard School</span>
          </button>
          <button
            type="button"
            onClick={() => fetchOverview(true)}
            disabled={refreshing}
            className="inline-flex items-center justify-center p-2 rounded-xl bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 transition cursor-pointer"
            title="Refresh Data"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </header>

      <div className="flex-1 w-full px-4 sm:px-8 py-4 sm:py-5 flex flex-col gap-4 sm:gap-5">
        {/* SECTION 1: EXECUTIVE OVERVIEW */}
        {activeSection === 'overview' && (
          <>
            {/* Executive Royal Navy Command Hero */}
            <div className="rounded-2xl bg-gradient-to-r from-[#08193A] via-[#0B2B5E] to-[#153E8C] text-white p-5 sm:p-6 shadow-md relative overflow-hidden">
              <div
                className="absolute -right-12 -top-12 w-56 h-56 rounded-full opacity-20 pointer-events-none"
                style={{ background: 'radial-gradient(circle, #f5c542 0%, transparent 70%)' }}
              />
              <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold text-[#F5C542]">
                    <Crown className="w-3.5 h-3.5" />
                    <span>RAJESH SAAS CLOUD • EXECUTIVE TELEMETRY</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                    Multi-School Platform Command Center
                  </h2>
                  <p className="text-xs sm:text-sm text-blue-100/80 max-w-2xl">
                    Real-time visibility across client institutions, 14-day evaluation guardrails, seat licensing, and recurring SaaS revenue.
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-2.5 sm:gap-3 shrink-0">
                  <div className="px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 backdrop-blur-xs">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-blue-200">Monthly MRR</div>
                    <div className="text-lg sm:text-xl font-black text-[#F5C542] mt-0.5 tabular-nums">
                      {formatINR(stats?.mrr ?? 0)}
                    </div>
                  </div>
                  <div className="px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 backdrop-blur-xs">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-blue-200">Annual ARR</div>
                    <div className="text-lg sm:text-xl font-black text-white mt-0.5 tabular-nums">
                      {formatINR(stats?.arr ?? 0)}
                    </div>
                  </div>
                  <div className="px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 backdrop-blur-xs">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-blue-200">Collected</div>
                    <div className="text-lg sm:text-xl font-black text-emerald-300 mt-0.5 tabular-nums">
                      {formatINR(stats?.totalPaidRevenue ?? 0)}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Interactive High-Contrast KPI Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('ALL');
                  goToSection('schools');
                }}
                className="text-left rounded-2xl bg-white border border-slate-200 border-t-4 border-t-[#0E2666] p-4 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Total Schools</span>
                  <div className="w-9 h-9 rounded-xl bg-[#EEF3FF] border border-blue-200 flex items-center justify-center text-[#0E2666]">
                    <Building2 className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-2.5 flex items-baseline justify-between gap-2">
                  <span className="text-2xl font-black text-slate-900 tabular-nums">{stats?.totalSchools ?? 0}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EEF3FF] text-[#0E2666]">
                    {seatUtilPct}% capacity
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1 font-medium">
                  {activeStudents.toLocaleString('en-IN')} / {totalSeats.toLocaleString('en-IN')} student seats
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setStatusFilter('ACTIVE');
                  goToSection('schools');
                }}
                className="text-left rounded-2xl bg-white border border-slate-200 border-t-4 border-t-emerald-500 p-4 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Active Paid</span>
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-2.5 flex items-baseline justify-between gap-2">
                  <span className="text-2xl font-black text-slate-900 tabular-nums">{stats?.activeSchools ?? 0}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                    Verified
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1 font-medium">Live paying institutions</p>
              </button>

              <button
                type="button"
                onClick={() => goToSection('trials')}
                className="text-left rounded-2xl bg-white border border-slate-200 border-t-4 border-t-amber-500 p-4 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">14-Day Trials</span>
                  <div className="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
                    <Clock className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-2.5 flex items-baseline justify-between gap-2">
                  <span className="text-2xl font-black text-slate-900 tabular-nums">{stats?.trialSchools ?? 0}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                    Pipeline
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1 font-medium">Active trial evaluations</p>
              </button>

              <button
                type="button"
                onClick={() => goToSection('invoices')}
                className="text-left rounded-2xl bg-white border border-slate-200 border-t-4 border-t-indigo-600 p-4 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Monthly Revenue</span>
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-2.5 flex items-baseline justify-between gap-2">
                  <span className="text-2xl font-black text-slate-900 tabular-nums">{formatINR(stats?.mrr ?? 0)}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 text-indigo-800">
                    MRR
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1 font-medium truncate">
                  ARR {formatINR(stats?.arr ?? 0)} • {invoices.length} invoices
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  setStatusFilter('SUSPENDED');
                  goToSection('schools');
                }}
                className="text-left rounded-2xl bg-white border border-slate-200 border-t-4 border-t-rose-500 p-4 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition cursor-pointer"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Suspended</span>
                  <div className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center text-rose-600">
                    <Ban className="w-4 h-4" />
                  </div>
                </div>
                <div className="mt-2.5 flex items-baseline justify-between gap-2">
                  <span className="text-2xl font-black text-slate-900 tabular-nums">{stats?.suspendedSchools ?? 0}</span>
                  {(stats?.expiringSoonCount ?? 0) > 0 ? (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700">
                      {stats?.expiringSoonCount} alert
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600">
                      Clear
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-1 font-medium">Locked / expired tenants</p>
              </button>
            </div>

            {/* Row 2: Client Schools Snapshot & Capacity/Tier Mix */}
            <div className="flex-1 grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
              {/* Client Schools Snapshot */}
              <div className="xl:col-span-7 bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden flex flex-col justify-between">
                <div>
                  <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2 bg-[#F8FAFF]">
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-lg bg-[#0E2666] text-[#F5C542] flex items-center justify-center">
                        <Building2 className="w-4 h-4" />
                      </div>
                      <h3 className="text-sm font-extrabold text-[#0B1F54]">Onboarded School Tenants</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => goToSection('schools')}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#0E2666] hover:text-indigo-700 cursor-pointer"
                    >
                      <span>View Directory ({schools.length})</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {(schools.filter((item) => item.schoolCode !== 'DEMO').length > 0
                      ? schools.filter((item) => item.schoolCode !== 'DEMO')
                      : schools
                    )
                      .slice(0, 4)
                      .map((s) => {
                      const usagePct =
                        s.maxStudents > 0 ? Math.min(100, Math.round((s.currentStudents / s.maxStudents) * 100)) : 0;
                      return (
                        <div
                          key={s.id}
                          className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50/90 transition"
                        >
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <SchoolLogoAvatar
                              school={s}
                              fallbackText={s.schoolCode.slice(0, 4)}
                              boxClass="w-10 h-10 rounded-xl text-xs border"
                              fallbackClass={
                                s.isPrimary
                                  ? 'bg-gradient-to-br from-amber-100 to-amber-50 text-amber-800 border-amber-300'
                                  : 'bg-[#EEF3FF] text-[#0E2666] border-blue-200'
                              }
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-extrabold text-sm text-slate-900 truncate">{s.schoolName}</span>
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-mono font-bold">
                                  {s.schoolCode}
                                </span>
                                {s.isPrimary && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                                    <Crown className="w-2.5 h-2.5" />
                                    PRIMARY
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-3 mt-1 text-xs text-slate-500">
                                <span>
                                  {s.currentStudents} / {s.maxStudents} seats ({usagePct}%)
                                </span>
                                <span>•</span>
                                <span className="font-semibold text-slate-700">{formatINR(s.monthlyFee)}/mo</span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {getStatusPill(s.status)}
                            <button
                              type="button"
                              onClick={() =>
                                copyText(
                                  `${window.location.origin}/s/${encodeURIComponent(s.schoolCode)}`,
                                  'School Login URL'
                                )
                              }
                              className="p-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 cursor-pointer"
                              title="Copy Branded Portal Link"
                            >
                              <Link2 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => navigate(`/saas-admin/schools/${s.id}/edit`)}
                              className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 cursor-pointer"
                              title="Edit School"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="px-5 py-3 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-600 font-medium">
                    Trials needing attention:{' '}
                    <strong className="text-amber-700">{trialWatchlist.length}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => goToSection('trials')}
                    className="font-bold text-[#0E2666] hover:text-indigo-700 cursor-pointer"
                  >
                    Open Trials Watchlist →
                  </button>
                </div>
              </div>

              {/* Seat Utilization & Plan Distribution */}
              <div className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs flex flex-col justify-between space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h3 className="text-sm font-extrabold text-[#0B1F54]">Seat Capacity &amp; Tier Mix</h3>
                      <p className="text-[11px] text-slate-500">Aggregate licensing across all client campuses</p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-xs font-extrabold bg-[#EEF3FF] text-[#0E2666] border border-blue-200">
                      {seatUtilPct}% Used
                    </span>
                  </div>

                  <div className="p-4 rounded-xl bg-gradient-to-br from-[#F8FAFF] to-slate-50 border border-slate-200 space-y-2.5">
                    <div className="flex justify-between text-xs font-bold text-slate-700">
                      <span>Active Student Seats</span>
                      <span className="text-[#0B1F54] tabular-nums">
                        {activeStudents.toLocaleString('en-IN')} / {totalSeats.toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#0E2666] via-indigo-600 to-sky-500"
                        style={{ width: `${Math.max(seatUtilPct, activeStudents > 0 ? 4 : 0)}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      Subscription Tiers
                    </span>
                    <button
                      type="button"
                      onClick={() => goToSection('plans')}
                      className="text-xs font-bold text-[#0E2666] hover:text-indigo-700 cursor-pointer"
                    >
                      Configure Plans →
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {plans.map((p) => {
                      const count = schools.filter((s) => s.planCode === p.code).length;
                      return (
                        <div
                          key={p.id}
                          className={`rounded-xl p-3 border transition ${
                            p.isPopular
                              ? 'bg-gradient-to-br from-[#0B2B5E] to-[#133D87] text-white border-[#0B2B5E] shadow-sm'
                              : 'bg-slate-50/80 border-slate-200 text-slate-900'
                          }`}
                        >
                          {p.isPopular ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#F5C542] text-[#08193A]">
                              {p.code}
                            </span>
                          ) : (
                            getPlanBadge(p.code)
                          )}
                          <div className={`mt-2 text-base font-black tabular-nums ${p.isPopular ? 'text-white' : 'text-slate-900'}`}>
                            {formatINR(p.monthlyPrice)}
                          </div>
                          <div className={`text-[11px] font-medium ${p.isPopular ? 'text-blue-200' : 'text-slate-500'}`}>
                            {count} {count === 1 ? 'school' : 'schools'}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {/* DEDICATED SECTION: ALL-IN-ONE SALES DEMO SHOWROOM */}
        {activeSection === 'demo' && (() => {
          const demoTenant = schools.find((s) => s.schoolCode === 'DEMO');
          const demoOrigin = typeof window !== 'undefined' ? window.location.origin : '';
          const fullDemoUrl = `${demoOrigin}/s/DEMO`;
          const shareText = [
            'RAJESH INTERNATIONAL ACADEMY - Live ERP Demo',
            `Demo URL: ${fullDemoUrl}`,
            'School Code: DEMO',
            'Password (All Roles): Demo@123',
            'Admin: admin@demo.school',
            'Principal: principal@demo.school',
            'Teacher: teacher@demo.school',
            'Student: student@demo.school',
            'Security: security@demo.school',
          ].join('\n');

          const demoAccounts = [
            { role: 'Super Admin', email: 'admin@demo.school', desc: 'Full ERP, Fees, Exams, LaTeX Studio & HR', border: 'border-t-[#0E2666]', badge: 'bg-blue-50 text-[#0E2666] border-blue-200' },
            { role: 'Teacher', email: 'teacher@demo.school', desc: 'Attendance, Homework, Marks & Question Bank', border: 'border-t-emerald-500', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
            { role: 'Student', email: 'student@demo.school', desc: 'Aarav Sharma (Grade 10-A), CBT Mock & Report Card', border: 'border-t-indigo-500', badge: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
            { role: 'Security', email: 'security@demo.school', desc: 'Gate Pass Verification, Visitor Entry & Incidents', border: 'border-t-amber-500', badge: 'bg-amber-50 text-amber-800 border-amber-200' },
          ];

          return (
            <div className="flex flex-col gap-5">
              {/* Showroom Hero Card */}
              <div className="rounded-2xl bg-gradient-to-r from-[#08193A] via-[#0E2666] to-[#1D4ED8] text-white p-6 shadow-md relative overflow-hidden">
                <div
                  className="absolute -right-14 -top-14 w-64 h-64 rounded-full opacity-20 pointer-events-none"
                  style={{ background: 'radial-gradient(circle, #f5c542 0%, transparent 70%)' }}
                />
                <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-5">
                  <div className="space-y-2 max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold text-[#F5C542]">
                        <Crown className="w-3.5 h-3.5" />
                        ALL-IN-ONE DEMO SHOWROOM
                      </span>
                      {demoTenant ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400/20 border border-emerald-300/30 text-[11px] font-bold text-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Active • {(demoTenant as any)?.dbName || 'jy_tenant_demo'} ({demoTenant.currentStudents} Students)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400/20 border border-amber-300/30 text-[11px] font-bold text-amber-200">
                          <Clock className="w-3.5 h-3.5" />
                          Ready to Provision
                        </span>
                      )}
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-semibold text-blue-100">
                        Rs 0 MRR Impact • Zero Extra RAM
                      </span>
                    </div>
                    <h2 className="text-2xl font-black tracking-tight">
                      RAJESH INTERNATIONAL ACADEMY (Code: DEMO)
                    </h2>
                    <p className="text-xs sm:text-sm text-blue-100/85 leading-relaxed">
                      Demonstrate every ERP module safely inside its own isolated PostgreSQL database without extra servers or affecting live school data.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={handleSetupOrResetDemo}
                      disabled={demoActionLoading}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#F5C542] hover:bg-[#eab308] disabled:opacity-60 text-[#08193A] text-xs sm:text-sm font-black shadow-sm transition cursor-pointer"
                    >
                      <RefreshCw className={`w-4 h-4 ${demoActionLoading ? 'animate-spin' : ''}`} />
                      {demoActionLoading
                        ? 'Seeding Demo DB...'
                        : demoTenant
                          ? 'Reset Demo Data'
                          : 'Launch Live Demo'}
                    </button>

                    <a
                      href="/s/DEMO"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-[#0B1F54] hover:bg-blue-50 text-xs sm:text-sm font-bold shadow-sm transition"
                    >
                      <ExternalLink className="w-4 h-4 text-indigo-600" />
                      Open /s/DEMO
                    </a>

                    <button
                      type="button"
                      onClick={() => copyText(shareText, 'Demo link & credentials')}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs sm:text-sm font-bold transition cursor-pointer"
                    >
                      <Copy className="w-4 h-4" />
                      Copy Share Info
                    </button>
                  </div>
                </div>
              </div>

              {/* Instant Role Credentials Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {demoAccounts.map((acc) => (
                  <div
                    key={acc.email}
                    className={`bg-white border border-slate-200 border-t-4 ${acc.border} rounded-2xl p-4 shadow-xs flex flex-col justify-between gap-3`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${acc.badge}`}>
                          {acc.role}
                        </span>
                        <span className="text-[11px] font-mono font-bold text-slate-500">Demo@123</span>
                      </div>
                      <div className="text-sm font-extrabold text-slate-900 break-all pt-1">{acc.email}</div>
                      <p className="text-xs text-slate-500 leading-relaxed">{acc.desc}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(`${acc.email} / Demo@123`, `${acc.role} credentials`)}
                      className="inline-flex items-center justify-center gap-1.5 w-full py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold transition cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Copy Login
                    </button>
                  </div>
                ))}
              </div>

              {/* Included Showcase Data Card */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-extrabold text-[#0B1F54]">Pre-Seeded Demo Modules (Reset Anytime in 1 Click)</h3>
                  <span className="text-xs font-mono font-semibold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-200">
                    Portal URL: {fullDemoUrl}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
                  {[
                    { label: 'Classes & Sections', val: '4 Classes (8A–10B)' },
                    { label: 'Students', val: '16 Profiles + Photos' },
                    { label: 'Faculty & Staff', val: '4 Teachers + Leave' },
                    { label: 'Finance & Fees', val: 'Paid, Partial & Dues' },
                    { label: 'Exams & Question Bank', val: 'SA-1 + 12 JEE LaTeX Qs' },
                    { label: 'Transport & Security', val: 'Bus Route + Gate Pass' },
                  ].map((item) => (
                    <div key={item.label} className="p-3 rounded-xl bg-[#F8FAFF] border border-slate-200/80">
                      <div className="text-[11px] font-bold text-slate-500">{item.label}</div>
                      <div className="font-extrabold text-[#0B1F54] mt-1">{item.val}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })()}

        {/* SECTION 2 & 3: ALL SCHOOLS DIRECTORY / TRIALS WATCHLIST */}
        {(activeSection === 'schools' || activeSection === 'trials') && (
          <div className="flex flex-col gap-5">
            {/* Vibrant Colourful Summary Strip */}
            {activeSection === 'trials' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="rounded-2xl bg-gradient-to-br from-amber-50 via-white to-orange-50/70 border border-amber-200 p-4 shadow-xs flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700">Active 14-Day Trials</div>
                    <div className="text-2xl font-black text-amber-950 mt-1 tabular-nums">{trialMetrics.activeCount}</div>
                    <div className="text-xs text-amber-700/85 font-medium mt-0.5">Live evaluation schools</div>
                  </div>
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shadow-md shadow-amber-500/25 shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                </div>

                <div className="rounded-2xl bg-gradient-to-br from-orange-50 via-white to-rose-50/70 border border-orange-200 p-4 shadow-xs flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-orange-700">Expiring Within 3d</div>
                    <div className="text-2xl font-black text-orange-950 mt-1 tabular-nums">{trialMetrics.expiringCount}</div>
                    <div className="text-xs text-orange-700/85 font-medium mt-0.5">Priority follow-up</div>
                  </div>
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-orange-500 to-rose-600 text-white flex items-center justify-center shadow-md shadow-orange-500/25 shrink-0">
                    <CalendarClock className="w-5 h-5" />
                  </div>
                </div>

                <div className="rounded-2xl bg-gradient-to-br from-rose-50 via-white to-pink-50/70 border border-rose-200 p-4 shadow-xs flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-rose-700">Expired / Locked</div>
                    <div className="text-2xl font-black text-rose-950 mt-1 tabular-nums">{trialMetrics.expiredCount}</div>
                    <div className="text-xs text-rose-700/85 font-medium mt-0.5">Awaiting renewal</div>
                  </div>
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-rose-600 to-pink-600 text-white flex items-center justify-center shadow-md shadow-rose-500/25 shrink-0">
                    <Ban className="w-5 h-5" />
                  </div>
                </div>

                <div className="rounded-2xl bg-gradient-to-br from-emerald-50 via-white to-teal-50/70 border border-emerald-200 p-4 shadow-xs flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">Pipeline MRR</div>
                    <div className="text-2xl font-black text-emerald-900 mt-1 tabular-nums">{formatINR(trialMetrics.potentialMrr)}</div>
                    <div className="text-xs text-emerald-700/85 font-medium mt-0.5">Potential monthly revenue</div>
                  </div>
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/25 shrink-0">
                    <TrendingUp className="w-5 h-5" />
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div className="rounded-2xl bg-gradient-to-br from-blue-50 via-white to-indigo-50/60 border border-blue-200 p-4 shadow-xs flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-blue-700">Total Campuses</div>
                    <div className="text-2xl font-black text-[#0B1F54] mt-1 tabular-nums">{schools.length}</div>
                    <div className="text-xs text-blue-700/80 font-medium mt-0.5">
                      {filteredSchools.length} matching filters
                    </div>
                  </div>
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center shadow-md shadow-blue-500/20 shrink-0">
                    <Building2 className="w-5 h-5" />
                  </div>
                </div>

                <div className="rounded-2xl bg-gradient-to-br from-emerald-50 via-white to-teal-50/60 border border-emerald-200 p-4 shadow-xs flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">Active Paid Plans</div>
                    <div className="text-2xl font-black text-emerald-900 mt-1 tabular-nums">{stats?.activeSchools ?? 0}</div>
                    <div className="text-xs text-emerald-700/80 font-medium mt-0.5">
                      MRR {formatINR(stats?.mrr ?? 0)}
                    </div>
                  </div>
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20 shrink-0">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                </div>

                <div className="rounded-2xl bg-gradient-to-br from-amber-50 via-white to-orange-50/60 border border-amber-200 p-4 shadow-xs flex items-center justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700">14-Day Free Trials</div>
                    <div className="text-2xl font-black text-amber-900 mt-1 tabular-nums">{stats?.trialSchools ?? 0}</div>
                    <div className="text-xs text-amber-700/80 font-medium mt-0.5">
                      {trialWatchlist.length} needing attention
                    </div>
                  </div>
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shadow-md shadow-amber-500/20 shrink-0">
                    <Clock className="w-5 h-5" />
                  </div>
                </div>

                <div className="rounded-2xl bg-gradient-to-br from-violet-50 via-white to-purple-50/60 border border-violet-200 p-4 shadow-xs">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-violet-700">Allocated Seats</div>
                      <div className="text-xl font-black text-violet-950 mt-0.5 tabular-nums">
                        {activeStudents.toLocaleString('en-IN')} / {totalSeats.toLocaleString('en-IN')}
                      </div>
                    </div>
                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-purple-700 text-white flex items-center justify-center shadow-md shadow-violet-500/20 shrink-0">
                      <Users className="w-5 h-5" />
                    </div>
                  </div>
                  <div className="mt-2.5 w-full h-2 rounded-full bg-violet-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-600 to-fuchsia-500"
                      style={{ width: `${Math.max(seatUtilPct, activeStudents > 0 ? 5 : 0)}%` }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Search, Colourful Filters & View Mode Switcher */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col xl:flex-row xl:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search school name, code, city, phone or email..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0E2666]/15 focus:border-[#0E2666]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {activeSection === 'schools' ? (
                  <>
                    {(
                      [
                        { key: 'ALL', label: 'All Schools', activeCls: 'bg-[#0E2666] text-white border-[#0E2666]' },
                        { key: 'ACTIVE', label: 'Active', activeCls: 'bg-emerald-600 text-white border-emerald-600' },
                        { key: 'TRIAL', label: 'Trial', activeCls: 'bg-amber-500 text-white border-amber-500' },
                        { key: 'EXPIRING', label: 'Expiring', activeCls: 'bg-orange-600 text-white border-orange-600' },
                        { key: 'SUSPENDED', label: 'Suspended', activeCls: 'bg-rose-600 text-white border-rose-600' },
                      ] as const
                    ).map((st) => (
                      <button
                        key={st.key}
                        type="button"
                        onClick={() => setStatusFilter(st.key)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                          statusFilter === st.key
                            ? `${st.activeCls} shadow-xs`
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <span>{st.label}</span>
                        {st.key === 'EXPIRING' && (stats?.expiringSoonCount ?? 0) > 0 && (
                          <span
                            className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                              statusFilter === 'EXPIRING' ? 'bg-white/25 text-white' : 'bg-rose-100 text-rose-700'
                            }`}
                          >
                            {stats?.expiringSoonCount}
                          </span>
                        )}
                      </button>
                    ))}

                    <select
                      value={planFilter}
                      onChange={(e) => setPlanFilter(e.target.value)}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0E2666]/15"
                    >
                      <option value="ALL">All Plans</option>
                      {plans.map((p) => (
                        <option key={p.code} value={p.code}>
                          {p.name} ({p.code})
                        </option>
                      ))}
                    </select>
                  </>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-xs font-bold text-amber-800">
                      {filteredSchools.length} Trials / Expiring Schools
                    </span>
                    <button
                      type="button"
                      onClick={() => goToSection('schools')}
                      className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      Show All Schools
                    </button>
                  </div>
                )}

                {/* View Mode Toggle */}
                <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200">
                  <button
                    type="button"
                    onClick={() => setSchoolViewMode('cards')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                      schoolViewMode === 'cards'
                        ? 'bg-[#0E2666] text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                    <span>Cards</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSchoolViewMode('table')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                      schoolViewMode === 'table'
                        ? 'bg-[#0E2666] text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" />
                    <span>Table</span>
                  </button>
                </div>
              </div>
            </div>

            {filteredSchools.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl py-16 px-6 text-center text-slate-500 shadow-xs">
                <Building2 className="w-12 h-12 mx-auto text-slate-300 mb-3" />
                <p className="font-bold text-base text-slate-700">No matching schools found</p>
                <p className="text-xs mt-1">Click &quot;Onboard School&quot; to register a new client institution.</p>
              </div>
            ) : schoolViewMode === 'cards' ? (
              /* COLOURFUL CAMPUS CARDS VIEW */
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                {filteredSchools.map((s) => {
                  const usagePct =
                    s.maxStudents > 0 ? Math.min(100, Math.round((s.currentStudents / s.maxStudents) * 100)) : 0;
                  const initials = s.schoolName
                    .split(' ')
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((w) => w[0])
                    .join('')
                    .toUpperCase();
                  const portalPath = `/s/${encodeURIComponent(s.schoolCode)}`;
                  const portalUrl = `${window.location.origin}${portalPath}`;

                  const headerGradient = s.isPrimary
                    ? 'from-[#08193A] via-[#0B2B5E] to-[#17469C]'
                    : s.status === 'ACTIVE'
                    ? 'from-emerald-700 via-teal-700 to-cyan-700'
                    : s.status === 'SUSPENDED'
                    ? 'from-rose-700 via-red-700 to-pink-700'
                    : activeSection === 'trials' || s.isExpiringSoon
                    ? 'from-amber-600 via-orange-600 to-rose-600'
                    : 'from-indigo-700 via-blue-700 to-sky-600';

                  const trialPct =
                    typeof s.daysRemaining === 'number'
                      ? Math.min(100, Math.max(0, Math.round((s.daysRemaining / 14) * 100)))
                      : 0;

                  return (
                    <div
                      key={s.id}
                      className="bg-white rounded-2xl border border-slate-200 shadow-xs hover:shadow-lg transition-all duration-200 overflow-hidden flex flex-col justify-between"
                    >
                      {/* Vibrant Top Campus Banner */}
                      <div>
                        <div className={`bg-gradient-to-r ${headerGradient} p-5 text-white relative overflow-hidden`}>
                          <div
                            className="absolute -right-10 -top-10 w-36 h-36 rounded-full opacity-20 pointer-events-none"
                            style={{ background: 'radial-gradient(circle, #f5c542 0%, transparent 70%)' }}
                          />
                          <div className="relative z-10 flex items-start justify-between gap-3">
                            <div className="flex items-start gap-3.5 min-w-0">
                              <SchoolLogoAvatar
                                school={s}
                                fallbackText={initials || 'SC'}
                                boxClass="w-12 h-12 rounded-2xl text-base shadow-md ring-2 ring-white/40"
                                fallbackClass={
                                  s.isPrimary
                                    ? 'bg-gradient-to-br from-[#F5C542] to-[#D99E12] text-[#08193A]'
                                    : 'bg-white text-[#0B1F54]'
                                }
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h3 className="text-base sm:text-lg font-black tracking-tight text-white truncate">
                                    {s.schoolName}
                                  </h3>
                                  {s.isPrimary && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-[#F5C542] text-[#08193A] shadow-xs">
                                      <Crown className="w-2.5 h-2.5" />
                                      PRIMARY
                                    </span>
                                  )}
                                </div>
                                <div className="flex flex-wrap items-center gap-2 mt-1.5 text-xs text-white/85">
                                  <button
                                    type="button"
                                    onClick={() => copyText(s.schoolCode, 'School Code')}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/15 hover:bg-white/25 border border-white/20 text-white font-mono font-bold cursor-pointer"
                                    title="Copy School Code"
                                  >
                                    {s.schoolCode}
                                    <Copy className="w-2.5 h-2.5" />
                                  </button>
                                  <span>{s.boardType || 'CBSE / State'}</span>
                                  {(s.city || s.state) && (
                                    <span className="inline-flex items-center gap-1">
                                      <MapPin className="w-3 h-3 text-[#F5C542]" />
                                      {[s.city, s.state].filter(Boolean).join(', ')}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            <div className="shrink-0 flex flex-col items-end gap-1.5">
                              {getStatusPill(s.status)}
                              {!s.isPrimary && s.isExpired && s.status !== 'SUSPENDED' && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                                  EXPIRED
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Card Details Body */}
                        <div className="p-5 space-y-4">
                          {/* Plan, Price & Seat Progress Bar */}
                          <div className="p-3.5 rounded-xl bg-gradient-to-r from-[#F8FAFF] via-white to-indigo-50/40 border border-slate-200/90 space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                {getPlanBadge(s.planCode)}
                                <span className="px-2 py-0.5 rounded-md bg-slate-100 text-[10px] font-bold uppercase text-slate-600">
                                  {s.billingCycle}
                                </span>
                              </div>
                              <div className="text-base font-black text-[#0B1F54] tabular-nums">
                                {formatINR(s.monthlyFee)}
                                <span className="text-xs font-semibold text-slate-500">/mo</span>
                              </div>
                            </div>

                            {activeSection === 'trials' && !s.isPrimary && (
                              <div className="pt-1 border-t border-amber-100">
                                <div className="flex justify-between text-xs font-semibold text-amber-900 mb-1.5">
                                  <span className="inline-flex items-center gap-1.5">
                                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                                    <span>14-Day Trial Countdown</span>
                                  </span>
                                  <span className="font-extrabold">
                                    {s.isExpired
                                      ? 'Expired'
                                      : typeof s.daysRemaining === 'number'
                                      ? `${s.daysRemaining} days left`
                                      : 'Active'}
                                  </span>
                                </div>
                                <div className="w-full h-2 rounded-full bg-amber-100 overflow-hidden">
                                  <div
                                    className={`h-full rounded-full ${
                                      s.isExpired
                                        ? 'bg-rose-500'
                                        : s.isExpiringSoon
                                        ? 'bg-gradient-to-r from-orange-500 to-rose-500'
                                        : 'bg-gradient-to-r from-amber-500 to-emerald-500'
                                    }`}
                                    style={{ width: `${Math.max(trialPct, s.isExpired ? 8 : 10)}%` }}
                                  />
                                </div>
                              </div>
                            )}

                            <div>
                              <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1.5">
                                <span className="inline-flex items-center gap-1.5">
                                  <Users className="w-3.5 h-3.5 text-indigo-600" />
                                  <span>
                                    <strong className="text-slate-900">{s.currentStudents.toLocaleString('en-IN')}</strong> /{' '}
                                    {s.maxStudents.toLocaleString('en-IN')} Student Seats
                                  </span>
                                </span>
                                <span className="font-extrabold text-[#0E2666]">{usagePct}% used</span>
                              </div>
                              <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    usagePct > 90
                                      ? 'bg-gradient-to-r from-rose-500 to-red-600'
                                      : usagePct > 70
                                      ? 'bg-gradient-to-r from-amber-500 to-orange-500'
                                      : 'bg-gradient-to-r from-[#0E2666] via-indigo-600 to-sky-500'
                                  }`}
                                  style={{ width: `${Math.max(usagePct, s.currentStudents > 0 ? 4 : 0)}%` }}
                                />
                              </div>
                            </div>
                          </div>

                          {/* Contact & Branded Portal Grid */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                              <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                Management &amp; Admin Login
                              </div>
                              <div className="font-extrabold text-slate-900 truncate">{s.contactName || '—'}</div>
                              {s.contactPhone && (
                                <div className="text-slate-600 flex items-center gap-1.5">
                                  <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                  <span>{s.contactPhone}</span>
                                </div>
                              )}
                              {s.adminEmail && (
                                <button
                                  type="button"
                                  onClick={() => copyText(s.adminEmail, 'Admin Email')}
                                  className="text-[#0E2666] hover:text-indigo-700 flex items-center gap-1.5 font-bold cursor-pointer max-w-full"
                                  title="Click to copy Admin Login Email"
                                >
                                  <Mail className="w-3.5 h-3.5 shrink-0" />
                                  <span className="truncate">{s.adminEmail}</span>
                                </button>
                              )}
                            </div>

                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5">
                              <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                                Validity &amp; Branded Portal
                              </div>
                              <div className="font-bold text-slate-800 flex items-center gap-1.5">
                                <Calendar className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                                <span className="truncate">
                                  {s.isPrimary
                                    ? 'Lifetime Flagship'
                                    : s.status === 'TRIAL'
                                    ? `Trial ends ${formatDate(s.trialEndsAt)}${
                                        typeof s.daysRemaining === 'number' && !s.isExpired
                                          ? ` (${s.daysRemaining}d left)`
                                          : ''
                                      }`
                                    : `Valid till ${formatDate(s.subscriptionEndsAt)}`}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 text-[#0E2666] font-mono text-[11px] font-bold">
                                <Globe className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                                <span className="truncate">{s.customDomain || portalPath}</span>
                              </div>
                              <div className="pt-0.5 flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => copyText(portalUrl, 'School Login URL')}
                                  className="inline-flex items-center gap-1 text-[11px] font-bold text-sky-700 hover:text-sky-900 cursor-pointer"
                                >
                                  <Copy className="w-3 h-3" />
                                  Copy URL
                                </button>
                                <span className="text-slate-300">•</span>
                                <a
                                  href={portalUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 hover:text-indigo-900"
                                >
                                  Open Login
                                  <ExternalLink className="w-3 h-3" />
                                </a>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Colourful Labelled Action Bar */}
                      <div className="px-5 py-3 bg-[#F8FAFF] border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {s.status !== 'ACTIVE' ? (
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(s, 'ACTIVE')}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs transition cursor-pointer"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Activate
                            </button>
                          ) : !s.isPrimary ? (
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(s, 'SUSPENDED')}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition cursor-pointer"
                            >
                              <Ban className="w-3.5 h-3.5" />
                              Suspend
                            </button>
                          ) : null}

                          <button
                            type="button"
                            onClick={() => navigate(`/saas-admin/payments/new?schoolId=${s.id}`)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-2xs transition cursor-pointer"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>{s.status === 'TRIAL' ? 'Convert / Pay' : 'Payment'}</span>
                          </button>

                          {!s.isPrimary && (s.status === 'TRIAL' || s.isExpired) && (
                            <button
                              type="button"
                              onClick={() => {
                                setExtendTrialSchool(s);
                                setExtendTrialDays(14);
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 text-xs font-bold transition cursor-pointer"
                            >
                              <CalendarClock className="w-3.5 h-3.5" />
                              <span>+Trial</span>
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openCredentialsModal(s)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white hover:bg-amber-50 text-amber-700 border border-amber-200 text-xs font-bold transition cursor-pointer"
                            title="Edit Admin Login Email, Name & Password"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Credentials</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => navigate(`/saas-admin/schools/${s.id}/edit`)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white hover:bg-slate-100 text-[#0E2666] border border-slate-200 text-xs font-bold transition cursor-pointer"
                            title="Edit School"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>

                          {!s.isPrimary && (
                            <button
                              type="button"
                              onClick={() => handleDeleteSchool(s)}
                              className="p-1.5 rounded-xl bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-slate-200 hover:border-rose-200 transition cursor-pointer"
                              title="Remove Tenant"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* COMPACT DIRECTORY TABLE VIEW */
              <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#0B2B5E] text-white text-[11px] font-bold uppercase tracking-wider">
                        <th className="py-3.5 px-4">Institution &amp; Code</th>
                        <th className="py-3.5 px-4">Plan &amp; Seat Usage</th>
                        <th className="py-3.5 px-4">Status &amp; Validity</th>
                        <th className="py-3.5 px-4">Contact &amp; Tenant Login</th>
                        <th className="py-3.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {filteredSchools.map((s) => {
                        const usagePct =
                          s.maxStudents > 0 ? Math.min(100, Math.round((s.currentStudents / s.maxStudents) * 100)) : 0;
                        const initials = s.schoolName
                          .split(' ')
                          .filter(Boolean)
                          .slice(0, 2)
                          .map((w) => w[0])
                          .join('')
                          .toUpperCase();

                        return (
                          <tr key={s.id} className="hover:bg-blue-50/40 transition">
                            <td className="py-3.5 px-4">
                              <div className="flex items-start gap-3">
                                <SchoolLogoAvatar
                                  school={s}
                                  fallbackText={initials || 'SC'}
                                  boxClass="w-10 h-10 rounded-xl text-sm border"
                                  fallbackClass={
                                    s.isPrimary
                                      ? 'bg-gradient-to-br from-amber-100 to-amber-50 text-amber-800 border-amber-300'
                                      : 'bg-[#EEF3FF] text-[#0E2666] border-blue-200'
                                  }
                                />
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className="font-extrabold text-slate-900">{s.schoolName}</span>
                                    <button
                                      type="button"
                                      onClick={() => copyText(s.schoolCode, 'School Code')}
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-mono font-bold cursor-pointer"
                                      title="Copy School Code"
                                    >
                                      {s.schoolCode}
                                      <Copy className="w-2.5 h-2.5 text-slate-400" />
                                    </button>
                                    {s.isPrimary && (
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                                        <Crown className="w-2.5 h-2.5" />
                                        PRIMARY
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                                    <span>{s.boardType || 'CBSE / State'}</span>
                                    {(s.city || s.state) && (
                                      <span className="inline-flex items-center gap-1">
                                        <MapPin className="w-3 h-3 text-slate-400" />
                                        {[s.city, s.state].filter(Boolean).join(', ')}
                                      </span>
                                    )}
                                    {s.customDomain && (
                                      <span className="inline-flex items-center gap-1 text-[#0E2666] font-semibold">
                                        <Globe className="w-3 h-3" />
                                        {s.customDomain}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>
                            </td>

                            <td className="py-3.5 px-4">
                              <div className="space-y-1.5 min-w-[200px]">
                                <div className="flex items-center justify-between gap-2">
                                  {getPlanBadge(s.planCode)}
                                  <span className="text-xs font-extrabold text-slate-800 tabular-nums">
                                    {formatINR(s.monthlyFee)}/mo
                                  </span>
                                </div>
                                <div>
                                  <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                                    <span className="inline-flex items-center gap-1">
                                      <Users className="w-3 h-3" />
                                      {s.currentStudents} / {s.maxStudents} seats
                                    </span>
                                    <span className="font-semibold">{usagePct}%</span>
                                  </div>
                                  <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                                    <div
                                      className={`h-full rounded-full ${
                                        usagePct > 90
                                          ? 'bg-rose-500'
                                          : usagePct > 70
                                          ? 'bg-amber-500'
                                          : 'bg-[#0E2666]'
                                      }`}
                                      style={{ width: `${Math.max(usagePct, s.currentStudents > 0 ? 4 : 0)}%` }}
                                    />
                                  </div>
                                </div>
                              </div>
                            </td>

                            <td className="py-3.5 px-4">
                              <div className="space-y-1.5">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {getStatusPill(s.status)}
                                  {!s.isPrimary && s.isExpired && s.status !== 'SUSPENDED' && (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700 border border-rose-200">
                                      EXPIRED
                                    </span>
                                  )}
                                  {!s.isPrimary && !s.isExpired && s.isExpiringSoon && (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                                      {s.daysRemaining === 0 ? 'Ends Today' : `${s.daysRemaining}d left`}
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-slate-500 flex items-center gap-1">
                                  <Calendar className="w-3 h-3 text-slate-400" />
                                  {s.isPrimary
                                    ? 'Lifetime Flagship'
                                    : s.status === 'TRIAL'
                                    ? `Trial ends ${formatDate(s.trialEndsAt)}${
                                        typeof s.daysRemaining === 'number' && !s.isExpired
                                          ? ` (${s.daysRemaining}d left)`
                                          : ''
                                      }`
                                    : `Valid till ${formatDate(s.subscriptionEndsAt)}`}
                                </div>
                              </div>
                            </td>

                            <td className="py-3.5 px-4">
                              <div className="space-y-1 text-xs">
                                <div className="font-bold text-slate-800">{s.contactName || '—'}</div>
                                {s.contactPhone && (
                                  <div className="text-slate-600 flex items-center gap-1">
                                    <Phone className="w-3 h-3 text-slate-400" />
                                    {s.contactPhone}
                                  </div>
                                )}
                                {s.adminEmail && (
                                  <button
                                    type="button"
                                    onClick={() => copyText(s.adminEmail, 'Admin Email')}
                                    className="text-[#0E2666] hover:text-indigo-800 flex items-center gap-1 font-semibold cursor-pointer"
                                    title="Click to copy Admin Login Email"
                                  >
                                    <Mail className="w-3 h-3" />
                                    <span className="truncate max-w-[180px]">{s.adminEmail}</span>
                                  </button>
                                )}
                              </div>
                            </td>

                            <td className="py-3.5 px-4">
                              <div className="flex items-center justify-end gap-1.5">
                                {s.status !== 'ACTIVE' ? (
                                  <button
                                    type="button"
                                    onClick={() => handleToggleStatus(s, 'ACTIVE')}
                                    className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold transition cursor-pointer"
                                    title="Activate Subscription"
                                  >
                                    Activate
                                  </button>
                                ) : !s.isPrimary ? (
                                  <button
                                    type="button"
                                    onClick={() => handleToggleStatus(s, 'SUSPENDED')}
                                    className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition cursor-pointer"
                                    title="Suspend School"
                                  >
                                    Suspend
                                  </button>
                                ) : null}

                                <button
                                  type="button"
                                  onClick={() =>
                                    copyText(
                                      `${window.location.origin}/s/${encodeURIComponent(s.schoolCode)}`,
                                      'School Login URL'
                                    )
                                  }
                                  className="p-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 transition cursor-pointer"
                                  title="Copy Branded School Login Link"
                                >
                                  <Link2 className="w-4 h-4" />
                                </button>

                                {!s.isPrimary && (s.status === 'TRIAL' || s.isExpired) && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setExtendTrialSchool(s);
                                      setExtendTrialDays(14);
                                    }}
                                    className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 transition cursor-pointer"
                                    title="Extend Free Trial Days"
                                  >
                                    <CalendarClock className="w-4 h-4" />
                                  </button>
                                )}

                                <button
                                  type="button"
                                  onClick={() => navigate(`/saas-admin/payments/new?schoolId=${s.id}`)}
                                  className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition cursor-pointer"
                                  title={s.status === 'TRIAL' ? 'Convert Trial to Paid / Record Payment' : 'Record Payment / Renew'}
                                >
                                  <CreditCard className="w-4 h-4" />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => openCredentialsModal(s)}
                                  className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 transition cursor-pointer"
                                  title="Edit Admin Login Email, Name & Password"
                                >
                                  <KeyRound className="w-4 h-4" />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => navigate(`/saas-admin/schools/${s.id}/edit`)}
                                  className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition cursor-pointer"
                                  title="Edit School"
                                >
                                  <Edit3 className="w-4 h-4" />
                                </button>

                                {!s.isPrimary && (
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteSchool(s)}
                                    className="p-1.5 rounded-lg bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200 hover:border-rose-200 transition cursor-pointer"
                                    title="Remove Tenant"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Compact Directory Footer */}
            <div className="bg-white border border-slate-200 rounded-2xl px-5 py-3 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
              <div className="flex items-center gap-2 font-medium">
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
                <span>
                  Showing <strong className="text-slate-900">{filteredSchools.length}</strong> of{' '}
                  <strong className="text-slate-900">{schools.length}</strong> client institutions
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="hidden sm:inline text-slate-500">
                  Share branded login links via{' '}
                  <code className="px-1.5 py-0.5 rounded bg-slate-50 border border-slate-200 text-[#0E2666] font-mono text-[11px]">
                    /s/CODE
                  </code>
                </span>
                <button
                  type="button"
                  onClick={() => navigate('/saas-admin/schools/new')}
                  className="inline-flex items-center gap-1 font-bold text-[#0E2666] hover:text-indigo-700 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add New Client School
                </button>
              </div>
            </div>
          </div>
        )}

        {/* SECTION 4: PLANS & PRICING */}
        {activeSection === 'plans' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {plans.map((plan) => {
              const subscriberCount = schools.filter((s) => s.planCode === plan.code).length;
              return (
                <div
                  key={plan.id}
                  className={`relative bg-white rounded-2xl border overflow-hidden shadow-xs flex flex-col justify-between transition hover:shadow-md ${
                    plan.isPopular ? 'border-[#0B2B5E] ring-2 ring-[#0B2B5E]/15' : 'border-slate-200'
                  }`}
                >
                  <div>
                    <div
                      className={`p-6 ${
                        plan.isPopular
                          ? 'bg-gradient-to-br from-[#08193A] via-[#0B2B5E] to-[#133D87] text-white'
                          : 'bg-[#F8FAFF] border-b border-slate-200 text-slate-900'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        {plan.isPopular ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-[#F5C542] text-[#08193A]">
                            <Crown className="w-3 h-3" />
                            MOST POPULAR • {plan.code}
                          </span>
                        ) : (
                          getPlanBadge(plan.code)
                        )}
                        <span
                          className={`text-xs font-bold ${
                            plan.isPopular ? 'text-blue-200' : 'text-slate-500'
                          }`}
                        >
                          {subscriberCount} school{subscriberCount === 1 ? '' : 's'}
                        </span>
                      </div>

                      <h3 className={`mt-3 text-xl font-black ${plan.isPopular ? 'text-white' : 'text-slate-900'}`}>
                        {plan.name}
                      </h3>
                      <p className={`text-xs mt-1 min-h-[32px] ${plan.isPopular ? 'text-blue-100/80' : 'text-slate-500'}`}>
                        {plan.tagline}
                      </p>

                      <div className="mt-4 flex items-baseline gap-1">
                        <span
                          className={`text-3xl font-black tabular-nums ${
                            plan.isPopular ? 'text-[#F5C542]' : 'text-[#0B1F54]'
                          }`}
                        >
                          {formatINR(plan.monthlyPrice)}
                        </span>
                        <span className={`text-xs font-semibold ${plan.isPopular ? 'text-blue-200' : 'text-slate-500'}`}>
                          / month
                        </span>
                      </div>
                      <div
                        className={`text-xs font-bold mt-1 ${
                          plan.isPopular ? 'text-emerald-300' : 'text-indigo-700'
                        }`}
                      >
                        Annual Plan: {formatINR(plan.annualPrice)} / year (2 months free)
                      </div>
                    </div>

                    <div className="p-6">
                      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-2 gap-2 text-xs text-slate-700 font-bold mb-4">
                        <div>Up to {plan.maxStudents.toLocaleString('en-IN')} Students</div>
                        <div>Up to {plan.maxStaff} Staff</div>
                      </div>

                      <ul className="space-y-2.5">
                        {(plan.features || []).map((feat, idx) => (
                          <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                            <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="px-6 pb-6">
                    <button
                      type="button"
                      onClick={() => openPlanEditor(plan)}
                      className={`w-full py-2.5 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition cursor-pointer ${
                        plan.isPopular
                          ? 'bg-[#0E2666] hover:bg-[#0B1F54] text-white shadow-xs'
                          : 'border border-blue-200 bg-[#EEF3FF] hover:bg-blue-100 text-[#0E2666]'
                      }`}
                    >
                      <Edit3 className="w-4 h-4" />
                      Edit Pricing &amp; Limits
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* SECTION 5: BILLING & INVOICES */}
        {activeSection === 'invoices' && (
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div className="rounded-2xl bg-gradient-to-br from-emerald-50 via-white to-teal-50/60 border border-emerald-200 p-4 shadow-xs flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">Total Collected</div>
                  <div className="text-2xl font-black text-emerald-900 mt-1 tabular-nums">
                    {formatINR(stats?.totalPaidRevenue ?? 0)}
                  </div>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-md shadow-emerald-500/20 shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              </div>
              <div className="rounded-2xl bg-gradient-to-br from-blue-50 via-white to-indigo-50/60 border border-blue-200 p-4 shadow-xs flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-blue-700">Invoices Issued</div>
                  <div className="text-2xl font-black text-[#0B1F54] mt-1 tabular-nums">{invoices.length}</div>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center shadow-md shadow-blue-500/20 shrink-0">
                  <Receipt className="w-5 h-5" />
                </div>
              </div>
              <div className="rounded-2xl bg-gradient-to-br from-violet-50 via-white to-purple-50/60 border border-violet-200 p-4 shadow-xs flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-violet-700">Projected ARR</div>
                  <div className="text-2xl font-black text-violet-950 mt-1 tabular-nums">
                    {formatINR(stats?.arr ?? 0)}
                  </div>
                </div>
                <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-violet-600 to-purple-700 text-white flex items-center justify-center shadow-md shadow-violet-500/20 shrink-0">
                  <TrendingUp className="w-5 h-5" />
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden flex flex-col">
              <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-[#F8FAFF]">
                <div>
                  <h3 className="text-base font-extrabold text-[#0B1F54]">SaaS Subscription Invoices</h3>
                  <p className="text-xs text-slate-500">
                    Verified payment ledger across all client campuses
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/saas-admin/payments/new')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0E2666] hover:bg-[#0B1F54] text-white text-sm font-bold shadow-xs transition cursor-pointer"
                >
                  <Plus className="w-4 h-4 text-[#F5C542]" />
                  Record New Payment
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#0B2B5E] text-white text-[11px] font-bold uppercase tracking-wider">
                      <th className="py-3.5 px-4">Invoice No</th>
                      <th className="py-3.5 px-4">School Tenant</th>
                      <th className="py-3.5 px-4">Plan &amp; Cycle</th>
                      <th className="py-3.5 px-4">Method &amp; Ref</th>
                      <th className="py-3.5 px-4">Validity Period</th>
                      <th className="py-3.5 px-4">Amount</th>
                      <th className="py-3.5 px-4 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {invoices.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-12 text-center text-slate-500">
                          <Receipt className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                          <p className="font-semibold text-slate-700">No invoices recorded yet</p>
                          <p className="text-xs mt-1">Record subscription payments from client schools here.</p>
                        </td>
                      </tr>
                    ) : (
                      invoices.map((inv) => (
                        <tr key={inv.id} className="hover:bg-blue-50/35 transition">
                          <td className="py-3.5 px-4 font-mono font-bold text-[#0E2666] text-xs">{inv.invoiceNo}</td>
                          <td className="py-3.5 px-4 font-bold text-slate-900">{inv.schoolName}</td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2">
                              {getPlanBadge(inv.planCode)}
                              <span className="text-xs text-slate-500">{inv.billingCycle}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-600">
                            <span className="font-semibold text-slate-800">{inv.paymentMethod}</span>
                            {inv.transactionRef && <span className="block text-slate-400">{inv.transactionRef}</span>}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-slate-600">
                            {formatDate(inv.periodStart)} — {formatDate(inv.periodEnd)}
                          </td>
                          <td className="py-3.5 px-4 font-black text-slate-900 tabular-nums">{formatINR(inv.amount)}</td>
                          <td className="py-3.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => printSaasInvoiceReceipt(inv)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#EEF3FF] hover:bg-blue-100 text-[#0E2666] border border-blue-200 text-xs font-bold transition cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              Print
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* SECTION 6: ACTIVITY AUDIT */}
        {activeSection === 'logs' && (
          <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden flex flex-col">
            <div className="px-5 py-4 bg-[#0B2B5E] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Activity className="w-4 h-4 text-[#F5C542]" />
                <h3 className="text-sm font-extrabold tracking-wide">SaaS Control Plane Audit Log</h3>
              </div>
              <span className="text-xs font-bold text-blue-200">{logs.length} Events</span>
            </div>

            <div className="p-5 flex-1">
              {logs.length === 0 ? (
                <p className="text-sm text-slate-500 py-8 text-center">No activity logged yet.</p>
              ) : (
                <div className="space-y-3">
                  {logs.map((log) => (
                    <div
                      key={log.id}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-4 rounded-xl bg-[#F8FAFF] border border-slate-200/90 hover:border-blue-300 transition"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-xl bg-[#EEF3FF] border border-blue-200 flex items-center justify-center text-[#0E2666] shrink-0 mt-0.5">
                          <Activity className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="px-2 py-0.5 rounded-md bg-white border border-blue-200 text-[11px] font-extrabold text-[#0E2666]">
                              {log.action}
                            </span>
                            <span className="font-extrabold text-sm text-slate-900">{log.schoolName}</span>
                          </div>
                          <p className="text-xs text-slate-600 mt-1">{log.details}</p>
                        </div>
                      </div>
                      <div className="text-right text-xs text-slate-500 shrink-0">
                        <div className="font-bold text-slate-800">{log.actorName}</div>
                        <div>{formatDate(log.createdAt)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* EDIT PLAN MODAL */}
      {editingPlan && (
        <div className="fixed inset-0 z-50 bg-blue-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-[#0B2B5E] to-[#133D87] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#F5C542]" />
                <h3 className="text-base font-extrabold">Edit Plan: {editingPlan.code}</h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingPlan(null)}
                className="p-1 text-blue-200 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSavePlan} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Plan Name</label>
                  <input
                    type="text"
                    value={planForm.name}
                    onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Tagline</label>
                  <input
                    type="text"
                    value={planForm.tagline}
                    onChange={(e) => setPlanForm({ ...planForm, tagline: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Monthly (₹)</label>
                  <input
                    type="number"
                    value={planForm.monthlyPrice}
                    onChange={(e) => setPlanForm({ ...planForm, monthlyPrice: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Annual (₹)</label>
                  <input
                    type="number"
                    value={planForm.annualPrice}
                    onChange={(e) => setPlanForm({ ...planForm, annualPrice: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Max Students</label>
                  <input
                    type="number"
                    value={planForm.maxStudents}
                    onChange={(e) => setPlanForm({ ...planForm, maxStudents: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Max Staff</label>
                  <input
                    type="number"
                    value={planForm.maxStaff}
                    onChange={(e) => setPlanForm({ ...planForm, maxStaff: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Features (one per line)</label>
                <textarea
                  rows={5}
                  value={planForm.featuresText}
                  onChange={(e) => setPlanForm({ ...planForm, featuresText: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>
              <label className="flex items-center gap-2 text-sm font-semibold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={planForm.isPopular}
                  onChange={(e) => setPlanForm({ ...planForm, isPopular: e.target.checked })}
                />
                Highlight as &quot;Most Popular&quot;
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingPlan(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingPlan}
                  className="px-5 py-2 rounded-xl bg-[#0E2666] hover:bg-[#0B1F54] text-white text-sm font-bold cursor-pointer"
                >
                  {submittingPlan ? 'Saving...' : 'Update Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT ADMIN CREDENTIALS MODAL (USERNAME / EMAIL, NAME & PASSWORD) */}
      {resetPassSchool && (
        <div className="fixed inset-0 z-50 bg-blue-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-3.5 bg-gradient-to-r from-[#0B2B5E] to-[#133D87] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#F5C542]" />
                <h3 className="text-sm font-extrabold">Update Admin Credentials</h3>
              </div>
              <button
                type="button"
                onClick={() => setResetPassSchool(null)}
                className="p-1 text-blue-200 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs">
                <div className="font-extrabold text-slate-900">{resetPassSchool.schoolName}</div>
                <div className="text-slate-500 mt-0.5">
                  School Code: <span className="font-mono font-bold text-[#0E2666]">{resetPassSchool.schoolCode}</span>
                </div>
              </div>
              <form onSubmit={handleResetPassword} className="space-y-3.5">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Admin Login Email / Username *
                  </label>
                  <input
                    type="email"
                    value={newAdminEmail}
                    onChange={(e) => setNewAdminEmail(e.target.value)}
                    placeholder={`admin.${resetPassSchool.schoolCode.toLowerCase()}@jyschool.com`}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Admin Display Name
                  </label>
                  <input
                    type="text"
                    value={newAdminName}
                    onChange={(e) => setNewAdminName(e.target.value)}
                    placeholder="e.g. Principal / School Admin"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      New Password (Optional)
                    </label>
                    <button
                      type="button"
                      onClick={() => setNewAdminPassword(`${resetPassSchool.schoolCode}@2026`)}
                      className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                    >
                      Use {resetPassSchool.schoolCode}@2026
                    </button>
                  </div>
                  <input
                    type="text"
                    value={newAdminPassword}
                    onChange={(e) => setNewAdminPassword(e.target.value)}
                    placeholder="Leave blank to keep existing password (min 6 chars)"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>
                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setResetPassSchool(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingReset}
                    className="px-4 py-2 rounded-xl bg-[#0E2666] hover:bg-[#0B1F54] text-white text-sm font-bold cursor-pointer disabled:opacity-50"
                  >
                    {submittingReset ? 'Saving...' : 'Save Credentials'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* EXTEND TRIAL MODAL */}
      {extendTrialSchool && (
        <div className="fixed inset-0 z-50 bg-blue-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="px-5 py-3.5 bg-gradient-to-r from-[#0B2B5E] to-[#133D87] text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-[#F5C542]" />
                <h3 className="text-sm font-extrabold">Extend Free Trial</h3>
              </div>
              <button
                type="button"
                onClick={() => setExtendTrialSchool(null)}
                className="p-1 text-blue-200 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-xs text-slate-600">
                Add trial days for <strong>{extendTrialSchool.schoolName}</strong> ({extendTrialSchool.schoolCode}).
              </p>
              <form onSubmit={handleExtendTrial} className="space-y-4">
                <div className="grid grid-cols-3 gap-2">
                  {[7, 14, 30].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setExtendTrialDays(d)}
                      className={`py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                        extendTrialDays === d
                          ? 'bg-[#0E2666] text-white border-[#0E2666]'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      +{d} Days
                    </button>
                  ))}
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Custom Days</label>
                  <input
                    type="number"
                    min={1}
                    max={90}
                    value={extendTrialDays}
                    onChange={(e) => setExtendTrialDays(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                    required
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setExtendTrialSchool(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingExtend}
                    className="px-4 py-2 rounded-xl bg-[#0E2666] hover:bg-[#0B1F54] text-white text-sm font-bold cursor-pointer"
                  >
                    {submittingExtend ? 'Extending...' : `Extend +${extendTrialDays}d`}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SaasAdminPage;
