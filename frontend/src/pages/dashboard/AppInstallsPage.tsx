import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Calendar,
  CheckCircle2,
  Clock,
  Copy,
  Cpu,
  Download,
  GraduationCap,
  LayoutGrid,
  List,
  MonitorSmartphone,
  Phone,
  RefreshCw,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TrendingUp,
  UserCheck,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';

interface AppInstallUser {
  id: string;
  name: string;
  email: string;
  role: string;
  phone: string | null;
  deviceModel: string | null;
  appVersion: string | null;
  lastAppLoginAt: string;
  student?: {
    class: {
      name: string;
      section: string;
    } | null;
  } | null;
}

type RoleTab = 'ALL' | 'STUDENT' | 'TEACHER' | 'ADMIN';
type StatusFilter = 'ALL' | 'ACTIVE' | 'OFFLINE';
type ViewMode = 'table' | 'cards';

const AVATAR_TONES = [
  'from-blue-600 to-indigo-700',
  'from-emerald-500 to-teal-700',
  'from-violet-600 to-purple-700',
  'from-amber-500 to-orange-600',
  'from-rose-500 to-pink-600',
  'from-cyan-500 to-sky-700',
];

const isOnline24h = (lastLogin?: string | null) => {
  if (!lastLogin) return false;
  const diffHours = (Date.now() - new Date(lastLogin).getTime()) / (1000 * 60 * 60);
  return diffHours >= 0 && diffHours < 24;
};

const formatRelativeTime = (lastLogin?: string | null) => {
  if (!lastLogin) return '';
  const diffMins = Math.floor((Date.now() - new Date(lastLogin).getTime()) / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 30) return `${diffDays}d ago`;
  const diffMonths = Math.floor(diffDays / 30);
  return `${diffMonths}mo ago`;
};

const getDeviceBrandMeta = (model?: string | null) => {
  const m = (model || '').trim().toLowerCase();
  if (!m) {
    return {
      brand: 'Unknown',
      pillClass: 'bg-slate-100 text-slate-600 border-slate-200',
      iconBg: 'bg-slate-100 text-slate-500 border-slate-200',
    };
  }
  if (m.includes('vivo') || m.startsWith('v2')) {
    return {
      brand: 'vivo',
      pillClass: 'bg-sky-50 text-sky-700 border-sky-200',
      iconBg: 'bg-sky-50 text-sky-600 border-sky-200',
    };
  }
  if (m.includes('oppo') || m.includes('cph')) {
    return {
      brand: 'OPPO',
      pillClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      iconBg: 'bg-emerald-50 text-emerald-600 border-emerald-200',
    };
  }
  if (m.includes('realme') || m.includes('rmx')) {
    return {
      brand: 'realme',
      pillClass: 'bg-amber-50 text-amber-800 border-amber-200',
      iconBg: 'bg-amber-50 text-amber-600 border-amber-200',
    };
  }
  if (m.includes('poco') || m.includes('redmi') || m.includes('xiaomi') || m.includes('mi ')) {
    return {
      brand: m.includes('poco') ? 'POCO' : 'Xiaomi',
      pillClass: 'bg-orange-50 text-orange-700 border-orange-200',
      iconBg: 'bg-orange-50 text-orange-600 border-orange-200',
    };
  }
  if (m.includes('samsung') || m.startsWith('sm-')) {
    return {
      brand: 'Samsung',
      pillClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
      iconBg: 'bg-indigo-50 text-indigo-600 border-indigo-200',
    };
  }
  if (m.includes('oneplus') || m.includes('cph24') || m.includes('le2')) {
    return {
      brand: 'OnePlus',
      pillClass: 'bg-rose-50 text-rose-700 border-rose-200',
      iconBg: 'bg-rose-50 text-rose-600 border-rose-200',
    };
  }
  if (m.includes('iphone') || m.includes('ipad') || m.includes('apple')) {
    return {
      brand: 'Apple',
      pillClass: 'bg-slate-900 text-white border-slate-800',
      iconBg: 'bg-slate-100 text-slate-800 border-slate-300',
    };
  }
  if (m.includes('moto')) {
    return {
      brand: 'Motorola',
      pillClass: 'bg-cyan-50 text-cyan-700 border-cyan-200',
      iconBg: 'bg-cyan-50 text-cyan-600 border-cyan-200',
    };
  }
  return {
    brand: 'Android',
    pillClass: 'bg-blue-50 text-blue-700 border-blue-200',
    iconBg: 'bg-blue-50 text-blue-600 border-blue-200',
  };
};

const getRoleBadge = (role: string) => {
  switch (role) {
    case 'STUDENT':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-sky-50 text-sky-700 border border-sky-200 whitespace-nowrap">
          <GraduationCap className="w-3 h-3" />
          Student
        </span>
      );
    case 'TEACHER':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
          <UserCheck className="w-3 h-3" />
          Teacher
        </span>
      );
    case 'ADMIN':
    case 'SUPER_ADMIN':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-violet-50 text-violet-700 border border-violet-200 whitespace-nowrap">
          <ShieldCheck className="w-3 h-3" />
          {role.replace('_', ' ')}
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-slate-100 text-slate-700 border border-slate-200 whitespace-nowrap">
          {role}
        </span>
      );
  }
};

export const AppInstallsPage: React.FC = () => {
  const [users, setUsers] = useState<AppInstallUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<RoleTab>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [versionFilter, setVersionFilter] = useState<string>('ALL');
  const [brandFilter, setBrandFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [viewMode, setViewMode] = useState<ViewMode>('table');

  const fetchInstalls = async (showToast = false) => {
    setLoading(true);
    try {
      const res: any = await api.get('/api/users/app-installs?limit=500');
      const list = Array.isArray(res?.data?.data)
        ? res.data.data
        : Array.isArray(res?.data)
          ? res.data
          : [];
      setUsers(list);
      if (showToast) toast.success('App installs refreshed');
    } catch (error) {
      console.error('Failed to fetch app installs', error);
      toast.error('Failed to load mobile app installs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInstalls();
  }, []);

  const stats = useMemo(() => {
    const total = users.length;
    const students = users.filter((u) => u.role === 'STUDENT').length;
    const teachers = users.filter((u) => u.role === 'TEACHER').length;
    const admins = users.filter((u) => ['ADMIN', 'SUPER_ADMIN'].includes(u.role)).length;
    const active24h = users.filter((u) => isOnline24h(u.lastAppLoginAt)).length;
    const offline = Math.max(0, total - active24h);
    const activeRate = total > 0 ? Math.round((active24h / total) * 100) : 0;
    const studentPct = total > 0 ? Math.round((students / total) * 100) : 0;
    const teacherPct = total > 0 ? Math.round((teachers / total) * 100) : 0;
    const adminPct = Math.max(0, 100 - studentPct - teacherPct);
    return {
      total,
      students,
      teachers,
      admins,
      active24h,
      offline,
      activeRate,
      studentPct,
      teacherPct,
      adminPct,
    };
  }, [users]);

  const versionBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    users.forEach((u) => {
      const v = u.appVersion || 'N/A';
      map.set(v, (map.get(v) || 0) + 1);
    });
    return Array.from(map.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
      .map(([version, count]) => ({ version, count }));
  }, [users]);

  const brandBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    users.forEach((u) => {
      const { brand } = getDeviceBrandMeta(u.deviceModel);
      map.set(brand, (map.get(brand) || 0) + 1);
    });
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([brand, count]) => ({ brand, count }));
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return users.filter((u) => {
      if (activeTab === 'ADMIN') {
        if (!['ADMIN', 'SUPER_ADMIN'].includes(u.role)) return false;
      } else if (activeTab !== 'ALL' && u.role !== activeTab) {
        return false;
      }

      if (statusFilter === 'ACTIVE' && !isOnline24h(u.lastAppLoginAt)) return false;
      if (statusFilter === 'OFFLINE' && isOnline24h(u.lastAppLoginAt)) return false;
      if (versionFilter !== 'ALL' && (u.appVersion || 'N/A') !== versionFilter) return false;
      if (brandFilter !== 'ALL' && getDeviceBrandMeta(u.deviceModel).brand !== brandFilter) return false;

      if (!q) return true;
      const classLabel = u.student?.class
        ? `${u.student.class.name} ${u.student.class.section}`.toLowerCase()
        : '';
      return (
        u.name.toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.deviceModel || '').toLowerCase().includes(q) ||
        (u.appVersion || '').toLowerCase().includes(q) ||
        classLabel.includes(q)
      );
    });
  }, [users, activeTab, statusFilter, versionFilter, brandFilter, searchTerm]);

  const hasActiveFilters =
    activeTab !== 'ALL' ||
    statusFilter !== 'ALL' ||
    versionFilter !== 'ALL' ||
    brandFilter !== 'ALL' ||
    searchTerm.trim() !== '';

  const resetFilters = () => {
    setActiveTab('ALL');
    setStatusFilter('ALL');
    setVersionFilter('ALL');
    setBrandFilter('ALL');
    setSearchTerm('');
  };

  const handleCopyContact = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied`);
  };

  const handleExportExcel = async () => {
    if (filteredUsers.length === 0) {
      toast.error('No records to export');
      return;
    }
    try {
      const XLSX = await import('xlsx');
      const headers = [
        'S.No',
        'Name',
        'Phone / Email',
        'Role',
        'Class',
        'Device Brand',
        'Device Model',
        'App Version',
        'Last Active',
        'Status',
      ];
      const rows = filteredUsers.map((u, idx) => [
        idx + 1,
        u.name,
        u.phone || u.email || '-',
        u.role,
        u.student?.class ? `${u.student.class.name} - ${u.student.class.section}` : '-',
        getDeviceBrandMeta(u.deviceModel).brand,
        u.deviceModel || 'Unknown',
        u.appVersion || 'N/A',
        u.lastAppLoginAt ? new Date(u.lastAppLoginAt).toLocaleString() : 'N/A',
        isOnline24h(u.lastAppLoginAt) ? 'Recently Active' : 'Offline',
      ]);
      const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'App Installs');
      XLSX.writeFile(wb, 'Mobile_App_Installs.xlsx');
      toast.success('Excel exported successfully!');
    } catch {
      toast.error('Failed to export Excel');
    }
  };

  const latestVersion = versionBreakdown.find((v) => v.version !== 'N/A')?.version || 'N/A';

  return (
    <div className="flex-1 overflow-auto bg-[#F4F7FC]" style={{ minHeight: 'calc(100vh - 64px)' }}>
      <PageHeader
        title="Mobile App Monitor"
        icon={<Smartphone className="w-5 h-5" />}
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black shadow-xs transition cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export Excel
            </button>
            <button
              type="button"
              onClick={() => fetchInstalls(true)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-extrabold transition cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        }
      />

      <div className="max-w-[1440px] mx-auto p-4 sm:p-6 space-y-5">
        {/* 1. Executive Royal Navy & Gold Hero Banner */}
        <div
          className="rounded-3xl p-5 sm:p-6 text-white relative overflow-hidden shadow-lg"
          style={{ background: 'linear-gradient(135deg, #08193A 0%, #0E2B6B 55%, #1D4ED8 100%)' }}
        >
          <div
            className="absolute -right-12 -top-12 w-56 h-56 rounded-full opacity-25 pointer-events-none"
            style={{ background: 'radial-gradient(circle, #F5C542 0%, transparent 70%)' }}
          />
          <div
            className="absolute left-1/3 -bottom-16 w-64 h-40 rounded-full opacity-20 pointer-events-none"
            style={{ background: 'radial-gradient(circle, #38BDF8 0%, transparent 70%)' }}
          />

          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-[#F5C542] to-[#D99E12] text-[#08193A] flex items-center justify-center shrink-0 shadow-lg ring-2 ring-white/25">
                <Smartphone className="w-7 h-7" />
              </div>
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/10 border border-white/20 text-[11px] font-bold text-amber-300 tracking-wide uppercase">
                  <Sparkles className="w-3 h-3" />
                  Live Mobile Device Telemetry
                </div>
                <h2 className="text-xl sm:text-2xl font-black tracking-tight mt-1">
                  Android &amp; Student-Teacher App Adoption
                </h2>
                <p className="text-xs sm:text-sm text-blue-100/85 mt-0.5">
                  Track verified app installations, active 24-hour device sessions, hardware models &amp; build versions
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2.5 sm:gap-3 shrink-0">
              <div className="rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs px-3.5 py-2.5 text-center">
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-blue-200">24h Pulse</div>
                <div className="text-lg sm:text-xl font-black text-emerald-300 tabular-nums mt-0.5">
                  {stats.activeRate}%
                </div>
              </div>
              <div className="rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs px-3.5 py-2.5 text-center">
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-blue-200">Latest Build</div>
                <div className="text-lg sm:text-xl font-black text-amber-300 tabular-nums mt-0.5">
                  {latestVersion !== 'N/A' ? `v${latestVersion}` : 'N/A'}
                </div>
              </div>
              <div className="rounded-2xl bg-white/10 border border-white/15 backdrop-blur-xs px-3.5 py-2.5 text-center">
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-blue-200">Brands</div>
                <div className="text-lg sm:text-xl font-black text-sky-200 tabular-nums mt-0.5">
                  {brandBreakdown.length}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 2. 4 Colourful Tap-to-Filter KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => {
              setActiveTab('ALL');
              setStatusFilter('ALL');
            }}
            className={`text-left p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#EAF3FF] to-white border-t-4 border-t-[#0B63CE] border shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer ${
              activeTab === 'ALL' && statusFilter === 'ALL'
                ? 'border-[#0B63CE] ring-2 ring-blue-200'
                : 'border-blue-200/80'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-[#1E3A8A]">Total Installs</div>
                <div className="text-3xl font-black text-[#0F172A] tabular-nums mt-1">{stats.total}</div>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-[#0B63CE] text-white flex items-center justify-center shadow-md shrink-0">
                <Users className="w-6 h-6" />
              </div>
            </div>
            <div className="mt-3 pt-2.5 border-t border-blue-100 flex items-center justify-between text-[11px] font-bold text-blue-800">
              <span>All registered mobile users</span>
              <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-800">100%</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab(activeTab === 'STUDENT' ? 'ALL' : 'STUDENT');
              setStatusFilter('ALL');
            }}
            className={`text-left p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#EEF2FF] to-white border-t-4 border-t-indigo-600 border shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer ${
              activeTab === 'STUDENT'
                ? 'border-indigo-500 ring-2 ring-indigo-200'
                : 'border-indigo-200/80'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-indigo-900">Students App</div>
                <div className="text-3xl font-black text-[#0F172A] tabular-nums mt-1">{stats.students}</div>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center shadow-md shrink-0">
                <GraduationCap className="w-6 h-6" />
              </div>
            </div>
            <div className="mt-3 pt-2.5 border-t border-indigo-100 flex items-center justify-between text-[11px] font-bold text-indigo-800">
              <span>Parents &amp; Students share</span>
              <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800">{stats.studentPct}%</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab(activeTab === 'TEACHER' ? 'ALL' : 'TEACHER');
              setStatusFilter('ALL');
            }}
            className={`text-left p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#FEF6DC] to-white border-t-4 border-t-amber-500 border shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer ${
              activeTab === 'TEACHER'
                ? 'border-amber-500 ring-2 ring-amber-200'
                : 'border-amber-200/80'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-amber-900">Teachers App</div>
                <div className="text-3xl font-black text-[#0F172A] tabular-nums mt-1">{stats.teachers}</div>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center shadow-md shrink-0">
                <UserCheck className="w-6 h-6" />
              </div>
            </div>
            <div className="mt-3 pt-2.5 border-t border-amber-100 flex items-center justify-between text-[11px] font-bold text-amber-900">
              <span>Faculty &amp; Staff devices</span>
              <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">{stats.teacherPct}%</span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('ALL');
              setStatusFilter(statusFilter === 'ACTIVE' ? 'ALL' : 'ACTIVE');
            }}
            className={`text-left p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-[#E7F9EE] to-white border-t-4 border-t-emerald-600 border shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer ${
              statusFilter === 'ACTIVE'
                ? 'border-emerald-500 ring-2 ring-emerald-200'
                : 'border-emerald-200/80'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-900">Active (Last 24h)</div>
                <div className="text-3xl font-black text-[#0F172A] tabular-nums mt-1">{stats.active24h}</div>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shrink-0">
                <Activity className="w-6 h-6" />
              </div>
            </div>
            <div className="mt-3 pt-2.5 border-t border-emerald-100 flex items-center justify-between text-[11px] font-bold text-emerald-800">
              <span>Offline: {stats.offline} devices</span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">{stats.activeRate}% Live</span>
            </div>
          </button>
        </div>

        {/* 3. Interactive Insights Strip: Device Brands & Versions + Adoption Mix */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center">
                  <Cpu className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">Device Brands &amp; App Builds</h3>
                  <p className="text-[11px] text-slate-500">Click any brand or version pill to filter list</p>
                </div>
              </div>
              {brandFilter !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setBrandFilter('ALL')}
                  className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                >
                  Clear brand
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {brandBreakdown.length === 0 ? (
                <span className="text-xs text-slate-400">No device models recorded yet</span>
              ) : (
                brandBreakdown.map(({ brand, count }) => {
                  const selected = brandFilter === brand;
                  return (
                    <button
                      key={brand}
                      type="button"
                      onClick={() => setBrandFilter(selected ? 'ALL' : brand)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                        selected
                          ? 'bg-[#0E2666] text-white border-[#0E2666] shadow-xs'
                          : 'bg-slate-50 hover:bg-blue-50 text-slate-700 border-slate-200'
                      }`}
                    >
                      <span>{brand}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
                          selected ? 'bg-white/20 text-white' : 'bg-white text-slate-800 border border-slate-200'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  );
                })
              )}
            </div>

            {versionBreakdown.length > 0 && (
              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Builds:</span>
                {versionBreakdown.map(({ version, count }) => {
                  const selected = versionFilter === version;
                  return (
                    <button
                      key={version}
                      type="button"
                      onClick={() => setVersionFilter(selected ? 'ALL' : version)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                        selected
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-indigo-50/70 hover:bg-indigo-100 text-indigo-700 border-indigo-200'
                      }`}
                    >
                      <span>{version === 'N/A' ? 'Unknown' : `v${version}`}</span>
                      <span className="opacity-80">({count})</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 sm:p-5 shadow-xs flex flex-col justify-between space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center">
                  <TrendingUp className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">User Distribution &amp; 24h Engagement</h3>
                  <p className="text-[11px] text-slate-500">Live breakdown across Students, Teachers &amp; Admins</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-extrabold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                {stats.active24h} Online
              </span>
            </div>

            <div>
              <div className="w-full h-3.5 rounded-full bg-slate-100 overflow-hidden flex shadow-inner">
                {stats.studentPct > 0 && (
                  <div
                    style={{ width: `${stats.studentPct}%` }}
                    className="bg-gradient-to-r from-sky-500 to-indigo-600 h-full transition-all"
                    title={`Students: ${stats.students}`}
                  />
                )}
                {stats.teacherPct > 0 && (
                  <div
                    style={{ width: `${stats.teacherPct}%` }}
                    className="bg-gradient-to-r from-amber-400 to-orange-500 h-full transition-all"
                    title={`Teachers: ${stats.teachers}`}
                  />
                )}
                {stats.adminPct > 0 && (
                  <div
                    style={{ width: `${stats.adminPct}%` }}
                    className="bg-gradient-to-r from-violet-500 to-purple-600 h-full transition-all"
                    title={`Admins: ${stats.admins}`}
                  />
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-xs font-bold">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
                    Students ({stats.students})
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                    Teachers ({stats.teachers})
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-slate-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-violet-600" />
                    Admins ({stats.admins})
                  </span>
                </div>
                <span className="text-[11px] text-slate-500">
                  {stats.active24h} Active • {stats.offline} Offline
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 4. Main Data Card: Filter Toolbar + Table / Cards View */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="px-4 sm:px-5 py-4 bg-gradient-to-r from-[#F8FAFF] via-[#FAF9FF] to-[#F5F8FF] border-b border-slate-200/80 space-y-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 min-w-[230px]">
                <Search className="w-4 h-4 text-indigo-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search by name, phone, email, class, device model, or version..."
                  className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold text-slate-800 outline-none focus:border-[#0B63CE] focus:ring-2 focus:ring-blue-100 shadow-2xs"
                />
              </div>

              <select
                value={versionFilter}
                onChange={(e) => setVersionFilter(e.target.value)}
                className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer outline-none focus:border-[#0B63CE] shadow-2xs"
              >
                <option value="ALL">All App Versions</option>
                {versionBreakdown.map(({ version }) => (
                  <option key={version} value={version}>
                    {version === 'N/A' ? 'Unknown Version' : `Version ${version}`}
                  </option>
                ))}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
                className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer outline-none focus:border-[#0B63CE] shadow-2xs"
              >
                <option value="ALL">All Status ({stats.total})</option>
                <option value="ACTIVE">Recently Active 24h ({stats.active24h})</option>
                <option value="OFFLINE">Offline &gt; 24h ({stats.offline})</option>
              </select>

              <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200">
                <button
                  type="button"
                  onClick={() => setViewMode('table')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                    viewMode === 'table'
                      ? 'bg-[#0E2666] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  Table
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('cards')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                    viewMode === 'cards'
                      ? 'bg-[#0E2666] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  Cards
                </button>
              </div>
            </div>

            {/* Role Pill Tabs + Reset */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { key: 'ALL', label: 'All Installs', count: stats.total },
                    { key: 'STUDENT', label: 'Students', count: stats.students },
                    { key: 'TEACHER', label: 'Teachers', count: stats.teachers },
                    { key: 'ADMIN', label: 'Admins', count: stats.admins },
                  ] as const
                ).map((tab) => {
                  const active = activeTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setActiveTab(tab.key)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer ${
                        active
                          ? 'bg-[#0E2666] text-white border-[#0E2666] shadow-xs'
                          : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
                          active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-2">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-black cursor-pointer transition"
                  >
                    <X className="w-3.5 h-3.5" />
                    Clear Filters
                  </button>
                )}
                <span className="text-xs font-bold text-slate-500">
                  Showing <span className="text-slate-900 font-black">{filteredUsers.length}</span> of {stats.total}
                </span>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="px-6 py-20 text-center">
              <RefreshCw className="mx-auto mb-3 w-7 h-7 animate-spin text-[#0B63CE]" />
              <p className="text-sm font-bold text-slate-500">Loading mobile app installations...</p>
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="px-6 py-20 text-center space-y-2.5">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
                <Smartphone className="w-7 h-7" />
              </div>
              <p className="text-base font-black text-slate-800">No matching app installations found</p>
              <p className="text-xs text-slate-500">Try clearing your search or switching role/status filters.</p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="mt-2 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0E2666] text-white text-xs font-bold cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Reset All Filters
                </button>
              )}
            </div>
          ) : viewMode === 'cards' ? (
            /* VIBRANT DEVICE CARDS GRID */
            <div className="p-4 sm:p-5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 bg-[#F8FAFF]/60">
              {filteredUsers.map((user, idx) => {
                const active = isOnline24h(user.lastAppLoginAt);
                const rel = formatRelativeTime(user.lastAppLoginAt);
                const avatarTone = AVATAR_TONES[idx % AVATAR_TONES.length];
                const brandMeta = getDeviceBrandMeta(user.deviceModel);
                const topAccent =
                  user.role === 'STUDENT'
                    ? 'border-t-sky-500'
                    : user.role === 'TEACHER'
                      ? 'border-t-emerald-500'
                      : 'border-t-violet-600';

                return (
                  <div
                    key={user.id}
                    className={`bg-white rounded-2xl border border-slate-200/90 border-t-4 ${topAccent} p-4 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between gap-3.5`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="relative shrink-0">
                          <div
                            className={`w-11 h-11 rounded-2xl bg-gradient-to-br ${avatarTone} text-white font-black text-base flex items-center justify-center shadow-sm`}
                          >
                            {user.name.charAt(0).toUpperCase()}
                          </div>
                          {active && (
                            <span
                              className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-emerald-500 border-2 border-white"
                              title="Active in last 24h"
                            />
                          )}
                        </div>
                        <div className="min-w-0">
                          <h4 className="font-black text-sm text-slate-900 truncate">{user.name}</h4>
                          <button
                            type="button"
                            onClick={() =>
                              handleCopyContact(user.phone || user.email, user.phone ? 'Phone number' : 'Email')
                            }
                            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#0B63CE] mt-0.5 cursor-pointer"
                            title="Copy contact"
                          >
                            <Phone className="w-3 h-3" />
                            <span className="truncate">{user.phone || user.email}</span>
                            <Copy className="w-2.5 h-2.5 opacity-60" />
                          </button>
                        </div>
                      </div>
                      {getRoleBadge(user.role)}
                    </div>

                    <div className="rounded-xl bg-slate-50/90 border border-slate-200/70 p-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${brandMeta.iconBg}`}
                        >
                          <MonitorSmartphone className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-extrabold text-slate-900 truncate">
                              {user.deviceModel || 'Unknown Device'}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded-md text-[10px] font-black border ${brandMeta.pillClass}`}
                            >
                              {brandMeta.brand}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10.5px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-100">
                              v{user.appVersion || 'N/A'}
                            </span>
                            {user.role === 'STUDENT' && user.student?.class && (
                              <span className="text-[11px] font-bold text-slate-600">
                                {user.student.class.name}
                                {user.student.class.section ? ` - ${user.student.class.section}` : ''}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 text-xs">
                      <div className="flex items-center gap-1.5 text-slate-600 font-semibold">
                        <Clock className="w-3.5 h-3.5 text-[#0B63CE]" />
                        <span>
                          {user.lastAppLoginAt
                            ? new Date(user.lastAppLoginAt).toLocaleDateString('en-IN')
                            : 'N/A'}
                        </span>
                        {rel && (
                          <span
                            className={`px-1.5 py-0.5 rounded-md text-[10.5px] font-extrabold ${
                              active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {rel}
                          </span>
                        )}
                      </div>

                      {active ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-extrabold whitespace-nowrap">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                          Recently Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-[11px] font-bold whitespace-nowrap">
                          <WifiOff className="w-3 h-3" />
                          Offline
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            /* ROYAL NAVY HEADER TABLE VIEW */
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#0B2B5E] text-white text-[11px] font-bold uppercase tracking-wider">
                    <th className="py-3.5 px-5 w-12">#</th>
                    <th className="py-3.5 px-5">User &amp; Contact</th>
                    <th className="py-3.5 px-5">Role &amp; Class</th>
                    <th className="py-3.5 px-5">Device &amp; Build</th>
                    <th className="py-3.5 px-5">Last Active</th>
                    <th className="py-3.5 px-5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                  {filteredUsers.map((user, idx) => {
                    const active = isOnline24h(user.lastAppLoginAt);
                    const rel = formatRelativeTime(user.lastAppLoginAt);
                    const avatarTone = AVATAR_TONES[idx % AVATAR_TONES.length];
                    const brandMeta = getDeviceBrandMeta(user.deviceModel);
                    return (
                      <tr key={user.id} className="hover:bg-blue-50/40 transition-colors">
                        <td className="py-3.5 px-5 font-bold text-slate-400 tabular-nums text-xs">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <div className="relative shrink-0">
                              <div
                                className={`w-10 h-10 rounded-2xl bg-gradient-to-br ${avatarTone} text-white font-black text-sm flex items-center justify-center shadow-xs`}
                              >
                                {user.name.charAt(0).toUpperCase()}
                              </div>
                              {active && (
                                <span
                                  className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white"
                                  title="Active in last 24h"
                                />
                              )}
                            </div>
                            <div className="min-w-0">
                              <div className="font-extrabold text-slate-900 truncate">{user.name}</div>
                              <button
                                type="button"
                                onClick={() =>
                                  handleCopyContact(user.phone || user.email, user.phone ? 'Phone number' : 'Email')
                                }
                                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#0B63CE] cursor-pointer mt-0.5"
                                title="Click to copy"
                              >
                                <span>{user.phone || user.email}</span>
                                <Copy className="w-3 h-3 opacity-50" />
                              </button>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="flex flex-col items-start gap-1">
                            {getRoleBadge(user.role)}
                            {user.role === 'STUDENT' && user.student?.class && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-[11px] font-bold text-slate-700">
                                {user.student.class.name}
                                {user.student.class.section ? ` - ${user.student.class.section}` : ''}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-2.5">
                            <div
                              className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${brandMeta.iconBg}`}
                            >
                              <MonitorSmartphone className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-xs sm:text-sm font-bold text-slate-800">
                                  {user.deviceModel || 'Unknown Device'}
                                </span>
                                <span
                                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-black border ${brandMeta.pillClass}`}
                                >
                                  {brandMeta.brand}
                                </span>
                              </div>
                              <div className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-700 bg-indigo-50 px-1.5 py-0.5 rounded-md border border-indigo-100 mt-0.5">
                                v{user.appVersion || 'N/A'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-1.5 text-xs sm:text-sm font-bold text-slate-700">
                            <Calendar className="w-3.5 h-3.5 text-[#0B63CE] shrink-0" />
                            <span>
                              {user.lastAppLoginAt
                                ? new Date(user.lastAppLoginAt).toLocaleDateString('en-IN')
                                : 'N/A'}
                            </span>
                            {rel && (
                              <span
                                className={`text-[10.5px] font-extrabold px-1.5 py-0.5 rounded-md ${
                                  active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                                }`}
                              >
                                {rel}
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-semibold text-slate-400 pl-5 mt-0.5">
                            {user.lastAppLoginAt
                              ? new Date(user.lastAppLoginAt).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              : ''}
                          </div>
                        </td>
                        <td className="py-3.5 px-5 text-center">
                          {active ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-extrabold whitespace-nowrap">
                              <Wifi className="w-3.5 h-3.5 text-emerald-600" />
                              Recently Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-xs font-bold whitespace-nowrap">
                              <CheckCircle2 className="w-3.5 h-3.5 text-slate-400" />
                              Offline
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Clean Summary Footer */}
          <div className="px-5 py-3 bg-[#F8FAFF] border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 font-semibold">
            <span>
              Total Verified App Installs: <strong className="text-slate-900">{stats.total}</strong> ({stats.active24h} active in 24h)
            </span>
            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 text-emerald-700 hover:text-emerald-800 font-extrabold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download Filtered List (.xlsx)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AppInstallsPage;
