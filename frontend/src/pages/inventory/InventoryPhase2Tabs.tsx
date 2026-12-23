import React, { useMemo, useRef, useState } from 'react';
import {
  Store,
  FileSpreadsheet,
  Wallet,
  Plus,
  Search,
  Phone,
  Mail,
  MapPin,
  Edit3,
  Trash2,
  X,
  Upload,
  ExternalLink,
  Printer,
  Download,
  Building2,
  BadgeCheck,
  XCircle,
  PackageCheck,
  BarChart3,
  Receipt,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getApiUrl } from '../../api/axios';
import { SCHOOL_NAME } from '../../config/branding';

const unwrap = (res: any) => (res?.data?.data !== undefined ? res.data.data : res?.data);
const inr = (v: any) => `₹${Math.round(Number(v) || 0).toLocaleString('en-IN')}`;
const csvCell = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const escHtml = (v: any) =>
  String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const resolveBillUrl = (url?: string | null): string => {
  if (!url) return '';
  if (/^https?:\/\//i.test(url) || url.startsWith('data:')) return url;
  const base = getApiUrl();
  return `${base}${url.startsWith('/') ? '' : '/'}${url}`;
};

const VENDOR_CATEGORIES = [
  'GENERAL',
  'STATIONERY',
  'BOOKS_UNIFORMS',
  'SPORTS',
  'LAB_EQUIPMENT',
  'FURNITURE',
  'ELECTRONICS',
  'CLEANING',
  'MESS_KITCHEN',
  'OTHER',
];

const PAYMENT_MODES = ['CASH', 'UPI', 'BANK_TRANSFER', 'CHEQUE', 'CARD', 'PENDING'];

const EXPENSE_CATEGORIES = [
  'INVENTORY_PURCHASE',
  'STATIONERY',
  'MAINTENANCE',
  'UTILITIES',
  'TRANSPORT',
  'EVENTS',
  'OTHER',
];

const PO_STATUS_STYLE: Record<string, { label: string; cls: string }> = {
  DRAFT: { label: 'DRAFT', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  PENDING: { label: 'PENDING', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  APPROVED: { label: 'APPROVED', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  RECEIVED: { label: 'RECEIVED', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  CANCELLED: { label: 'CANCELLED', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
};

const inputCls =
  'w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors';

function printHtmlIframe(title: string, html: string) {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow?.document;
  if (!doc) {
    iframe.remove();
    toast.error('Unable to open print preview');
    return;
  }
  doc.open();
  doc.write(`<!DOCTYPE html><html><head><meta charset="utf-8" /><title>${escHtml(title)}</title>${html}</html>`);
  doc.close();
  setTimeout(() => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      setTimeout(() => iframe.remove(), 1000);
    }
  }, 250);
}

async function uploadBillDocument(file: File): Promise<string> {
  const fd = new FormData();
  fd.append('file', file);
  const res = await api.post('/api/uploads/document', fd, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  const data = unwrap(res);
  const url = data?.url || res?.data?.url || '';
  if (!url) throw new Error('Upload failed: no URL returned');
  return url;
}

// ══════════════════════════════════════════════════════════════
// TAB: VENDORS / SUPPLIERS
// ══════════════════════════════════════════════════════════════

interface VendorsTabProps {
  vendors: any[];
  onRefresh: () => Promise<void>;
}

export const VendorsTab: React.FC<VendorsTabProps> = ({ vendors, onRefresh }) => {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('ALL');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    contactPerson: '',
    phone: '',
    email: '',
    gstNumber: '',
    address: '',
    category: 'GENERAL',
    notes: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return vendors.filter((v) => {
      if (catFilter !== 'ALL' && String(v.category || '').toUpperCase() !== catFilter) return false;
      if (q && !`${v.name || ''} ${v.code || ''} ${v.contactPerson || ''} ${v.phone || ''} ${v.gstNumber || ''}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [vendors, search, catFilter]);

  const totalSpend = useMemo(() => vendors.reduce((s, v) => s + (Number(v.totalSpend) || 0), 0), [vendors]);
  const openOrders = useMemo(() => vendors.reduce((s, v) => s + (Number(v.openOrders) || 0), 0), [vendors]);

  const openAdd = () => {
    setEditing(null);
    setForm({ name: '', contactPerson: '', phone: '', email: '', gstNumber: '', address: '', category: 'GENERAL', notes: '' });
    setShowModal(true);
  };

  const openEdit = (v: any) => {
    setEditing(v);
    setForm({
      name: v.name || '',
      contactPerson: v.contactPerson || '',
      phone: v.phone || '',
      email: v.email || '',
      gstNumber: v.gstNumber || '',
      address: v.address || '',
      category: v.category || 'GENERAL',
      notes: v.notes || '',
    });
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Vendor name is required');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/api/inventory/vendors/${editing.id}`, form);
        toast.success('Vendor updated!');
      } else {
        await api.post('/api/inventory/vendors', form);
        toast.success('Vendor added!');
      }
      setShowModal(false);
      await onRefresh();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save vendor');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (v: any) => {
    if (!window.confirm(`Remove vendor "${v.name}"?`)) return;
    try {
      await api.delete(`/api/inventory/vendors/${v.id}`);
      toast.success('Vendor removed');
      await onRefresh();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to remove vendor');
    }
  };

  return (
    <div className="space-y-5">
      {/* KPI Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-cyan-700 via-sky-700 to-blue-800 text-white p-6 shadow-[0_16px_38px_-18px_rgba(3,105,161,0.55)] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[10px] font-black uppercase tracking-wider">
            <Store className="w-3 h-3 text-amber-300" /> Approved Suppliers Directory
          </span>
          <h2 className="text-2xl sm:text-3xl font-black mt-2">{vendors.length} Active Vendors</h2>
          <p className="text-xs sm:text-sm text-sky-100 mt-1">Manage GST suppliers, contacts, and lifetime purchase spend.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-2xl bg-white/12 border border-white/15 px-4 py-3 min-w-[125px]">
            <div className="text-lg font-black">{inr(totalSpend)}</div>
            <div className="text-[10px] font-bold uppercase text-sky-100/80">Total PO Spend</div>
          </div>
          <div className="rounded-2xl bg-white/12 border border-white/15 px-4 py-3 min-w-[115px]">
            <div className="text-lg font-black">{openOrders}</div>
            <div className="text-[10px] font-bold uppercase text-sky-100/80">Open Orders</div>
          </div>
          <button
            type="button"
            onClick={openAdd}
            className="px-4 py-3 rounded-2xl bg-white text-sky-800 hover:bg-sky-50 text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Vendor
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search vendor name, code, phone or GST..."
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold focus:bg-white focus:border-sky-500 outline-none"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700"
        >
          <option value="ALL">All Categories</option>
          {VENDOR_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>
          ))}
        </select>
      </div>

      {/* Vendor Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-14 text-center">
          <Store className="w-10 h-10 text-sky-300 mx-auto mb-3" />
          <p className="text-sm font-black text-slate-700">No vendors found</p>
          <button
            type="button"
            onClick={openAdd}
            className="mt-4 px-5 py-2.5 rounded-xl bg-sky-600 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add First Vendor
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((v) => (
            <div
              key={v.id}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-md hover:border-sky-300 transition-all flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-black bg-sky-50 text-sky-700 border border-sky-200">
                        {String(v.category || 'GENERAL').replace(/_/g, ' ')}
                      </span>
                      <span className="font-mono text-[10px] font-bold text-slate-400">{v.code}</span>
                    </div>
                    <h4 className="text-sm font-black text-slate-900 mt-2 truncate">{v.name}</h4>
                    {v.contactPerson && (
                      <p className="text-[11px] font-bold text-slate-500 mt-0.5">Contact: {v.contactPerson}</p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-base font-black text-slate-900">{inr(v.totalSpend)}</div>
                    <div className="text-[10px] font-bold uppercase text-slate-400">{v.poCount || 0} POs</div>
                  </div>
                </div>

                <div className="space-y-1 text-[11px] font-semibold text-slate-600">
                  {v.phone && (
                    <p className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <a href={`tel:${v.phone}`} className="hover:text-sky-700">{v.phone}</a>
                    </p>
                  )}
                  {v.email && (
                    <p className="flex items-center gap-1.5 truncate">
                      <Mail className="w-3.5 h-3.5 text-sky-600 shrink-0" /> {v.email}
                    </p>
                  )}
                  {v.gstNumber && (
                    <p className="font-mono text-[10.5px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 inline-block px-2 py-0.5 rounded-md">
                      GST: {v.gstNumber}
                    </p>
                  )}
                  {v.address && (
                    <p className="flex items-start gap-1.5 text-slate-500">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                      <span className="line-clamp-2">{v.address}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-black border ${v.openOrders > 0 ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
                  {v.openOrders > 0 ? `${v.openOrders} Open Order${v.openOrders === 1 ? '' : 's'}` : 'All Settled'}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEdit(v)}
                    className="p-2 rounded-xl bg-slate-50 hover:bg-sky-50 text-slate-500 hover:text-sky-700 border border-slate-200 cursor-pointer"
                    title="Edit Vendor"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(v)}
                    className="p-2 rounded-xl bg-slate-50 hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200 cursor-pointer"
                    title="Remove Vendor"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Vendor Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-sky-700 to-blue-800 text-white flex items-center justify-between">
              <h3 className="text-base font-black">{editing ? 'Edit Vendor' : 'Add New Vendor'}</h3>
              <button type="button" onClick={() => setShowModal(false)} className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Vendor / Company Name *</label>
                  <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g., Sri Lakshmi Stationers" className={inputCls} />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Contact Person</label>
                  <input value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} placeholder="e.g., Ramesh Kumar" className={inputCls} />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Phone Number</label>
                  <input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="e.g., 9876543210" className={inputCls} />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Email</label>
                  <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="vendor@email.com" className={inputCls} />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Category</label>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputCls}>
                    {VENDOR_CATEGORIES.map((c) => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">GST Number</label>
                  <input value={form.gstNumber} onChange={(e) => setForm({ ...form, gstNumber: e.target.value.toUpperCase() })} placeholder="e.g., 37ABCDE1234F1Z5" className={inputCls} />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Address</label>
                  <input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Shop / Street / City" className={inputCls} />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Notes</label>
                  <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Credit terms, delivery days, etc." className={inputCls} />
                </div>
              </div>
              <div className="pt-2 flex gap-2.5">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-bold cursor-pointer">Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 py-2.5 rounded-xl bg-sky-700 text-white text-sm font-black cursor-pointer">{saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Vendor'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// ══════════════════════════════════════════════════════════════
// TAB: PURCHASE ORDERS (PO)
// ══════════════════════════════════════════════════════════════

interface PurchaseOrdersTabProps {
  orders: any[];
  vendors: any[];
  items: any[];
  onRefresh: () => Promise<void>;
}

export const PurchaseOrdersTab: React.FC<PurchaseOrdersTabProps> = ({ orders, vendors, items, onRefresh }) => {
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [poForm, setPoForm] = useState({
    vendorId: '',
    vendorName: '',
    department: 'General',
    expectedDate: '',
    billNumber: '',
    billUrl: '',
    paymentMode: 'PENDING',
    remarks: '',
  });
  const [poLines, setPoLines] = useState<Array<{ itemId: string; quantity: string; unitPrice: string }>>([
    { itemId: '', quantity: '1', unitPrice: '' },
  ]);

  const [receivePo, setReceivePo] = useState<any | null>(null);
  const [receiveForm, setReceiveForm] = useState({
    billNumber: '',
    billUrl: '',
    paymentMode: 'CASH',
    syncToExpense: true,
  });
  const createBillInputRef = useRef<HTMLInputElement>(null);
  const receiveBillInputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(
    () => orders.filter((po) => statusFilter === 'ALL' || String(po.status).toUpperCase() === statusFilter),
    [orders, statusFilter],
  );

  const stats = useMemo(() => {
    const pending = orders.filter((p) => p.status === 'PENDING').length;
    const approved = orders.filter((p) => p.status === 'APPROVED').length;
    const received = orders.filter((p) => p.status === 'RECEIVED');
    return {
      pending,
      approved,
      receivedCount: received.length,
      receivedValue: received.reduce((s, p) => s + (Number(p.totalAmount) || 0), 0),
    };
  }, [orders]);

  const lineTotal = useMemo(
    () =>
      poLines.reduce(
        (s, l) => s + (Number(l.quantity) || 0) * (Number(l.unitPrice) || 0),
        0,
      ),
    [poLines],
  );

  const handleBillUpload = async (file: File | undefined, target: 'create' | 'receive') => {
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadBillDocument(file);
      if (target === 'create') {
        setPoForm((p) => ({ ...p, billUrl: url }));
      } else {
        setReceiveForm((p) => ({ ...p, billUrl: url }));
      }
      toast.success('Bill / Invoice uploaded!');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Bill upload failed');
    } finally {
      setUploading(false);
    }
  };

  const openCreatePo = () => {
    setPoForm({
      vendorId: vendors[0]?.id || '',
      vendorName: vendors[0]?.name || '',
      department: 'General',
      expectedDate: '',
      billNumber: '',
      billUrl: '',
      paymentMode: 'PENDING',
      remarks: '',
    });
    setPoLines([{ itemId: items[0]?.id || '', quantity: '1', unitPrice: String(items[0]?.unitPrice || 0) }]);
    setShowCreate(true);
  };

  const handleCreatePo = async (e: React.FormEvent) => {
    e.preventDefault();
    const validLines = poLines.filter((l) => l.itemId && Number(l.quantity) > 0);
    if (!poForm.vendorName.trim() && !poForm.vendorId) {
      toast.error('Select or enter a vendor');
      return;
    }
    if (validLines.length === 0) {
      toast.error('Add at least one item line');
      return;
    }
    setSaving(true);
    try {
      await api.post('/api/inventory/purchase-orders', {
        ...poForm,
        items: validLines.map((l) => ({
          itemId: l.itemId,
          quantity: Number(l.quantity),
          unitPrice: Number(l.unitPrice || 0),
        })),
      });
      toast.success('Purchase Order created!');
      setShowCreate(false);
      await onRefresh();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create purchase order');
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (po: any, status: 'APPROVED' | 'CANCELLED') => {
    if (status === 'CANCELLED' && !window.confirm(`Cancel Purchase Order ${po.poNumber}?`)) return;
    try {
      await api.put(`/api/inventory/purchase-orders/${po.id}/status`, { status });
      toast.success(`${po.poNumber} marked as ${status}`);
      await onRefresh();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update PO status');
    }
  };

  const handleReceiveConfirm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!receivePo) return;
    setSaving(true);
    try {
      const res = await api.put(`/api/inventory/purchase-orders/${receivePo.id}/status`, {
        status: 'RECEIVED',
        billNumber: receiveForm.billNumber,
        billUrl: receiveForm.billUrl,
        paymentMode: receiveForm.paymentMode,
        syncToExpense: receiveForm.syncToExpense,
      });
      toast.success(res?.data?.message || 'Purchase Order received & stock updated!');
      setReceivePo(null);
      await onRefresh();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to receive PO');
    } finally {
      setSaving(false);
    }
  };

  const handleDeletePo = async (po: any) => {
    if (!window.confirm(`Delete ${po.poNumber}?`)) return;
    try {
      await api.delete(`/api/inventory/purchase-orders/${po.id}`);
      toast.success('Purchase order deleted');
      await onRefresh();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to delete PO');
    }
  };

  const handlePrintPo = (po: any) => {
    const rowsHtml = (po.items || [])
      .map(
        (li: any, idx: number) =>
          `<tr><td>${idx + 1}</td><td><strong>${escHtml(li.itemName)}</strong></td><td>${escHtml(li.quantity)} ${escHtml(li.unit)}</td><td>${escHtml(inr(li.unitPrice))}</td><td style="text-align:right;"><strong>${escHtml(inr(li.totalCost))}</strong></td></tr>`,
      )
      .join('');
    printHtmlIframe(
      po.poNumber,
      `<style>
        @page { size: A4 portrait; margin: 12mm; }
        * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        body { margin: 0; font-family: system-ui, -apple-system, sans-serif; color: #0f172a; }
        .top { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #0e2666; padding-bottom: 12px; margin-bottom: 16px; }
        h1 { margin: 0; font-size: 18px; color: #0e2666; text-transform: uppercase; }
        .meta { font-size: 11px; color: #475569; margin-top: 4px; }
        .po-box { text-align: right; }
        .po-num { font-size: 16px; font-weight: 900; font-family: monospace; color: #0e2666; }
        .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 16px; font-size: 11.5px; }
        .card { border: 1px solid #cbd5e1; border-radius: 8px; padding: 10px 12px; background: #f8fafc; }
        table { width: 100%; border-collapse: collapse; font-size: 11.5px; margin-top: 8px; }
        th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; }
        th { background: #0e2666; color: #fff; font-size: 10px; text-transform: uppercase; }
        .total { margin-top: 12px; text-align: right; font-size: 15px; font-weight: 900; color: #0e2666; }
        .sign { display: flex; justify-content: space-between; margin-top: 56px; font-size: 11px; font-weight: 700; color: #334155; }
        .sign div { border-top: 1px solid #334155; padding-top: 6px; width: 180px; text-align: center; }
      </style></head><body>
        <div class="top">
          <div>
            <h1>${escHtml(SCHOOL_NAME)}</h1>
            <div class="meta">Official Purchase Order &bull; Inventory &amp; Procurement</div>
          </div>
          <div class="po-box">
            <div class="po-num">${escHtml(po.poNumber)}</div>
            <div class="meta">Status: <strong>${escHtml(po.status)}</strong></div>
            <div class="meta">Date: ${escHtml(new Date(po.orderDate || po.createdAt).toLocaleDateString('en-IN'))}</div>
          </div>
        </div>
        <div class="grid">
          <div class="card"><strong>Vendor / Supplier:</strong><br/>${escHtml(po.vendorName)}</div>
          <div class="card"><strong>Department:</strong> ${escHtml(po.department || 'General')}<br/><strong>Bill No:</strong> ${escHtml(po.billNumber || '—')} &bull; <strong>Mode:</strong> ${escHtml(po.paymentMode || 'PENDING')}</div>
        </div>
        <table>
          <thead><tr><th>#</th><th>Item Description</th><th>Quantity</th><th>Unit Rate</th><th style="text-align:right;">Amount</th></tr></thead>
          <tbody>${rowsHtml}</tbody>
        </table>
        <div class="total">Grand Total: ${escHtml(inr(po.totalAmount))}</div>
        ${po.remarks ? `<p style="font-size:11px;color:#475569;margin-top:12px;"><strong>Remarks:</strong> ${escHtml(po.remarks)}</p>` : ''}
        <div class="sign"><div>Prepared By</div><div>Principal / Authorized Signatory</div></div>
      </body>`,
    );
  };

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-[#0E2666] via-[#1D4ED8] to-indigo-700 text-white p-6 shadow-[0_16px_38px_-18px_rgba(29,78,216,0.5)] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[10px] font-black uppercase tracking-wider">
            <FileSpreadsheet className="w-3 h-3 text-emerald-300" /> Procurement &amp; Approval Flow
          </span>
          <h2 className="text-2xl sm:text-3xl font-black mt-2">Purchase Orders</h2>
          <p className="text-xs sm:text-sm text-indigo-100 mt-1">Create PO → Approve → Receive Stock &amp; Auto-Sync to School Expenses.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {[
            { label: 'Pending', val: stats.pending },
            { label: 'Approved', val: stats.approved },
            { label: 'Received', val: inr(stats.receivedValue) },
          ].map((k) => (
            <div key={k.label} className="rounded-2xl bg-white/12 border border-white/15 px-4 py-3 min-w-[105px]">
              <div className="text-lg font-black">{k.val}</div>
              <div className="text-[10px] font-bold uppercase text-indigo-100/80">{k.label}</div>
            </div>
          ))}
          <button
            type="button"
            onClick={openCreatePo}
            className="px-4 py-3 rounded-2xl bg-white text-[#0E2666] hover:bg-indigo-50 text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" /> New PO
          </button>
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-3 shadow-xs flex flex-wrap items-center gap-1.5">
        {['ALL', 'PENDING', 'APPROVED', 'RECEIVED', 'CANCELLED'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-2 rounded-xl text-xs font-black cursor-pointer transition-all ${
              statusFilter === st ? 'bg-[#0E2666] text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {/* Orders List */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-14 text-center">
          <FileSpreadsheet className="w-10 h-10 text-indigo-300 mx-auto mb-3" />
          <p className="text-sm font-black text-slate-700">No purchase orders in this view</p>
          <button
            type="button"
            onClick={openCreatePo}
            className="mt-4 px-5 py-2.5 rounded-xl bg-[#0E2666] text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Create First Purchase Order
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((po) => {
            const st = PO_STATUS_STYLE[po.status] || PO_STATUS_STYLE.PENDING;
            const billLink = resolveBillUrl(po.billUrl);
            return (
              <div
                key={po.id}
                className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-md transition-all"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-black text-[#0E2666]">{po.poNumber}</span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${st.cls}`}>{st.label}</span>
                      {po.syncedToExpense && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                          <Sparkles className="w-3 h-3" /> Expense Synced
                        </span>
                      )}
                      {billLink && (
                        <a
                          href={billLink}
                          target="_blank"
                          rel="noreferrer"
                          className="px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-50 text-indigo-700 border border-indigo-200 inline-flex items-center gap-1 hover:bg-indigo-100"
                        >
                          <ExternalLink className="w-3 h-3" /> View Bill
                        </a>
                      )}
                    </div>
                    <p className="text-xs font-bold text-slate-800">
                      {po.vendorName}
                      <span className="text-slate-400 font-semibold"> • Dept: {po.department || 'General'}</span>
                      {po.billNumber && <span className="text-slate-400 font-semibold"> • Bill: {po.billNumber}</span>}
                    </p>
                    <p className="text-[11px] font-semibold text-slate-500">
                      {(po.items || []).map((li: any) => `${li.itemName} (${li.quantity} ${li.unit})`).join(', ') || 'No line items'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                    <div className="text-right mr-2">
                      <div className="text-lg font-black text-slate-900">{inr(po.totalAmount)}</div>
                      <div className="text-[10px] font-bold text-slate-400">
                        {new Date(po.orderDate || po.createdAt).toLocaleDateString('en-IN')}
                      </div>
                    </div>

                    {po.status === 'PENDING' && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(po, 'APPROVED')}
                        className="px-3 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
                      >
                        <BadgeCheck className="w-3.5 h-3.5" /> Approve
                      </button>
                    )}

                    {(po.status === 'PENDING' || po.status === 'APPROVED') && (
                      <button
                        type="button"
                        onClick={() => {
                          setReceivePo(po);
                          setReceiveForm({
                            billNumber: po.billNumber || '',
                            billUrl: po.billUrl || '',
                            paymentMode: po.paymentMode && po.paymentMode !== 'PENDING' ? po.paymentMode : 'CASH',
                            syncToExpense: true,
                          });
                        }}
                        className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
                      >
                        <PackageCheck className="w-3.5 h-3.5" /> Receive &amp; Sync
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handlePrintPo(po)}
                      className="p-2 rounded-xl bg-slate-50 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 border border-slate-200 cursor-pointer"
                      title="Print PO A4"
                    >
                      <Printer className="w-4 h-4" />
                    </button>

                    {(po.status === 'PENDING' || po.status === 'APPROVED') && (
                      <button
                        type="button"
                        onClick={() => handleStatusChange(po, 'CANCELLED')}
                        className="p-2 rounded-xl bg-slate-50 hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200 cursor-pointer"
                        title="Cancel PO"
                      >
                        <XCircle className="w-4 h-4" />
                      </button>
                    )}

                    {po.status !== 'RECEIVED' && (
                      <button
                        type="button"
                        onClick={() => handleDeletePo(po)}
                        className="p-2 rounded-xl bg-slate-50 hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200 cursor-pointer"
                        title="Delete PO"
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
      )}

      {/* Create Purchase Order Modal */}
      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl border border-slate-200 overflow-hidden my-6">
            <div className="px-6 py-4 bg-gradient-to-r from-[#0E2666] to-indigo-700 text-white flex items-center justify-between">
              <h3 className="text-base font-black">Create Purchase Order</h3>
              <button type="button" onClick={() => setShowCreate(false)} className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreatePo} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Select Vendor</label>
                  <select
                    value={poForm.vendorId}
                    onChange={(e) => {
                      const vid = e.target.value;
                      const found = vendors.find((v) => v.id === vid);
                      setPoForm({ ...poForm, vendorId: vid, vendorName: found?.name || poForm.vendorName });
                    }}
                    className={inputCls}
                  >
                    <option value="">-- Custom Vendor Name --</option>
                    {vendors.map((v) => (
                      <option key={v.id} value={v.id}>{v.name} ({v.code})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Vendor Name *</label>
                  <input required value={poForm.vendorName} onChange={(e) => setPoForm({ ...poForm, vendorName: e.target.value })} placeholder="Supplier name" className={inputCls} />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Department</label>
                  <input value={poForm.department} onChange={(e) => setPoForm({ ...poForm, department: e.target.value })} placeholder="e.g., Science Lab, Office, Hostel" className={inputCls} />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Expected Delivery</label>
                  <input type="date" value={poForm.expectedDate} onChange={(e) => setPoForm({ ...poForm, expectedDate: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Quotation / Bill No</label>
                  <input value={poForm.billNumber} onChange={(e) => setPoForm({ ...poForm, billNumber: e.target.value })} placeholder="Optional" className={inputCls} />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Upload Bill / Quote</label>
                  <input ref={createBillInputRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => handleBillUpload(e.target.files?.[0], 'create')} />
                  <button
                    type="button"
                    onClick={() => createBillInputRef.current?.click()}
                    disabled={uploading}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-dashed border-indigo-300 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" /> {uploading ? 'Uploading...' : poForm.billUrl ? 'Bill Uploaded (Replace)' : 'Attach PDF / Photo'}
                  </button>
                </div>
              </div>

              {/* Dynamic Line Items */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-[10.5px] font-black uppercase text-slate-500">Order Line Items *</label>
                  <button
                    type="button"
                    onClick={() => setPoLines((p) => [...p, { itemId: items[0]?.id || '', quantity: '1', unitPrice: String(items[0]?.unitPrice || 0) }])}
                    className="text-xs font-black text-indigo-700 hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Row
                  </button>
                </div>
                {items.length === 0 ? (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs font-bold text-amber-800">
                    Add at least one item in <strong>Items &amp; Stock</strong> first to create a Purchase Order.
                  </div>
                ) : (
                  poLines.map((line, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                      <select
                        value={line.itemId}
                        onChange={(e) => {
                          const iid = e.target.value;
                          const inv = items.find((x) => x.id === iid);
                          setPoLines((prev) => prev.map((r, i) => (i === idx ? { ...r, itemId: iid, unitPrice: String(inv?.unitPrice || 0) } : r)));
                        }}
                        className="col-span-6 px-2.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-bold"
                      >
                        <option value="">Select item...</option>
                        {items.map((it) => (
                          <option key={it.id} value={it.id}>{it.name} ({it.unit})</option>
                        ))}
                      </select>
                      <input
                        type="number"
                        min={1}
                        value={line.quantity}
                        onChange={(e) => setPoLines((prev) => prev.map((r, i) => (i === idx ? { ...r, quantity: e.target.value } : r)))}
                        placeholder="Qty"
                        className="col-span-2 px-2 py-2 rounded-lg border border-slate-200 bg-white text-xs font-bold"
                      />
                      <input
                        type="number"
                        min={0}
                        value={line.unitPrice}
                        onChange={(e) => setPoLines((prev) => prev.map((r, i) => (i === idx ? { ...r, unitPrice: e.target.value } : r)))}
                        placeholder="Rate"
                        className="col-span-3 px-2 py-2 rounded-lg border border-slate-200 bg-white text-xs font-bold"
                      />
                      <button
                        type="button"
                        onClick={() => setPoLines((prev) => (prev.length > 1 ? prev.filter((_, i) => i !== idx) : prev))}
                        className="col-span-1 p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 flex justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}
              </div>

              <div className="flex items-center justify-between rounded-2xl bg-indigo-50 border border-indigo-200 px-4 py-3">
                <span className="text-xs font-black text-indigo-800 uppercase">Estimated PO Total</span>
                <span className="text-xl font-black text-[#0E2666]">{inr(lineTotal)}</span>
              </div>

              <input value={poForm.remarks} onChange={(e) => setPoForm({ ...poForm, remarks: e.target.value })} placeholder="Remarks / Delivery instructions (optional)" className={inputCls} />

              <div className="pt-2 flex gap-2.5">
                <button type="button" onClick={() => setShowCreate(false)} className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-bold cursor-pointer">Cancel</button>
                <button type="submit" disabled={saving || items.length === 0} className="flex-1 py-2.5 rounded-xl bg-[#0E2666] text-white text-sm font-black cursor-pointer">{saving ? 'Creating...' : 'Create Purchase Order'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Receive & Sync Modal */}
      {receivePo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center justify-between">
              <h3 className="text-base font-black">Receive {receivePo.poNumber}</h3>
              <button type="button" onClick={() => setReceivePo(null)} className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleReceiveConfirm} className="p-6 space-y-3.5">
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs font-bold text-emerald-800">
                Receiving adds <strong>{(receivePo.items || []).length} item(s)</strong> worth <strong>{inr(receivePo.totalAmount)}</strong> directly to live stock.
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Final Invoice / Bill Number</label>
                <input value={receiveForm.billNumber} onChange={(e) => setReceiveForm({ ...receiveForm, billNumber: e.target.value })} placeholder="e.g., INV-2026-445" className={inputCls} />
              </div>
              <div>
                <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Payment Mode</label>
                <select value={receiveForm.paymentMode} onChange={(e) => setReceiveForm({ ...receiveForm, paymentMode: e.target.value })} className={inputCls}>
                  {PAYMENT_MODES.map((m) => <option key={m} value={m}>{m.replace(/_/g, ' ')}</option>)}
                </select>
              </div>
              <div>
                <input ref={receiveBillInputRef} type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => handleBillUpload(e.target.files?.[0], 'receive')} />
                <button
                  type="button"
                  onClick={() => receiveBillInputRef.current?.click()}
                  disabled={uploading}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-dashed border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" /> {uploading ? 'Uploading...' : receiveForm.billUrl ? 'Invoice Attached (Replace)' : 'Upload Invoice PDF / Photo'}
                </button>
              </div>
              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-indigo-50 border border-indigo-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={receiveForm.syncToExpense}
                  onChange={(e) => setReceiveForm({ ...receiveForm, syncToExpense: e.target.checked })}
                  className="w-4 h-4 accent-indigo-700"
                />
                <span className="text-xs font-black text-indigo-900">Auto-sync to School Expenses Ledger</span>
              </label>
              <div className="pt-2 flex gap-2.5">
                <button type="button" onClick={() => setReceivePo(null)} className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-bold cursor-pointer">Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-black cursor-pointer">{saving ? 'Receiving...' : 'Confirm Receive'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// ══════════════════════════════════════════════════════════════
// TAB: EXPENSES (FINANCE SYNC) & DEPARTMENT ANALYTICS
// ══════════════════════════════════════════════════════════════

interface ExpensesAnalyticsTabProps {
  expensesData: { expenses: any[]; totalAmount: number; syncedCount: number };
  analytics: any;
  onRefresh: () => Promise<void>;
}

export const ExpensesAnalyticsTab: React.FC<ExpensesAnalyticsTabProps> = ({ expensesData, analytics, onRefresh }) => {
  const [showExpModal, setShowExpModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [monthFilter, setMonthFilter] = useState('');
  const [expForm, setExpForm] = useState({
    title: '',
    category: 'MAINTENANCE',
    department: 'General',
    amount: '',
    vendorName: '',
    billNumber: '',
    paymentMode: 'CASH',
    expenseDate: new Date().toISOString().slice(0, 10),
    remarks: '',
  });

  const expenses = useMemo(() => {
    const list = expensesData?.expenses || [];
    if (!monthFilter) return list;
    return list.filter((e) => {
      const d = new Date(e.expenseDate || e.createdAt);
      if (isNaN(d.getTime())) return false;
      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` === monthFilter;
    });
  }, [expensesData, monthFilter]);

  const filteredTotal = useMemo(() => expenses.reduce((s, e) => s + (Number(e.amount) || 0), 0), [expenses]);
  const monthlyTrend: any[] = analytics?.monthlyTrend || [];
  const departments: any[] = analytics?.departments || [];
  const topVendors: any[] = analytics?.topVendors || [];
  const maxMonthVal = Math.max(1, ...monthlyTrend.map((m) => Math.max(Number(m.purchases) || 0, Number(m.expenses) || 0)));
  const maxDeptVal = Math.max(1, ...departments.map((d) => Number(d.totalValue) || 0));

  const handleSaveExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expForm.title.trim() || Number(expForm.amount) <= 0) {
      toast.error('Enter expense title and valid amount');
      return;
    }
    setSaving(true);
    try {
      await api.post('/api/inventory/expenses', { ...expForm, amount: Number(expForm.amount) });
      toast.success('Expense recorded!');
      setShowExpModal(false);
      setExpForm({
        title: '',
        category: 'MAINTENANCE',
        department: 'General',
        amount: '',
        vendorName: '',
        billNumber: '',
        paymentMode: 'CASH',
        expenseDate: new Date().toISOString().slice(0, 10),
        remarks: '',
      });
      await onRefresh();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to add expense');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteExpense = async (exp: any) => {
    if (!window.confirm(`Delete expense "${exp.title}"?`)) return;
    try {
      await api.delete(`/api/inventory/expenses/${exp.id}`);
      toast.success('Expense removed');
      await onRefresh();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to delete expense');
    }
  };

  const handleExportExpensesCsv = () => {
    const headers = ['Date', 'Title', 'Category', 'Department', 'Vendor', 'Bill No', 'Source', 'Payment Mode', 'Amount'];
    const rows = expenses.map((e) => [
      new Date(e.expenseDate || e.createdAt).toLocaleDateString('en-IN'),
      e.title || '',
      e.category || '',
      e.department || 'General',
      e.vendorName || '',
      e.billNumber || '',
      e.sourceType || 'MANUAL',
      e.paymentMode || '',
      e.amount || 0,
    ]);
    const csv = [headers.map(csvCell).join(','), ...rows.map((r) => r.map(csvCell).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `school-expenses-${monthFilter || 'all'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${rows.length} expense entries`);
  };

  const handlePrintExpenses = () => {
    const rowsHtml = expenses
      .map(
        (e, idx) =>
          `<tr><td>${idx + 1}</td><td>${escHtml(new Date(e.expenseDate || e.createdAt).toLocaleDateString('en-IN'))}</td><td><strong>${escHtml(e.title)}</strong></td><td>${escHtml(e.department || 'General')}</td><td>${escHtml(e.vendorName || '—')}</td><td>${escHtml(e.paymentMode || '—')}</td><td>${escHtml(e.sourceType === 'MANUAL' ? 'Manual' : 'Auto-Synced')}</td><td style="text-align:right;"><strong>${escHtml(inr(e.amount))}</strong></td></tr>`,
      )
      .join('');
    printHtmlIframe(
      'School Expenses Report',
      `<style>
        @page { size: A4 landscape; margin: 10mm; }
        * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        body { margin: 0; font-family: system-ui, -apple-system, sans-serif; color: #0f172a; }
        .hdr { text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 8px; margin-bottom: 12px; }
        .hdr h1 { margin: 0; font-size: 16px; text-transform: uppercase; }
        .hdr p { margin: 3px 0 0; font-size: 11px; color: #475569; font-weight: 600; }
        table { width: 100%; border-collapse: collapse; font-size: 10.5px; }
        th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
        th { background: #f1f5f9; font-size: 9.5px; text-transform: uppercase; font-weight: 800; }
      </style></head><body>
        <div class="hdr">
          <h1>${escHtml(SCHOOL_NAME)}</h1>
          <p>School Expenses &amp; Finance Sync Ledger &bull; Total: ${escHtml(inr(filteredTotal))} &bull; Generated: ${escHtml(new Date().toLocaleString('en-IN'))}</p>
        </div>
        <table>
          <thead><tr><th>#</th><th>Date</th><th>Title</th><th>Department</th><th>Vendor</th><th>Mode</th><th>Source</th><th style="text-align:right;">Amount</th></tr></thead>
          <tbody>${rowsHtml || '<tr><td colspan="8" style="text-align:center;padding:18px;">No expenses recorded</td></tr>'}</tbody>
        </table>
      </body>`,
    );
  };

  return (
    <div className="space-y-6">
      {/* Finance Sync Hero */}
      <div className="rounded-3xl bg-gradient-to-r from-teal-700 via-emerald-700 to-cyan-800 text-white p-6 shadow-[0_16px_38px_-18px_rgba(13,148,136,0.5)] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[10px] font-black uppercase tracking-wider">
            <Wallet className="w-3 h-3 text-amber-300" /> Finance Sync &amp; Consumption
          </span>
          <h2 className="text-3xl font-black mt-2">{inr(expensesData?.totalAmount || 0)}</h2>
          <p className="text-xs sm:text-sm text-emerald-100 mt-1">
            Total Recorded School Expenses ({expensesData?.syncedCount || 0} auto-synced from Inventory POs &amp; Restocks)
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="rounded-2xl bg-white/12 border border-white/15 px-4 py-3 min-w-[125px]">
            <div className="text-lg font-black">{inr(analytics?.openPoAmount || 0)}</div>
            <div className="text-[10px] font-bold uppercase text-emerald-100/80">Open PO Value</div>
          </div>
          <button
            type="button"
            onClick={() => setShowExpModal(true)}
            className="px-4 py-3 rounded-2xl bg-white text-teal-800 hover:bg-emerald-50 text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Expense
          </button>
        </div>
      </div>

      {/* Analytics Row: 6-Month Chart + Department Consumption + Top Vendors */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* 6-Month Trend */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-teal-600" /> 6-Month Spend Trend
            </h3>
            <div className="flex items-center gap-2 text-[10px] font-bold">
              <span className="flex items-center gap-1 text-indigo-700"><span className="w-2 h-2 rounded-full bg-indigo-500" />Stock</span>
              <span className="flex items-center gap-1 text-emerald-700"><span className="w-2 h-2 rounded-full bg-emerald-500" />Exp</span>
            </div>
          </div>
          <div className="h-44 flex items-end justify-between gap-2 pt-4">
            {monthlyTrend.map((m) => {
              const pH = Math.max(4, Math.round(((Number(m.purchases) || 0) / maxMonthVal) * 100));
              const eH = Math.max(4, Math.round(((Number(m.expenses) || 0) / maxMonthVal) * 100));
              return (
                <div key={m.ym} className="flex-1 flex flex-col items-center gap-1.5">
                  <div className="w-full h-32 flex items-end justify-center gap-1">
                    <div
                      title={`Stock Purchases: ${inr(m.purchases)}`}
                      className="w-2.5 sm:w-3.5 rounded-t-md bg-indigo-500 transition-all"
                      style={{ height: `${m.purchases > 0 ? pH : 3}%`, opacity: m.purchases > 0 ? 1 : 0.2 }}
                    />
                    <div
                      title={`Expenses: ${inr(m.expenses)}`}
                      className="w-2.5 sm:w-3.5 rounded-t-md bg-emerald-500 transition-all"
                      style={{ height: `${m.expenses > 0 ? eH : 3}%`, opacity: m.expenses > 0 ? 1 : 0.2 }}
                    />
                  </div>
                  <span className="text-[10px] font-bold text-slate-500">{m.label.split(' ')[0]}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Department Consumption */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-2 mb-4">
            <Building2 className="w-4 h-4 text-amber-600" /> Department Consumption
          </h3>
          {departments.length === 0 ? (
            <p className="text-xs font-semibold text-slate-400 text-center py-12">Issue items to departments to see consumption.</p>
          ) : (
            <div className="space-y-3">
              {departments.slice(0, 6).map((d) => {
                const pct = Math.min(100, Math.round(((Number(d.totalValue) || 0) / maxDeptVal) * 100));
                return (
                  <div key={d.department} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-black text-slate-800 truncate">{d.department}</span>
                      <span className="font-black text-amber-700 shrink-0">{inr(d.totalValue)} · {d.totalQty}u</span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top Vendors Spend */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-5">
          <h3 className="text-sm font-black text-slate-900 flex items-center gap-2 mb-4">
            <Store className="w-4 h-4 text-sky-600" /> Top Vendors by PO Spend
          </h3>
          {topVendors.length === 0 ? (
            <p className="text-xs font-semibold text-slate-400 text-center py-12">Receive Purchase Orders to rank suppliers.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {topVendors.slice(0, 6).map((v, i) => (
                <li key={v.vendorName} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-6 h-6 rounded-lg bg-sky-50 text-sky-700 font-black flex items-center justify-center shrink-0">
                      {i + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="font-black text-slate-800 truncate">{v.vendorName}</p>
                      <p className="text-[10px] font-semibold text-slate-400">{v.poCount} received PO{v.poCount === 1 ? '' : 's'}</p>
                    </div>
                  </div>
                  <span className="font-black text-slate-900 shrink-0">{inr(v.totalSpend)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Expense Ledger Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-emerald-600" />
            <h3 className="text-sm font-black text-slate-900">School Expense Ledger ({expenses.length})</h3>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black">
              {inr(filteredTotal)}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="month"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700"
            />
            {monthFilter && (
              <button type="button" onClick={() => setMonthFilter('')} className="text-[11px] font-black text-slate-500 hover:text-slate-800 cursor-pointer">
                Clear
              </button>
            )}
            <button type="button" onClick={handleExportExpensesCsv} className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1 cursor-pointer">
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
            <button type="button" onClick={handlePrintExpenses} className="px-3 py-1.5 rounded-xl bg-[#0E2666] text-white text-xs font-black flex items-center gap-1 cursor-pointer">
              <Printer className="w-3.5 h-3.5" /> Print A4
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10.5px] font-black uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Department</th>
                <th className="px-4 py-3">Vendor / Mode</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {expenses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-400 font-semibold">
                    No expenses recorded yet. Receive a Purchase Order with &ldquo;Auto-sync&rdquo; enabled or add a manual expense.
                  </td>
                </tr>
              ) : (
                expenses.map((ex) => {
                  const billLink = resolveBillUrl(ex.billUrl);
                  const isSynced = ex.sourceType === 'INVENTORY_PO' || ex.sourceType === 'INVENTORY_STOCK_IN';
                  return (
                    <tr key={ex.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-semibold text-slate-600 whitespace-nowrap">
                        {new Date(ex.expenseDate || ex.createdAt).toLocaleDateString('en-IN')}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-black text-slate-900">{ex.title}</div>
                        {ex.billNumber && <div className="text-[10px] font-mono text-slate-400">Bill: {ex.billNumber}</div>}
                      </td>
                      <td className="px-4 py-3 font-semibold text-slate-600">{ex.department || 'General'}</td>
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-700">{ex.vendorName || '—'}</div>
                        <div className="text-[10px] font-bold text-slate-400">{String(ex.paymentMode || 'CASH').replace(/_/g, ' ')}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${isSynced ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                          {isSynced ? 'AUTO-SYNCED' : 'MANUAL'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-black text-slate-900 whitespace-nowrap">{inr(ex.amount)}</td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {billLink && (
                            <a href={billLink} target="_blank" rel="noreferrer" className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100" title="View Bill">
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}
                          <button type="button" onClick={() => handleDeleteExpense(ex)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer" title="Delete">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Manual Expense Modal */}
      {showExpModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-teal-700 to-emerald-700 text-white flex items-center justify-between">
              <h3 className="text-base font-black">Record School Expense</h3>
              <button type="button" onClick={() => setShowExpModal(false)} className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveExpense} className="p-6 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Expense Title *</label>
                  <input required value={expForm.title} onChange={(e) => setExpForm({ ...expForm, title: e.target.value })} placeholder="e.g., Electrical Repair - Block A" className={inputCls} />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Amount (₹) *</label>
                  <input type="number" min={1} required value={expForm.amount} onChange={(e) => setExpForm({ ...expForm, amount: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Expense Date</label>
                  <input type="date" value={expForm.expenseDate} onChange={(e) => setExpForm({ ...expForm, expenseDate: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Category</label>
                  <select value={expForm.category} onChange={(e) => setExpForm({ ...expForm, category: e.target.value })} className={inputCls}>
                    {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Payment Mode</label>
                  <select value={expForm.paymentMode} onChange={(e) => setExpForm({ ...expForm, paymentMode: e.target.value })} className={inputCls}>
                    {PAYMENT_MODES.map((m) => <option key={m} value={m}>{m.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Department</label>
                  <input value={expForm.department} onChange={(e) => setExpForm({ ...expForm, department: e.target.value })} placeholder="e.g., Maintenance, Office" className={inputCls} />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Vendor / Payee</label>
                  <input value={expForm.vendorName} onChange={(e) => setExpForm({ ...expForm, vendorName: e.target.value })} placeholder="Optional" className={inputCls} />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Bill / Voucher No</label>
                  <input value={expForm.billNumber} onChange={(e) => setExpForm({ ...expForm, billNumber: e.target.value })} placeholder="Optional" className={inputCls} />
                </div>
              </div>
              <div className="pt-2 flex gap-2.5">
                <button type="button" onClick={() => setShowExpModal(false)} className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-bold cursor-pointer">Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 py-2.5 rounded-xl bg-teal-700 text-white text-sm font-black cursor-pointer">{saving ? 'Saving...' : 'Record Expense'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
