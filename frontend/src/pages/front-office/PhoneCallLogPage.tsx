import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Pencil,
  Phone,
  PhoneCall,
  PhoneMissed,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';

interface CallLog {
  id: string;
  name: string;
  phone: string | null;
  callType: string;
  purpose: string | null;
  callDuration: string | null;
  callDate: string;
  followUpDate: string | null;
  note: string | null;
}

const CALL_TYPES = ['INCOMING', 'OUTGOING', 'MISSED'];

const TYPE_STYLES: Record<string, { badge: string; icon: React.ElementType }> = {
  INCOMING: { badge: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: ArrowDownLeft },
  OUTGOING: { badge: 'bg-blue-50 text-blue-700 border-blue-200', icon: ArrowUpRight },
  MISSED: { badge: 'bg-rose-50 text-rose-700 border-rose-200', icon: PhoneMissed },
};

const toDateInput = (value: string | null) => (value ? new Date(value).toISOString().slice(0, 10) : '');
const toDateTimeInput = (value: string | null) => {
  if (!value) return '';
  const d = new Date(value);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

const emptyForm = {
  name: '',
  phone: '',
  callType: 'INCOMING',
  purpose: '',
  callDuration: '',
  callDate: '',
  followUpDate: '',
  note: '',
};

export const PhoneCallLogPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<CallLog[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const limit = 20;

  const [filters, setFilters] = useState({ search: '', callType: '', from: '', to: '' });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [saving, setSaving] = useState(false);

  const fetchList = useCallback(async () => {
    try {
      setLoading(true);
      const res: any = await api.get('/api/front-office/calls', {
        params: {
          search: filters.search || undefined,
          callType: filters.callType || undefined,
          from: filters.from || undefined,
          to: filters.to || undefined,
          page,
          limit,
        },
      });
      const list = Array.isArray(res?.data) ? res.data : [];
      setItems(list);
      setTotal(res?.data?.meta?.total ?? list.length);
    } catch {
      toast.error('Failed to load call log');
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...emptyForm, callDate: toDateTimeInput(new Date().toISOString()) });
    setModalOpen(true);
  };

  const openEdit = (item: CallLog) => {
    setEditingId(item.id);
    setForm({
      name: item.name || '',
      phone: item.phone || '',
      callType: item.callType || 'INCOMING',
      purpose: item.purpose || '',
      callDuration: item.callDuration || '',
      callDate: toDateTimeInput(item.callDate),
      followUpDate: toDateInput(item.followUpDate),
      note: item.note || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Name is required');
      return;
    }
    const payload = {
      ...form,
      name: form.name.trim(),
      callDate: form.callDate ? new Date(form.callDate).toISOString() : null,
      followUpDate: form.followUpDate ? new Date(form.followUpDate).toISOString() : null,
    };
    try {
      setSaving(true);
      if (editingId) {
        await api.put(`/api/front-office/calls/${editingId}`, payload);
        toast.success('Call log updated');
      } else {
        await api.post('/api/front-office/calls', payload);
        toast.success('Call log added');
      }
      setModalOpen(false);
      await fetchList();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save call log');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: CallLog) => {
    if (!window.confirm(`Delete call log for "${item.name}"?`)) return;
    try {
      await api.delete(`/api/front-office/calls/${item.id}`);
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      setTotal((t) => Math.max(0, t - 1));
      toast.success('Call log deleted');
    } catch {
      toast.error('Failed to delete call log');
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="flex-1 overflow-auto bg-[#F4F7FC]" style={{ minHeight: 'calc(100vh - 64px)' }}>
      <PageHeader
        title="Phone Call Log"
        icon={<PhoneCall className="w-5 h-5" />}
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchList}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-bold cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white text-[#0B63CE] hover:bg-white/90 text-xs font-black cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Call Log
            </button>
          </div>
        }
      />

      <div className="p-4 sm:p-6 space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="relative sm:col-span-1 lg:col-span-2">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => {
                  setPage(1);
                  setFilters((p) => ({ ...p, search: e.target.value }));
                }}
                placeholder="Search name, phone, purpose..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-indigo-500"
              />
            </div>
            <select
              value={filters.callType}
              onChange={(e) => {
                setPage(1);
                setFilters((p) => ({ ...p, callType: e.target.value }));
              }}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
            >
              <option value="">All Call Types</option>
              {CALL_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={filters.from}
                onChange={(e) => {
                  setPage(1);
                  setFilters((p) => ({ ...p, from: e.target.value }));
                }}
                className="px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none"
              />
              <input
                type="date"
                value={filters.to}
                onChange={(e) => {
                  setPage(1);
                  setFilters((p) => ({ ...p, to: e.target.value }));
                }}
                className="px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-[11px] font-bold outline-none"
              />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 bg-[#EFF6FF] border-b border-slate-200 text-xs font-black text-[#1E293B]">
            Call Log ({total})
          </div>

          {loading ? (
            <div className="py-14 text-center text-xs font-bold text-slate-400">Loading...</div>
          ) : items.length === 0 ? (
            <div className="py-14 text-center space-y-2">
              <PhoneCall className="w-9 h-9 text-slate-300 mx-auto" />
              <p className="text-sm font-black text-slate-700">No call logs yet</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {items.map((c) => {
                const style = TYPE_STYLES[c.callType] || TYPE_STYLES.INCOMING;
                const Icon = style.icon;
                return (
                  <div key={c.id} className="px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-black ${style.badge}`}>
                          <Icon className="w-3 h-3" />
                          {c.callType}
                        </span>
                        <span className="font-extrabold text-sm text-slate-900">{c.name}</span>
                        {c.callDuration && (
                          <span className="text-[10px] font-bold text-slate-400">{c.callDuration}</span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                        {c.phone && (
                          <span className="inline-flex items-center gap-1">
                            <Phone className="w-3 h-3" />
                            {c.phone}
                          </span>
                        )}
                        {c.purpose && <span>Purpose: {c.purpose}</span>}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {new Date(c.callDate).toLocaleString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                        {c.followUpDate ? ` · Follow-up: ${new Date(c.followUpDate).toLocaleDateString('en-IN')}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(c)}
                        className="p-2 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 cursor-pointer"
                        title="Edit"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(c)}
                        className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                        title="Delete"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-3xl w-full max-w-xl max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <PhoneCall className="w-4 h-4 text-[#0B63CE]" />
                {editingId ? 'Edit Call Log' : 'New Call Log'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Name / Caller *</label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-indigo-500"
                  />
                </div>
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
                  <label className="block text-xs font-bold text-slate-700 mb-1">Call Type</label>
                  <select
                    value={form.callType}
                    onChange={(e) => setForm((p) => ({ ...p, callType: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  >
                    {CALL_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Duration</label>
                  <input
                    type="text"
                    value={form.callDuration}
                    onChange={(e) => setForm((p) => ({ ...p, callDuration: e.target.value }))}
                    placeholder="e.g. 5 min"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Call Date &amp; Time</label>
                  <input
                    type="datetime-local"
                    value={form.callDate}
                    onChange={(e) => setForm((p) => ({ ...p, callDate: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Follow-up Date</label>
                  <input
                    type="date"
                    value={form.followUpDate}
                    onChange={(e) => setForm((p) => ({ ...p, followUpDate: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Purpose</label>
                <input
                  type="text"
                  value={form.purpose}
                  onChange={(e) => setForm((p) => ({ ...p, purpose: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Note</label>
                <textarea
                  rows={2}
                  value={form.note}
                  onChange={(e) => setForm((p) => ({ ...p, note: e.target.value }))}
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
                  {saving ? 'Saving...' : editingId ? 'Update' : 'Add Call Log'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PhoneCallLogPage;
