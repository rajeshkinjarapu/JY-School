import React, { useCallback, useEffect, useState } from 'react';
import {
  DoorOpen,
  LogOut,
  Phone,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';

interface Visitor {
  id: string;
  name: string;
  phone: string | null;
  purpose: string | null;
  host: string | null;
  gate: string;
  notes: string | null;
  status: 'INSIDE' | 'CHECKED_OUT';
  checkedInAt: string;
  checkedOutAt: string | null;
}

interface Stats {
  inside: number;
  checkedOutToday: number;
  totalToday: number;
}

const emptyForm = { name: '', phone: '', purpose: '', host: '', gate: 'Main Gate', notes: '' };

const fmtTime = (value: string | null) =>
  value ? new Date(value).toLocaleString('en-IN', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';

export const VisitorBookPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<Visitor[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [stats, setStats] = useState<Stats>({ inside: 0, checkedOutToday: 0, totalToday: 0 });
  const [purposes, setPurposes] = useState<string[]>([]);

  const [filters, setFilters] = useState({ search: '', status: '' });

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ ...emptyForm });
  const [saving, setSaving] = useState(false);
  const limit = 20;

  const fetchList = useCallback(async () => {
    try {
      setLoading(true);
      const res: any = await api.get('/api/front-office/visitors', {
        params: {
          search: filters.search || undefined,
          status: filters.status || undefined,
          page,
          limit,
        },
      });
      const list = Array.isArray(res?.data) ? res.data : [];
      setItems(list);
      setTotal(res?.data?.meta?.total ?? list.length);
    } catch {
      toast.error('Failed to load visitors');
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  const fetchStats = async () => {
    try {
      const res: any = await api.get('/api/front-office/visitors/stats');
      if (res?.data) setStats(res.data);
    } catch {
      /* stats optional */
    }
  };

  const fetchPurposes = async () => {
    try {
      const res: any = await api.get('/api/front-office/visitor-purposes');
      const list = Array.isArray(res?.data) ? res.data : [];
      setPurposes(list.filter((p: any) => p.isActive !== false).map((p: any) => p.name));
    } catch {
      /* purposes optional */
    }
  };

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  useEffect(() => {
    fetchStats();
    fetchPurposes();
  }, []);

  const handleCheckIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Visitor name is required');
      return;
    }
    try {
      setSaving(true);
      await api.post('/api/front-office/visitors', {
        ...form,
        name: form.name.trim(),
      });
      toast.success('Visitor checked in');
      setModalOpen(false);
      setForm({ ...emptyForm });
      setPage(1);
      await Promise.all([fetchList(), fetchStats()]);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to check in visitor');
    } finally {
      setSaving(false);
    }
  };

  const handleCheckOut = async (visitor: Visitor) => {
    try {
      await api.patch(`/api/front-office/visitors/${visitor.id}/checkout`);
      setItems((prev) =>
        prev.map((v) =>
          v.id === visitor.id
            ? { ...v, status: 'CHECKED_OUT', checkedOutAt: new Date().toISOString() }
            : v
        )
      );
      toast.success('Visitor checked out');
      fetchStats();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to check out visitor');
    }
  };

  const handleDelete = async (visitor: Visitor) => {
    if (!window.confirm(`Delete visitor record for "${visitor.name}"?`)) return;
    try {
      await api.delete(`/api/front-office/visitors/${visitor.id}`);
      setItems((prev) => prev.filter((v) => v.id !== visitor.id));
      setTotal((t) => Math.max(0, t - 1));
      toast.success('Visitor record deleted');
      fetchStats();
    } catch {
      toast.error('Failed to delete visitor record');
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  const statCards = [
    { label: 'Currently Inside', value: stats.inside, icon: DoorOpen, tone: 'text-emerald-600 bg-emerald-50' },
    { label: 'Checked Out Today', value: stats.checkedOutToday, icon: LogOut, tone: 'text-slate-600 bg-slate-100' },
    { label: 'Total Today', value: stats.totalToday, icon: Users, tone: 'text-[#0B63CE] bg-blue-50' },
  ];

  return (
    <div className="flex-1 overflow-auto bg-[#F4F7FC]" style={{ minHeight: 'calc(100vh - 64px)' }}>
      <PageHeader
        title="Visitor Book"
        icon={<ShieldCheck className="w-5 h-5" />}
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                fetchList();
                fetchStats();
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-bold cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white text-[#0B63CE] hover:bg-white/90 text-xs font-black cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Check In Visitor
            </button>
          </div>
        }
      />

      <div className="p-4 sm:p-6 space-y-4">
        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {statCards.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.label}
                className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs flex items-center gap-3"
              >
                <div className={`p-2.5 rounded-xl ${s.tone}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-2xl font-black text-slate-900 leading-none">{s.value}</div>
                  <div className="text-[11px] font-bold text-slate-500 mt-1">{s.label}</div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative sm:col-span-2">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => {
                  setPage(1);
                  setFilters((p) => ({ ...p, search: e.target.value }));
                }}
                placeholder="Search name, phone, host, purpose..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-indigo-500"
              />
            </div>
            <select
              value={filters.status}
              onChange={(e) => {
                setPage(1);
                setFilters((p) => ({ ...p, status: e.target.value }));
              }}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
            >
              <option value="">All Visitors</option>
              <option value="INSIDE">Currently Inside</option>
              <option value="CHECKED_OUT">Checked Out</option>
            </select>
          </div>
        </div>

        {/* List */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 bg-[#EFF6FF] border-b border-slate-200 text-xs font-black text-[#1E293B]">
            Visitor Log ({total})
          </div>

          {loading ? (
            <div className="py-14 text-center text-xs font-bold text-slate-400">Loading...</div>
          ) : items.length === 0 ? (
            <div className="py-14 text-center space-y-2">
              <UserCheck className="w-9 h-9 text-slate-300 mx-auto" />
              <p className="text-sm font-black text-slate-700">No visitors logged yet</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {items.map((v) => (
                <div key={v.id} className="px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-extrabold text-sm text-slate-900">{v.name}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-black ${
                          v.status === 'INSIDE'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border-slate-200'
                        }`}
                      >
                        {v.status === 'INSIDE' ? 'INSIDE' : 'CHECKED OUT'}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-black">
                        {v.gate}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                      {v.phone && (
                        <span className="inline-flex items-center gap-1">
                          <Phone className="w-3 h-3" />
                          {v.phone}
                        </span>
                      )}
                      {v.purpose && <span>Purpose: {v.purpose}</span>}
                      {v.host && <span>Host: {v.host}</span>}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      In: {fmtTime(v.checkedInAt)}
                      {v.status === 'CHECKED_OUT' && ` · Out: ${fmtTime(v.checkedOutAt)}`}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {v.status === 'INSIDE' && (
                      <button
                        type="button"
                        onClick={() => handleCheckOut(v)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0B63CE] hover:bg-[#0952AD] text-white text-[11px] font-black cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Check Out
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(v)}
                      className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                      title="Delete record"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-600">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-50 cursor-pointer"
                >
                  Prev
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 disabled:opacity-50 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Check-in modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <DoorOpen className="w-4 h-4 text-[#0B63CE]" />
                Check In Visitor
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCheckIn} className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Visitor Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-indigo-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Phone</label>
                  <input
                    type="tel"
                    value={form.phone}
                    onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Gate</label>
                  <input
                    type="text"
                    value={form.gate}
                    onChange={(e) => setForm((p) => ({ ...p, gate: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Purpose</label>
                {purposes.length > 0 ? (
                  <select
                    value={form.purpose}
                    onChange={(e) => setForm((p) => ({ ...p, purpose: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  >
                    <option value="">-- Select Purpose --</option>
                    {purposes.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                    <option value="Other">Other</option>
                  </select>
                ) : (
                  <input
                    type="text"
                    value={form.purpose}
                    onChange={(e) => setForm((p) => ({ ...p, purpose: e.target.value }))}
                    placeholder="e.g. Meeting with Principal"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  />
                )}
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Person to Meet (Host)</label>
                <input
                  type="text"
                  value={form.host}
                  onChange={(e) => setForm((p) => ({ ...p, host: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none resize-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-black cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2.5 rounded-xl bg-[#0B63CE] hover:bg-[#0952AD] text-white text-xs font-black cursor-pointer disabled:opacity-60"
                >
                  {saving ? 'Saving...' : 'Check In'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default VisitorBookPage;
