import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Download,
  Eye,
  FileCheck2,
  GraduationCap,
  LogIn,
  LogOut,
  MapPin,
  Phone,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  ScanLine,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { useAuth } from '../../hooks/useAuth';
import { GatePassPrint, printGatePassSlip } from '../../components/gate-pass/GatePassPrint';
import type { GatePassPrintData, SchoolSettingsData } from '../../components/gate-pass/GatePassPrint';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import { PageHeader } from '../../components/UI/PageHeader';
import { getPhotoUrl } from '../../utils/photo';
import { sortClasses } from '../../utils/sortClasses';

interface GatePassItem extends GatePassPrintData {
  rejectionReason?: string | null;
  approvedAt?: string | null;
  requesterId?: string;
  actualExitTime?: string | null;
  actualReturnTime?: string | null;
}

interface GatePassStats {
  studentOut: number;
  staffOut: number;
  totalPasses: number;
  todayPasses: number;
  completed: number;
  approvedReady: number;
  inside: number;
  out: number;
  pending: number;
  overdue: number;
}

type StatusFilter = 'ALL' | 'OUTSIDE' | 'PENDING' | 'APPROVED' | 'COMPLETED' | 'REJECTED';
type TypeFilter = 'ALL' | 'STUDENT' | 'TEACHER';

const formatDateTime = (value?: string | null): string => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

const formatClockTime = (value?: string | null): string => {
  if (!value) return '—';
  if (/^\d{1,2}:\d{2}/.test(value)) return value.slice(0, 5);
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
};

const isSameLocalDay = (value?: string | null, target = new Date()): boolean => {
  if (!value) return false;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return false;
  return (
    d.getFullYear() === target.getFullYear() &&
    d.getMonth() === target.getMonth() &&
    d.getDate() === target.getDate()
  );
};

const isPassOverdue = (item: GatePassItem): boolean => {
  if (item.status !== 'ACTIVE' || !item.returnTime) return false;
  const match = /^(\d{1,2}):(\d{2})/.exec(item.returnTime.trim());
  if (!match) return false;
  const baseDate = new Date(item.createdAt || item.requestedDate || Date.now());
  if (Number.isNaN(baseDate.getTime())) return false;
  const expected = new Date(baseDate);
  expected.setHours(Number(match[1]), Number(match[2]), 0, 0);
  return Date.now() > expected.getTime();
};

const getStatusBadgeConfig = (status: string) => {
  switch (status) {
    case 'PENDING':
      return {
        label: 'Pending',
        fullLabel: 'Pending Approval',
        className: 'bg-amber-50 text-amber-700 border border-amber-200',
        dot: 'bg-amber-500',
      };
    case 'APPROVED':
      return {
        label: 'Approved',
        fullLabel: 'Ready to Exit',
        className: 'bg-indigo-50 text-indigo-700 border border-indigo-200',
        dot: 'bg-indigo-600',
      };
    case 'ACTIVE':
      return {
        label: 'Outside',
        fullLabel: 'Outside Campus',
        className: 'bg-orange-50 text-orange-700 border border-orange-200',
        dot: 'bg-orange-500',
      };
    case 'COMPLETED':
      return {
        label: 'Returned',
        fullLabel: 'Safely Returned',
        className: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
        dot: 'bg-emerald-500',
      };
    case 'REJECTED':
      return {
        label: 'Rejected',
        fullLabel: 'Rejected',
        className: 'bg-rose-50 text-rose-700 border border-rose-200',
        dot: 'bg-rose-500',
      };
    default:
      return {
        label: status || 'Unknown',
        fullLabel: status || 'Unknown',
        className: 'bg-slate-100 text-slate-700 border border-slate-200',
        dot: 'bg-slate-400',
      };
  }
};

const EMPTY_STATE_COPY: Record<StatusFilter, { title: string; description: string }> = {
  ALL: {
    title: 'No Gate Passes Recorded Yet',
    description:
      'Start issuing student or staff exit passes from here. Approved slips generate instant QR-ready dual-copy prints for main gate security.',
  },
  PENDING: {
    title: 'All Caught Up on Approvals',
    description: 'There are no pending gate pass requests awaiting Principal or Admin review right now.',
  },
  APPROVED: {
    title: 'No Passes Waiting at Gate',
    description: 'No approved gate passes are currently queued for campus exit.',
  },
  OUTSIDE: {
    title: 'Campus Is All Clear',
    description: 'No students or staff members are currently outside campus on an active gate pass.',
  },
  COMPLETED: {
    title: 'No Returned Passes in View',
    description: 'Completed passes checked back in at the security gate will appear here.',
  },
  REJECTED: {
    title: 'No Rejected Passes',
    description: 'There are no declined gate pass requests matching your current filters.',
  },
};

export const GatePassPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';
  const isSecurity = user?.role === 'SECURITY';
  const isStudent = user?.role === 'STUDENT';
  const isTeacherRole = user?.role === 'TEACHER';
  const canManage = isAdmin || isSecurity;
  const canApprove = isAdmin;

  const [items, setItems] = useState<GatePassItem[]>([]);
  const [stats, setStats] = useState<GatePassStats>({
    studentOut: 0,
    staffOut: 0,
    totalPasses: 0,
    todayPasses: 0,
    completed: 0,
    approvedReady: 0,
    inside: 0,
    out: 0,
    pending: 0,
    overdue: 0,
  });
  const [schoolSettings, setSchoolSettings] = useState<SchoolSettingsData>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('ALL');
  const [classFilter, setClassFilter] = useState<string>('ALL');
  const [dateFilter, setDateFilter] = useState<'TODAY' | 'ALL'>('ALL');

  // Modals & action states
  const [previewItem, setPreviewItem] = useState<GatePassItem | null>(null);
  const [deleteConfirmItem, setDeleteConfirmItem] = useState<GatePassItem | null>(null);
  const [rejectConfirmItem, setRejectConfirmItem] = useState<GatePassItem | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  // Quick Verify Pass # modal state (Admin / Security)
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [verifyCode, setVerifyCode] = useState('');
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [verifyError, setVerifyError] = useState('');
  const [verifiedPass, setVerifiedPass] = useState<GatePassItem | null>(null);
  const [verifyActionBusy, setVerifyActionBusy] = useState(false);

  const loadGatePasses = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    try {
      const [passesRes, statsRes] = await Promise.all([
        api.get('/api/gate-pass?limit=250'),
        api.get('/api/gate-pass/stats').catch(() => null),
      ]);

      const rawPasses = passesRes?.data;
      const passesData = Array.isArray(rawPasses)
        ? rawPasses
        : Array.isArray(rawPasses?.data)
          ? rawPasses.data
          : [];
      setItems(passesData);

      if (statsRes?.data) {
        const s = statsRes.data?.data ?? statsRes.data;
        if (s && typeof s === 'object') {
          setStats({
            studentOut: Number(s.student?.out ?? 0),
            staffOut: Number(s.staff?.out ?? 0),
            totalPasses: Number(s.totalPasses ?? 0),
            todayPasses: Number(s.todayPasses ?? 0),
            completed: Number(s.completed ?? 0),
            approvedReady: Number(s.approvedReady ?? 0),
            inside: Number(s.inside ?? 0),
            out: Number(s.out ?? 0),
            pending: Number(s.pending ?? 0),
            overdue: Number(s.overdue ?? 0),
          });
        }
      }
    } catch (error: any) {
      console.error('Failed to load gate passes:', error);
      toast.error(error?.response?.data?.message || 'Failed to load gate passes');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadGatePasses();
    api
      .get('/api/settings')
      .then((res: any) => {
        const s = res?.data?.data ?? res?.data;
        if (s && typeof s === 'object') setSchoolSettings(s);
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const uniqueClassNames = useMemo(() => {
    const map = new Map<string, { name: string }>();
    items.forEach((item) => {
      if (item.student?.class?.name && !map.has(item.student.class.name)) {
        map.set(item.student.class.name, { name: item.student.class.name });
      }
    });
    return sortClasses(Array.from(map.values())).map((c) => c.name);
  }, [items]);

  const dateScopedItems = useMemo(() => {
    return items.filter((item) => {
      if (typeFilter !== 'ALL' && item.requestType !== typeFilter) return false;
      if (classFilter !== 'ALL') {
        if (item.requestType === 'TEACHER') return false;
        if (item.student?.class?.name !== classFilter) return false;
      }
      if (dateFilter === 'TODAY') {
        return isSameLocalDay(item.createdAt || item.requestedDate);
      }
      return true;
    });
  }, [items, typeFilter, classFilter, dateFilter]);

  const statusCounts = useMemo(() => {
    const counts = {
      ALL: dateScopedItems.length,
      OUTSIDE: 0,
      PENDING: 0,
      APPROVED: 0,
      COMPLETED: 0,
      REJECTED: 0,
    };
    dateScopedItems.forEach((item) => {
      if (item.status === 'ACTIVE') counts.OUTSIDE += 1;
      else if (item.status === 'PENDING') counts.PENDING += 1;
      else if (item.status === 'APPROVED') counts.APPROVED += 1;
      else if (item.status === 'COMPLETED') counts.COMPLETED += 1;
      else if (item.status === 'REJECTED') counts.REJECTED += 1;
    });
    return counts;
  }, [dateScopedItems]);

  const filteredItems = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return dateScopedItems.filter((item) => {
      if (statusFilter === 'OUTSIDE' && item.status !== 'ACTIVE') return false;
      if (statusFilter !== 'ALL' && statusFilter !== 'OUTSIDE' && item.status !== statusFilter) {
        return false;
      }
      if (!q) return true;

      const haystack = [
        item.slipNumber,
        item.reason,
        item.destination,
        item.student?.user?.name,
        item.student?.rollNo,
        item.student?.fatherName,
        item.student?.mobileNumber,
        item.student?.class?.name,
        item.student?.class?.section,
        item.requester?.name,
        item.requester?.phone,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [dateScopedItems, statusFilter, searchTerm]);

  const kpiMetrics = useMemo(() => {
    const todayItems = items.filter((item) => isSameLocalDay(item.createdAt || item.requestedDate));
    const currentlyOutside = items.filter((item) => item.status === 'ACTIVE').length;
    const pendingApproval = items.filter((item) => item.status === 'PENDING').length;
    const approvedReady = items.filter((item) => item.status === 'APPROVED').length;
    const safelyReturned = items.filter((item) => item.status === 'COMPLETED').length;
    const overdueLocal = items.filter(isPassOverdue).length;

    return {
      totalPasses: Math.max(items.length, stats.totalPasses),
      passesToday: Math.max(todayItems.length, stats.todayPasses),
      pendingApproval: Math.max(pendingApproval, stats.pending),
      approvedReady: Math.max(approvedReady, stats.approvedReady),
      currentlyOutside: Math.max(currentlyOutside, stats.out),
      // Strictly completed gate passes (never total students inside campus)
      safelyReturned: Math.max(safelyReturned, stats.completed),
      overdueCount: Math.max(overdueLocal, stats.overdue),
    };
  }, [items, stats]);

  const hasActiveFilters =
    Boolean(searchTerm.trim()) ||
    statusFilter !== 'ALL' ||
    classFilter !== 'ALL' ||
    typeFilter !== 'ALL' ||
    dateFilter === 'TODAY';

  const resetAllFilters = () => {
    setSearchTerm('');
    setStatusFilter('ALL');
    setClassFilter('ALL');
    setTypeFilter('ALL');
    setDateFilter('ALL');
  };

  const openVerifyModal = () => {
    setVerifyCode('');
    setVerifyError('');
    setVerifiedPass(null);
    setVerifyOpen(true);
  };

  const handleUpdateStatus = async (
    item: GatePassItem,
    status: 'APPROVED' | 'REJECTED' | 'ACTIVE' | 'COMPLETED',
    reasonText?: string
  ) => {
    setActionBusyId(item.id);
    try {
      await api.patch(`/api/gate-pass/${item.id}`, {
        status,
        ...(reasonText ? { rejectionReason: reasonText } : {}),
      });
      const labelMap: Record<string, string> = {
        APPROVED: 'Gate pass approved',
        REJECTED: 'Gate pass rejected',
        ACTIVE: 'Marked as exited campus',
        COMPLETED: 'Marked as safely returned',
      };
      toast.success(labelMap[status] || 'Gate pass updated');
      setRejectConfirmItem(null);
      setRejectionReason('');
      await loadGatePasses(true);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to update gate pass status');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleVerifyLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = verifyCode.trim();
    if (!code) {
      setVerifyError('Please enter a Gate Pass number (e.g. GP-123456)');
      return;
    }
    setVerifyLoading(true);
    setVerifyError('');
    setVerifiedPass(null);
    try {
      const res: any = await api.get('/api/gate-pass/lookup', { params: { code } });
      const pass = res?.data?.data ?? res?.data;
      if (!pass || !pass.id) {
        setVerifyError('No Gate Pass found for this number.');
      } else {
        setVerifiedPass(pass);
      }
    } catch (error: any) {
      setVerifyError(error?.response?.data?.message || 'No Gate Pass found for this number.');
    } finally {
      setVerifyLoading(false);
    }
  };

  const handleVerifyAction = async (action: 'OUT' | 'IN') => {
    if (!verifiedPass) return;
    setVerifyActionBusy(true);
    try {
      const res: any = await api.post('/api/gate-pass/scan', {
        code: verifiedPass.slipNumber || verifiedPass.id,
        action,
      });
      const updated = res?.data?.data ?? res?.data;
      if (updated) setVerifiedPass(updated);
      toast.success(action === 'OUT' ? 'Marked EXITED campus' : 'Marked RETURNED safely');
      await loadGatePasses(true);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to update gate pass');
    } finally {
      setVerifyActionBusy(false);
    }
  };

  const handleDeletePass = async () => {
    if (!deleteConfirmItem) return;
    setActionBusyId(deleteConfirmItem.id);
    try {
      await api.delete(`/api/gate-pass/${deleteConfirmItem.id}`);
      toast.success('Gate pass deleted');
      setDeleteConfirmItem(null);
      await loadGatePasses(true);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to delete gate pass');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleExportCsv = () => {
    if (filteredItems.length === 0) {
      toast.error('No gate passes available to export');
      return;
    }

    const escapeCsv = (val: any) => `"${String(val ?? '').replace(/"/g, '""')}"`;

    const headers = [
      'Slip Number',
      'Type',
      'Name',
      'Class / Role',
      'Roll / Phone',
      'Reason',
      'Destination',
      'Exit Time',
      'Return Time',
      'Status',
      'Approved By',
      'Created At',
    ];

    const rows = filteredItems.map((item) => {
      const isTeacher = item.requestType === 'TEACHER';
      const personName = isTeacher
        ? item.requester?.name || 'Staff'
        : item.student?.user?.name || 'Student';
      const classOrRole = isTeacher
        ? item.requester?.designation || item.requester?.role || 'Staff'
        : item.student?.class
          ? `${item.student.class.name} ${item.student.class.section || ''}`.trim()
          : '—';
      const identity = isTeacher
        ? item.requester?.phone || '—'
        : `${item.student?.rollNo || '—'} / ${item.student?.mobileNumber || item.student?.user?.phone || '—'}`;

      return [
        item.slipNumber || item.id.slice(0, 8),
        item.requestType,
        personName,
        classOrRole,
        identity,
        item.reason,
        item.destination || '—',
        item.exitTime || '—',
        item.returnTime || '—',
        item.status,
        item.approvedBy?.name || '—',
        formatDateTime(item.createdAt || item.requestedDate),
      ]
        .map(escapeCsv)
        .join(',');
    });

    const csv = [headers.map(escapeCsv).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gate-passes-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filteredItems.length} gate passes`);
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-[#F4F7FC]">
        <LoadingSpinner />
      </div>
    );
  }

  const emptyCopy = EMPTY_STATE_COPY[statusFilter];

  const kpiCards: Array<{
    id: string;
    label: string;
    value: number;
    subtext: string;
    icon: React.ReactNode;
    accentBar: string;
    iconWrap: string;
    activeRing: string;
    isActive: boolean;
    pulse?: boolean;
    onClick: () => void;
  }> = [
    {
      id: 'TODAY',
      label: dateFilter === 'TODAY' ? 'Issued Today' : 'All Passes',
      value: dateFilter === 'TODAY' ? kpiMetrics.passesToday : kpiMetrics.totalPasses,
      subtext:
        dateFilter === 'TODAY'
          ? `${kpiMetrics.totalPasses} total in register`
          : `${kpiMetrics.passesToday} issued today`,
      icon: <Activity className="w-4 h-4" />,
      accentBar: 'bg-[#0E2666]',
      iconWrap: 'bg-blue-50 text-[#0E2666] border-blue-100',
      activeRing: 'border-[#0E2666] ring-2 ring-[#0E2666]/15',
      isActive: statusFilter === 'ALL',
      onClick: () => {
        setStatusFilter('ALL');
      },
    },
    {
      id: 'PENDING',
      label: 'Pending Approval',
      value: kpiMetrics.pendingApproval,
      subtext: 'Awaiting review',
      icon: <Clock className="w-4 h-4" />,
      accentBar: 'bg-amber-500',
      iconWrap: 'bg-amber-50 text-amber-600 border-amber-100',
      activeRing: 'border-amber-500 ring-2 ring-amber-500/20',
      isActive: statusFilter === 'PENDING',
      onClick: () => {
        setDateFilter('ALL');
        setStatusFilter(statusFilter === 'PENDING' ? 'ALL' : 'PENDING');
      },
    },
    {
      id: 'APPROVED',
      label: 'Ready to Exit',
      value: kpiMetrics.approvedReady,
      subtext: 'Approved for gate',
      icon: <FileCheck2 className="w-4 h-4" />,
      accentBar: 'bg-indigo-600',
      iconWrap: 'bg-indigo-50 text-indigo-600 border-indigo-100',
      activeRing: 'border-indigo-600 ring-2 ring-indigo-600/20',
      isActive: statusFilter === 'APPROVED',
      onClick: () => {
        setDateFilter('ALL');
        setStatusFilter(statusFilter === 'APPROVED' ? 'ALL' : 'APPROVED');
      },
    },
    {
      id: 'OUTSIDE',
      label: 'Outside Campus',
      value: kpiMetrics.currentlyOutside,
      subtext:
        kpiMetrics.overdueCount > 0
          ? `${kpiMetrics.overdueCount} overdue return`
          : 'Currently out',
      icon: <LogOut className="w-4 h-4" />,
      accentBar: kpiMetrics.overdueCount > 0 ? 'bg-rose-500' : 'bg-orange-500',
      iconWrap:
        kpiMetrics.overdueCount > 0
          ? 'bg-rose-50 text-rose-600 border-rose-200'
          : 'bg-orange-50 text-orange-600 border-orange-100',
      activeRing:
        kpiMetrics.overdueCount > 0
          ? 'border-rose-500 ring-2 ring-rose-500/20'
          : 'border-orange-500 ring-2 ring-orange-500/20',
      isActive: statusFilter === 'OUTSIDE',
      pulse: kpiMetrics.currentlyOutside > 0,
      onClick: () => {
        setDateFilter('ALL');
        setStatusFilter(statusFilter === 'OUTSIDE' ? 'ALL' : 'OUTSIDE');
      },
    },
    {
      id: 'COMPLETED',
      label: 'Safely Returned',
      value: kpiMetrics.safelyReturned,
      subtext: 'Checked back in',
      icon: <CheckCircle2 className="w-4 h-4" />,
      accentBar: 'bg-emerald-500',
      iconWrap: 'bg-emerald-50 text-emerald-600 border-emerald-100',
      activeRing: 'border-emerald-500 ring-2 ring-emerald-500/20',
      isActive: statusFilter === 'COMPLETED',
      onClick: () => {
        setDateFilter('ALL');
        setStatusFilter(statusFilter === 'COMPLETED' ? 'ALL' : 'COMPLETED');
      },
    },
  ];

  return (
    <div className="min-h-screen bg-[#F3F6FB] pb-12">
      <PageHeader
        title={isStudent ? 'My Gate Passes' : 'Gate Pass Command Center'}
        icon={<ShieldCheck className="w-5 h-5" />}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => loadGatePasses(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-bold transition-all cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            {canManage && (
              <button
                type="button"
                onClick={openVerifyModal}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 text-amber-100 border border-amber-300/35 text-xs font-bold transition-all cursor-pointer"
              >
                <ScanLine className="w-3.5 h-3.5 text-amber-300" />
                <span>Verify Pass #</span>
              </button>
            )}

            {!isStudent && (
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-bold transition-all cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => navigate('/leave/gate-pass/new')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-[#0E2666] hover:bg-blue-50 text-xs font-black shadow-md transition-all cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{isStudent || isTeacherRole ? 'Request Pass' : 'Issue Gate Pass'}</span>
            </button>
          </div>
        }
      />

      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-5 space-y-4">
        {/* Live Overdue Alert Banner (Only when active passes are overdue) */}
        {kpiMetrics.overdueCount > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-black">
                  {kpiMetrics.overdueCount} Overdue Gate Pass{kpiMetrics.overdueCount > 1 ? 'es' : ''}
                </p>
                <p className="text-xs text-rose-700/90 font-medium">
                  Past expected return time and not yet checked back in at the security gate.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setDateFilter('ALL');
                setStatusFilter('OUTSIDE');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <span>Inspect Outside</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Unified 5-Card Interactive Metric Strip (Replaces bulky pastel KPIs + duplicate pill row) */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
          {kpiCards.map((card) => (
            <button
              key={card.id}
              type="button"
              onClick={card.onClick}
              className={`group relative overflow-hidden text-left bg-white rounded-2xl border px-4 py-3.5 transition-all cursor-pointer shadow-xs hover:shadow-md hover:-translate-y-0.5 ${
                card.isActive ? card.activeRing : 'border-slate-200/90 hover:border-slate-300'
              }`}
            >
              <span className={`absolute inset-x-0 top-0 h-[3px] ${card.accentBar}`} />
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 truncate">
                      {card.label}
                    </span>
                    {card.pulse && (
                      <span className="relative flex h-2 w-2 shrink-0">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-orange-400 opacity-75" />
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-orange-500" />
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-2xl font-black text-slate-900 tabular-nums tracking-tight">
                    {card.value}
                  </p>
                  <p
                    className={`mt-0.5 text-[11px] font-semibold truncate ${
                      card.id === 'OUTSIDE' && kpiMetrics.overdueCount > 0
                        ? 'text-rose-600'
                        : 'text-slate-500'
                    }`}
                  >
                    {card.subtext}
                  </p>
                </div>
                <div
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${card.iconWrap}`}
                >
                  {card.icon}
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Clean Single-Row Command Filter Bar */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs px-4 py-3">
          <div className="flex flex-col lg:flex-row lg:items-center gap-2.5">
            {/* Search */}
            <div className="relative flex-1 min-w-0">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder={
                  isStudent
                    ? 'Search slip #, reason, or destination...'
                    : 'Search name, roll no, slip #, reason, destination...'
                }
                className="w-full pl-10 pr-9 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0E2666]/15 focus:border-[#0E2666] transition-all"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Type Segmented Toggle */}
              {!isStudent && (
                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-0.5">
                  {(
                    [
                      { key: 'ALL', label: 'All' },
                      { key: 'STUDENT', label: 'Students' },
                      { key: 'TEACHER', label: 'Staff' },
                    ] as { key: TypeFilter; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => {
                        setTypeFilter(opt.key);
                        if (opt.key === 'TEACHER') setClassFilter('ALL');
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        typeFilter === opt.key
                          ? 'bg-white text-[#0E2666] shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Class Filter (Only when classes exist in register) */}
              {!isStudent && typeFilter !== 'TEACHER' && uniqueClassNames.length > 0 && (
                <select
                  value={classFilter}
                  onChange={(e) => {
                    setClassFilter(e.target.value);
                    if (e.target.value !== 'ALL') setTypeFilter('STUDENT');
                  }}
                  className="px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#0E2666]/15 focus:border-[#0E2666]"
                >
                  <option value="ALL">All Classes</option>
                  {uniqueClassNames.map((clsName) => (
                    <option key={clsName} value={clsName}>
                      {clsName}
                    </option>
                  ))}
                </select>
              )}

              {/* Date Range Segmented Toggle */}
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-0.5">
                <button
                  type="button"
                  onClick={() => setDateFilter('ALL')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    dateFilter === 'ALL'
                      ? 'bg-[#0E2666] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All Records
                </button>
                <button
                  type="button"
                  onClick={() => setDateFilter('TODAY')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    dateFilter === 'TODAY'
                      ? 'bg-[#0E2666] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Today
                </button>
              </div>

              {/* Rejected Quick Toggle (kept compact outside main KPI row) */}
              <button
                type="button"
                onClick={() => setStatusFilter(statusFilter === 'REJECTED' ? 'ALL' : 'REJECTED')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  statusFilter === 'REJECTED'
                    ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                    : 'bg-rose-50/60 text-rose-700 border-rose-200 hover:bg-rose-50'
                }`}
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Rejected</span>
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-black ${
                    statusFilter === 'REJECTED'
                      ? 'bg-white/20 text-white'
                      : 'bg-white text-rose-700 border border-rose-200'
                  }`}
                >
                  {statusCounts.REJECTED}
                </span>
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-bold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Main Register Area */}
        {filteredItems.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="px-6 py-12 text-center">
              <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-[#0E2666] to-[#1D4ED8] text-white flex items-center justify-center shadow-lg shadow-blue-900/15 mb-4">
                <ShieldCheck className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-black text-slate-900">{emptyCopy.title}</h3>
              <p className="mt-1.5 text-sm text-slate-500 max-w-lg mx-auto">
                {dateFilter === 'TODAY' && statusFilter === 'ALL'
                  ? 'No gate passes have been issued today yet. Switch to All Records or issue a new gate pass.'
                  : emptyCopy.description}
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition-all cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset All Filters</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => navigate('/leave/gate-pass/new')}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0E2666] hover:bg-[#173580] text-white text-xs font-black shadow-md shadow-blue-950/15 transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{isStudent || isTeacherRole ? 'Request Gate Pass' : 'Issue Gate Pass'}</span>
                </button>

                {canManage && (
                  <button
                    type="button"
                    onClick={openVerifyModal}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold transition-all cursor-pointer"
                  >
                    <ScanLine className="w-3.5 h-3.5" />
                    <span>Verify Pass #</span>
                  </button>
                )}
              </div>
            </div>

            {/* Subtle 3-Step Workflow Strip */}
            <div className="border-t border-slate-100 bg-slate-50/70 px-6 py-4">
              <div className="max-w-3xl mx-auto grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-blue-100 text-[#0E2666] flex items-center justify-center shrink-0 text-xs font-black">
                    1
                  </div>
                  <div>
                    <p className="text-xs font-black text-slate-800">Issue or Request</p>
                    <p className="text-[11px] text-slate-500">Student or staff exit slip</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0 text-xs font-black">
                    2
                  </div>
                  <div>
                    <p className="text-xs font-black text-slate-800">Admin Approval</p>
                    <p className="text-[11px] text-slate-500">Instant dual-copy QR slip</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0 text-xs font-black">
                    3
                  </div>
                  <div>
                    <p className="text-xs font-black text-slate-800">Gate Exit &amp; Return</p>
                    <p className="text-[11px] text-slate-500">Live security verification</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Register Meta Strip */}
            <div className="flex items-center justify-between px-1">
              <p className="text-xs font-bold text-slate-500">
                Showing <span className="text-slate-900">{filteredItems.length}</span> of{' '}
                <span className="text-slate-900">{dateScopedItems.length}</span> gate passes
                {statusFilter !== 'ALL' && (
                  <span className="ml-1.5 text-[#0E2666]">
                    • {getStatusBadgeConfig(statusFilter === 'OUTSIDE' ? 'ACTIVE' : statusFilter).fullLabel}
                  </span>
                )}
              </p>
            </div>

            {/* Desktop Data Table */}
            <div className="hidden lg:block bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="bg-[#0F234B] text-white">
                      <th className="py-3 px-4 text-[11px] font-bold uppercase tracking-wider whitespace-nowrap">
                        Slip # &amp; Issued
                      </th>
                      <th className="py-3 px-4 text-[11px] font-bold uppercase tracking-wider">
                        Person &amp; Identity
                      </th>
                      <th className="py-3 px-4 text-[11px] font-bold uppercase tracking-wider">
                        Purpose &amp; Timing
                      </th>
                      <th className="py-3 px-4 text-[11px] font-bold uppercase tracking-wider whitespace-nowrap">
                        Status
                      </th>
                      <th className="py-3 px-4 text-[11px] font-bold uppercase tracking-wider text-right whitespace-nowrap">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredItems.map((item) => {
                      const isTeacher = item.requestType === 'TEACHER';
                      const personName = isTeacher
                        ? item.requester?.name || 'Staff Member'
                        : item.student?.user?.name || 'Unknown Student';
                      const rawPhoto = isTeacher
                        ? item.requester?.photoUrl
                        : item.student?.user?.photoUrl;
                      const photoUrl = getPhotoUrl(rawPhoto);
                      const phoneNumber = isTeacher
                        ? item.requester?.phone
                        : item.student?.mobileNumber || item.student?.user?.phone;
                      const statusCfg = getStatusBadgeConfig(item.status);
                      const overdue = isPassOverdue(item);
                      const isBusy = actionBusyId === item.id;
                      const canDelete =
                        isAdmin || (item.status === 'PENDING' && item.requesterId === user?.id);

                      return (
                        <tr
                          key={item.id}
                          className={`transition-colors align-middle ${
                            overdue ? 'bg-rose-50/40 hover:bg-rose-50/70' : 'hover:bg-slate-50/80'
                          }`}
                        >
                          {/* Slip & Issued */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-[#0E2666] font-mono text-xs font-black">
                              {item.slipNumber || `#${item.id.slice(0, 8).toUpperCase()}`}
                            </span>
                            <div className="mt-1.5 flex items-center gap-1 text-[11px] text-slate-500 font-medium">
                              <Calendar className="w-3 h-3 text-slate-400" />
                              <span>{formatDateTime(item.createdAt || item.requestedDate)}</span>
                            </div>
                          </td>

                          {/* Person & Identity */}
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              {photoUrl ? (
                                <img
                                  src={photoUrl}
                                  alt={personName}
                                  className="w-10 h-10 rounded-full object-cover border-2 border-slate-200 shrink-0"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-full bg-[#0E2666]/10 text-[#0E2666] font-black text-sm flex items-center justify-center shrink-0 border border-[#0E2666]/15">
                                  {personName.charAt(0).toUpperCase()}
                                </div>
                              )}
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-bold text-sm text-slate-900 truncate">
                                    {personName}
                                  </span>
                                  <span
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wide ${
                                      isTeacher
                                        ? 'bg-sky-50 text-sky-700 border border-sky-200'
                                        : 'bg-blue-50 text-[#0E2666] border border-blue-200'
                                    }`}
                                  >
                                    {isTeacher ? (
                                      <>
                                        <UserCheck className="w-2.5 h-2.5" />
                                        Staff
                                      </>
                                    ) : (
                                      <>
                                        <GraduationCap className="w-2.5 h-2.5" />
                                        Student
                                      </>
                                    )}
                                  </span>
                                </div>

                                <div className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-500">
                                  {isTeacher ? (
                                    <span>{item.requester?.designation || item.requester?.role || 'Faculty'}</span>
                                  ) : (
                                    <>
                                      <span className="font-semibold text-slate-700">
                                        {item.student?.class
                                          ? `${item.student.class.name}${
                                              item.student.class.section ? ` - ${item.student.class.section}` : ''
                                            }`
                                          : 'No Class'}
                                      </span>
                                      {item.student?.rollNo && <span>Roll {item.student.rollNo}</span>}
                                    </>
                                  )}
                                  {phoneNumber && (
                                    <a
                                      href={`tel:${phoneNumber.replace(/[^\d+]/g, '')}`}
                                      className="inline-flex items-center gap-1 font-bold text-[#0E2666] hover:underline"
                                      title="Tap to call"
                                    >
                                      <Phone className="w-3 h-3" />
                                      {phoneNumber}
                                    </a>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Purpose & Timing */}
                          <td className="py-3.5 px-4 max-w-xs">
                            <p className="text-sm font-semibold text-slate-800 line-clamp-1">
                              {item.reason}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px]">
                              {item.destination && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-semibold">
                                  <MapPin className="w-3 h-3 text-[#0E2666]" />
                                  {item.destination}
                                </span>
                              )}
                              {(item.exitTime || item.returnTime || item.actualExitTime || item.actualReturnTime) && (
                                <span
                                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-bold ${
                                    overdue
                                      ? 'bg-rose-100 text-rose-700 border border-rose-200'
                                      : 'bg-blue-50/70 text-slate-700 border border-blue-100'
                                  }`}
                                >
                                  <Clock className="w-3 h-3" />
                                  {formatClockTime(item.actualExitTime || item.exitTime)} →{' '}
                                  {formatClockTime(item.actualReturnTime || item.returnTime)}
                                </span>
                              )}
                              {overdue && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-600 text-white font-black uppercase tracking-wide text-[10px]">
                                  <AlertTriangle className="w-3 h-3" />
                                  Overdue
                                </span>
                              )}
                            </div>
                            {item.rejectionReason && (
                              <p className="mt-1 text-[11px] font-semibold text-rose-600">
                                Note: {item.rejectionReason}
                              </p>
                            )}
                          </td>

                          {/* Status */}
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${statusCfg.className}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${statusCfg.dot}`} />
                              {statusCfg.fullLabel}
                            </span>
                            {item.approvedBy?.name && item.status !== 'PENDING' && (
                              <p className="mt-1 text-[11px] font-medium text-slate-500">
                                By {item.approvedBy.name}
                              </p>
                            )}
                          </td>

                          {/* Actions */}
                          <td className="py-3.5 px-4 whitespace-nowrap text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              {canApprove && item.status === 'PENDING' && (
                                <>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => handleUpdateStatus(item, 'APPROVED')}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                    <span>Approve</span>
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => {
                                      setRejectConfirmItem(item);
                                      setRejectionReason('');
                                    }}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                                  >
                                    <XCircle className="w-3.5 h-3.5" />
                                    <span>Reject</span>
                                  </button>
                                </>
                              )}

                              {canManage && item.status === 'APPROVED' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleUpdateStatus(item, 'ACTIVE')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                                >
                                  <LogOut className="w-3.5 h-3.5" />
                                  <span>Mark Out</span>
                                </button>
                              )}

                              {canManage && item.status === 'ACTIVE' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleUpdateStatus(item, 'COMPLETED')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
                                >
                                  <LogIn className="w-3.5 h-3.5" />
                                  <span>Mark Returned</span>
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => setPreviewItem(item)}
                                title="Preview Dual-Copy Slip"
                                className="p-2 rounded-lg bg-slate-100 hover:bg-blue-50 text-slate-600 hover:text-[#0E2666] border border-slate-200 transition-colors cursor-pointer"
                              >
                                <Eye className="w-4 h-4" />
                              </button>

                              <button
                                type="button"
                                onClick={() => printGatePassSlip(item, schoolSettings)}
                                title="Print Gate Pass Slip"
                                className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 transition-colors cursor-pointer"
                              >
                                <Printer className="w-4 h-4" />
                              </button>

                              {canDelete && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setDeleteConfirmItem(item)}
                                  title="Delete Gate Pass"
                                  className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 transition-colors cursor-pointer disabled:opacity-50"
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

            {/* Mobile Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 lg:hidden">
              {filteredItems.map((item) => {
                const isTeacher = item.requestType === 'TEACHER';
                const personName = isTeacher
                  ? item.requester?.name || 'Staff Member'
                  : item.student?.user?.name || 'Unknown Student';
                const rawPhoto = isTeacher
                  ? item.requester?.photoUrl
                  : item.student?.user?.photoUrl;
                const photoUrl = getPhotoUrl(rawPhoto);
                const phoneNumber = isTeacher
                  ? item.requester?.phone
                  : item.student?.mobileNumber || item.student?.user?.phone;
                const statusCfg = getStatusBadgeConfig(item.status);
                const overdue = isPassOverdue(item);
                const isBusy = actionBusyId === item.id;
                const canDelete =
                  isAdmin || (item.status === 'PENDING' && item.requesterId === user?.id);

                return (
                  <div
                    key={item.id}
                    className={`bg-white rounded-2xl border shadow-xs p-4 space-y-3 ${
                      overdue ? 'border-rose-300' : 'border-slate-200/90'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-[#0E2666] font-mono text-xs font-black">
                        {item.slipNumber || `#${item.id.slice(0, 8).toUpperCase()}`}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {overdue && (
                          <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-black uppercase">
                            Overdue
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${statusCfg.className}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${statusCfg.dot}`} />
                          {statusCfg.label}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      {photoUrl ? (
                        <img
                          src={photoUrl}
                          alt={personName}
                          className="w-11 h-11 rounded-full object-cover border-2 border-slate-200 shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-full bg-[#0E2666]/10 text-[#0E2666] font-black flex items-center justify-center border border-[#0E2666]/15 shrink-0">
                          {personName.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="font-bold text-slate-900 text-sm truncate">{personName}</p>
                        <p className="text-xs text-slate-500">
                          {isTeacher
                            ? item.requester?.designation || 'Staff Member'
                            : `${item.student?.class?.name || 'No Class'}${
                                item.student?.class?.section ? ` - ${item.student.class.section}` : ''
                              }${item.student?.rollNo ? ` • Roll ${item.student.rollNo}` : ''}`}
                        </p>
                        {phoneNumber && (
                          <a
                            href={`tel:${phoneNumber.replace(/[^\d+]/g, '')}`}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0E2666] mt-0.5"
                          >
                            <Phone className="w-3 h-3" />
                            {phoneNumber}
                          </a>
                        )}
                      </div>
                    </div>

                    <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 space-y-1.5">
                      <p className="text-xs font-semibold text-slate-800">{item.reason}</p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                        {item.destination && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-[#0E2666]" />
                            {item.destination}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatClockTime(item.actualExitTime || item.exitTime)} →{' '}
                          {formatClockTime(item.actualReturnTime || item.returnTime)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {canApprove && item.status === 'PENDING' && (
                          <>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleUpdateStatus(item, 'APPROVED')}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                setRejectConfirmItem(item);
                                setRejectionReason('');
                              }}
                              className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer disabled:opacity-50"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {canManage && item.status === 'APPROVED' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleUpdateStatus(item, 'ACTIVE')}
                            className="px-3 py-1.5 rounded-lg bg-orange-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                          >
                            Mark Out
                          </button>
                        )}
                        {canManage && item.status === 'ACTIVE' && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleUpdateStatus(item, 'COMPLETED')}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                          >
                            Mark Returned
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewItem(item)}
                          className="p-2 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => printGatePassSlip(item, schoolSettings)}
                          className="p-2 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 cursor-pointer"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmItem(item)}
                            className="p-2 rounded-lg bg-rose-50 text-rose-600 border border-rose-200 cursor-pointer"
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
          </>
        )}
      </div>

      {/* SLIP PREVIEW MODAL */}
      {previewItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4"
          onClick={() => setPreviewItem(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 bg-gradient-to-r from-[#0E2666] to-[#081742] text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center">
                  <Printer className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold">
                    Dual-Copy Gate Pass Preview ({previewItem.slipNumber || previewItem.id.slice(0, 8)})
                  </h3>
                  <p className="text-xs text-blue-200">
                    School Office Copy + Gate Security Copy • A4 Landscape Layout
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => printGatePassSlip(previewItem, schoolSettings)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-[#0E2666] hover:bg-blue-50 text-xs font-black shadow-sm cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print Slip</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewItem(null)}
                  className="p-1.5 rounded-lg bg-white/10 hover:bg-white/25 text-white cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-5 overflow-auto bg-[#F3F6FB] flex-1">
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-3 overflow-x-auto">
                <GatePassPrint gatePass={previewItem} schoolSettings={schoolSettings} />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* REJECT REASON MODAL */}
      {rejectConfirmItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4"
          onClick={() => setRejectConfirmItem(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-gradient-to-r from-rose-700 to-rose-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <XCircle className="w-5 h-5" />
                <h3 className="font-bold text-base">Reject Gate Pass</h3>
              </div>
              <button
                type="button"
                onClick={() => setRejectConfirmItem(null)}
                className="p-1 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-sm text-slate-600">
                Enter an optional rejection reason for{' '}
                <span className="font-bold text-slate-900">
                  {rejectConfirmItem.requestType === 'TEACHER'
                    ? rejectConfirmItem.requester?.name
                    : rejectConfirmItem.student?.user?.name}
                </span>
                .
              </p>
              <textarea
                rows={3}
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Reason for rejecting this gate pass request..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500"
              />
              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setRejectConfirmItem(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={actionBusyId === rejectConfirmItem.id}
                  onClick={() =>
                    handleUpdateStatus(rejectConfirmItem, 'REJECTED', rejectionReason.trim())
                  }
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-60"
                >
                  Confirm Rejection
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* QUICK VERIFY PASS # MODAL */}
      {verifyOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4"
          onClick={() => setVerifyOpen(false)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-gradient-to-r from-[#0E2666] to-[#081742] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ScanLine className="w-5 h-5 text-amber-300" />
                <h3 className="font-bold text-base">Verify Gate Pass #</h3>
              </div>
              <button
                type="button"
                onClick={() => setVerifyOpen(false)}
                className="p-1 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <form onSubmit={handleVerifyLookup} className="flex gap-2">
                <input
                  type="text"
                  autoFocus
                  value={verifyCode}
                  onChange={(e) => setVerifyCode(e.target.value)}
                  placeholder="Enter GP-123456 or scan QR..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0E2666]/15 focus:border-[#0E2666]"
                />
                <button
                  type="submit"
                  disabled={verifyLoading}
                  className="px-4 py-2.5 rounded-xl bg-[#0E2666] hover:bg-[#173580] text-white text-xs font-black cursor-pointer disabled:opacity-60"
                >
                  {verifyLoading ? 'Checking...' : 'Check'}
                </button>
              </form>

              {verifyError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                  {verifyError}
                </div>
              )}

              {verifiedPass &&
                (() => {
                  const isT = verifiedPass.requestType === 'TEACHER';
                  const pName = isT ? verifiedPass.requester?.name : verifiedPass.student?.user?.name;
                  const pPhoto = getPhotoUrl(
                    isT ? verifiedPass.requester?.photoUrl : verifiedPass.student?.user?.photoUrl
                  );
                  const badge = getStatusBadgeConfig(verifiedPass.status);
                  return (
                    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          {pPhoto ? (
                            <img
                              src={pPhoto}
                              alt={pName || 'Person'}
                              className="w-11 h-11 rounded-full object-cover border-2 border-white shadow-xs shrink-0"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-full bg-[#0E2666] text-white font-black text-sm flex items-center justify-center shrink-0">
                              {(pName || 'U').charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-[11px] font-mono font-black text-[#0E2666]">
                              {verifiedPass.slipNumber}
                            </p>
                            <p className="text-sm font-black text-slate-900 truncate">
                              {pName || 'Unknown'}
                            </p>
                            <p className="text-xs font-semibold text-slate-500">
                              {isT
                                ? 'Staff / Teacher'
                                : `${verifiedPass.student?.class?.name || ''} ${
                                    verifiedPass.student?.class?.section || ''
                                  }`.trim() || 'Student'}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <div className="text-xs text-slate-600 space-y-1 bg-white rounded-xl border border-slate-200/80 p-3">
                        <p>
                          <strong className="text-slate-800">Reason:</strong>{' '}
                          {verifiedPass.reason || '—'}
                        </p>
                        {verifiedPass.destination && (
                          <p>
                            <strong className="text-slate-800">Destination:</strong>{' '}
                            {verifiedPass.destination}
                          </p>
                        )}
                      </div>
                      <div className="flex gap-2">
                        {verifiedPass.status === 'APPROVED' && (
                          <button
                            type="button"
                            disabled={verifyActionBusy}
                            onClick={() => handleVerifyAction('OUT')}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-black cursor-pointer disabled:opacity-60"
                          >
                            <LogOut className="w-3.5 h-3.5" /> Mark Exited (OUT)
                          </button>
                        )}
                        {verifiedPass.status === 'ACTIVE' && (
                          <button
                            type="button"
                            disabled={verifyActionBusy}
                            onClick={() => handleVerifyAction('IN')}
                            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer disabled:opacity-60"
                          >
                            <LogIn className="w-3.5 h-3.5" /> Mark Returned (IN)
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })()}
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deleteConfirmItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-sm p-4"
          onClick={() => setDeleteConfirmItem(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 bg-gradient-to-r from-[#0E2666] to-[#081742] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <Shield className="w-5 h-5 text-rose-300" />
                <h3 className="font-bold text-base">Delete Gate Pass</h3>
              </div>
              <button
                type="button"
                onClick={() => setDeleteConfirmItem(null)}
                className="p-1 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-sm text-slate-600">
                Are you sure you want to permanently remove slip{' '}
                <span className="font-bold text-slate-900">
                  {deleteConfirmItem.slipNumber || deleteConfirmItem.id.slice(0, 8)}
                </span>{' '}
                for{' '}
                <span className="font-bold text-slate-900">
                  {deleteConfirmItem.requestType === 'TEACHER'
                    ? deleteConfirmItem.requester?.name
                    : deleteConfirmItem.student?.user?.name}
                </span>
                ? This action cannot be undone.
              </p>
              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setDeleteConfirmItem(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={actionBusyId === deleteConfirmItem.id}
                  onClick={handleDeletePass}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {actionBusyId === deleteConfirmItem.id ? 'Deleting...' : 'Delete Pass'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GatePassPage;
