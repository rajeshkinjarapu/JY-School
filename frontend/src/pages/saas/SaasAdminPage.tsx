import React, { useEffect, useMemo, useState } from 'react';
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
  Eye,
  EyeOff,
  Globe,
  IndianRupee,
  KeyRound,
  Layers,
  Link2,
  Mail,
  MapPin,
  Phone,
  Plus,
  Printer,
  Receipt,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';

interface SaasPlan {
  id: string;
  code: string;
  name: string;
  tagline: string;
  monthlyPrice: number;
  annualPrice: number;
  maxStudents: number;
  maxStaff: number;
  features: string[];
  accentColor: string;
  isPopular: boolean;
  isActive: boolean;
}

interface SaasSchool {
  id: string;
  schoolCode: string;
  schoolName: string;
  tagline: string;
  boardType: string;
  city: string;
  state: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  customDomain: string;
  logoUrl: string;
  planCode: string;
  status: 'ACTIVE' | 'TRIAL' | 'SUSPENDED';
  maxStudents: number;
  currentStudents: number;
  monthlyFee: number;
  billingCycle: 'MONTHLY' | 'ANNUAL';
  trialEndsAt: string | null;
  subscriptionEndsAt: string | null;
  adminUserId: string | null;
  adminEmail: string;
  isPrimary: boolean;
  daysRemaining?: number | null;
  isExpired?: boolean;
  isExpiringSoon?: boolean;
  expiryDate?: string | null;
  createdAt: string;
}

interface SaasInvoice {
  id: string;
  invoiceNo: string;
  schoolId: string;
  schoolName: string;
  planCode: string;
  amount: number;
  billingCycle: string;
  paymentMethod: string;
  transactionRef: string;
  status: 'PAID' | 'PENDING' | 'FAILED';
  periodStart: string;
  periodEnd: string;
  notes: string;
  createdAt: string;
}

interface SaasActivityLog {
  id: string;
  schoolId: string | null;
  schoolName: string;
  action: string;
  details: string;
  actorName: string;
  createdAt: string;
}

interface SaasOverviewResponse {
  stats: {
    totalSchools: number;
    activeSchools: number;
    trialSchools: number;
    suspendedSchools: number;
    expiringSoonCount?: number;
    mrr: number;
    arr: number;
    totalPaidRevenue: number;
    totalAllocatedSeats: number;
    totalActiveStudents: number;
  };
  plans: SaasPlan[];
  schools: SaasSchool[];
  invoices: SaasInvoice[];
  activityLogs: SaasActivityLog[];
}

type ActiveTab = 'schools' | 'plans' | 'invoices' | 'logs';

function formatINR(val: number): string {
  return `₹${Number(val || 0).toLocaleString('en-IN')}`;
}

function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

function getStatusPill(status: string) {
  if (status === 'ACTIVE') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        Active Paid
      </span>
    );
  }
  if (status === 'TRIAL') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
        <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
        14-Day Trial
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
      <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
      Suspended
    </span>
  );
}

function getPlanBadge(code: string) {
  const upper = (code || 'PRO').toUpperCase();
  if (upper === 'AI') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-bold bg-violet-50 text-violet-700 border border-violet-200">
        <Sparkles className="w-3 h-3" />
        AI SUITE
      </span>
    );
  }
  if (upper === 'PRO') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
        GROWTH PRO
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-bold bg-sky-50 text-sky-700 border border-sky-200">
      STARTER
    </span>
  );
}

export const SaasAdminPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [data, setData] = useState<SaasOverviewResponse | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('schools');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'TRIAL' | 'EXPIRING' | 'SUSPENDED'>('ALL');
  const [planFilter, setPlanFilter] = useState<string>('ALL');

  // Modals
  const [showSchoolModal, setShowSchoolModal] = useState(false);
  const [editingSchool, setEditingSchool] = useState<SaasSchool | null>(null);
  const [submittingSchool, setSubmittingSchool] = useState(false);
  const [showAdminPass, setShowAdminPass] = useState(false);

  const [createdCredentials, setCreatedCredentials] = useState<{
    schoolName: string;
    schoolCode: string;
    email: string;
    password: string;
  } | null>(null);

  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [submittingInvoice, setSubmittingInvoice] = useState(false);

  const [editingPlan, setEditingPlan] = useState<SaasPlan | null>(null);
  const [submittingPlan, setSubmittingPlan] = useState(false);

  const [resetPassSchool, setResetPassSchool] = useState<SaasSchool | null>(null);
  const [newAdminPassword, setNewAdminPassword] = useState('');
  const [submittingReset, setSubmittingReset] = useState(false);

  const [extendTrialSchool, setExtendTrialSchool] = useState<SaasSchool | null>(null);
  const [extendTrialDays, setExtendTrialDays] = useState<number>(14);
  const [submittingExtend, setSubmittingExtend] = useState(false);

  // School Form State
  const [schoolForm, setSchoolForm] = useState({
    schoolCode: '',
    schoolName: '',
    tagline: '',
    boardType: 'CBSE / State',
    city: '',
    state: 'Andhra Pradesh',
    contactName: '',
    contactPhone: '',
    contactEmail: '',
    customDomain: '',
    planCode: 'PRO',
    status: 'TRIAL' as 'ACTIVE' | 'TRIAL' | 'SUSPENDED',
    billingCycle: 'MONTHLY' as 'MONTHLY' | 'ANNUAL',
    trialDays: 14,
    maxStudents: 1500,
    monthlyFee: 3999,
    createAdminAccount: true,
    adminName: '',
    adminEmail: '',
    adminPassword: '',
  });

  // Invoice Form State
  const [invoiceForm, setInvoiceForm] = useState({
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
      if (statusFilter === 'EXPIRING') {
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
  }, [schools, searchQuery, statusFilter, planFilter]);

  const openOnboardModal = () => {
    const defaultPlan = plans.find((p) => p.code === 'PRO') || plans[0];
    setEditingSchool(null);
    setSchoolForm({
      schoolCode: '',
      schoolName: '',
      tagline: '',
      boardType: 'CBSE / State',
      city: '',
      state: 'Andhra Pradesh',
      contactName: '',
      contactPhone: '',
      contactEmail: '',
      customDomain: '',
      planCode: defaultPlan?.code || 'PRO',
      status: 'TRIAL',
      billingCycle: 'MONTHLY',
      trialDays: 14,
      maxStudents: defaultPlan?.maxStudents || 1500,
      monthlyFee: defaultPlan?.monthlyPrice || 3999,
      createAdminAccount: true,
      adminName: '',
      adminEmail: '',
      adminPassword: '',
    });
    setShowSchoolModal(true);
  };

  const openEditSchoolModal = (school: SaasSchool) => {
    setEditingSchool(school);
    setSchoolForm({
      schoolCode: school.schoolCode,
      schoolName: school.schoolName,
      tagline: school.tagline || '',
      boardType: school.boardType || 'CBSE / State',
      city: school.city || '',
      state: school.state || '',
      contactName: school.contactName || '',
      contactPhone: school.contactPhone || '',
      contactEmail: school.contactEmail || '',
      customDomain: school.customDomain || '',
      planCode: school.planCode || 'PRO',
      status: school.status,
      billingCycle: school.billingCycle || 'MONTHLY',
      trialDays: 14,
      maxStudents: school.maxStudents,
      monthlyFee: school.monthlyFee,
      createAdminAccount: false,
      adminName: '',
      adminEmail: school.adminEmail || '',
      adminPassword: '',
    });
    setShowSchoolModal(true);
  };

  const handleSaveSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!schoolForm.schoolName.trim()) {
      toast.error('Please enter school name');
      return;
    }
    if (!editingSchool && schoolForm.schoolCode.trim().length < 2) {
      toast.error('Enter a short school code (e.g. VIKAS, SVPS)');
      return;
    }

    try {
      setSubmittingSchool(true);
      if (editingSchool) {
        await api.put(`/api/saas/schools/${editingSchool.id}`, {
          schoolName: schoolForm.schoolName,
          tagline: schoolForm.tagline,
          boardType: schoolForm.boardType,
          city: schoolForm.city,
          state: schoolForm.state,
          contactName: schoolForm.contactName,
          contactPhone: schoolForm.contactPhone,
          contactEmail: schoolForm.contactEmail,
          customDomain: schoolForm.customDomain,
          planCode: schoolForm.planCode,
          billingCycle: schoolForm.billingCycle,
          maxStudents: Number(schoolForm.maxStudents),
          monthlyFee: Number(schoolForm.monthlyFee),
        });
        toast.success('School tenant updated');
        setShowSchoolModal(false);
      } else {
        const res = await api.post('/api/saas/schools', schoolForm);
        toast.success('New school onboarded successfully');
        setShowSchoolModal(false);
        if (res.data?.adminCredentials) {
          setCreatedCredentials({
            schoolName: schoolForm.schoolName,
            ...res.data.adminCredentials,
          });
        }
      }
      await fetchOverview(true);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save school');
    } finally {
      setSubmittingSchool(false);
    }
  };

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

  const openInvoiceModal = (preselectedSchool?: SaasSchool) => {
    const targetSchool = preselectedSchool || schools.find((s) => !s.isPrimary) || schools[0];
    const matchedPlan = plans.find((p) => p.code === (targetSchool?.planCode || 'PRO'));
    setInvoiceForm({
      schoolId: targetSchool?.id || '',
      planCode: targetSchool?.planCode || 'PRO',
      billingCycle: targetSchool?.billingCycle || 'MONTHLY',
      amount: targetSchool?.monthlyFee || matchedPlan?.monthlyPrice || 3999,
      paymentMethod: 'UPI',
      transactionRef: '',
      status: 'PAID',
      extendDays: targetSchool?.billingCycle === 'ANNUAL' ? 365 : 30,
      notes: '',
    });
    setShowInvoiceModal(true);
  };

  const handleRecordInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoiceForm.schoolId) {
      toast.error('Select a school tenant');
      return;
    }
    try {
      setSubmittingInvoice(true);
      await api.post('/api/saas/invoices', invoiceForm);
      toast.success('Subscription payment recorded');
      setShowInvoiceModal(false);
      await fetchOverview(true);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to record invoice');
    } finally {
      setSubmittingInvoice(false);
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

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetPassSchool) return;
    if (newAdminPassword.trim().length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }
    try {
      setSubmittingReset(true);
      await api.post(`/api/saas/schools/${resetPassSchool.id}/reset-password`, {
        password: newAdminPassword.trim(),
      });
      toast.success(`Admin password updated for ${resetPassSchool.schoolCode}`);
      setResetPassSchool(null);
      setNewAdminPassword('');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to reset password');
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

  const printInvoiceReceipt = (inv: SaasInvoice) => {
    const win = window.open('', '_blank', 'width=760,height=680');
    if (!win) {
      toast.error('Please allow popups to print receipt');
      return;
    }
    win.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${inv.invoiceNo} - SaaS Subscription Receipt</title>
          <style>
            body { font-family: 'Segoe UI', system-ui, sans-serif; background: #f8fafc; margin: 0; padding: 32px; color: #1e293b; }
            .card { max-width: 640px; margin: auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; padding: 32px; box-shadow: 0 4px 20px rgba(15,23,42,0.06); }
            .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #eff6ff; padding-bottom: 20px; margin-bottom: 24px; }
            .brand { font-size: 20px; font-weight: 800; color: #1e3a8a; }
            .sub { font-size: 12px; color: #64748b; margin-top: 4px; }
            .badge { background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; padding: 4px 12px; border-radius: 999px; font-size: 12px; font-weight: 700; }
            .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; }
            .label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; font-weight: 600; }
            .val { font-size: 14px; font-weight: 600; color: #0f172a; margin-top: 3px; }
            .amountBox { background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 12px; padding: 18px; display: flex; justify-content: space-between; align-items: center; }
            .amount { font-size: 26px; font-weight: 800; color: #1d4ed8; }
            .footer { margin-top: 28px; font-size: 12px; color: #64748b; text-align: center; border-top: 1px dashed #cbd5e1; padding-top: 16px; }
            @media print { body { background: #fff; padding: 0; } .card { box-shadow: none; border: none; } }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="header">
              <div>
                <div class="brand">JY School ERP — SaaS Platform</div>
                <div class="sub">Official Subscription & License Tax Receipt</div>
              </div>
              <span class="badge">${inv.status}</span>
            </div>
            <div class="grid">
              <div><div class="label">Invoice Number</div><div class="val">${inv.invoiceNo}</div></div>
              <div><div class="label">Issued Date</div><div class="val">${formatDate(inv.createdAt)}</div></div>
              <div><div class="label">Institution Name</div><div class="val">${inv.schoolName}</div></div>
              <div><div class="label">Subscription Tier</div><div class="val">${inv.planCode} (${inv.billingCycle})</div></div>
              <div><div class="label">Payment Method</div><div class="val">${inv.paymentMethod} ${inv.transactionRef ? '• ' + inv.transactionRef : ''}</div></div>
              <div><div class="label">Validity Period</div><div class="val">${formatDate(inv.periodStart)} — ${formatDate(inv.periodEnd)}</div></div>
            </div>
            <div class="amountBox">
              <div>
                <div class="label">Total Subscription Amount</div>
                <div class="sub">${inv.notes || 'Cloud ERP License & Support'}</div>
              </div>
              <div class="amount">${formatINR(inv.amount)}</div>
            </div>
            <div class="footer">Thank you for partnering with JY School ERP Cloud Platform.</div>
          </div>
          <script>window.onload = function(){ window.print(); }</script>
        </body>
      </html>
    `);
    win.document.close();
  };

  if (loading && !data) {
    return (
      <div className="min-h-full flex-1 bg-slate-50 flex flex-col">
        <PageHeader title="SaaS Command Center" icon={<Crown className="w-5 h-5 text-amber-300" />} />
        <div className="flex-1 flex items-center justify-center">
          <LoadingSpinner />
        </div>
      </div>
    );
  }

  const totalSeats = stats?.totalAllocatedSeats ?? 0;
  const activeStudents = stats?.totalActiveStudents ?? 0;
  const seatUtilPct = totalSeats > 0 ? Math.min(100, Math.round((activeStudents / totalSeats) * 100)) : 0;

  return (
    <div className="min-h-full flex-1 bg-slate-50 flex flex-col">
      <PageHeader
        title="SaaS Command Center"
        icon={<Crown className="w-5 h-5 text-amber-300" />}
        action={
          <div className="flex items-center gap-2">
            <button
              onClick={() => openInvoiceModal()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs sm:text-sm font-semibold border border-white/20 transition cursor-pointer"
            >
              <Receipt className="w-4 h-4" />
              <span className="hidden sm:inline">Record Payment</span>
            </button>
            <button
              onClick={openOnboardModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-900 text-xs sm:text-sm font-bold shadow-sm transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Onboard School</span>
            </button>
            <button
              onClick={() => fetchOverview(true)}
              disabled={refreshing}
              className="inline-flex items-center justify-center p-1.5 sm:px-3 sm:py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white border border-white/20 transition cursor-pointer"
              title="Refresh Data"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
          </div>
        }
      />

      <div className="flex-1 w-full px-3 sm:px-8 py-4 sm:py-5 flex flex-col gap-4">
        {/* Interactive Pastel KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          <button
            type="button"
            onClick={() => {
              setActiveTab('schools');
              setStatusFilter('ALL');
            }}
            className={`text-left rounded-2xl bg-gradient-to-br from-sky-50 via-white to-sky-50/40 border p-4 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition cursor-pointer ${
              activeTab === 'schools' && statusFilter === 'ALL'
                ? 'border-sky-300 ring-2 ring-sky-200/70'
                : 'border-sky-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-sky-700">Total Schools</span>
              <div className="w-9 h-9 rounded-xl bg-white border border-sky-200 flex items-center justify-center text-sky-600 shadow-xs">
                <Building2 className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="text-2xl font-extrabold text-slate-900">{stats?.totalSchools ?? 0}</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100/80 text-sky-800">
                {seatUtilPct}% capacity
              </span>
            </div>
            <p className="text-xs text-sky-800/80 mt-1 font-medium">
              {activeStudents.toLocaleString('en-IN')} / {totalSeats.toLocaleString('en-IN')} student seats
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('schools');
              setStatusFilter('ACTIVE');
            }}
            className={`text-left rounded-2xl bg-gradient-to-br from-emerald-50 via-white to-emerald-50/40 border p-4 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition cursor-pointer ${
              activeTab === 'schools' && statusFilter === 'ACTIVE'
                ? 'border-emerald-400 ring-2 ring-emerald-200/70'
                : 'border-emerald-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Active Paid</span>
              <div className="w-9 h-9 rounded-xl bg-white border border-emerald-200 flex items-center justify-center text-emerald-600 shadow-xs">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="text-2xl font-extrabold text-slate-900">{stats?.activeSchools ?? 0}</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100/80 text-emerald-800">
                Verified
              </span>
            </div>
            <p className="text-xs text-emerald-800/80 mt-1 font-medium">Live paying institutions</p>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('schools');
              setStatusFilter('TRIAL');
            }}
            className={`text-left rounded-2xl bg-gradient-to-br from-amber-50 via-white to-amber-50/40 border p-4 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition cursor-pointer ${
              activeTab === 'schools' && statusFilter === 'TRIAL'
                ? 'border-amber-400 ring-2 ring-amber-200/70'
                : 'border-amber-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">14-Day Trials</span>
              <div className="w-9 h-9 rounded-xl bg-white border border-amber-200 flex items-center justify-center text-amber-600 shadow-xs">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="text-2xl font-extrabold text-slate-900">{stats?.trialSchools ?? 0}</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100/80 text-amber-800">
                Pipeline
              </span>
            </div>
            <p className="text-xs text-amber-800/80 mt-1 font-medium">Evaluation pipeline</p>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('invoices')}
            className={`text-left rounded-2xl bg-gradient-to-br from-indigo-50 via-white to-indigo-50/40 border p-4 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition cursor-pointer ${
              activeTab === 'invoices'
                ? 'border-indigo-400 ring-2 ring-indigo-200/70'
                : 'border-indigo-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-700">Monthly Revenue</span>
              <div className="w-9 h-9 rounded-xl bg-white border border-indigo-200 flex items-center justify-center text-indigo-600 shadow-xs">
                <IndianRupee className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="text-2xl font-extrabold text-slate-900">{formatINR(stats?.mrr ?? 0)}</span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100/80 text-indigo-800">
                MRR
              </span>
            </div>
            <p className="text-xs text-indigo-800/80 mt-1 font-medium truncate">
              ARR {formatINR(stats?.arr ?? 0)} • Collected {formatINR(stats?.totalPaidRevenue ?? 0)}
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('schools');
              setStatusFilter('SUSPENDED');
            }}
            className={`text-left rounded-2xl bg-gradient-to-br from-rose-50 via-white to-rose-50/40 border p-4 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition cursor-pointer ${
              activeTab === 'schools' && statusFilter === 'SUSPENDED'
                ? 'border-rose-400 ring-2 ring-rose-200/70'
                : 'border-rose-200'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-rose-700">Suspended</span>
              <div className="w-9 h-9 rounded-xl bg-white border border-rose-200 flex items-center justify-center text-rose-600 shadow-xs">
                <Ban className="w-4 h-4" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline justify-between gap-2">
              <span className="text-2xl font-extrabold text-slate-900">{stats?.suspendedSchools ?? 0}</span>
              {(stats?.expiringSoonCount ?? 0) > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-700">
                  {stats?.expiringSoonCount} alert
                </span>
              )}
            </div>
            <p className="text-xs text-rose-800/80 mt-1 font-medium">Locked / expired tenants</p>
          </button>
        </div>

        {/* Navigation Segmented Pills (Single-Row Desktop Layout) */}
        <div className="bg-white border border-slate-200 rounded-2xl px-2.5 py-2 shadow-sm flex flex-wrap xl:flex-nowrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'schools', label: 'Schools Directory', count: schools.length, icon: Building2 },
              { id: 'plans', label: 'Plans & Pricing', count: plans.length, icon: Layers },
              { id: 'invoices', label: 'Billing & Invoices', count: invoices.length, icon: Receipt },
              { id: 'logs', label: 'Activity Audit', count: logs.length, icon: Activity },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as ActiveTab)}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                      isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="hidden md:inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700 whitespace-nowrap shrink-0">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Trial &amp; Expiry Enforcement Active • Flagship SVJY Exempt</span>
          </div>
        </div>

        {/* TAB 1: SCHOOLS DIRECTORY */}
        {activeTab === 'schools' && (
          <div className="flex-1 flex flex-col gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex-1 flex flex-col justify-between">
              <div>
                <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-slate-50/70">
                  <div className="relative flex-1 max-w-lg">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search school name, code, city, phone or admin email..."
                      className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {(['ALL', 'ACTIVE', 'TRIAL', 'EXPIRING', 'SUSPENDED'] as const).map((st) => (
                      <button
                        key={st}
                        onClick={() => setStatusFilter(st)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                          statusFilter === st
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <span>{st === 'ALL' ? 'All Statuses' : st === 'EXPIRING' ? 'Expiring / Expired' : st}</span>
                        {st === 'EXPIRING' && (stats?.expiringSoonCount ?? 0) > 0 && (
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
                      className="px-3 py-1.5 rounded-xl text-xs font-semibold border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                    >
                      <option value="ALL">All Plans</option>
                      {plans.map((p) => (
                        <option key={p.code} value={p.code}>
                          {p.name} ({p.code})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#EFF6FF] border-b border-blue-100 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    <th className="py-3.5 px-4">Institution & Code</th>
                    <th className="py-3.5 px-4">Plan & Seat Usage</th>
                    <th className="py-3.5 px-4">Status & Validity</th>
                    <th className="py-3.5 px-4">Contact & Tenant Login</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filteredSchools.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-12 text-center text-slate-500">
                        <Building2 className="w-10 h-10 mx-auto text-slate-300 mb-2" />
                        <p className="font-semibold text-slate-700">No matching schools found</p>
                        <p className="text-xs mt-1">Click &quot;Onboard School&quot; to register a new client institution.</p>
                      </td>
                    </tr>
                  ) : (
                    filteredSchools.map((s) => {
                      const usagePct = s.maxStudents > 0 ? Math.min(100, Math.round((s.currentStudents / s.maxStudents) * 100)) : 0;
                      const initials = s.schoolName
                        .split(' ')
                        .filter(Boolean)
                        .slice(0, 2)
                        .map((w) => w[0])
                        .join('')
                        .toUpperCase();

                      return (
                        <tr key={s.id} className="hover:bg-slate-50/80 transition">
                          <td className="py-3.5 px-4">
                            <div className="flex items-start gap-3">
                              <div
                                className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm shrink-0 border ${
                                  s.isPrimary
                                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                                    : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                }`}
                              >
                                {initials || 'SC'}
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-bold text-slate-900">{s.schoolName}</span>
                                  <button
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
                                    <span className="inline-flex items-center gap-1 text-indigo-600 font-medium">
                                      <Globe className="w-3 h-3" />
                                      {s.customDomain}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="space-y-1.5 min-w-[180px]">
                              <div className="flex items-center justify-between gap-2">
                                {getPlanBadge(s.planCode)}
                                <span className="text-xs font-bold text-slate-800">
                                  {formatINR(s.monthlyFee)}/mo
                                </span>
                              </div>
                              <div>
                                <div className="flex justify-between text-[11px] text-slate-500 mb-1">
                                  <span className="inline-flex items-center gap-1">
                                    <Users className="w-3 h-3" />
                                    {s.currentStudents} / {s.maxStudents} seats
                                  </span>
                                  <span>{usagePct}%</span>
                                </div>
                                <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                                  <div
                                    className={`h-full rounded-full ${
                                      usagePct > 90
                                        ? 'bg-rose-500'
                                        : usagePct > 70
                                        ? 'bg-amber-500'
                                        : 'bg-indigo-500'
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
                              <div className="font-semibold text-slate-800">{s.contactName || '—'}</div>
                              {s.contactPhone && (
                                <div className="text-slate-600 flex items-center gap-1">
                                  <Phone className="w-3 h-3 text-slate-400" />
                                  {s.contactPhone}
                                </div>
                              )}
                              {s.adminEmail && (
                                <button
                                  onClick={() => copyText(s.adminEmail, 'Admin Email')}
                                  className="text-indigo-600 hover:text-indigo-800 flex items-center gap-1 font-medium cursor-pointer"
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
                                  onClick={() => handleToggleStatus(s, 'ACTIVE')}
                                  className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold transition cursor-pointer"
                                  title="Activate Subscription"
                                >
                                  Activate
                                </button>
                              ) : !s.isPrimary ? (
                                <button
                                  onClick={() => handleToggleStatus(s, 'SUSPENDED')}
                                  className="px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold transition cursor-pointer"
                                  title="Suspend School"
                                >
                                  Suspend
                                </button>
                              ) : null}

                              <button
                                onClick={() =>
                                  copyText(
                                    `${window.location.origin}/login?school=${encodeURIComponent(s.schoolCode)}`,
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
                                onClick={() => openInvoiceModal(s)}
                                className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 transition cursor-pointer"
                                title={s.status === 'TRIAL' ? 'Convert Trial to Paid / Record Payment' : 'Record Payment / Renew'}
                              >
                                <CreditCard className="w-4 h-4" />
                              </button>

                              {s.adminUserId && (
                                <button
                                  onClick={() => {
                                    setResetPassSchool(s);
                                    setNewAdminPassword(`${s.schoolCode}@2026`);
                                  }}
                                  className="p-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 transition cursor-pointer"
                                  title="Reset Tenant Admin Password"
                                >
                                  <KeyRound className="w-4 h-4" />
                                </button>
                              )}

                              <button
                                onClick={() => openEditSchoolModal(s)}
                                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition cursor-pointer"
                                title="Edit School"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>

                              {!s.isPrimary && (
                                <button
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
                    })
                  )}
                  </tbody>
                </table>
              </div>
              </div>

              <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
                <div className="flex items-center gap-2 font-medium">
                  <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
                  <span>
                    Showing <strong className="text-slate-900">{filteredSchools.length}</strong> of{' '}
                    <strong className="text-slate-900">{schools.length}</strong> client institutions
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="hidden sm:inline text-slate-500">
                    Share branded login links via <code className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-indigo-700 font-mono text-[11px]">/login?school=CODE</code>
                  </span>
                  <button
                    type="button"
                    onClick={openOnboardModal}
                    className="inline-flex items-center gap-1 font-bold text-indigo-700 hover:text-indigo-900 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add New Client School
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom Executive Overview Strip — Subscription Plans & Live Activity */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
              <div className="xl:col-span-7 bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600">
                      <Layers className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Active Subscription Plans</h3>
                      <p className="text-[11px] text-slate-500">Live tiers &amp; tenant distribution</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('plans')}
                    className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-xl border border-indigo-200 transition cursor-pointer"
                  >
                    <span>Manage Plans</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {plans.map((p) => {
                    const count = schools.filter((s) => s.planCode === p.code).length;
                    return (
                      <div
                        key={p.id}
                        className={`rounded-xl p-3.5 border transition ${
                          p.isPopular
                            ? 'bg-indigo-50/40 border-indigo-200'
                            : 'bg-slate-50/70 border-slate-200/80'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          {getPlanBadge(p.code)}
                          <span className="text-[11px] font-bold text-slate-600">
                            {count} {count === 1 ? 'school' : 'schools'}
                          </span>
                        </div>
                        <div className="mt-2.5 flex items-baseline gap-1">
                          <span className="text-lg font-extrabold text-slate-900">{formatINR(p.monthlyPrice)}</span>
                          <span className="text-[11px] text-slate-500 font-medium">/ mo</span>
                        </div>
                        <div className="text-[11px] text-slate-600 mt-1 font-medium">
                          {p.maxStudents.toLocaleString('en-IN')} students • {p.maxStaff} staff
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600">
                      <Activity className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Recent Platform Activity</h3>
                      <p className="text-[11px] text-slate-500">Latest SaaS owner control actions</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('logs')}
                    className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-xl border border-slate-200 transition cursor-pointer"
                  >
                    <span>Full Audit</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {logs.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center py-6 text-xs text-slate-500">
                    No activity recorded yet.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {logs.slice(0, 3).map((log) => (
                      <div
                        key={log.id}
                        className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-slate-50/80 border border-slate-200/80"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-bold text-indigo-700 shrink-0">
                              {log.action}
                            </span>
                            <span className="text-xs font-bold text-slate-900 truncate">{log.schoolName}</span>
                          </div>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">{log.details}</p>
                        </div>
                        <span className="text-[11px] font-medium text-slate-500 shrink-0">
                          {formatDate(log.createdAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: PLANS & PRICING */}
        {activeTab === 'plans' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {plans.map((plan) => {
              const subscriberCount = schools.filter((s) => s.planCode === plan.code).length;
              return (
                <div
                  key={plan.id}
                  className={`relative bg-white rounded-2xl border p-6 shadow-sm flex flex-col justify-between transition hover:shadow-md ${
                    plan.isPopular ? 'border-indigo-300 ring-2 ring-indigo-500/10' : 'border-slate-200'
                  }`}
                >
                  {plan.isPopular && (
                    <span className="absolute -top-3 right-5 px-3 py-1 rounded-full bg-indigo-600 text-white text-[11px] font-bold uppercase tracking-wider shadow-sm">
                      Most Popular
                    </span>
                  )}

                  <div>
                    <div className="flex items-center justify-between gap-2">
                      {getPlanBadge(plan.code)}
                      <span className="text-xs font-semibold text-slate-500">
                        {subscriberCount} school{subscriberCount === 1 ? '' : 's'}
                      </span>
                    </div>

                    <h3 className="mt-3 text-xl font-extrabold text-slate-900">{plan.name}</h3>
                    <p className="text-xs text-slate-500 mt-1 min-h-[32px]">{plan.tagline}</p>

                    <div className="mt-5 p-4 rounded-xl bg-slate-50 border border-slate-200/80">
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl font-black text-slate-900">{formatINR(plan.monthlyPrice)}</span>
                        <span className="text-xs font-semibold text-slate-500">/ month</span>
                      </div>
                      <div className="text-xs text-indigo-700 font-semibold mt-1">
                        Annual Plan: {formatINR(plan.annualPrice)} / year (2 months free)
                      </div>
                      <div className="mt-3 pt-3 border-t border-slate-200 grid grid-cols-2 gap-2 text-xs text-slate-700 font-semibold">
                        <div>Up to {plan.maxStudents.toLocaleString('en-IN')} Students</div>
                        <div>Up to {plan.maxStaff} Staff</div>
                      </div>
                    </div>

                    <ul className="mt-5 space-y-2.5">
                      {(plan.features || []).map((feat, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700">
                          <Check className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    onClick={() => openPlanEditor(plan)}
                    className="mt-6 w-full py-2.5 px-4 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-semibold text-sm flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                    Edit Pricing &amp; Limits
                  </button>
                </div>
              );
            })}
          </div>
        )}

        {/* TAB 3: BILLING & INVOICES */}
        {activeTab === 'invoices' && (
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden flex-1 flex flex-col">
            <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/60">
              <div>
                <h3 className="text-base font-bold text-slate-900">SaaS Subscription Invoices</h3>
                <p className="text-xs text-slate-500">
                  Total Paid Revenue: <strong className="text-emerald-700">{formatINR(stats?.totalPaidRevenue ?? 0)}</strong>
                </p>
              </div>
              <button
                onClick={() => openInvoiceModal()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-xs transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Record New Payment
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#EFF6FF] border-b border-blue-100 text-[11px] font-bold uppercase tracking-wider text-slate-600">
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
                      <tr key={inv.id} className="hover:bg-slate-50/80 transition">
                        <td className="py-3.5 px-4 font-mono font-bold text-indigo-700 text-xs">{inv.invoiceNo}</td>
                        <td className="py-3.5 px-4 font-semibold text-slate-900">{inv.schoolName}</td>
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
                        <td className="py-3.5 px-4 font-bold text-slate-900">{formatINR(inv.amount)}</td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            onClick={() => printInvoiceReceipt(inv)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer"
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

              <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
                <div className="flex items-center gap-2 font-medium">
                  <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" />
                  <span>
                    Showing <strong className="text-slate-900">{filteredSchools.length}</strong> of{' '}
                    <strong className="text-slate-900">{schools.length}</strong> client institutions
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="hidden sm:inline text-slate-500">
                    Share branded login links via <code className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-indigo-700 font-mono text-[11px]">/login?school=CODE</code>
                  </span>
                  <button
                    type="button"
                    onClick={openOnboardModal}
                    className="inline-flex items-center gap-1 font-bold text-indigo-700 hover:text-indigo-900 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Add New Client School
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom Executive Overview Strip — Subscription Plans & Live Activity */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
              <div className="xl:col-span-7 bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600">
                      <Layers className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Active Subscription Plans</h3>
                      <p className="text-[11px] text-slate-500">Live tiers &amp; tenant distribution</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('plans')}
                    className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 px-3 py-1.5 rounded-xl border border-indigo-200 transition cursor-pointer"
                  >
                    <span>Manage Plans</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {plans.map((p) => {
                    const count = schools.filter((s) => s.planCode === p.code).length;
                    return (
                      <div
                        key={p.id}
                        className={`rounded-xl p-3.5 border transition ${
                          p.isPopular
                            ? 'bg-indigo-50/40 border-indigo-200'
                            : 'bg-slate-50/70 border-slate-200/80'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          {getPlanBadge(p.code)}
                          <span className="text-[11px] font-bold text-slate-600">
                            {count} {count === 1 ? 'school' : 'schools'}
                          </span>
                        </div>
                        <div className="mt-2.5 flex items-baseline gap-1">
                          <span className="text-lg font-extrabold text-slate-900">{formatINR(p.monthlyPrice)}</span>
                          <span className="text-[11px] text-slate-500 font-medium">/ mo</span>
                        </div>
                        <div className="text-[11px] text-slate-600 mt-1 font-medium">
                          {p.maxStudents.toLocaleString('en-IN')} students • {p.maxStaff} staff
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="xl:col-span-5 bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600">
                      <Activity className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">Recent Platform Activity</h3>
                      <p className="text-[11px] text-slate-500">Latest SaaS owner control actions</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab('logs')}
                    className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-3 py-1.5 rounded-xl border border-slate-200 transition cursor-pointer"
                  >
                    <span>Full Audit</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {logs.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center py-6 text-xs text-slate-500">
                    No activity recorded yet.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {logs.slice(0, 3).map((log) => (
                      <div
                        key={log.id}
                        className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl bg-slate-50/80 border border-slate-200/80"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-bold text-indigo-700 shrink-0">
                              {log.action}
                            </span>
                            <span className="text-xs font-bold text-slate-900 truncate">{log.schoolName}</span>
                          </div>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">{log.details}</p>
                        </div>
                        <span className="text-[11px] font-medium text-slate-500 shrink-0">
                          {formatDate(log.createdAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: ACTIVITY AUDIT */}
        {activeTab === 'logs' && (
          <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-5 flex-1">
            <h3 className="text-base font-bold text-slate-900 mb-4">SaaS Control Plane Audit Log</h3>
            {logs.length === 0 ? (
              <p className="text-sm text-slate-500 py-8 text-center">No activity logged yet.</p>
            ) : (
              <div className="space-y-3">
                {logs.map((log) => (
                  <div
                    key={log.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-xl bg-slate-50 border border-slate-200/80"
                  >
                    <div className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-lg bg-indigo-50 border border-indigo-200 flex items-center justify-center text-indigo-600 shrink-0 mt-0.5">
                        <Activity className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[11px] font-bold text-indigo-700">
                            {log.action}
                          </span>
                          <span className="font-bold text-sm text-slate-900">{log.schoolName}</span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1">{log.details}</p>
                      </div>
                    </div>
                    <div className="text-right text-xs text-slate-500 shrink-0">
                      <div className="font-semibold text-slate-700">{log.actorName}</div>
                      <div>{formatDate(log.createdAt)}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ONBOARD / EDIT SCHOOL MODAL */}
      {showSchoolModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-2xl overflow-hidden my-auto">
            <div className="px-6 py-4 bg-[#EFF6FF] border-b border-blue-100 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Building2 className="w-5 h-5 text-indigo-600" />
                <h2 className="text-lg font-bold text-slate-900">
                  {editingSchool ? `Edit ${editingSchool.schoolName}` : 'Onboard New Client School'}
                </h2>
              </div>
              <button
                onClick={() => setShowSchoolModal(false)}
                className="p-1.5 rounded-lg hover:bg-blue-100 text-slate-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSchool} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">School Code *</label>
                  <input
                    type="text"
                    disabled={!!editingSchool}
                    value={schoolForm.schoolCode}
                    onChange={(e) =>
                      setSchoolForm({
                        ...schoolForm,
                        schoolCode: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''),
                      })
                    }
                    placeholder="e.g. VIKAS01"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono font-bold uppercase disabled:bg-slate-100"
                    required
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">School Name *</label>
                  <input
                    type="text"
                    value={schoolForm.schoolName}
                    onChange={(e) => setSchoolForm({ ...schoolForm, schoolName: e.target.value })}
                    placeholder="e.g. Vikas High School"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Board / Type</label>
                  <input
                    type="text"
                    value={schoolForm.boardType}
                    onChange={(e) => setSchoolForm({ ...schoolForm, boardType: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">City</label>
                  <input
                    type="text"
                    value={schoolForm.city}
                    onChange={(e) => setSchoolForm({ ...schoolForm, city: e.target.value })}
                    placeholder="Visakhapatnam"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">State</label>
                  <input
                    type="text"
                    value={schoolForm.state}
                    onChange={(e) => setSchoolForm({ ...schoolForm, state: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-2">Subscription Plan</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {plans.map((p) => {
                    const selected = schoolForm.planCode === p.code;
                    return (
                      <button
                        type="button"
                        key={p.code}
                        onClick={() =>
                          setSchoolForm({
                            ...schoolForm,
                            planCode: p.code,
                            maxStudents: p.maxStudents,
                            monthlyFee: p.monthlyPrice,
                          })
                        }
                        className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                          selected
                            ? 'bg-indigo-50 border-indigo-500 ring-2 ring-indigo-500/20'
                            : 'bg-white border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <div className="text-xs font-bold text-indigo-700">{p.code}</div>
                        <div className="text-sm font-bold text-slate-900">{p.name}</div>
                        <div className="text-xs text-slate-600 mt-1">
                          {formatINR(p.monthlyPrice)}/mo • {p.maxStudents} seats
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                {!editingSchool && (
                  <div>
                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Initial Status</label>
                    <select
                      value={schoolForm.status}
                      onChange={(e) => setSchoolForm({ ...schoolForm, status: e.target.value as any })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                    >
                      <option value="TRIAL">14-Day Trial</option>
                      <option value="ACTIVE">Active Paid</option>
                    </select>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Billing Cycle</label>
                  <select
                    value={schoolForm.billingCycle}
                    onChange={(e) => setSchoolForm({ ...schoolForm, billingCycle: e.target.value as any })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                  >
                    <option value="MONTHLY">Monthly</option>
                    <option value="ANNUAL">Annual</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Monthly Fee (₹)</label>
                  <input
                    type="number"
                    value={schoolForm.monthlyFee}
                    onChange={(e) => setSchoolForm({ ...schoolForm, monthlyFee: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Max Students</label>
                  <input
                    type="number"
                    value={schoolForm.maxStudents}
                    onChange={(e) => setSchoolForm({ ...schoolForm, maxStudents: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Principal / Contact Name</label>
                  <input
                    type="text"
                    value={schoolForm.contactName}
                    onChange={(e) => setSchoolForm({ ...schoolForm, contactName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Phone Number</label>
                  <input
                    type="text"
                    value={schoolForm.contactPhone}
                    onChange={(e) => setSchoolForm({ ...schoolForm, contactPhone: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Custom Portal URL</label>
                  <input
                    type="text"
                    value={schoolForm.customDomain}
                    onChange={(e) => setSchoolForm({ ...schoolForm, customDomain: e.target.value })}
                    placeholder="vikas.jyschool.com"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              {!editingSchool && (
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                  <label className="flex items-center gap-2 text-sm font-bold text-slate-800 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={schoolForm.createAdminAccount}
                      onChange={(e) => setSchoolForm({ ...schoolForm, createAdminAccount: e.target.checked })}
                      className="rounded border-slate-300 text-indigo-600"
                    />
                    Auto-create Tenant School Admin Login
                  </label>

                  {schoolForm.createAdminAccount && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Admin Email</label>
                        <input
                          type="email"
                          value={schoolForm.adminEmail}
                          onChange={(e) => setSchoolForm({ ...schoolForm, adminEmail: e.target.value })}
                          placeholder={
                            schoolForm.schoolCode
                              ? `admin.${schoolForm.schoolCode.toLowerCase()}@jyschool.com`
                              : 'admin.school@jyschool.com'
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Initial Password</label>
                        <div className="relative">
                          <input
                            type={showAdminPass ? 'text' : 'password'}
                            value={schoolForm.adminPassword}
                            onChange={(e) => setSchoolForm({ ...schoolForm, adminPassword: e.target.value })}
                            placeholder={schoolForm.schoolCode ? `${schoolForm.schoolCode}@2026` : 'Auto-generated'}
                            className="w-full px-3 py-2 pr-9 rounded-xl border border-slate-200 bg-white text-sm"
                          />
                          <button
                            type="button"
                            onClick={() => setShowAdminPass(!showAdminPass)}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 cursor-pointer"
                          >
                            {showAdminPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSchoolModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingSchool}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-sm disabled:opacity-60 cursor-pointer"
                >
                  {submittingSchool ? 'Saving...' : editingSchool ? 'Save Changes' : 'Create School Tenant'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREATED CREDENTIALS MODAL */}
      {createdCredentials && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-emerald-200 shadow-xl w-full max-w-md p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">School Tenant Ready!</h3>
                <p className="text-xs text-slate-500">{createdCredentials.schoolName}</p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500">School Code:</span>
                <span className="font-mono font-bold text-slate-900">{createdCredentials.schoolCode}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Admin Email:</span>
                <span className="font-semibold text-indigo-700">{createdCredentials.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Password:</span>
                <span className="font-mono font-bold text-slate-900">{createdCredentials.password}</span>
              </div>
              <div className="pt-2 border-t border-slate-200">
                <span className="text-xs text-slate-500 block">Branded Login Portal:</span>
                <span className="text-xs font-semibold text-indigo-600 break-all">
                  {`${window.location.origin}/login?school=${encodeURIComponent(createdCredentials.schoolCode)}`}
                </span>
              </div>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() =>
                  copyText(
                    `Welcome to ${createdCredentials.schoolName} ERP!\nPortal Link: ${window.location.origin}/login?school=${encodeURIComponent(createdCredentials.schoolCode)}\nSchool Code: ${createdCredentials.schoolCode}\nAdmin Login: ${createdCredentials.email}\nPassword: ${createdCredentials.password}`,
                    'Welcome Credentials'
                  )
                }
                className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Copy className="w-4 h-4" />
                Copy Welcome Message
              </button>
              <button
                onClick={() => setCreatedCredentials(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold hover:bg-slate-50 cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* RECORD INVOICE MODAL */}
      {showInvoiceModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 bg-[#EFF6FF] border-b border-blue-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Receipt className="w-5 h-5 text-indigo-600" />
                <h3 className="text-base font-bold text-slate-900">Record SaaS Subscription Payment</h3>
              </div>
              <button onClick={() => setShowInvoiceModal(false)} className="p-1 text-slate-500 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleRecordInvoice} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Client School *</label>
                <select
                  value={invoiceForm.schoolId}
                  onChange={(e) => {
                    const sch = schools.find((s) => s.id === e.target.value);
                    setInvoiceForm({
                      ...invoiceForm,
                      schoolId: e.target.value,
                      planCode: sch?.planCode || invoiceForm.planCode,
                      amount: sch?.monthlyFee || invoiceForm.amount,
                    });
                  }}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
                  required
                >
                  {schools.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.schoolName} [{s.schoolCode}]
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Plan</label>
                  <select
                    value={invoiceForm.planCode}
                    onChange={(e) => {
                      const pl = plans.find((p) => p.code === e.target.value);
                      const amt =
                        invoiceForm.billingCycle === 'ANNUAL'
                          ? pl?.annualPrice || invoiceForm.amount
                          : pl?.monthlyPrice || invoiceForm.amount;
                      setInvoiceForm({ ...invoiceForm, planCode: e.target.value, amount: amt });
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
                  >
                    {plans.map((p) => (
                      <option key={p.code} value={p.code}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Billing Cycle</label>
                  <select
                    value={invoiceForm.billingCycle}
                    onChange={(e) => {
                      const cyc = e.target.value as 'MONTHLY' | 'ANNUAL';
                      const pl = plans.find((p) => p.code === invoiceForm.planCode);
                      setInvoiceForm({
                        ...invoiceForm,
                        billingCycle: cyc,
                        extendDays: cyc === 'ANNUAL' ? 365 : 30,
                        amount: cyc === 'ANNUAL' ? pl?.annualPrice || invoiceForm.amount : pl?.monthlyPrice || invoiceForm.amount,
                      });
                    }}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
                  >
                    <option value="MONTHLY">Monthly (+30 Days)</option>
                    <option value="ANNUAL">Annual (+365 Days)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Amount (₹)</label>
                  <input
                    type="number"
                    value={invoiceForm.amount}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, amount: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-bold"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Method</label>
                  <select
                    value={invoiceForm.paymentMethod}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, paymentMethod: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-sm"
                  >
                    <option value="UPI">UPI / QR</option>
                    <option value="BANK_TRANSFER">NEFT / IMPS</option>
                    <option value="RAZORPAY">Razorpay</option>
                    <option value="CASH">Cash</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Extend Days</label>
                  <input
                    type="number"
                    value={invoiceForm.extendDays}
                    onChange={(e) => setInvoiceForm({ ...invoiceForm, extendDays: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Transaction / UTR Reference</label>
                <input
                  type="text"
                  value={invoiceForm.transactionRef}
                  onChange={(e) => setInvoiceForm({ ...invoiceForm, transactionRef: e.target.value })}
                  placeholder="UTR / Payment ID (optional)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Notes</label>
                <input
                  type="text"
                  value={invoiceForm.notes}
                  onChange={(e) => setInvoiceForm({ ...invoiceForm, notes: e.target.value })}
                  placeholder="e.g. Onboarding + 1st Month Subscription"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowInvoiceModal(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-sm font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingInvoice}
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold cursor-pointer"
                >
                  {submittingInvoice ? 'Recording...' : 'Save & Activate School'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EDIT PLAN MODAL */}
      {editingPlan && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 bg-[#EFF6FF] border-b border-blue-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Edit Plan: {editingPlan.code}</h3>
              <button onClick={() => setEditingPlan(null)} className="p-1 text-slate-500 cursor-pointer">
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
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold cursor-pointer"
                >
                  {submittingPlan ? 'Saving...' : 'Update Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* RESET ADMIN PASSWORD MODAL */}
      {resetPassSchool && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-amber-600" />
                <h3 className="text-base font-bold text-slate-900">Reset Admin Password</h3>
              </div>
              <button onClick={() => setResetPassSchool(null)} className="p-1 text-slate-500 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600">
              Setting new password for <strong>{resetPassSchool.schoolName}</strong> ({resetPassSchool.adminEmail})
            </p>
            <form onSubmit={handleResetPassword} className="space-y-4">
              <input
                type="text"
                value={newAdminPassword}
                onChange={(e) => setNewAdminPassword(e.target.value)}
                placeholder="Enter new password (min 6 chars)"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm font-mono"
                required
              />
              <div className="flex justify-end gap-2">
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
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold cursor-pointer"
                >
                  {submittingReset ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EXTEND TRIAL MODAL */}
      {extendTrialSchool && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xl w-full max-w-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarClock className="w-5 h-5 text-amber-600" />
                <h3 className="text-base font-bold text-slate-900">Extend Free Trial</h3>
              </div>
              <button onClick={() => setExtendTrialSchool(null)} className="p-1 text-slate-500 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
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
                        ? 'bg-indigo-600 text-white border-indigo-600'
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
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-sm font-bold cursor-pointer"
                >
                  {submittingExtend ? 'Extending...' : `Extend +${extendTrialDays}d`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default SaasAdminPage;
