import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ClipboardList,
  Filter,
  MessageCircle,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';

interface Enquiry {
  id: string;
  studentName: string;
  parentName: string | null;
  phone: string | null;
  email: string | null;
  classId: string | null;
  className: string | null;
  enquiryTypeId: string | null;
  enquiryType: string | null;
  source: string | null;
  description: string | null;
  nextFollowUpDate: string | null;
  assignedTo: string | null;
  status: string;
  note: string | null;
  createdAt: string;
}

interface Option {
  id: string;
  name: string;
}

const STATUS_OPTIONS = ['NEW', 'CONTACTED', 'VISITED', 'CONVERTED', 'CLOSED'];
const SOURCE_OPTIONS = ['Walk-in', 'Phone', 'Website', 'Referral', 'Social Media', 'Advertisement', 'Other'];

const STATUS_STYLES: Record<string, string> = {
  NEW: 'bg-blue-50 text-blue-700 border-blue-200',
  CONTACTED: 'bg-amber-50 text-amber-700 border-amber-200',
  VISITED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  CONVERTED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CLOSED: 'bg-slate-100 text-slate-600 border-slate-200',
};

const emptyForm = {
  studentName: '',
  parentName: '',
  phone: '',
  email: '',
  classId: '',
  className: '',
  enquiryTypeId: '',
  enquiryType: '',
  source: 'Walk-in',
  description: '',
  nextFollowUpDate: '',
  assignedTo: '',
  status: 'NEW',
  note: '',
};

const toDateInput = (value: string | null) => (value ? new Date(value).toISOString().slice(0, 10) : '');

const getWhatsAppUrl = (phone?: string | null, studentName?: string) => {
  const digits = String(phone || '').replace(/\D/g, '');
  if (!digits) return '';
  const num = digits.length === 10 ? `91${digits}` : digits;
  const text = encodeURIComponent(`Hello! Following up regarding the admission enquiry for ${studentName || 'your child'}.`);
  return `https://wa.me/${num}?text=${text}`;
};

export const AdmissionEnquiryPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const followUpTodayOnly = searchParams.get('followUp') === 'today';

  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<Enquiry[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const limit = 20;

  const [enquiryTypes, setEnquiryTypes] = useState<Option[]>([]);
  const [classes, setClasses] = useState<Array<{ id: string; name: string; section?: string }>>([]);
  const [staffNames, setStaffNames] = useState<string[]>([]);

  const [filters, setFilters] = useState({ search: '', status: '', source: '', from: '', to: '' });

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [saving, setSaving] = useState(false);

  const fetchList = useCallback(async () => {
    try {
      setLoading(true);
      const res: any = await api.get('/api/front-office/enquiries', {
        params: {
          search: filters.search || undefined,
          status: filters.status || undefined,
          source: filters.source || undefined,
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
      toast.error('Failed to load enquiries');
    } finally {
      setLoading(false);
    }
  }, [filters, page]);

  const fetchOptions = async () => {
    try {
      const [typeRes, classRes, staffRes]: any = await Promise.all([
        api.get('/api/front-office/enquiry-types'),
        api.get('/api/classes').catch(() => null),
        api.get('/api/teachers?limit=500').catch(() => null),
      ]);
      setEnquiryTypes(Array.isArray(typeRes?.data) ? typeRes.data : []);
      const cls = Array.isArray(classRes?.data) ? classRes.data : classRes?.data?.data || [];
      setClasses(Array.isArray(cls) ? cls : []);
      const staffList = Array.isArray(staffRes?.data?.data) ? staffRes.data.data : Array.isArray(staffRes?.data) ? staffRes.data : [];
      const names = Array.from(
        new Set(staffList.map((t: any) => String(t?.user?.name || t?.name || '').trim()).filter(Boolean))
      ) as string[];
      setStaffNames(names);
    } catch {
      /* options are optional */
    }
  };

  const todayYmd = new Date().toISOString().slice(0, 10);
  const displayedItems = followUpTodayOnly
    ? items.filter((i) => i.nextFollowUpDate && new Date(i.nextFollowUpDate).toISOString().slice(0, 10) === todayYmd)
    : items;

  const handleConvertToAdmission = (item: Enquiry) => {
    const params = new URLSearchParams();
    if (item.studentName) params.set('studentName', item.studentName);
    if (item.parentName) params.set('fatherName', item.parentName);
    if (item.phone) params.set('phone', item.phone);
    if (item.className) params.set('classApplied', item.className.split(' - ')[0].trim());
    navigate(`/admissions/register?${params.toString()}`);
  };

  useEffect(() => {
    fetchList();
  }, [fetchList]);

  useEffect(() => {
    fetchOptions();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...emptyForm });
    setModalOpen(true);
  };

  const openEdit = (item: Enquiry) => {
    setEditingId(item.id);
    setForm({
      studentName: item.studentName || '',
      parentName: item.parentName || '',
      phone: item.phone || '',
      email: item.email || '',
      classId: item.classId || '',
      className: item.className || '',
      enquiryTypeId: item.enquiryTypeId || '',
      enquiryType: item.enquiryType || '',
      source: item.source || 'Walk-in',
      description: item.description || '',
      nextFollowUpDate: toDateInput(item.nextFollowUpDate),
      assignedTo: item.assignedTo || '',
      status: item.status || 'NEW',
      note: item.note || '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.studentName.trim()) {
      toast.error('Student name is required');
      return;
    }
    const payload = {
      ...form,
      studentName: form.studentName.trim(),
      nextFollowUpDate: form.nextFollowUpDate || null,
    };
    try {
      setSaving(true);
      if (editingId) {
        await api.put(`/api/front-office/enquiries/${editingId}`, payload);
        toast.success('Enquiry updated');
      } else {
        await api.post('/api/front-office/enquiries', payload);
        toast.success('Enquiry created');
      }
      setModalOpen(false);
      await fetchList();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save enquiry');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (item: Enquiry, status: string) => {
    try {
      await api.patch(`/api/front-office/enquiries/${item.id}/status`, { status });
      setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, status } : i)));
      toast.success('Status updated');
    } catch {
      toast.error('Failed to update status');
    }
  };

  const handleDelete = async (item: Enquiry) => {
    if (!window.confirm(`Delete enquiry for "${item.studentName}"?`)) return;
    try {
      await api.delete(`/api/front-office/enquiries/${item.id}`);
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      setTotal((t) => Math.max(0, t - 1));
      toast.success('Enquiry deleted');
    } catch {
      toast.error('Failed to delete enquiry');
    }
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));

  return (
    <div className="flex-1 overflow-auto bg-[#F4F7FC]" style={{ minHeight: 'calc(100vh - 64px)' }}>
      <PageHeader
        title="Admission Enquiry"
        icon={<UserPlus className="w-5 h-5" />}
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
              New Enquiry
            </button>
          </div>
        }
      />

      <div className="p-4 sm:p-6 space-y-4">
        {/* Filters */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs">
          <div className="flex items-center gap-2 mb-3 text-xs font-black text-slate-700">
            <Filter className="w-3.5 h-3.5 text-[#0B63CE]" />
            Filters
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="relative lg:col-span-2">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filters.search}
                onChange={(e) => {
                  setPage(1);
                  setFilters((p) => ({ ...p, search: e.target.value }));
                }}
                placeholder="Search name, phone, type..."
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
              value={filters.source}
              onChange={(e) => {
                setPage(1);
                setFilters((p) => ({ ...p, source: e.target.value }));
              }}
              className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
            >
              <option value="">All Sources</option>
              {SOURCE_OPTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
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

        {/* List */}
        <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 bg-[#EFF6FF] border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs font-black text-[#1E293B]">
            <span>Enquiries ({followUpTodayOnly ? displayedItems.length : total})</span>
            {followUpTodayOnly && (
              <button
                type="button"
                onClick={() => {
                  const next = new URLSearchParams(searchParams);
                  next.delete('followUp');
                  setSearchParams(next);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 text-[11px] font-black cursor-pointer"
              >
                <span>Follow-ups Due Today</span>
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          {loading ? (
            <div className="py-14 text-center text-xs font-bold text-slate-400">Loading...</div>
          ) : displayedItems.length === 0 ? (
            <div className="py-14 text-center space-y-2">
              <ClipboardList className="w-9 h-9 text-slate-300 mx-auto" />
              <p className="text-sm font-black text-slate-700">No enquiries found</p>
            </div>
          ) : (
            <>
              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="text-[11px] font-black text-slate-500 uppercase border-b border-slate-100">
                      <th className="px-5 py-3">Student / Parent</th>
                      <th className="px-5 py-3">Contact</th>
                      <th className="px-5 py-3">Type / Class</th>
                      <th className="px-5 py-3">Follow-up</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {displayedItems.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3">
                          <div className="font-extrabold text-sm text-slate-900">{item.studentName}</div>
                          {item.parentName && <div className="text-[11px] text-slate-500">{item.parentName}</div>}
                        </td>
                        <td className="px-5 py-3">
                          {item.phone && (
                            <div className="flex items-center gap-2">
                              <a
                                href={`tel:${item.phone}`}
                                className="inline-flex items-center gap-1 text-xs font-bold text-indigo-700 hover:underline"
                                title="Call parent"
                              >
                                <Phone className="w-3 h-3 text-indigo-500" />
                                {item.phone}
                              </a>
                              <a
                                href={getWhatsAppUrl(item.phone, item.studentName)}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200"
                                title="WhatsApp follow-up"
                              >
                                <MessageCircle className="w-3 h-3" />
                              </a>
                            </div>
                          )}
                          {item.email && <div className="text-[11px] text-slate-500 mt-0.5">{item.email}</div>}
                        </td>
                        <td className="px-5 py-3">
                          <div className="text-xs font-bold text-slate-700">{item.enquiryType || '—'}</div>
                          <div className="text-[11px] text-slate-500">{item.className || item.source || ''}</div>
                        </td>
                        <td className="px-5 py-3 text-xs font-bold text-slate-700">
                          {item.nextFollowUpDate ? new Date(item.nextFollowUpDate).toLocaleDateString('en-IN') : '—'}
                        </td>
                        <td className="px-5 py-3">
                          <select
                            value={item.status}
                            onChange={(e) => handleStatusChange(item, e.target.value)}
                            className={`px-2 py-1 rounded-full border text-[10px] font-black cursor-pointer outline-none ${
                              STATUS_STYLES[item.status] || 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}
                          >
                            {STATUS_OPTIONS.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleConvertToAdmission(item)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 text-[10.5px] font-black cursor-pointer transition-colors"
                              title="Convert to official admission form"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              Convert
                            </button>
                            <button
                              type="button"
                              onClick={() => openEdit(item)}
                              className="p-2 rounded-xl bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 cursor-pointer"
                              title="Edit"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(item)}
                              className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                              title="Delete"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile cards */}
              <div className="md:hidden divide-y divide-slate-100">
                {displayedItems.map((item) => (
                  <div key={item.id} className="px-4 py-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-extrabold text-sm text-slate-900">{item.studentName}</div>
                        {item.parentName && <div className="text-[11px] text-slate-500">{item.parentName}</div>}
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[10px] font-black shrink-0 ${
                          STATUS_STYLES[item.status] || 'bg-slate-100 text-slate-600 border-slate-200'
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-600 font-bold">
                      {item.phone && (
                        <>
                          <a href={`tel:${item.phone}`} className="inline-flex items-center gap-1 text-indigo-700">
                            <Phone className="w-3 h-3" /> {item.phone}
                          </a>
                          <a
                            href={getWhatsAppUrl(item.phone, item.studentName)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200"
                          >
                            <MessageCircle className="w-3 h-3" /> WhatsApp
                          </a>
                        </>
                      )}
                      {item.enquiryType && <span>· {item.enquiryType}</span>}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <select
                        value={item.status}
                        onChange={(e) => handleStatusChange(item, e.target.value)}
                        className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-bold outline-none"
                      >
                        {STATUS_OPTIONS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleConvertToAdmission(item)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black cursor-pointer"
                        >
                          <UserCheck className="w-3 h-3" /> Convert
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="p-2 rounded-xl bg-slate-100 text-slate-700 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item)}
                          className="p-2 rounded-xl bg-rose-50 text-rose-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </>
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

      {/* Create / Edit modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white px-5 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-[#0B63CE]" />
                {editingId ? 'Edit Enquiry' : 'New Admission Enquiry'}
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
                  <label className="block text-xs font-bold text-slate-700 mb-1">Student Name *</label>
                  <input
                    type="text"
                    required
                    value={form.studentName}
                    onChange={(e) => setForm((p) => ({ ...p, studentName: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Parent / Guardian</label>
                  <input
                    type="text"
                    value={form.parentName}
                    onChange={(e) => setForm((p) => ({ ...p, parentName: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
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
                  <label className="block text-xs font-bold text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Enquiry Type</label>
                  <select
                    value={form.enquiryTypeId}
                    onChange={(e) => {
                      const opt = enquiryTypes.find((t) => t.id === e.target.value);
                      setForm((p) => ({ ...p, enquiryTypeId: e.target.value, enquiryType: opt?.name || '' }));
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  >
                    <option value="">-- Select Type --</option>
                    {enquiryTypes.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Target Class</label>
                  <select
                    value={form.classId}
                    onChange={(e) => {
                      const cls = classes.find((c) => c.id === e.target.value);
                      setForm((p) => ({
                        ...p,
                        classId: e.target.value,
                        className: cls ? `${cls.name}${cls.section ? ` - ${cls.section}` : ''}` : '',
                      }));
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  >
                    <option value="">-- Select Class --</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                        {c.section ? ` - ${c.section}` : ''}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Source</label>
                  <select
                    value={form.source}
                    onChange={(e) => setForm((p) => ({ ...p, source: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  >
                    {SOURCE_OPTIONS.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Next Follow-up</label>
                  <input
                    type="date"
                    value={form.nextFollowUpDate}
                    onChange={(e) => setForm((p) => ({ ...p, nextFollowUpDate: e.target.value }))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Assigned To</label>
                  <input
                    type="text"
                    list="fo-enquiry-staff-list"
                    value={form.assignedTo}
                    onChange={(e) => setForm((p) => ({ ...p, assignedTo: e.target.value }))}
                    placeholder="Select or type staff name"
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                  />
                  <datalist id="fo-enquiry-staff-list">
                    {staffNames.map((n) => (
                      <option key={n} value={n} />
                    ))}
                  </datalist>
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
                <label className="block text-xs font-bold text-slate-700 mb-1">Follow-up Note</label>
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
                  {saving ? 'Saving...' : editingId ? 'Update Enquiry' : 'Create Enquiry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdmissionEnquiryPage;
