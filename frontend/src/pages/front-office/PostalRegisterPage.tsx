import React, { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Inbox,
  Mailbox,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';

interface PostalRecord {
  id: string;
  type: 'RECEIVE' | 'DISPATCH';
  referenceNo: string | null;
  fromTitle: string | null;
  toTitle: string | null;
  address: string | null;
  documentType: string | null;
  postalDate: string;
  note: string | null;
}

type PostalTab = 'RECEIVE' | 'DISPATCH';

const DOCUMENT_TYPES = ['Letter', 'Parcel', 'Courier', 'Registered Post', 'Document', 'Other'];

const toDateInput = (value: string | null) => (value ? new Date(value).toISOString().slice(0, 10) : '');

const emptyForm = {
  referenceNo: '',
  fromTitle: '',
  toTitle: '',
  address: '',
  documentType: 'Letter',
  postalDate: '',
  note: '',
};

export const PostalRegisterPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const paramTab = (searchParams.get('tab')?.toUpperCase() as PostalTab) || 'RECEIVE';
  const activeTab: PostalTab = paramTab === 'DISPATCH' ? 'DISPATCH' : 'RECEIVE';

  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<PostalRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const limit = 20;

  const [filters, setFilters] = useState({ search: '', from: '', to: '' });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [saving, setSaving] = useState(false);

  const isReceive = activeTab === 'RECEIVE';

  const fetchList = useCallback(async () => {
    try {
      setLoading(true);
      const res: any = await api.get('/api/front-office/postal', {
        params: {
          type: activeTab,
          search: filters.search || undefined,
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
      toast.error('Failed to load postal records');
    } finally {
      setLoading(false);
    }
  }, [activeTab, filters, page]);

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  const switchTab = (tab: PostalTab) => {
    setPage(1);
    setFilters({ search: '', from: '', to: '' });
    setSearchParams({ tab });
  };

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...emptyForm, postalDate: toDateInput(new Date().toISOString()) });
    setModalOpen(true);
  };

  const openEdit = (item: PostalRecord) => {
    setEditingId(item.id);
    setForm({
      referenceNo: item.referenceNo || '',
      fromTitle: item.fromTitle || '',
      toTitle: item.toTitle || '',
      address: item.address || '',
      documentType: item.documentType || 'Letter',
      postalDate: toDateInput(item.postalDate),
      note: item.note || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      type: activeTab,
      postalDate: form.postalDate ? new Date(form.postalDate).toISOString() : null,
    };
    try {
      setSaving(true);
      if (editingId) {
        await api.put(`/api/front-office/postal/${editingId}`, payload);
        toast.success('Postal record updated');
      } else {
        await api.post('/api/front-office/postal', payload);
        toast.success(isReceive ? 'Inward postal recorded' : 'Outward postal recorded');
      }
      setModalOpen(false);
      await fetchList();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save postal record');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item: PostalRecord) => {
    if (!window.confirm('Delete this postal record?')) return;
    try {
      await api.delete(`/api/front-office/postal/${item.id}`);
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      setTotal((t) => Math.max(0, t - 1));
      toast.success('Postal record deleted');
    } catch {
      toast.error('Failed to delete postal record');
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="flex-1 overflow-auto bg-[#F4F7FC]" style={{ minHeight: 'calc(100vh - 64px)' }}>
      <PageHeader
        title="Postal Register"
        icon={<Mailbox className="w-5 h-5" />}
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
              {isReceive ? 'Record Inward' : 'Record Outward'}
            </button>
          </div>
        }
      />

      <div className="p-4 sm:p-6 space-y-4">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-2 shadow-2xs flex flex-wrap gap-2">
          {([
            { key: 'RECEIVE' as PostalTab, label: 'Postal Receive (Inward)', icon: Inbox },
            { key: 'DISPATCH' as PostalTab, label: 'Postal Dispatch (Outward)', icon: Send },
          ]).map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => switchTab(t.key)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  active ? 'bg-[#0B63CE] text-white shadow-xs' : 'bg-slate-50 text-slate-700 hover:bg-indigo-50 hover:text-indigo-700'
                }`}
              >
                <Icon className="w-4 h-4" />
                {t.label}
              </button>
            );
          })}
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="relative lg:col-span-2">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => {
                  setPage(1);
                  setFilters((p) => ({ ...p, search: e.target.value }));
                }}
                placeholder="Search ref no, from, to, address..."
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-indigo-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-2 lg:col-span-2">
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
            {isReceive ? 'Inward Postal Records' : 'Outward Postal Records'} ({total})
          </div>

          {loading ? (
            <div className="py-14 text-center text-xs font-bold text-slate-400">Loading...</div>
          ) : items.length === 0 ? (
            <div className="py-14 text-center space-y-2">
              <Mailbox className="w-9 h-9 text-slate-300 mx-auto" />
              <p className="text-sm font-black text-slate-700">No postal records yet</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {items.map((p) => (
                <div key={p.id} className="px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-black ${
                          p.type === 'RECEIVE'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-sky-50 text-sky-700 border-sky-200'
                        }`}
                      >
                        {p.type === 'RECEIVE' ? <ArrowDownLeft className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                        {p.type === 'RECEIVE' ? 'INWARD' : 'OUTWARD'}
                      </span>
                      <span className="font-extrabold text-sm text-slate-900">
                        {p.referenceNo || p.documentType || 'Postal Record'}
                      </span>
                      {p.documentType && (
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200 text-[10px] font-black">
                          {p.documentType}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      {p.fromTitle ? `From: ${p.fromTitle}` : ''}
                      {p.toTitle ? ` · To: ${p.toTitle}` : ''}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {new Date(p.postalDate).toLocaleDateString('en-IN')}
                      {p.address ? ` · ${p.address}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="p-2 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 cursor-pointer"
                      title="Edit"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(p)}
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
                <Mailbox className="w-4 h-4 text-[#0B63CE]" />
                {editingId ? 'Edit Postal Record' : isReceive ? 'Record Inward Postal' : 'Record Outward Postal'}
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
                  <label className="block text-xs font-bold text-slate-700 mb-1">Reference No</label>
                  <input
                    type="text"
                    value={form.referenceNo}
                    onChange={(e) => setForm((p) => ({ ...p, referenceNo: e.target.value }))}
                    placeholder="e.g. REG-2026-001"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Document Type</label>
                  <select
                    value={form.documentType}
                    onChange={(e) => setForm((p) => ({ ...p, documentType: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  >
                    {DOCUMENT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isReceive ? 'From (Sender)' : 'From'}
                  </label>
                  <input
                    type="text"
                    value={form.fromTitle}
                    onChange={(e) => setForm((p) => ({ ...p, fromTitle: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isReceive ? 'To (Recipient)' : 'To'}
                  </label>
                  <input
                    type="text"
                    value={form.toTitle}
                    onChange={(e) => setForm((p) => ({ ...p, toTitle: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Postal Date</label>
                  <input
                    type="date"
                    value={form.postalDate}
                    onChange={(e) => setForm((p) => ({ ...p, postalDate: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Address</label>
                  <input
                    type="text"
                    value={form.address}
                    onChange={(e) => setForm((p) => ({ ...p, address: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  />
                </div>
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
                  {saving ? 'Saving...' : editingId ? 'Update' : 'Save Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default PostalRegisterPage;
