import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  DoorOpen,
  Plus,
  RefreshCw,
  Search,
  CheckCircle2,
  XCircle,
  LogOut,
  LogIn,
  X,
  Clock,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { PageHeader } from '../../components/UI/PageHeader';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import api from '../../api/axios';
import { HostelNav } from './HostelNav';

const unwrap = (res: any) => (res?.data?.data !== undefined ? res.data.data : res?.data);

const STATUS_STYLE: Record<string, string> = {
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  ACTIVE: 'bg-sky-50 text-sky-700 border-sky-200',
  COMPLETED: 'bg-slate-100 text-slate-600 border-slate-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const HostelGatePassPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<any[]>([]);
  const [hostels, setHostels] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState('PENDING');
  const [hostelFilter, setHostelFilter] = useState('');
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const [rejectRow, setRejectRow] = useState<any | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [gpRes, hostelRes] = await Promise.all([
        api.get('/api/hostel/gate-passes').catch(() => null),
        api.get('/api/hostel/hostels').catch(() => null),
      ]);
      setRows(unwrap(gpRes) || []);
      setHostels(unwrap(hostelRes) || []);
    } catch {
      toast.error('Failed to load gate passes');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (statusFilter && r.status !== statusFilter) return false;
      if (hostelFilter && r.hostelId !== hostelFilter) return false;
      if (q) {
        const name = (r.student?.user?.name || '').toLowerCase();
        const roll = (r.student?.rollNo || '').toLowerCase();
        if (!name.includes(q) && !roll.includes(q)) return false;
      }
      return true;
    });
  }, [rows, statusFilter, hostelFilter, search]);

  const counts = useMemo(() => ({
    pending: rows.filter((r) => r.status === 'PENDING').length,
    approved: rows.filter((r) => r.status === 'APPROVED').length,
    active: rows.filter((r) => r.status === 'ACTIVE').length,
    completed: rows.filter((r) => r.status === 'COMPLETED').length,
  }), [rows]);

  const act = async (row: any, action: 'warden' | 'exit' | 'entry') => {
    setBusyId(row.id);
    try {
      if (action === 'warden') await api.put(`/api/hostel/gate-passes/${row.id}/approve-warden`);
      if (action === 'exit') await api.put(`/api/hostel/gate-passes/${row.id}/exit`);
      if (action === 'entry') await api.put(`/api/hostel/gate-passes/${row.id}/entry`);
      toast.success('Updated successfully');
      await load();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Action failed');
    } finally {
      setBusyId(null);
    }
  };

  const confirmReject = async () => {
    if (!rejectRow || !rejectReason.trim()) {
      toast.error('Rejection reason is required');
      return;
    }
    setSaving(true);
    try {
      await api.put(`/api/hostel/gate-passes/${rejectRow.id}/reject`, { rejectionReason: rejectReason });
      toast.success('Gate pass rejected');
      setRejectRow(null);
      setRejectReason('');
      await load();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to reject');
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    'px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 focus:outline-none focus:border-sky-500 focus:bg-white';

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#EEF2FA] via-[#F5F7FC] to-[#F8FAFC] text-slate-800 pb-14">
      <PageHeader
        title="Hostel Gate Pass"
        icon={<DoorOpen className="w-5 h-5" />}
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={load}
              disabled={loading}
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <Link
              to="/hostel/gate-pass/new"
              className="px-4 py-2 rounded-xl bg-white text-sky-700 hover:bg-sky-50 text-xs font-black shadow-sm flex items-center gap-1.5 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Request</span>
            </Link>
          </div>
        }
      />
      <HostelNav />

      <div className="w-full px-4 sm:px-6 lg:px-8 pt-5 space-y-5">
        {/* Sky/Cyan KPI Strip */}
        <div className="rounded-3xl bg-gradient-to-r from-sky-700 via-cyan-700 to-blue-700 text-white p-5 shadow-[0_14px_35px_-18px_rgba(2,132,199,0.55)] grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Pending Review', value: counts.pending, icon: Clock },
            { label: 'Approved Ready', value: counts.approved, icon: CheckCircle2 },
            { label: 'Currently Out', value: counts.active, icon: LogOut },
            { label: 'Returned Safely', value: counts.completed, icon: LogIn },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className="rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 px-4 py-3">
                <Icon className="w-4 h-4 text-sky-200 mb-1" />
                <div className="text-xl sm:text-2xl font-black leading-none">{k.value}</div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-sky-100/85 mt-1">{k.label}</div>
              </div>
            );
          })}
        </div>

        {/* Status Pill Filters */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
            {[
              { key: 'PENDING', label: 'Pending' },
              { key: 'APPROVED', label: 'Approved' },
              { key: 'ACTIVE', label: 'Out Now' },
              { key: 'COMPLETED', label: 'Completed' },
              { key: 'REJECTED', label: 'Rejected' },
              { key: '', label: 'All' },
            ].map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => setStatusFilter(s.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                  statusFilter === s.key ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <select value={hostelFilter} onChange={(e) => setHostelFilter(e.target.value)} className={inputCls}>
            <option value="">All Hostels</option>
            {hostels.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
          </select>
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student..."
              className={`${inputCls} w-full pl-9`}
            />
          </div>
        </div>

        {/* Pass Cards */}
        {loading && rows.length === 0 ? (
          <div className="py-16 bg-white rounded-3xl border border-slate-200"><LoadingSpinner size="lg" /></div>
        ) : filtered.length === 0 ? (
          <div className="py-16 bg-white rounded-3xl border border-slate-200 text-center">
            <DoorOpen className="w-8 h-8 text-sky-300 mx-auto mb-2" />
            <p className="text-sm font-black text-slate-600">No gate passes found</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map((r) => (
              <div
                key={r.id}
                className="bg-white border border-slate-200/80 hover:border-sky-300 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-3.5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="text-sm font-black text-slate-900 truncate">{r.student?.user?.name || '—'}</h4>
                    <p className="text-xs font-semibold text-slate-400">
                      Roll {r.student?.rollNo || '—'}
                      {r.student?.class ? ` · ${r.student.class.name}-${r.student.class.section}` : ''}
                    </p>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border shrink-0 ${STATUS_STYLE[r.status] || STATUS_STYLE.COMPLETED}`}>
                    {r.status}
                  </span>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-bold">Type</span>
                    <span className="font-black text-slate-800">{r.passType || '—'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-bold">Destination</span>
                    <span className="font-bold text-slate-700 truncate max-w-[160px]">{r.destination || '—'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400 font-bold">Schedule</span>
                    <span className="font-semibold text-slate-600 text-right">
                      {r.fromDate ? new Date(r.fromDate).toLocaleDateString('en-IN') : '—'} → {r.toDate ? new Date(r.toDate).toLocaleDateString('en-IN') : '—'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5 text-[10px] font-black">
                  <span className={`px-2 py-0.5 rounded-md border ${r.parentApproval === 'APPROVED' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                    Parent: {r.parentApproval || 'PENDING'}
                  </span>
                  <span className={`px-2 py-0.5 rounded-md border ${r.wardenApproval === 'APPROVED' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                    Warden: {r.wardenApproval || 'PENDING'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {r.status === 'PENDING' && (
                    <>
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() => act(r, 'warden')}
                        className="flex-1 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                      </button>
                      <button
                        type="button"
                        disabled={busyId === r.id}
                        onClick={() => { setRejectRow(r); setRejectReason(''); }}
                        className="flex-1 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-black flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Reject
                      </button>
                    </>
                  )}
                  {r.status === 'APPROVED' && (
                    <button
                      type="button"
                      disabled={busyId === r.id}
                      onClick={() => act(r, 'exit')}
                      className="w-full py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Mark Exit (Out)
                    </button>
                  )}
                  {r.status === 'ACTIVE' && (
                    <button
                      type="button"
                      disabled={busyId === r.id}
                      onClick={() => act(r, 'entry')}
                      className="w-full py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5" /> Mark Returned (Entry)
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reject drawer */}
      {rejectRow && (
        <>
          <div className="fixed inset-0 bg-blue-950/40 backdrop-blur-xs z-40" onClick={() => setRejectRow(null)} />
          <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-white shadow-2xl border-l border-slate-200 p-6 overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <XCircle className="w-5 h-5 text-rose-600" /> Reject Gate Pass
              </h3>
              <button
                type="button"
                onClick={() => setRejectRow(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 mb-5">
              <p className="text-sm font-black text-slate-900">{rejectRow.student?.user?.name}</p>
              <p className="text-xs font-semibold text-slate-500 mt-0.5">
                {rejectRow.passType} · {rejectRow.destination || 'No destination'}
              </p>
            </div>
            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
              Rejection Reason *
            </label>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              rows={3}
              placeholder="Enter reason for rejection..."
              className="w-full mb-6 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-700 focus:outline-none focus:border-sky-400 focus:bg-white"
            />
            <button
              type="button"
              disabled={saving}
              onClick={confirmReject}
              className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-sm font-black flex items-center justify-center gap-2 cursor-pointer"
            >
              {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <XCircle className="w-4 h-4" />}
              Confirm Rejection
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default HostelGatePassPage;
