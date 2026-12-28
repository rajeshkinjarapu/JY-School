import React, { useCallback, useEffect, useState } from 'react';
import {
  MessageSquareWarning,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  User,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';

interface Complaint {
  id: string;
  complaintBy: string;
  phone: string | null;
  against: string | null;
  complaintType: string | null;
  complaintDate: string;
  description: string | null;
  actionTaken: string | null;
  assignedTo: string | null;
  status: string;
}

const STATUS_OPTIONS = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'];
const COMPLAINT_TYPES = ['Academic', 'Transport', 'Hostel', 'Staff', 'Fees', 'Infrastructure', 'Canteen', 'Other'];

const STATUS_STYLES: Record<string, string> = {
  OPEN: 'bg-rose-50 text-rose-700 border-rose-200',
  IN_PROGRESS: 'bg-amber-50 text-amber-700 border-amber-200',
  RESOLVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CLOSED: 'bg-slate-100 text-slate-600 border-slate-200',
};

const toDateInput = (value: string | null) => (value ? new Date(value).toISOString().slice(0, 10) : '');

const emptyForm = {
  complaintBy: '',
  phone: '',
  against: '',
  complaintType: 'Academic',
  complaintDate: '',
  description: '',
  actionTaken: '',
  assignedTo: '',
  status: 'OPEN',
};

export const ComplaintRegisterPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<Complaint[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const limit = 20;
  const [staffNames, setStaffNames] = useState<string[]>([]);

  const [filters, setFilters] = useState({ search: '', status: '', complaintType: '' });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [saving, setSaving] = useState(false);

  const fetchList = useCallback(async () => {
    try {
      setLoading(true);
      const res: any = await api.get('/api/front-office/complaints', {
        params: {
          search: filters.search || undefined,
          status: filters.status || undefined,
          complaintType: filters.complaintType || undefined,
          page,
          limit,
        },
      });
      const list = Array.isArray(res?.data) ? res.data : [];
      setItems(list);
      setTotal(res?.data?.meta?.total ?? list.length);
    } catch {
      toast.error('Failed to load complaints');
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  useEffect(() => {
    api
      .get('/api/teachers?limit=500')
      .then((res: any) => {
        const list = Array.isArray(res?.data?.data) ? res.data.data : Array.isArray(res?.data) ? res.data : [];
        const names = Array.from(
          new Set(list.map((t: any) => String(t?.user?.name || t?.name || '').trim()).filter(Boolean))
        ) as string[];
        setStaffNames(names);
      })
      .catch(() => {});
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...emptyForm, complaintDate: toDateInput(new Date().toISOString()) });
    setModalOpen(true);
  };

  const openEdit = (item: Complaint) => {
    setEditingId(item.id);
    setForm({
      complaintBy: item.complaintBy || '',
      phone: item.phone || '',
      against: item.against || '',
      complaintType: item.complaintType || 'Academic',
      complaintDate: toDateInput(item.complaintDate),
      description: item.description || '',
      actionTaken: item.actionTaken || '',
      assignedTo: item.assignedTo || '',
      status: item.status || 'OPEN',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.complaintBy.trim()) {
      toast.error('Complaint by is required');
      return;
    }
    const payload = {
      ...form,
      complaintBy: form.complaintBy.trim(),
      complaintDate: form.complaintDate ? new Date(form.complaintDate).toISOString() : null,
    };
    try {
      setSaving(true);
      if (editingId) {
        await api.put(`/api/front-office/complaints/${editingId}`, payload);
        toast.success('Complaint updated');
      } else {
        await api.post('/api/front-office/complaints', payload);
        toast.success('Complaint registered');
      }
      setModalOpen(false);
      await fetchList();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save complaint');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (item: Complaint, status: string) => {
    try {
      await api.patch(`/api/front-office/complaints/${item.id}/status`, { status });
      setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, status } : i)));
      toast.success('Status updated');
    } catch {
      toast.error('Failed to update status');
    }
  };

  const handleDelete = async (item: Complaint) => {
    if (!window.confirm(`Delete complaint from "${item.complaintBy}"?`)) return;
    try {
      await api.delete(`/api/front-office/complaints/${item.id}`);
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      setTotal((t) => Math.max(0, t - 1));
      toast.success('Complaint deleted');
    } catch {
      toast.error('Failed to delete complaint');
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="flex-1 overflow-auto bg-[#F4F7FC]" style={{ minHeight: 'calc(100vh - 64px)' }}>
      <PageHeader
        title="Complaint Register"
        icon={<MessageSquareWarning className="w-5 h-5" />}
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
              New Complaint
            </button>
          </div>
        }
      />

      <div className="p-4 sm:p-6 space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => {
                  setPage(1);
                  setFilters((p) => ({ ...p, search: e.target.value }));
                }}
                placeholder="Search by complainant, phone..."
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
              <option value="">All Statuses</option>
              {STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            <select
              value={filters.complaintType}
              onChange={(e) => {
                setPage(1);
                setFilters((p) => ({ ...p, complaintType: e.target.value }));
              }}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
            >
              <option value="">All Types</option>
              {COMPLAINT_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 bg-[#EFF6FF] border-b border-slate-200 text-xs font-black text-[#1E293B]">
            Complaints ({total})
          </div>

          {loading ? (
            <div className="py-14 text-center text-xs font-bold text-slate-400">Loading...</div>
          ) : items.length === 0 ? (
            <div className="py-14 text-center space-y-2">
              <MessageSquareWarning className="w-9 h-9 text-slate-300 mx-auto" />
              <p className="text-sm font-black text-slate-700">No complaints registered</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {items.map((c) => (
                <div key={c.id} className="px-4 sm:px-5 py-3.5 flex flex-wrap items-start justify-between gap-3 hover:bg-slate-50">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-extrabold text-sm text-slate-900">{c.complaintBy}</span>
                      {c.complaintType && (
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-black">
                          {c.complaintType}
                        </span>
                      )}
                    </div>
                    {c.description && <p className="text-[11px] text-slate-600 mt-1">{c.description}</p>}
                    <div className="text-[11px] text-slate-500 mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5">
                      {c.phone && (
                        <a
                          href={`tel:${c.phone.replace(/[^\d+]/g, '')}`}
                          className="inline-flex items-center gap-1 font-bold text-[#0B63CE] hover:underline"
                          title="Tap to call"
                        >
                          <Phone className="w-3 h-3" />
                          {c.phone}
                        </a>
                      )}
                      {c.against && <span>Against: {c.against}</span>}
                      {c.assignedTo && (
                        <span className="inline-flex items-center gap-1">
                          <User className="w-3 h-3" />
                          {c.assignedTo}
                        </span>
                      )}
                      <span className="text-slate-400">{new Date(c.complaintDate).toLocaleDateString('en-IN')}</span>
                    </div>
                    {c.actionTaken && (
                      <p className="text-[11px] text-emerald-700 mt-1">Action: {c.actionTaken}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <select
                      value={c.status}
                      onChange={(e) => handleStatusChange(c, e.target.value)}
                      className={`px-2 py-1 rounded-full border text-[10px] font-black cursor-pointer outline-none ${
                        STATUS_STYLES[c.status] || 'bg-slate-100 text-slate-600 border-slate-200'
                      }`}
                    >
                      {STATUS_OPTIONS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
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

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-3xl w-full max-w-xl max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <MessageSquareWarning className="w-4 h-4 text-[#0B63CE]" />
                {editingId ? 'Edit Complaint' : 'Register Complaint'}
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
                  <label className="block text-xs font-bold text-slate-700 mb-1">Complaint By *</label>
                  <input
                    type="text"
                    required
                    value={form.complaintBy}
                    onChange={(e) => setForm((p) => ({ ...p, complaintBy: e.target.value }))}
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
                  <label className="block text-xs font-bold text-slate-700 mb-1">Complaint Against</label>
                  <input
                    type="text"
                    value={form.against}
                    onChange={(e) => setForm((p) => ({ ...p, against: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Complaint Type</label>
                  <select
                    value={form.complaintType}
                    onChange={(e) => setForm((p) => ({ ...p, complaintType: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  >
                    {COMPLAINT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Complaint Date</label>
                  <input
                    type="date"
                    value={form.complaintDate}
                    onChange={(e) => setForm((p) => ({ ...p, complaintDate: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Assigned To</label>
                  <input
                    type="text"
                    list="fo-complaint-staff-list"
                    value={form.assignedTo}
                    onChange={(e) => setForm((p) => ({ ...p, assignedTo: e.target.value }))}
                    placeholder="Select or type staff name"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  />
                  <datalist id="fo-complaint-staff-list">
                    {staffNames.map((n) => (
                      <option key={n} value={n} />
                    ))}
                  </datalist>
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none resize-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Action Taken</label>
                <textarea
                  rows={2}
                  value={form.actionTaken}
                  onChange={(e) => setForm((p) => ({ ...p, actionTaken: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none resize-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                >
                  {STATUS_OPTIONS.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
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
                  {saving ? 'Saving...' : editingId ? 'Update' : 'Register Complaint'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default ComplaintRegisterPage;
