import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Download,
  ExternalLink,
  Eye,
  FileText,
  IndianRupee,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import { getPhotoUrl } from '../../utils/photo';
import { sortClasses } from '../../utils/sortClasses';

interface PaymentRecord {
  id: string;
  studentId: string;
  amountPaid: number;
  method: string;
  utrNumber?: string | null;
  receiptNo?: string | null;
  screenshotUrl?: string | null;
  remarks?: string | null;
  status: string;
  paymentDate?: string;
  createdAt: string;
  student?: {
    rollNo?: string;
    user?: { name?: string; phone?: string };
    class?: { name?: string; section?: string };
  };
  feeStructure?: {
    name?: string;
    amount?: number;
  };
}

type QueueTab = 'PENDING' | 'PAID' | 'REJECTED' | 'ALL';

const formatShortDate = (value?: string | null): string => {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const getStatusBadge = (status: string) => {
  switch (status) {
    case 'PAID':
      return {
        label: 'Verified & Paid',
        cls: 'bg-[#D1FAE5] text-[#047857] border border-[#A7F3D0]',
        dot: 'bg-[#10B981]',
      };
    case 'REJECTED':
      return {
        label: 'Rejected',
        cls: 'bg-[#FFE4E6] text-[#BE123C] border border-[#FECDD3]',
        dot: 'bg-[#E11D48]',
      };
    case 'PENDING':
    default:
      return {
        label: 'Pending Verification',
        cls: 'bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]',
        dot: 'bg-[#D97706]',
      };
  }
};

export const PendingFeeApprovals: React.FC = () => {
  const [pendingList, setPendingList] = useState<PaymentRecord[]>([]);
  const [allPayments, setAllPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [queueTab, setQueueTab] = useState<QueueTab>('PENDING');
  const [searchTerm, setSearchTerm] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [methodFilter, setMethodFilter] = useState('ALL');

  const [selectedScreenshot, setSelectedScreenshot] = useState<{
    url: string;
    studentName: string;
    amount: number;
    utr?: string | null;
  } | null>(null);
  const [confirmApproveItem, setConfirmApproveItem] = useState<PaymentRecord | null>(null);
  const [rejectItem, setRejectItem] = useState<PaymentRecord | null>(null);
  const [rejectRemarks, setRejectRemarks] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const unwrapArray = (res: any): any[] => {
    const raw = res?.data;
    if (Array.isArray(raw)) return raw;
    if (Array.isArray(raw?.data)) return raw.data;
    return [];
  };

  const fetchApprovals = async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    try {
      const [pendingRes, historyRes] = await Promise.all([
        api.get('/api/fees/admin/pending?limit=250'),
        api.get('/api/fees/payments?limit=250').catch(() => null),
      ]);

      const pendingItems = unwrapArray(pendingRes);
      const historyItems = unwrapArray(historyRes);

      setPendingList(pendingItems);
      setAllPayments(historyItems);
    } catch (error: any) {
      console.error('Failed to fetch fee approvals:', error);
      toast.error(error?.response?.data?.message || 'Failed to load pending fee approvals');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchApprovals();
  }, []);

  // Merge pending items with history cleanly by ID so ALL tabs always have latest rows
  const mergedRecords = useMemo(() => {
    const map = new Map<string, PaymentRecord>();
    allPayments.forEach((p) => {
      if (p?.id) map.set(p.id, p);
    });
    pendingList.forEach((p) => {
      if (p?.id) map.set(p.id, p);
    });
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [pendingList, allPayments]);

  const paidRecords = useMemo(
    () => mergedRecords.filter((p) => p.status === 'PAID'),
    [mergedRecords]
  );
  const rejectedRecords = useMemo(
    () => mergedRecords.filter((p) => p.status === 'REJECTED'),
    [mergedRecords]
  );

  const pendingTotalAmount = useMemo(
    () => pendingList.reduce((sum, p) => sum + (Number(p.amountPaid) || 0), 0),
    [pendingList]
  );

  const uniqueClasses = useMemo(() => {
    const set = new Set<string>();
    mergedRecords.forEach((p) => {
      if (p.student?.class?.name) set.add(p.student.class.name);
    });
    return sortClasses(Array.from(set).map((name) => ({ name }))).map((c) => c.name);
  }, [mergedRecords]);

  const uniqueMethods = useMemo(() => {
    const set = new Set<string>();
    mergedRecords.forEach((p) => {
      if (p.method) set.add(p.method);
    });
    return Array.from(set);
  }, [mergedRecords]);

  const activeSourceList = useMemo(() => {
    if (queueTab === 'PENDING') return pendingList;
    if (queueTab === 'PAID') return paidRecords;
    if (queueTab === 'REJECTED') return rejectedRecords;
    return mergedRecords;
  }, [queueTab, pendingList, paidRecords, rejectedRecords, mergedRecords]);

  const filteredPayments = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return activeSourceList.filter((p) => {
      if (classFilter !== 'ALL' && p.student?.class?.name !== classFilter) return false;
      if (methodFilter !== 'ALL' && p.method !== methodFilter) return false;
      if (!q) return true;

      const haystack = [
        p.student?.user?.name,
        p.student?.rollNo,
        p.student?.class?.name,
        p.student?.class?.section,
        p.feeStructure?.name,
        p.utrNumber,
        p.receiptNo,
        p.method,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      return haystack.includes(q);
    });
  }, [activeSourceList, classFilter, methodFilter, searchTerm]);

  const handleDecision = async (
    payment: PaymentRecord,
    status: 'PAID' | 'REJECTED',
    remarks?: string
  ) => {
    setBusyId(payment.id);
    try {
      await api.put(`/api/fees/admin/approve/${payment.id}`, {
        status,
        ...(remarks ? { remarks } : {}),
      });
      toast.success(
        status === 'PAID'
          ? `Approved ₹${Number(payment.amountPaid).toLocaleString('en-IN')} payment!`
          : 'Payment submission rejected'
      );
      setConfirmApproveItem(null);
      setRejectItem(null);
      setRejectRemarks('');
      await fetchApprovals(true);
    } catch (error: any) {
      toast.error(error?.response?.data?.message || `Failed to mark payment as ${status}`);
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    if (filteredPayments.length === 0) {
      toast.error('No payment records to export');
      return;
    }

    const esc = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const headers = [
      'Submitted Date',
      'Student Name',
      'Roll No',
      'Class',
      'Fee Category',
      'Amount Paid',
      'Method',
      'UTR / Reference',
      'Status',
      'Remarks',
    ];

    const rows = filteredPayments.map((p) =>
      [
        formatShortDate(p.createdAt),
        p.student?.user?.name || 'N/A',
        p.student?.rollNo || '—',
        p.student?.class ? `${p.student.class.name}-${p.student.class.section || ''}` : '—',
        p.feeStructure?.name || 'General Fee',
        p.amountPaid,
        p.method,
        p.utrNumber || '—',
        p.status,
        p.remarks || '—',
      ]
        .map(esc)
        .join(',')
    );

    const csv = [headers.map(esc).join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fee-approvals-${queueTab.toLowerCase()}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filteredPayments.length} records`);
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center bg-[#F4F7FC]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F7FC] pb-12">
      <PageHeader
        title="Fee Payment Approvals"
        icon={<ShieldCheck className="w-5 h-5" />}
        action={
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/finance"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs sm:text-sm font-semibold backdrop-blur-sm transition-all cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Finance Hub</span>
            </Link>
            <button
              type="button"
              onClick={() => fetchApprovals(true)}
              disabled={refreshing}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs sm:text-sm font-semibold backdrop-blur-sm transition-all cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white text-[#5B21B6] hover:bg-[#F5F3FF] text-xs sm:text-sm font-bold shadow-md transition-all cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Export CSV</span>
            </button>
          </div>
        }
      />

      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* 4 Glossy Light Pastel KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => setQueueTab('PENDING')}
            className={`group text-left rounded-2xl p-5 bg-gradient-to-br from-[#FEF3C7] via-[#FFFBEB] to-white border transition-all cursor-pointer shadow-sm hover:shadow-md hover:-translate-y-0.5 ${
              queueTab === 'PENDING'
                ? 'border-[#D97706] ring-2 ring-[#D97706]/25'
                : 'border-[#FDE68A]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#B45309]">
                  Pending Verification
                </p>
                <p className="mt-1.5 text-3xl font-extrabold text-slate-800">
                  {pendingList.length}
                </p>
                <p className="mt-1 text-xs text-slate-600 font-medium">
                  Student UPI / transfer proofs awaiting action
                </p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#F59E0B] to-[#D97706] text-white flex items-center justify-center shadow-md shadow-amber-500/20 group-hover:scale-105 transition-transform">
                <Clock className="w-5 h-5" />
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setQueueTab('PENDING')}
            className="group text-left rounded-2xl p-5 bg-gradient-to-br from-[#EDE9FE] via-[#F5F3FF] to-white border border-[#DDD6FE] transition-all cursor-pointer shadow-sm hover:shadow-md hover:-translate-y-0.5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#6D28D9]">
                  Pending Amount
                </p>
                <p className="mt-1.5 text-3xl font-extrabold text-slate-800">
                  ₹{pendingTotalAmount.toLocaleString('en-IN')}
                </p>
                <p className="mt-1 text-xs text-slate-600 font-medium">
                  Value awaiting accounts approval
                </p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#7C3AED] to-[#5B21B6] text-white flex items-center justify-center shadow-md shadow-violet-500/20 group-hover:scale-105 transition-transform">
                <IndianRupee className="w-5 h-5" />
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setQueueTab('PAID')}
            className={`group text-left rounded-2xl p-5 bg-gradient-to-br from-[#D1FAE5] via-[#ECFDF5] to-white border transition-all cursor-pointer shadow-sm hover:shadow-md hover:-translate-y-0.5 ${
              queueTab === 'PAID'
                ? 'border-[#059669] ring-2 ring-[#059669]/25'
                : 'border-[#A7F3D0]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#047857]">
                  Verified &amp; Paid
                </p>
                <p className="mt-1.5 text-3xl font-extrabold text-slate-800">
                  {paidRecords.length}
                </p>
                <p className="mt-1 text-xs text-slate-600 font-medium">
                  Recent confirmed transactions
                </p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#10B981] to-[#059669] text-white flex items-center justify-center shadow-md shadow-emerald-500/20 group-hover:scale-105 transition-transform">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setQueueTab('REJECTED')}
            className={`group text-left rounded-2xl p-5 bg-gradient-to-br from-[#FFE4E6] via-[#FFF1F2] to-white border transition-all cursor-pointer shadow-sm hover:shadow-md hover:-translate-y-0.5 ${
              queueTab === 'REJECTED'
                ? 'border-[#E11D48] ring-2 ring-[#E11D48]/25'
                : 'border-[#FECDD3]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#BE123C]">
                  Rejected Submissions
                </p>
                <p className="mt-1.5 text-3xl font-extrabold text-slate-800">
                  {rejectedRecords.length}
                </p>
                <p className="mt-1 text-xs text-slate-600 font-medium">
                  Declined / invalid proof entries
                </p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#F43F5E] to-[#BE123C] text-white flex items-center justify-center shadow-md shadow-rose-500/20 group-hover:scale-105 transition-transform">
                <XCircle className="w-5 h-5" />
              </div>
            </div>
          </button>
        </div>

        {/* Queue Tabs & Search/Filter Toolbar */}
        <div className="bg-white rounded-2xl border border-[#DDD7F3] shadow-sm p-4 sm:p-5 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search student name, roll no, UTR number, receipt #, fee type..."
                className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-[#DDD7F3] bg-[#F8FAFC] focus:bg-white text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/25 focus:border-[#7C3AED]"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-[#DDD7F3] bg-[#F8FAFC] text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/25"
              >
                <option value="ALL">All Classes</option>
                {uniqueClasses.map((cls) => (
                  <option key={cls} value={cls}>
                    {cls}
                  </option>
                ))}
              </select>

              <select
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value)}
                className="px-3.5 py-2.5 rounded-xl border border-[#DDD7F3] bg-[#F8FAFC] text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/25"
              >
                <option value="ALL">All Methods</option>
                {uniqueMethods.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { key: 'PENDING', label: 'Pending Review', count: pendingList.length },
                  { key: 'PAID', label: 'Verified & Paid', count: paidRecords.length },
                  { key: 'REJECTED', label: 'Rejected', count: rejectedRecords.length },
                  { key: 'ALL', label: 'All Submissions', count: mergedRecords.length },
                ] as { key: QueueTab; label: string; count: number }[]
              ).map((tab) => {
                const active = queueTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setQueueTab(tab.key)}
                    className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-[#7C3AED] to-[#5B21B6] text-white border-transparent shadow-sm'
                        : 'bg-[#F8FAFC] text-slate-600 border-slate-200 hover:bg-[#F5F3FF] hover:text-[#5B21B6]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-md text-[11px] font-bold ${
                        active
                          ? 'bg-white/20 text-white'
                          : 'bg-white text-slate-700 border border-slate-200'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <span className="text-xs font-medium text-slate-500">
              Showing <strong className="text-slate-800">{filteredPayments.length}</strong> records
            </span>
          </div>
        </div>

        {/* Records Table / Empty State */}
        {filteredPayments.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#DDD7F3] shadow-sm p-12 text-center">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-[#F5F3FF] border border-[#DDD6FE] text-[#7C3AED] flex items-center justify-center mb-4">
              <FileText className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-bold text-slate-800">
              {queueTab === 'PENDING' ? 'All Clear — No Pending Fee Approvals' : 'No Matching Payment Records'}
            </h3>
            <p className="mt-1.5 text-sm text-slate-500 max-w-md mx-auto">
              {queueTab === 'PENDING'
                ? 'Every student-submitted payment proof has been verified. Switch to Verified & Paid or All Submissions to review recent history.'
                : 'Try adjusting your search or filter selections.'}
            </p>
            {queueTab === 'PENDING' && mergedRecords.length > 0 && (
              <button
                type="button"
                onClick={() => setQueueTab('ALL')}
                className="mt-5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#5B21B6] text-white text-sm font-semibold shadow-sm cursor-pointer"
              >
                View All Submissions ({mergedRecords.length})
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden lg:block bg-white rounded-2xl border border-[#DDD7F3] shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full student-grid-table border-collapse text-left">
                  <thead>
                    <tr className="bg-gradient-to-r from-[#7D3CEF] via-[#6D38EA] to-[#5B21B6] !text-white">
                      <th className="py-3.5 px-4 text-xs font-bold uppercase tracking-wider !text-white whitespace-nowrap">
                        Date
                      </th>
                      <th className="py-3.5 px-4 text-xs font-bold uppercase tracking-wider !text-white">
                        Student &amp; Class
                      </th>
                      <th className="py-3.5 px-4 text-xs font-bold uppercase tracking-wider !text-white">
                        Fee Category
                      </th>
                      <th className="py-3.5 px-4 text-xs font-bold uppercase tracking-wider !text-white whitespace-nowrap">
                        Amount
                      </th>
                      <th className="py-3.5 px-4 text-xs font-bold uppercase tracking-wider !text-white">
                        Method &amp; UTR
                      </th>
                      <th className="py-3.5 px-4 text-xs font-bold uppercase tracking-wider !text-white text-center whitespace-nowrap">
                        Proof
                      </th>
                      <th className="py-3.5 px-4 text-xs font-bold uppercase tracking-wider !text-white whitespace-nowrap">
                        Status
                      </th>
                      <th className="py-3.5 px-4 text-xs font-bold uppercase tracking-wider !text-white text-right whitespace-nowrap">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDE9FE]">
                    {filteredPayments.map((p) => {
                      const badge = getStatusBadge(p.status);
                      const studentName = p.student?.user?.name || 'Unknown Student';
                      const proofUrl = getPhotoUrl(p.screenshotUrl);
                      const isBusy = busyId === p.id;

                      return (
                        <tr key={p.id} className="hover:bg-[#F5F3FF]/60 transition-colors align-middle">
                          <td className="py-3.5 px-4 whitespace-nowrap text-xs font-semibold text-slate-600">
                            <span className="inline-flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 text-[#7C3AED]" />
                              {formatShortDate(p.paymentDate || p.createdAt)}
                            </span>
                          </td>

                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#EDE9FE] to-[#DDD6FE] text-[#5B21B6] font-bold text-xs flex items-center justify-center border border-[#C4B5FD] shrink-0">
                                {studentName.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <p className="text-sm font-bold text-slate-800">{studentName}</p>
                                <p className="text-xs text-slate-500">
                                  {p.student?.class
                                    ? `${p.student.class.name}${
                                        p.student.class.section ? `-${p.student.class.section}` : ''
                                      }`
                                    : 'No Class'}
                                  {p.student?.rollNo ? ` • Roll: ${p.student.rollNo}` : ''}
                                </p>
                              </div>
                            </div>
                          </td>

                          <td className="py-3.5 px-4">
                            <p className="text-sm font-semibold text-slate-700">
                              {p.feeStructure?.name || 'General Fee'}
                            </p>
                            {p.remarks && (
                              <p className="text-[11px] text-slate-500 line-clamp-1">{p.remarks}</p>
                            )}
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className="text-sm font-extrabold text-emerald-700">
                              ₹{Number(p.amountPaid || 0).toLocaleString('en-IN')}
                            </span>
                          </td>

                          <td className="py-3.5 px-4">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[#F5F3FF] border border-[#DDD6FE] text-[#5B21B6] text-xs font-bold">
                              <CreditCard className="w-3 h-3" />
                              {p.method || 'ONLINE'}
                            </span>
                            {p.utrNumber && (
                              <p className="mt-1 font-mono text-[11px] text-slate-600">
                                UTR: {p.utrNumber}
                              </p>
                            )}
                          </td>

                          <td className="py-3.5 px-4 text-center whitespace-nowrap">
                            {proofUrl ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedScreenshot({
                                    url: proofUrl,
                                    studentName,
                                    amount: p.amountPaid,
                                    utr: p.utrNumber,
                                  })
                                }
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F5F3FF] hover:bg-[#EDE9FE] text-[#6D28D9] border border-[#DDD6FE] text-xs font-bold transition-all cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>View Proof</span>
                              </button>
                            ) : (
                              <span className="text-xs text-slate-400 italic">No Upload</span>
                            )}
                          </td>

                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${badge.cls}`}
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                              {badge.label}
                            </span>
                          </td>

                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            {p.status === 'PENDING' ? (
                              <div className="inline-flex items-center justify-end gap-2">
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => setConfirmApproveItem(p)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-sm transition-all cursor-pointer disabled:opacity-50"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Approve</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => {
                                    setRejectItem(p);
                                    setRejectRemarks('');
                                  }}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                                >
                                  <X className="w-3.5 h-3.5" />
                                  <span>Reject</span>
                                </button>
                              </div>
                            ) : (
                              <span className="text-xs font-medium text-slate-400">Reviewed</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 lg:hidden">
              {filteredPayments.map((p) => {
                const badge = getStatusBadge(p.status);
                const studentName = p.student?.user?.name || 'Unknown Student';
                const proofUrl = getPhotoUrl(p.screenshotUrl);

                return (
                  <div
                    key={p.id}
                    className="bg-white rounded-2xl border border-[#DDD7F3] shadow-sm p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-sm text-slate-800">{studentName}</h4>
                        <p className="text-xs text-slate-500">
                          {p.student?.class
                            ? `${p.student.class.name}-${p.student.class.section || ''}`
                            : 'No Class'}
                          {p.student?.rollNo ? ` • ${p.student.rollNo}` : ''}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${badge.cls}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${badge.dot}`} />
                        {badge.label}
                      </span>
                    </div>

                    <div className="rounded-xl bg-[#F8FAFC] border border-slate-100 p-3 flex items-center justify-between">
                      <div>
                        <p className="text-xs font-semibold text-slate-700">
                          {p.feeStructure?.name || 'General Fee'}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {p.method} {p.utrNumber ? `• UTR: ${p.utrNumber}` : ''}
                        </p>
                      </div>
                      <span className="text-base font-extrabold text-emerald-700">
                        ₹{Number(p.amountPaid || 0).toLocaleString('en-IN')}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
                      {proofUrl ? (
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedScreenshot({
                              url: proofUrl,
                              studentName,
                              amount: p.amountPaid,
                              utr: p.utrNumber,
                            })
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#F5F3FF] text-[#6D28D9] border border-[#DDD6FE] text-xs font-bold cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View Proof</span>
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">No Proof</span>
                      )}

                      {p.status === 'PENDING' && (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmApproveItem(p)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRejectItem(p);
                              setRejectRemarks('');
                            }}
                            className="px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-bold cursor-pointer"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* PAYMENT PROOF PREVIEW MODAL */}
      {selectedScreenshot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2E1065]/35 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl border border-[#DDD7F3] shadow-2xl w-full max-w-3xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 bg-gradient-to-r from-[#5B21B6] via-[#6D38EA] to-[#7C3AED] text-white flex items-center justify-between">
              <div>
                <h3 className="font-bold text-base">
                  Payment Proof • {selectedScreenshot.studentName}
                </h3>
                <p className="text-xs text-violet-100">
                  Amount: ₹{Number(selectedScreenshot.amount || 0).toLocaleString('en-IN')}
                  {selectedScreenshot.utr ? ` • UTR: ${selectedScreenshot.utr}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedScreenshot(null)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-6 bg-[#F4F7FC] flex justify-center items-center">
              <img
                src={selectedScreenshot.url}
                alt="Payment Proof"
                className="max-w-full max-h-[65vh] object-contain rounded-xl border border-slate-200 bg-white shadow-sm"
              />
            </div>
            <div className="px-6 py-3.5 bg-white border-t border-slate-100 flex items-center justify-between">
              <a
                href={selectedScreenshot.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6D28D9] hover:underline"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Open Full Resolution</span>
              </a>
              <button
                type="button"
                onClick={() => setSelectedScreenshot(null)}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#5B21B6] text-white text-xs font-bold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRM APPROVAL MODAL */}
      {confirmApproveItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2E1065]/35 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl border border-[#DDD7F3] shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 bg-gradient-to-r from-[#059669] to-[#10B981] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-5 h-5" />
                <h3 className="font-bold text-base">Confirm Fee Payment Approval</h3>
              </div>
              <button
                type="button"
                onClick={() => setConfirmApproveItem(null)}
                className="p-1 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-sm text-slate-600">
                Verify and mark payment of{' '}
                <strong className="text-emerald-700">
                  ₹{Number(confirmApproveItem.amountPaid || 0).toLocaleString('en-IN')}
                </strong>{' '}
                from{' '}
                <strong className="text-slate-800">
                  {confirmApproveItem.student?.user?.name || 'Student'}
                </strong>{' '}
                as <strong className="text-slate-800">PAID</strong>?
              </p>
              {confirmApproveItem.utrNumber && (
                <div className="rounded-xl bg-[#F5F3FF] border border-[#DDD6FE] px-3.5 py-2.5 text-xs font-mono text-[#5B21B6]">
                  UTR / Reference: <strong>{confirmApproveItem.utrNumber}</strong>
                </div>
              )}
              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setConfirmApproveItem(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busyId === confirmApproveItem.id}
                  onClick={() => handleDecision(confirmApproveItem, 'PAID')}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {busyId === confirmApproveItem.id ? 'Approving...' : 'Approve & Mark Paid'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* REJECT PAYMENT MODAL */}
      {rejectItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2E1065]/35 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl border border-[#DDD7F3] shadow-2xl w-full max-w-md overflow-hidden">
            <div className="px-5 py-4 bg-gradient-to-r from-[#BE123C] to-[#E11D48] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <AlertTriangle className="w-5 h-5" />
                <h3 className="font-bold text-base">Reject Fee Submission</h3>
              </div>
              <button
                type="button"
                onClick={() => setRejectItem(null)}
                className="p-1 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-sm text-slate-600">
                Provide a reason for rejecting ₹
                {Number(rejectItem.amountPaid || 0).toLocaleString('en-IN')} submission from{' '}
                <strong className="text-slate-800">{rejectItem.student?.user?.name}</strong>:
              </p>
              <textarea
                rows={3}
                value={rejectRemarks}
                onChange={(e) => setRejectRemarks(e.target.value)}
                placeholder="e.g., UTR not matched in bank statement / blurred screenshot..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500/25 focus:border-rose-500"
              />
              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setRejectItem(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busyId === rejectItem.id}
                  onClick={() => handleDecision(rejectItem, 'REJECTED', rejectRemarks.trim())}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-bold shadow-sm cursor-pointer disabled:opacity-60"
                >
                  {busyId === rejectItem.id ? 'Rejecting...' : 'Reject Submission'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PendingFeeApprovals;
