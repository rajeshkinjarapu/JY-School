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
} from 'lucide-react';
import { PageHeader } from '../../components/UI/PageHeader';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import api from '../../api/axios';
import { HostelNav } from './HostelNav';
import toast from 'react-hot-toast';

const unwrap = (res: any) => (res?.data?.data !== undefined ? res.data.data : res?.data);

const statusStyle: Record<string, string> = {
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
    'px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-700 focus:outline-none focus:border-indigo-400 focus:bg-white';

  return (
    <div className="min-h-screen bg-[#F4F7FC] text-slate-800 pb-12">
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
              className="px-4 py-2 rounded-xl bg-white text-amber-700 hover:bg-amber-50 text-xs font-black shadow-sm flex items-center gap-1.5 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Request</span>
            </Link>
          </div>
        }
      />
      <HostelNav />

      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-5">
        {/* Filter bar */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs flex flex-wrap items-center gap-3">
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={inputCls}>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="ACTIVE">Active (Out)</option>
            <option value="COMPLETED">Completed</option>
            <option value="REJECTED">Rejected</option>
            <option value="">All Status</option>
          </select>
          <select value={hostelFilter} onChange={(e) => setHostelFilter(e.target.value)} className={inputCls}>
            <option value="">All Hostels</option>
            {hostels.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
          </select>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student..."
              className={`${inputCls} pl-9`}
            />
          </div>
          <div className="flex-1" />
          <span className="text-xs font-bold text-slate-400">
            Showing <span className="text-slate-900 font-black">{filtered.length}</span>
          </span>
        </div>

        {/* Table */}
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
          {loading && rows.length === 0 ? (
            <div className="py-16"><LoadingSpinner size="lg" /></div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center">
              <DoorOpen className="w-7 h-7 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-500">No gate passes found</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-black uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">From → To</th>
                    <th className="px-4 py-3">Destination</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3">
                        <div className="text-sm font-bold text-slate-800">{r.student?.user?.name || '—'}</div>
                        <div className="text-xs font-semibold text-slate-400">
                          Roll {r.student?.rollNo || '—'}
                          {r.student?.class ? ` · ${r.student.class.name}-${r.student.class.section}` : ''}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-slate-600">{r.passType || '—'}</td>
                      <td className="px-4 py-3 text-xs font-semibold text-slate-600">
                        <div>{r.fromDate ? new Date(r.fromDate).toLocaleDateString('en-IN') : '—'} {r.fromTime || ''}</div>
                        <div className="text-slate-400">{r.toDate ? new Date(r.toDate).toLocaleDateString('en-IN') : '—'} {r.toTime || ''}</div>
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-slate-600">{r.destination || '—'}</td>
                      <td className="px-4 py-3">
                        <span className={`px-2.5 py-1 rounded-full text-[11px] font-black border ${statusStyle[r.status] || statusStyle.COMPLETED}`}>
                          {r.status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {r.status === 'PENDING' && (
                            <>
                              <button
                                type="button"
                                disabled={busyId === r.id}
                                onClick={() => act(r, 'warden')}
                                title="Approve (warden)"
                                className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
                              >
                                <CheckCircle2 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                disabled={busyId === r.id}
                                onClick={() => { setRejectRow(r); setRejectReason(''); }}
                                title="Reject"
                                className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            </>
                          )}
                          {r.status === 'APPROVED' && (
                            <button
                              type="button"
                              disabled={busyId === r.id}
                              onClick={() => act(r, 'exit')}
                              title="Mark exit (out)"
                              className="px-3 py-1.5 rounded-lg bg-sky-50 text-sky-700 border border-sky-200 text-[11px] font-black hover:bg-sky-100 flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <LogOut className="w-3.5 h-3.5" /> Exit
                            </button>
                          )}
                          {r.status === 'ACTIVE' && (
                            <button
                              type="button"
                              disabled={busyId === r.id}
                              onClick={() => act(r, 'entry')}
                              title="Mark entry (in)"
                              className="px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-black hover:bg-emerald-100 flex items-center gap-1 transition-colors cursor-pointer"
                            >
                              <LogIn className="w-3.5 h-3.5" /> Entry
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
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
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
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
              className="w-full mb-6 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-700 focus:outline-none focus:border-indigo-400 focus:bg-white"
            />

            <button
              type="button"
              disabled={saving}
              onClick={confirmReject}
              className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-sm font-black flex items-center justify-center gap-2 transition-colors cursor-pointer"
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
