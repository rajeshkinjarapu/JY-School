import React, { useEffect, useMemo, useState } from 'react';
import {
  MessageSquareWarning,
  RefreshCw,
  Search,
  CheckCircle2,
  XCircle,
  Clock,
  Wrench,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { PageHeader } from '../../components/UI/PageHeader';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import { HostelNav } from './HostelNav';
import api from '../../api/axios';

const unwrap = (res: any) => (res?.data?.data !== undefined ? res.data.data : res?.data);

const STATUS_STYLE: Record<string, string> = {
  OPEN: 'bg-amber-50 text-amber-700 border-amber-200',
  IN_PROGRESS: 'bg-sky-50 text-sky-700 border-sky-200',
  RESOLVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
};

const PRIORITY_STYLE: Record<string, string> = {
  URGENT: 'bg-rose-100 text-rose-800 border-rose-200',
  HIGH: 'bg-orange-50 text-orange-700 border-orange-200',
  MEDIUM: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  LOW: 'bg-slate-100 text-slate-600 border-slate-200',
};

const CATEGORIES = ['ALL', 'FOOD', 'ROOM', 'WATER', 'ELECTRICITY', 'CLEANING', 'SECURITY', 'OTHER'] as const;

export const HostelComplaintsPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<any[]>([]);
  const [hostels, setHostels] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('OPEN');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [hostelFilter, setHostelFilter] = useState('');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const [modalRow, setModalRow] = useState<any | null>(null);
  const [modalAction, setModalAction] = useState<'RESOLVED' | 'REJECTED'>('RESOLVED');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [compRes, hostelRes] = await Promise.all([
        api.get('/api/hostel/complaints').catch(() => null),
        api.get('/api/hostel/hostels').catch(() => null),
      ]);
      setRows(unwrap(compRes) || []);
      setHostels(unwrap(hostelRes) || []);
    } catch {
      toast.error('Failed to load hostel complaints');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const counts = useMemo(() => ({
    open: rows.filter((r) => r.status === 'OPEN').length,
    progress: rows.filter((r) => r.status === 'IN_PROGRESS').length,
    resolved: rows.filter((r) => r.status === 'RESOLVED').length,
    total: rows.length,
  }), [rows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
      if (categoryFilter !== 'ALL' && r.category !== categoryFilter) return false;
      if (hostelFilter && r.hostelId !== hostelFilter) return false;
      if (q) {
        const hay = `${r.studentName || ''} ${r.rollNo || ''} ${r.subject || ''} ${r.description || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rows, statusFilter, categoryFilter, hostelFilter, search]);

  const handleMarkProgress = async (row: any) => {
    setBusyId(row.id);
    try {
      await api.put(`/api/hostel/complaints/${row.id}`, { status: 'IN_PROGRESS' });
      toast.success('Marked as In Progress');
      load();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Update failed');
    } finally {
      setBusyId(null);
    }
  };

  const confirmModal = async () => {
    if (!modalRow) return;
    if (modalAction === 'REJECTED' && !note.trim()) {
      toast.error('Rejection reason is required');
      return;
    }
    setSaving(true);
    try {
      await api.put(`/api/hostel/complaints/${modalRow.id}`, {
        status: modalAction,
        ...(modalAction === 'RESOLVED' ? { resolution: note.trim() } : { rejectionReason: note.trim() }),
      });
      toast.success(modalAction === 'RESOLVED' ? 'Complaint resolved & student notified' : 'Complaint rejected');
      setModalRow(null);
      setNote('');
      load();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to update complaint');
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    'px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 focus:outline-none focus:border-indigo-400 focus:bg-white';

  return (
    <div className="min-h-screen bg-[#F4F7FC] text-slate-800 pb-12">
      <PageHeader
        title="Hostel Complaints"
        icon={<MessageSquareWarning className="w-5 h-5" />}
        action={
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        }
      />
      <HostelNav />

      <div className="w-full px-4 sm:px-6 lg:px-8 pt-5 space-y-5">
        {/* KPI strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Open', value: counts.open, cls: 'text-amber-600 bg-amber-50 border-amber-200', icon: Clock },
            { label: 'In Progress', value: counts.progress, cls: 'text-sky-600 bg-sky-50 border-sky-200', icon: Wrench },
            { label: 'Resolved', value: counts.resolved, cls: 'text-emerald-600 bg-emerald-50 border-emerald-200', icon: CheckCircle2 },
            { label: 'Total Tickets', value: counts.total, cls: 'text-indigo-600 bg-indigo-50 border-indigo-200', icon: MessageSquareWarning },
          ].map(({ label, value, cls, icon: Icon }) => (
            <div key={label} className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex items-center gap-3.5">
              <div className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${cls}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">{label}</p>
                <p className="text-2xl font-black text-slate-900">{value}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-wrap items-center gap-3">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={inputCls}>
            <option value="OPEN">Open</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="RESOLVED">Resolved</option>
            <option value="REJECTED">Rejected</option>
            <option value="ALL">All Status</option>
          </select>
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className={inputCls}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c === 'ALL' ? 'All Categories' : c}</option>
            ))}
          </select>
          <select value={hostelFilter} onChange={(e) => setHostelFilter(e.target.value)} className={inputCls}>
            <option value="">All Hostels</option>
            {hostels.map((h) => (
              <option key={h.id} value={h.id}>{h.name}</option>
            ))}
          </select>
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student, roll or subject..."
              className={`${inputCls} w-full pl-9`}
            />
          </div>
          <span className="text-xs font-bold text-slate-400">
            Showing <span className="text-slate-900 font-black">{filtered.length}</span>
          </span>
        </div>

        {/* Complaints list */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          {loading && rows.length === 0 ? (
            <div className="py-16"><LoadingSpinner size="lg" /></div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center">
              <MessageSquareWarning className="w-8 h-8 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-500">No complaints found</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filtered.map((r) => (
                <div key={r.id} className="p-5 hover:bg-slate-50/60 transition-colors flex flex-col lg:flex-row lg:items-start gap-4">
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${STATUS_STYLE[r.status] || STATUS_STYLE.OPEN}`}>
                        {String(r.status).replace('_', ' ')}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${PRIORITY_STYLE[r.priority] || PRIORITY_STYLE.MEDIUM}`}>
                        {r.priority}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-slate-100 text-slate-700 border border-slate-200">
                        {r.category}
                      </span>
                      <span className="text-xs font-semibold text-slate-400">
                        {new Date(r.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                      </span>
                    </div>
                    <h3 className="text-sm font-black text-slate-900">{r.subject}</h3>
                    <p className="text-xs font-medium text-slate-600 leading-relaxed">{r.description}</p>
                    <p className="text-xs font-bold text-slate-400">
                      {r.studentName} · Roll {r.rollNo} · {r.className} · {r.hostelName}
                      {r.roomNumber ? ` · Room ${r.roomNumber}` : ''}
                    </p>
                    {r.resolution && (
                      <div className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                        Resolution: {r.resolution}
                      </div>
                    )}
                    {r.rejectionReason && (
                      <div className="text-xs font-semibold text-rose-700 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2">
                        Rejection Reason: {r.rejectionReason}
                      </div>
                    )}
                  </div>

                  {(r.status === 'OPEN' || r.status === 'IN_PROGRESS') && (
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      {r.status === 'OPEN' && (
                        <button
                          type="button"
                          disabled={busyId === r.id}
                          onClick={() => handleMarkProgress(r)}
                          className="px-3 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-black flex items-center gap-1.5 cursor-pointer"
                        >
                          <Wrench className="w-3.5 h-3.5" /> Start Work
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => { setModalRow(r); setModalAction('RESOLVED'); setNote(''); }}
                        className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Resolve
                      </button>
                      <button
                        type="button"
                        onClick={() => { setModalRow(r); setModalAction('REJECTED'); setNote(''); }}
                        className="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-black flex items-center gap-1.5 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Resolve / Reject Drawer */}
      {modalRow && (
        <>
          <div className="fixed inset-0 bg-blue-950/40 backdrop-blur-xs z-40" onClick={() => setModalRow(null)} />
          <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-white shadow-2xl border-l border-slate-200 p-6 overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                {modalAction === 'RESOLVED' ? (
                  <><CheckCircle2 className="w-5 h-5 text-emerald-600" /> Resolve Complaint</>
                ) : (
                  <><XCircle className="w-5 h-5 text-rose-600" /> Reject Complaint</>
                )}
              </h3>
              <button
                type="button"
                onClick={() => setModalRow(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 mb-5">
              <p className="text-sm font-black text-slate-900">{modalRow.subject}</p>
              <p className="text-xs font-semibold text-slate-500 mt-1">{modalRow.studentName} · {modalRow.category}</p>
            </div>
            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
              {modalAction === 'RESOLVED' ? 'Resolution Notes (Optional)' : 'Rejection Reason *'}
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={4}
              placeholder={modalAction === 'RESOLVED' ? 'Describe how the issue was fixed...' : 'Enter reason for rejecting...'}
              className="w-full mb-5 px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium text-slate-700 focus:outline-none focus:border-indigo-400 focus:bg-white"
            />
            <button
              type="button"
              disabled={saving}
              onClick={confirmModal}
              className={`w-full py-2.5 rounded-xl text-white text-sm font-black flex items-center justify-center gap-2 cursor-pointer ${
                modalAction === 'RESOLVED' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : null}
              {modalAction === 'RESOLVED' ? 'Confirm Resolution & Notify Student' : 'Confirm Rejection'}
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default HostelComplaintsPage;
