import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Calendar,
  Download,
  GraduationCap,
  MonitorSmartphone,
  RefreshCw,
  Search,
  ShieldCheck,
  Smartphone,
  UserCheck,
  Users,
  Wifi,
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

const AVATAR_TONES = [
  'from-indigo-500 to-violet-600',
  'from-emerald-500 to-teal-600',
  'from-sky-500 to-blue-600',
  'from-amber-500 to-orange-600',
  'from-rose-500 to-pink-600',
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
  return '';
};

const getRoleBadge = (role: string) => {
  switch (role) {
    case 'STUDENT':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-sky-50 text-sky-700 border border-sky-200">
          Student
        </span>
      );
    case 'TEACHER':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200">
          Teacher
        </span>
      );
    case 'ADMIN':
    case 'SUPER_ADMIN':
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-violet-50 text-violet-700 border border-violet-200">
          {role.replace('_', ' ')}
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-slate-100 text-slate-700 border border-slate-200">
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
  const [searchTerm, setSearchTerm] = useState<string>('');

  const fetchInstalls = async (showToast = false) => {
    setLoading(true);
    try {
      const res: any = await api.get('/api/users/app-installs');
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
    return { total, students, teachers, admins, active24h };
  }, [users]);

  const availableVersions = useMemo(() => {
    const set = new Set<string>();
    users.forEach((u) => {
      if (u.appVersion) set.add(u.appVersion);
    });
    return Array.from(set).sort((a, b) => b.localeCompare(a));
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

      if (!q) return true;
      const classLabel = u.student?.class
        ? `${u.student.class.name} ${u.student.class.section}`.toLowerCase()
        : '';
      return (
        u.name.toLowerCase().includes(q) ||
        (u.phone || '').toLowerCase().includes(q) ||
        (u.email || '').toLowerCase().includes(q) ||
        (u.deviceModel || '').toLowerCase().includes(q) ||
        classLabel.includes(q)
      );
    });
  }, [users, activeTab, statusFilter, versionFilter, searchTerm]);

  const hasActiveFilters =
    activeTab !== 'ALL' ||
    statusFilter !== 'ALL' ||
    versionFilter !== 'ALL' ||
    searchTerm.trim() !== '';

  const resetFilters = () => {
    setActiveTab('ALL');
    setStatusFilter('ALL');
    setVersionFilter('ALL');
    setSearchTerm('');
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

  return (
    <div className="flex-1 overflow-auto bg-[#F4F7FC]" style={{ minHeight: 'calc(100vh - 64px)' }}>
      <PageHeader
        title="Mobile App Installs"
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
        {/* 1. 4 Pastel Tap-to-Filter KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => {
              setActiveTab('ALL');
              setStatusFilter('ALL');
            }}
            className={`text-left px-5 py-4 rounded-2xl bg-[#EAF3FF] border shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer flex items-center gap-4 ${
              activeTab === 'ALL' && statusFilter === 'ALL'
                ? 'border-[#0B63CE] ring-2 ring-blue-200/70'
                : 'border-[#CFE2FF]'
            }`}
          >
            <div className="w-12 h-12 rounded-2xl bg-white/80 border border-blue-200/70 flex items-center justify-center shrink-0">
              <Users className="w-6 h-6 text-[#0B63CE]" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#1E3A8A]">Total App Installs</div>
              <div className="text-2xl sm:text-3xl font-black text-[#0F172A] tabular-nums leading-tight mt-0.5">
                {stats.total}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('STUDENT');
              setStatusFilter('ALL');
            }}
            className={`text-left px-5 py-4 rounded-2xl bg-[#EEF2FF] border shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer flex items-center gap-4 ${
              activeTab === 'STUDENT'
                ? 'border-indigo-500 ring-2 ring-indigo-200/70'
                : 'border-indigo-200'
            }`}
          >
            <div className="w-12 h-12 rounded-2xl bg-white/80 border border-indigo-200/80 flex items-center justify-center shrink-0">
              <GraduationCap className="w-6 h-6 text-indigo-600" />
            </div>
            <div>
              <div className="text-xs font-bold text-indigo-900">Students Installed</div>
              <div className="text-2xl sm:text-3xl font-black text-[#0F172A] tabular-nums leading-tight mt-0.5">
                {stats.students}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('TEACHER');
              setStatusFilter('ALL');
            }}
            className={`text-left px-5 py-4 rounded-2xl bg-[#FEF6DC] border shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer flex items-center gap-4 ${
              activeTab === 'TEACHER'
                ? 'border-amber-500 ring-2 ring-amber-200/70'
                : 'border-[#FDE68A]'
            }`}
          >
            <div className="w-12 h-12 rounded-2xl bg-white/80 border border-amber-200/80 flex items-center justify-center shrink-0">
              <UserCheck className="w-6 h-6 text-[#D97706]" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#78350F]">Teachers Installed</div>
              <div className="text-2xl sm:text-3xl font-black text-[#0F172A] tabular-nums leading-tight mt-0.5">
                {stats.teachers}
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('ALL');
              setStatusFilter(statusFilter === 'ACTIVE' ? 'ALL' : 'ACTIVE');
            }}
            className={`text-left px-5 py-4 rounded-2xl bg-[#E7F9EE] border shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all cursor-pointer flex items-center gap-4 ${
              statusFilter === 'ACTIVE'
                ? 'border-emerald-500 ring-2 ring-emerald-200/70'
                : 'border-[#BBF7D0]'
            }`}
          >
            <div className="w-12 h-12 rounded-2xl bg-white/80 border border-emerald-200/80 flex items-center justify-center shrink-0">
              <Activity className="w-6 h-6 text-[#059669]" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#064E3B]">Active in Last 24h</div>
              <div className="text-2xl sm:text-3xl font-black text-[#0F172A] tabular-nums leading-tight mt-0.5">
                {stats.active24h}
              </div>
            </div>
          </button>
        </div>

        {/* 2. Main Data Card: Role Tabs + Search & Filters + Clean Table */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          {/* Top Bar: Role Tabs + Count */}
          <div className="px-4 sm:px-5 py-3.5 bg-gradient-to-r from-[#EEF2FF]/60 via-white to-[#ECFDF5]/40 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {[
                { key: 'ALL' as RoleTab, label: 'All Users', count: stats.total, icon: Users },
                { key: 'STUDENT' as RoleTab, label: 'Students', count: stats.students, icon: GraduationCap },
                { key: 'TEACHER' as RoleTab, label: 'Teachers', count: stats.teachers, icon: UserCheck },
                { key: 'ADMIN' as RoleTab, label: 'Admins', count: stats.admins, icon: ShieldCheck },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl text-xs font-extrabold transition-all cursor-pointer border ${
                      isActive
                        ? 'bg-[#0B63CE] text-white border-[#0B63CE] shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-blue-50 hover:text-[#0B63CE]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.2 rounded-full text-[10px] font-black tabular-nums ${
                        isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="text-xs font-bold text-slate-500">
              Showing <span className="font-black text-[#0B63CE]">{filteredUsers.length}</span> of{' '}
              {users.length} devices
            </div>
          </div>

          {/* Filter Strip: Search + Version + Status */}
          <div className="px-4 sm:px-5 py-3 bg-[#FAF9FF] border-b border-slate-200/70 flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-3.5 h-3.5 text-indigo-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by name, phone, email, class, or device model..."
                className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:border-indigo-400 shadow-2xs"
              />
            </div>

            <select
              value={versionFilter}
              onChange={(e) => setVersionFilter(e.target.value)}
              className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer outline-none focus:border-indigo-400 shadow-2xs"
            >
              <option value="ALL">All App Versions</option>
              {availableVersions.map((ver) => (
                <option key={ver} value={ver}>
                  Version {ver}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 cursor-pointer outline-none focus:border-indigo-400 shadow-2xs"
            >
              <option value="ALL">All Status</option>
              <option value="ACTIVE">Recently Active (24h)</option>
              <option value="OFFLINE">Offline (&gt; 24h)</option>
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-black cursor-pointer transition"
              >
                <X className="w-3.5 h-3.5" />
                Reset
              </button>
            )}
          </div>

          {/* Responsive Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#EFF6FF] border-b border-slate-200 text-xs font-black text-[#1E293B]">
                  <th className="py-3.5 px-5 w-12">#</th>
                  <th className="py-3.5 px-5">User</th>
                  <th className="py-3.5 px-5">Role &amp; Class</th>
                  <th className="py-3.5 px-5">Device Info</th>
                  <th className="py-3.5 px-5">Last Active</th>
                  <th className="py-3.5 px-5 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-16 text-center">
                      <RefreshCw className="mx-auto mb-2.5 w-6 h-6 animate-spin text-[#0B63CE]" />
                      <p className="text-xs font-bold text-slate-500">
                        Loading mobile app installations...
                      </p>
                    </td>
                  </tr>
                ) : filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-16 text-center space-y-2">
                      <Smartphone className="mx-auto w-9 h-9 text-slate-300" />
                      <p className="text-sm font-black text-slate-700">
                        No matching app installations found
                      </p>
                      <p className="text-xs text-slate-400">
                        Try clearing your search or filter criteria.
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user, idx) => {
                    const active = isOnline24h(user.lastAppLoginAt);
                    const rel = formatRelativeTime(user.lastAppLoginAt);
                    const avatarTone = AVATAR_TONES[idx % AVATAR_TONES.length];
                    return (
                      <tr key={user.id} className="hover:bg-slate-50/90 transition-colors">
                        <td className="py-3.5 px-5 font-bold text-slate-400 tabular-nums text-xs">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-10 h-10 rounded-2xl bg-gradient-to-br ${avatarTone} text-white font-black text-sm flex items-center justify-center shrink-0 shadow-2xs`}
                            >
                              {user.name.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <div className="font-extrabold text-slate-900 truncate">
                                {user.name}
                              </div>
                              <div className="text-xs font-semibold text-slate-500 truncate">
                                {user.phone || user.email}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="flex flex-col items-start gap-1">
                            {getRoleBadge(user.role)}
                            {user.role === 'STUDENT' && user.student?.class && (
                              <span className="text-[11px] font-bold text-slate-600">
                                {user.student.class.name}
                                {user.student.class.section
                                  ? ` - ${user.student.class.section}`
                                  : ''}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-5">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
                              <MonitorSmartphone className="w-4 h-4 text-slate-600" />
                            </div>
                            <div>
                              <div className="text-xs sm:text-sm font-bold text-slate-800">
                                {user.deviceModel || 'Unknown Device'}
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
                              <span className="text-[10.5px] font-extrabold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded-md">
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
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#DCFCE7] text-[#15803D] border border-emerald-200 text-xs font-extrabold">
                              <Wifi className="w-3 h-3" />
                              Recently Active
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-xs font-bold">
                              <span className="w-2 h-2 rounded-full bg-slate-400" />
                              Offline
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AppInstallsPage;
