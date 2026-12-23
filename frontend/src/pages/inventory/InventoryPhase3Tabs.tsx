import React, { useMemo, useRef, useState } from 'react';
import {
  Cpu,
  QrCode,
  Shirt,
  Plus,
  Search,
  Printer,
  Download,
  Edit3,
  Trash2,
  X,
  Wrench,
  MapPin,
  ShieldAlert,
  CheckCircle2,
  User,
  Calendar,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { SCHOOL_NAME, SCHOOL_SHORT_NAME } from '../../config/branding';

const inr = (v: any) => `₹${Math.round(Number(v) || 0).toLocaleString('en-IN')}`;
const csvCell = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const escHtml = (v: any) =>
  String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const ASSET_CATEGORIES = [
  'ELECTRONICS',
  'COMPUTER_IT',
  'FURNITURE',
  'LAB_EQUIPMENT',
  'PROJECTOR_AV',
  'AC_ELECTRICAL',
  'SPORTS',
  'VEHICLE',
  'OTHER',
];

const CONDITION_STYLE: Record<string, { label: string; cls: string }> = {
  GOOD: { label: 'GOOD', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  NEEDS_REPAIR: { label: 'NEEDS REPAIR', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  UNDER_MAINTENANCE: { label: 'IN SERVICE', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  RETIRED: { label: 'RETIRED', cls: 'bg-slate-100 text-slate-600 border-slate-200' },
};

const inputCls =
  'w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white transition-colors';

function printIsolatedHtml(title: string, bodyAndStyleHtml: string) {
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
  doc.write(`<!DOCTYPE html><html><head><meta charset="utf-8" /><title>${escHtml(title)}</title>${bodyAndStyleHtml}</html>`);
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

const daysUntil = (dateStr?: string | null): number | null => {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  return Math.ceil((d.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
};

// ══════════════════════════════════════════════════════════════
// TAB: FIXED ASSETS & PRINTABLE QR STICKERS
// ══════════════════════════════════════════════════════════════

interface FixedAssetsTabProps {
  assets: any[];
  onRefresh: () => Promise<void>;
}

export const FixedAssetsTab: React.FC<FixedAssetsTabProps> = ({ assets, onRefresh }) => {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('ALL');
  const [condFilter, setCondFilter] = useState('ALL');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<any | null>(null);
  const [logAsset, setLogAsset] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);
  const stickerContainerRef = useRef<HTMLDivElement>(null);

  const [form, setForm] = useState({
    assetTag: '',
    name: '',
    category: 'ELECTRONICS',
    serialNumber: '',
    brand: '',
    location: '',
    assignedTo: '',
    purchaseDate: '',
    purchaseCost: '',
    vendorName: '',
    warrantyExpiry: '',
    amcExpiry: '',
    condition: 'GOOD',
    notes: '',
  });

  const [logForm, setLogForm] = useState({
    logType: 'MAINTENANCE',
    description: '',
    cost: '0',
    vendorName: '',
    performedBy: '',
    nextServiceDate: '',
    newCondition: '',
    syncToExpense: true,
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return assets.filter((a) => {
      if (catFilter !== 'ALL' && String(a.category || '').toUpperCase() !== catFilter) return false;
      if (condFilter !== 'ALL' && String(a.condition || '').toUpperCase() !== condFilter) return false;
      if (
        q &&
        !`${a.assetTag || ''} ${a.name || ''} ${a.serialNumber || ''} ${a.brand || ''} ${a.location || ''} ${a.assignedTo || ''}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [assets, search, catFilter, condFilter]);

  const stats = useMemo(() => {
    const totalValue = assets.reduce((s, a) => s + (Number(a.purchaseCost) || 0), 0);
    const needsAttention = assets.filter((a) => a.condition === 'NEEDS_REPAIR' || a.condition === 'UNDER_MAINTENANCE').length;
    const warrantyExpiring = assets.filter((a) => {
      const d = daysUntil(a.warrantyExpiry);
      return d !== null && d >= -30 && d <= 30;
    }).length;
    return { totalValue, needsAttention, warrantyExpiring };
  }, [assets]);

  const openAdd = () => {
    setEditing(null);
    setForm({
      assetTag: '',
      name: '',
      category: 'ELECTRONICS',
      serialNumber: '',
      brand: '',
      location: '',
      assignedTo: '',
      purchaseDate: '',
      purchaseCost: '',
      vendorName: '',
      warrantyExpiry: '',
      amcExpiry: '',
      condition: 'GOOD',
      notes: '',
    });
    setShowModal(true);
  };

  const openEdit = (a: any) => {
    setEditing(a);
    setForm({
      assetTag: a.assetTag || '',
      name: a.name || '',
      category: a.category || 'ELECTRONICS',
      serialNumber: a.serialNumber || '',
      brand: a.brand || '',
      location: a.location || '',
      assignedTo: a.assignedTo || '',
      purchaseDate: a.purchaseDate ? String(a.purchaseDate).slice(0, 10) : '',
      purchaseCost: String(a.purchaseCost ?? ''),
      vendorName: a.vendorName || '',
      warrantyExpiry: a.warrantyExpiry ? String(a.warrantyExpiry).slice(0, 10) : '',
      amcExpiry: a.amcExpiry ? String(a.amcExpiry).slice(0, 10) : '',
      condition: a.condition || 'GOOD',
      notes: a.notes || '',
    });
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      toast.error('Asset name is required');
      return;
    }
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/api/inventory/assets/${editing.id}`, form);
        toast.success('Asset updated!');
      } else {
        await api.post('/api/inventory/assets', form);
        toast.success('Asset registered with QR tag!');
      }
      setShowModal(false);
      await onRefresh();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save asset');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (a: any) => {
    if (!window.confirm(`Remove asset "${a.name}" (${a.assetTag})?`)) return;
    try {
      await api.delete(`/api/inventory/assets/${a.id}`);
      toast.success('Asset removed');
      await onRefresh();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to remove asset');
    }
  };

  const handleSaveLog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!logAsset || !logForm.description.trim()) {
      toast.error('Enter service/repair details');
      return;
    }
    setSaving(true);
    try {
      const res = await api.post(`/api/inventory/assets/${logAsset.id}/logs`, {
        ...logForm,
        cost: Number(logForm.cost || 0),
        newCondition: logForm.newCondition || undefined,
      });
      toast.success(res?.data?.message || 'Maintenance log saved!');
      setLogAsset(null);
      await onRefresh();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save log');
    } finally {
      setSaving(false);
    }
  };

  const handlePrintQrStickers = () => {
    if (filtered.length === 0) {
      toast.error('No assets to print');
      return;
    }
    const container = stickerContainerRef.current;
    const svgMap = new Map<string, string>();
    if (container) {
      container.querySelectorAll('[data-asset-tag]').forEach((el) => {
        const tag = el.getAttribute('data-asset-tag') || '';
        const svg = el.querySelector('svg');
        if (tag && svg) svgMap.set(tag, svg.outerHTML);
      });
    }

    const cardsHtml = filtered
      .map((a) => {
        const svgHtml = svgMap.get(String(a.assetTag)) || '';
        return `<div class="sticker">
          <div class="school">${escHtml(SCHOOL_SHORT_NAME)} &bull; ASSET</div>
          <div class="qr">${svgHtml}</div>
          <div class="tag">${escHtml(a.assetTag)}</div>
          <div class="name">${escHtml(a.name)}</div>
          <div class="loc">${escHtml(a.location || a.category)}</div>
        </div>`;
      })
      .join('');

    printIsolatedHtml(
      'Asset QR Stickers',
      `<style>
        @page { size: A4 portrait; margin: 10mm; }
        * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        body { margin: 0; font-family: system-ui, -apple-system, sans-serif; color: #0f172a; }
        .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
        .sticker { border: 1.5px solid #0e2666; border-radius: 10px; padding: 10px 8px; text-align: center; page-break-inside: avoid; break-inside: avoid; }
        .school { font-size: 8.5px; font-weight: 900; letter-spacing: 0.08em; color: #0e2666; text-transform: uppercase; margin-bottom: 6px; }
        .qr svg { width: 96px; height: 96px; margin: 0 auto; display: block; }
        .tag { font-family: monospace; font-size: 11px; font-weight: 900; color: #0f172a; margin-top: 6px; }
        .name { font-size: 10.5px; font-weight: 800; color: #1e293b; margin-top: 2px; }
        .loc { font-size: 8.5px; font-weight: 600; color: #64748b; margin-top: 2px; }
      </style></head><body><div class="grid">${cardsHtml}</div></body>`,
    );
  };

  return (
    <div className="space-y-5">
      {/* Hidden SVG source for clean offline vector QR printing */}
      <div ref={stickerContainerRef} className="hidden" aria-hidden="true">
        {filtered.map((a) => (
          <div key={a.id} data-asset-tag={a.assetTag}>
            <QRCodeSVG value={String(a.assetTag)} size={120} level="M" />
          </div>
        ))}
      </div>

      {/* Hero Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-slate-900 via-[#0E2666] to-indigo-800 text-white p-6 shadow-[0_16px_38px_-18px_rgba(14,38,102,0.55)] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[10px] font-black uppercase tracking-wider">
            <QrCode className="w-3 h-3 text-cyan-300" /> Fixed Assets &amp; QR Tracking
          </span>
          <h2 className="text-2xl sm:text-3xl font-black mt-2">{inr(stats.totalValue)}</h2>
          <p className="text-xs sm:text-sm text-indigo-100 mt-1">
            {assets.length} registered assets with QR stickers, warranty alerts &amp; repair logs.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="rounded-2xl bg-white/10 border border-white/15 px-4 py-3 min-w-[110px]">
            <div className="text-lg font-black text-amber-300">{stats.needsAttention}</div>
            <div className="text-[10px] font-bold uppercase text-indigo-100/80">In Repair</div>
          </div>
          <div className="rounded-2xl bg-white/10 border border-white/15 px-4 py-3 min-w-[115px]">
            <div className="text-lg font-black text-rose-300">{stats.warrantyExpiring}</div>
            <div className="text-[10px] font-bold uppercase text-indigo-100/80">Warranty Due</div>
          </div>
          <button
            type="button"
            onClick={handlePrintQrStickers}
            className="px-4 py-3 rounded-2xl bg-cyan-500 hover:bg-cyan-600 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-4 h-4" /> Print QR Sheet
          </button>
          <button
            type="button"
            onClick={openAdd}
            className="px-4 py-3 rounded-2xl bg-white text-[#0E2666] hover:bg-indigo-50 text-xs font-black flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Asset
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
            placeholder="Search asset name, QR tag, serial, room..."
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold focus:bg-white focus:border-indigo-500 outline-none"
          />
        </div>
        <select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700">
          <option value="ALL">All Categories</option>
          {ASSET_CATEGORIES.map((c) => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
        </select>
        <select value={condFilter} onChange={(e) => setCondFilter(e.target.value)} className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700">
          <option value="ALL">All Conditions</option>
          {Object.keys(CONDITION_STYLE).map((k) => <option key={k} value={k}>{CONDITION_STYLE[k].label}</option>)}
        </select>
      </div>

      {/* Asset Cards */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-14 text-center">
          <Cpu className="w-10 h-10 text-indigo-300 mx-auto mb-3" />
          <p className="text-sm font-black text-slate-700">No fixed assets registered yet</p>
          <button type="button" onClick={openAdd} className="mt-4 px-5 py-2.5 rounded-xl bg-[#0E2666] text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer">
            <Plus className="w-4 h-4" /> Register First Asset
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((a) => {
            const cond = CONDITION_STYLE[a.condition] || CONDITION_STYLE.GOOD;
            const wDays = daysUntil(a.warrantyExpiry);
            const warrantySoon = wDays !== null && wDays <= 30;
            return (
              <div key={a.id} className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-md hover:border-indigo-300 transition-all flex flex-col justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="p-2 rounded-xl border border-slate-200 bg-white shrink-0">
                    <QRCodeSVG value={String(a.assetTag)} size={64} level="M" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[10px] font-black text-[#0E2666] bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
                        {a.assetTag}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[9.5px] font-black border ${cond.cls}`}>
                        {cond.label}
                      </span>
                    </div>
                    <h4 className="text-sm font-black text-slate-900 mt-1.5 truncate">{a.name}</h4>
                    <p className="text-[11px] font-semibold text-slate-500 truncate">
                      {a.brand || a.category.replace(/_/g, ' ')}{a.serialNumber ? ` • S/N: ${a.serialNumber}` : ''}
                    </p>
                    {a.location && (
                      <p className="text-[11px] font-semibold text-slate-400 flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3" /> {a.location}{a.assignedTo ? ` • ${a.assignedTo}` : ''}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5 text-[11px] font-bold">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Purchase Cost</span>
                    <span className="text-slate-900 font-black">{inr(a.purchaseCost)}</span>
                  </div>
                  {a.warrantyExpiry && (
                    <div className={`flex items-center justify-between rounded-lg px-2 py-1 ${warrantySoon ? 'bg-rose-50 text-rose-700' : 'bg-slate-50 text-slate-600'}`}>
                      <span className="flex items-center gap-1">
                        {warrantySoon ? <ShieldAlert className="w-3 h-3" /> : <Calendar className="w-3 h-3" />}
                        Warranty
                      </span>
                      <span>
                        {new Date(a.warrantyExpiry).toLocaleDateString('en-IN')}
                        {wDays !== null && wDays < 0 ? ' (Expired)' : warrantySoon ? ` (${wDays}d)` : ''}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between text-slate-500">
                    <span>Service Logs ({a.logCount || 0})</span>
                    <span className="text-amber-700 font-black">{inr(a.totalMaintenanceCost || 0)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setLogAsset(a);
                      setLogForm({ logType: 'MAINTENANCE', description: '', cost: '0', vendorName: '', performedBy: '', nextServiceDate: '', newCondition: '', syncToExpense: true });
                    }}
                    className="flex-1 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[11px] font-black flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Wrench className="w-3.5 h-3.5" /> Log Service
                  </button>
                  <button type="button" onClick={() => openEdit(a)} className="p-2 rounded-xl bg-slate-50 hover:bg-indigo-50 text-slate-500 hover:text-indigo-700 border border-slate-200 cursor-pointer" title="Edit">
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => handleDelete(a)} className="p-2 rounded-xl bg-slate-50 hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200 cursor-pointer" title="Delete">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Register / Edit Asset Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-xl shadow-2xl border border-slate-200 overflow-hidden my-6">
            <div className="px-6 py-4 bg-gradient-to-r from-[#0E2666] to-indigo-700 text-white flex items-center justify-between">
              <h3 className="text-base font-black">{editing ? 'Edit Fixed Asset' : 'Register Fixed Asset (Auto QR)'}</h3>
              <button type="button" onClick={() => setShowModal(false)} className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-3 max-h-[80vh] overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Asset Name *</label>
                  <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g., Epson Smart Projector (Room 204)" className={inputCls} />
                </div>
                {!editing && (
                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">QR Asset Tag (Blank = Auto)</label>
                    <input value={form.assetTag} onChange={(e) => setForm({ ...form, assetTag: e.target.value.toUpperCase() })} placeholder="JY-AST-26-XXXX" className={inputCls} />
                  </div>
                )}
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Category</label>
                  <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={inputCls}>
                    {ASSET_CATEGORIES.map((c) => <option key={c} value={c}>{c.replace(/_/g, ' ')}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Brand / Make</label>
                  <input value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} placeholder="e.g., Dell / Epson / LG" className={inputCls} />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Serial Number</label>
                  <input value={form.serialNumber} onChange={(e) => setForm({ ...form, serialNumber: e.target.value })} placeholder="Manufacturer S/N" className={inputCls} />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Location / Room</label>
                  <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="e.g., Computer Lab 1" className={inputCls} />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Assigned To</label>
                  <input value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })} placeholder="Staff / Department" className={inputCls} />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Purchase Date</label>
                  <input type="date" value={form.purchaseDate} onChange={(e) => setForm({ ...form, purchaseDate: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Purchase Cost (₹)</label>
                  <input type="number" min={0} value={form.purchaseCost} onChange={(e) => setForm({ ...form, purchaseCost: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Warranty Expiry</label>
                  <input type="date" value={form.warrantyExpiry} onChange={(e) => setForm({ ...form, warrantyExpiry: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">AMC Expiry</label>
                  <input type="date" value={form.amcExpiry} onChange={(e) => setForm({ ...form, amcExpiry: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Condition</label>
                  <select value={form.condition} onChange={(e) => setForm({ ...form, condition: e.target.value })} className={inputCls}>
                    {Object.keys(CONDITION_STYLE).map((k) => <option key={k} value={k}>{CONDITION_STYLE[k].label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Vendor Name</label>
                  <input value={form.vendorName} onChange={(e) => setForm({ ...form, vendorName: e.target.value })} placeholder="Optional" className={inputCls} />
                </div>
              </div>
              <div className="pt-2 flex gap-2.5">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-bold cursor-pointer">Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 py-2.5 rounded-xl bg-[#0E2666] text-white text-sm font-black cursor-pointer">{saving ? 'Saving...' : editing ? 'Save Changes' : 'Register Asset'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Maintenance / AMC Log Modal */}
      {logAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-amber-500 to-orange-600 text-white flex items-center justify-between">
              <h3 className="text-base font-black">Service Log — {logAsset.assetTag}</h3>
              <button type="button" onClick={() => setLogAsset(null)} className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSaveLog} className="p-6 space-y-3">
              <p className="text-xs font-bold text-slate-600">{logAsset.name}</p>
              <div className="grid grid-cols-2 gap-3">
                <select value={logForm.logType} onChange={(e) => setLogForm({ ...logForm, logType: e.target.value })} className={inputCls}>
                  <option value="MAINTENANCE">Maintenance</option>
                  <option value="REPAIR">Repair</option>
                  <option value="AMC">AMC Service</option>
                  <option value="INSPECTION">Inspection</option>
                  <option value="WARRANTY_CLAIM">Warranty Claim</option>
                </select>
                <input type="number" min={0} value={logForm.cost} onChange={(e) => setLogForm({ ...logForm, cost: e.target.value })} placeholder="Cost (₹)" className={inputCls} />
              </div>
              <input required value={logForm.description} onChange={(e) => setLogForm({ ...logForm, description: e.target.value })} placeholder="What was repaired / serviced? *" className={inputCls} />
              <div className="grid grid-cols-2 gap-3">
                <input value={logForm.vendorName} onChange={(e) => setLogForm({ ...logForm, vendorName: e.target.value })} placeholder="Technician / Vendor" className={inputCls} />
                <select value={logForm.newCondition} onChange={(e) => setLogForm({ ...logForm, newCondition: e.target.value })} className={inputCls}>
                  <option value="">Keep Condition</option>
                  {Object.keys(CONDITION_STYLE).map((k) => <option key={k} value={k}>Set: {CONDITION_STYLE[k].label}</option>)}
                </select>
              </div>
              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-indigo-50 border border-indigo-200 cursor-pointer">
                <input type="checkbox" checked={logForm.syncToExpense} onChange={(e) => setLogForm({ ...logForm, syncToExpense: e.target.checked })} className="w-4 h-4 accent-indigo-700" />
                <span className="text-xs font-black text-indigo-900">Sync repair cost to School Expenses</span>
              </label>
              <div className="pt-2 flex gap-2.5">
                <button type="button" onClick={() => setLogAsset(null)} className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-bold cursor-pointer">Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 py-2.5 rounded-xl bg-amber-600 text-white text-sm font-black cursor-pointer">{saving ? 'Saving...' : 'Save Log'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// ══════════════════════════════════════════════════════════════
// TAB: UNIFORM & BOOKS STUDENT DISTRIBUTION
// ══════════════════════════════════════════════════════════════

interface UniformBooksTabProps {
  distributionsData: { distributions: any[]; totalCollected: number; totalPending: number };
  items: any[];
  students: any[];
  onRefresh: () => Promise<void>;
}

export const UniformBooksTab: React.FC<UniformBooksTabProps> = ({ distributionsData, items, students, onRefresh }) => {
  const [search, setSearch] = useState('');
  const [payFilter, setPayFilter] = useState('ALL');
  const [showModal, setShowModal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [studentQuery, setStudentQuery] = useState('');

  const [form, setForm] = useState({
    studentId: '',
    studentName: '',
    rollNo: '',
    className: '',
    itemId: '',
    quantity: '1',
    unitPrice: '',
    paymentStatus: 'PAID',
    paymentMode: 'CASH',
    remarks: '',
  });

  const allRows = distributionsData?.distributions || [];
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allRows.filter((r) => {
      if (payFilter !== 'ALL' && String(r.paymentStatus).toUpperCase() !== payFilter) return false;
      if (q && !`${r.receiptNo || ''} ${r.studentName || ''} ${r.rollNo || ''} ${r.className || ''} ${r.itemName || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allRows, search, payFilter]);

  const studentSuggestions = useMemo(() => {
    const q = studentQuery.trim().toLowerCase();
    if (!q) return students.slice(0, 8);
    return students
      .filter((s) => `${s.user?.name || s.name || ''} ${s.rollNo || ''} ${s.class?.name || ''}`.toLowerCase().includes(q))
      .slice(0, 8);
  }, [students, studentQuery]);

  const preferredItems = useMemo(() => {
    const books = items.filter((i) => i.category === 'BOOKS_UNIFORMS');
    const rest = items.filter((i) => i.category !== 'BOOKS_UNIFORMS');
    return [...books, ...rest];
  }, [items]);

  const openIssue = () => {
    const first = preferredItems[0];
    setStudentQuery('');
    setForm({
      studentId: '',
      studentName: '',
      rollNo: '',
      className: '',
      itemId: first?.id || '',
      quantity: '1',
      unitPrice: String(first?.unitPrice || 0),
      paymentStatus: 'PAID',
      paymentMode: 'CASH',
      remarks: '',
    });
    setShowModal(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.studentName.trim() || !form.itemId) {
      toast.error('Select a student and item');
      return;
    }
    setSaving(true);
    try {
      const res = await api.post('/api/inventory/distributions', {
        ...form,
        quantity: Number(form.quantity || 1),
        unitPrice: Number(form.unitPrice || 0),
      });
      toast.success(res?.data?.message || 'Uniform / Book issued!');
      setShowModal(false);
      await onRefresh();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to issue item');
    } finally {
      setSaving(false);
    }
  };

  const handleMarkPaid = async (row: any) => {
    try {
      await api.put(`/api/inventory/distributions/${row.id}/payment`, { paymentStatus: 'PAID', paymentMode: row.paymentMode || 'CASH' });
      toast.success(`${row.receiptNo} marked as PAID`);
      await onRefresh();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update payment');
    }
  };

  const handleDelete = async (row: any) => {
    if (!window.confirm(`Delete ${row.receiptNo} and restore ${row.quantity} ${row.unit} to stock?`)) return;
    try {
      await api.delete(`/api/inventory/distributions/${row.id}`);
      toast.success('Deleted & stock restored');
      await onRefresh();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to delete');
    }
  };

  const handlePrintReceipt = (r: any) => {
    printIsolatedHtml(
      r.receiptNo,
      `<style>
        @page { size: A5 landscape; margin: 10mm; }
        * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        body { margin: 0; font-family: system-ui, -apple-system, sans-serif; color: #0f172a; }
        .box { border: 2px solid #0e2666; border-radius: 12px; padding: 18px; }
        .hdr { display: flex; justify-content: space-between; border-bottom: 1.5px solid #cbd5e1; padding-bottom: 10px; margin-bottom: 12px; }
        h1 { margin: 0; font-size: 16px; color: #0e2666; }
        table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 12px; }
        th, td { border: 1px solid #cbd5e1; padding: 8px; text-align: left; }
        th { background: #f1f5f9; }
        .foot { margin-top: 28px; display: flex; justify-content: space-between; font-size: 11px; font-weight: 700; }
      </style></head><body><div class="box">
        <div class="hdr">
          <div><h1>${escHtml(SCHOOL_NAME)}</h1><div style="font-size:11px;color:#475569;">Uniform / Books Issue Receipt</div></div>
          <div style="text-align:right;font-size:11px;"><strong style="font-family:monospace;font-size:13px;color:#0e2666;">${escHtml(r.receiptNo)}</strong><br/>${escHtml(new Date(r.issuedDate || r.createdAt).toLocaleDateString('en-IN'))}</div>
        </div>
        <div style="font-size:12px;"><strong>Student:</strong> ${escHtml(r.studentName)} &bull; <strong>Class:</strong> ${escHtml(r.className || '—')} &bull; <strong>Roll No:</strong> ${escHtml(r.rollNo || '—')}</div>
        <table>
          <thead><tr><th>Item</th><th>Qty</th><th>Rate</th><th style="text-align:right;">Total</th></tr></thead>
          <tbody><tr><td><strong>${escHtml(r.itemName)}</strong></td><td>${escHtml(r.quantity)} ${escHtml(r.unit)}</td><td>${escHtml(inr(r.unitPrice))}</td><td style="text-align:right;"><strong>${escHtml(inr(r.totalAmount))}</strong></td></tr></tbody>
        </table>
        <div style="margin-top:10px;text-align:right;font-size:12px;">Status: <strong>${escHtml(r.paymentStatus)}</strong> (${escHtml(r.paymentMode)})</div>
        <div class="foot"><span>Receiver Signature</span><span>Store In-Charge</span></div>
      </div></body>`,
    );
  };

  const handleExportCsv = () => {
    const headers = ['Receipt No', 'Date', 'Student', 'Roll No', 'Class', 'Item', 'Qty', 'Rate', 'Total', 'Payment Status', 'Mode'];
    const rows = filtered.map((r) => [
      r.receiptNo,
      new Date(r.issuedDate || r.createdAt).toLocaleDateString('en-IN'),
      r.studentName,
      r.rollNo || '',
      r.className || '',
      r.itemName,
      r.quantity,
      r.unitPrice,
      r.totalAmount,
      r.paymentStatus,
      r.paymentMode,
    ]);
    const csv = [headers.map(csvCell).join(','), ...rows.map((r) => r.map(csvCell).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `uniform-books-distribution-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${rows.length} receipts`);
  };

  return (
    <div className="space-y-5">
      {/* Banner */}
      <div className="rounded-3xl bg-gradient-to-r from-fuchsia-700 via-purple-700 to-indigo-700 text-white p-6 shadow-[0_16px_38px_-18px_rgba(126,34,206,0.5)] flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[10px] font-black uppercase tracking-wider">
            <Shirt className="w-3 h-3 text-amber-300" /> Student Distribution &amp; Billing
          </span>
          <h2 className="text-2xl sm:text-3xl font-black mt-2">Uniforms &amp; Books</h2>
          <p className="text-xs sm:text-sm text-purple-100 mt-1">Issue kits to students with auto stock deduction &amp; printable receipts.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="rounded-2xl bg-white/12 border border-white/15 px-4 py-3 min-w-[115px]">
            <div className="text-lg font-black text-emerald-300">{inr(distributionsData?.totalCollected || 0)}</div>
            <div className="text-[10px] font-bold uppercase text-purple-100/80">Collected</div>
          </div>
          <div className="rounded-2xl bg-white/12 border border-white/15 px-4 py-3 min-w-[110px]">
            <div className="text-lg font-black text-amber-300">{inr(distributionsData?.totalPending || 0)}</div>
            <div className="text-[10px] font-bold uppercase text-purple-100/80">Pending</div>
          </div>
          <button type="button" onClick={handleExportCsv} className="px-3.5 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer">
            <Download className="w-4 h-4" /> CSV
          </button>
          <button type="button" onClick={openIssue} className="px-4 py-3 rounded-2xl bg-white text-purple-800 hover:bg-purple-50 text-xs font-black flex items-center gap-1.5 cursor-pointer">
            <Plus className="w-4 h-4" /> Issue Kit
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search receipt, student, roll no or item..." className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold focus:bg-white outline-none" />
        </div>
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
          {['ALL', 'PAID', 'PENDING', 'FREE'].map((st) => (
            <button key={st} type="button" onClick={() => setPayFilter(st)} className={`px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer ${payFilter === st ? 'bg-purple-700 text-white shadow-sm' : 'text-slate-600'}`}>
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-[10.5px] font-black uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Receipt</th>
                <th className="px-4 py-3">Student</th>
                <th className="px-4 py-3">Item</th>
                <th className="px-4 py-3">Qty</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-slate-400 font-semibold">No distributions recorded yet.</td>
                </tr>
              ) : (
                filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <div className="font-mono font-black text-purple-700">{r.receiptNo}</div>
                      <div className="text-[10px] text-slate-400 font-semibold">{new Date(r.issuedDate || r.createdAt).toLocaleDateString('en-IN')}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-black text-slate-900">{r.studentName}</div>
                      <div className="text-[10.5px] text-slate-500 font-semibold">{r.className || '—'} {r.rollNo ? `• ${r.rollNo}` : ''}</div>
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-800">{r.itemName}</td>
                    <td className="px-4 py-3 font-black text-indigo-700">{r.quantity} {r.unit}</td>
                    <td className="px-4 py-3">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${r.paymentStatus === 'PAID' ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : r.paymentStatus === 'PENDING' ? 'bg-amber-50 text-amber-700 border-amber-200' : 'bg-sky-50 text-sky-700 border-sky-200'}`}>
                        {r.paymentStatus}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-black text-slate-900">{inr(r.totalAmount)}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {r.paymentStatus === 'PENDING' && (
                          <button type="button" onClick={() => handleMarkPaid(r)} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-black flex items-center gap-1 cursor-pointer">
                            <CheckCircle2 className="w-3 h-3" /> Paid
                          </button>
                        )}
                        <button type="button" onClick={() => handlePrintReceipt(r)} className="p-1.5 rounded-lg bg-indigo-50 text-indigo-700 hover:bg-indigo-100 cursor-pointer" title="Print Receipt">
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        <button type="button" onClick={() => handleDelete(r)} className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer" title="Delete & Restore Stock">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Issue Uniform / Book Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-slate-200 overflow-hidden my-6">
            <div className="px-6 py-4 bg-gradient-to-r from-fuchsia-700 to-purple-700 text-white flex items-center justify-between">
              <h3 className="text-base font-black">Issue Uniform / Book Kit</h3>
              <button type="button" onClick={() => setShowModal(false)} className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-3.5">
              {/* Student Quick Search */}
              <div className="space-y-1.5">
                <label className="block text-[10px] font-black uppercase text-slate-400">Find Student (Optional Quick Fill)</label>
                <input
                  value={studentQuery}
                  onChange={(e) => setStudentQuery(e.target.value)}
                  placeholder="Type student name or roll no..."
                  className={inputCls}
                />
                {studentQuery.trim() && studentSuggestions.length > 0 && (
                  <div className="max-h-36 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 bg-white">
                    {studentSuggestions.map((s) => {
                      const sName = s.user?.name || s.name || 'Student';
                      const cName = s.class ? `${s.class.name}-${s.class.section}` : '';
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            setForm((p) => ({ ...p, studentId: s.id, studentName: sName, rollNo: s.rollNo || '', className: cName }));
                            setStudentQuery('');
                          }}
                          className="w-full px-3 py-2 text-left text-xs hover:bg-purple-50 flex items-center justify-between cursor-pointer"
                        >
                          <span className="font-black text-slate-800 flex items-center gap-1.5"><User className="w-3 h-3 text-purple-600" /> {sName}</span>
                          <span className="text-[10px] font-bold text-slate-400">{cName} {s.rollNo ? `• ${s.rollNo}` : ''}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Student Name *</label>
                  <input required value={form.studentName} onChange={(e) => setForm({ ...form, studentName: e.target.value })} placeholder="Student full name" className={inputCls} />
                </div>
                <input value={form.className} onChange={(e) => setForm({ ...form, className: e.target.value })} placeholder="Class (e.g., 7th-A)" className={inputCls} />
                <input value={form.rollNo} onChange={(e) => setForm({ ...form, rollNo: e.target.value })} placeholder="Roll No / Admission No" className={inputCls} />
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Item *</label>
                  <select
                    required
                    value={form.itemId}
                    onChange={(e) => {
                      const iid = e.target.value;
                      const it = items.find((x) => x.id === iid);
                      setForm({ ...form, itemId: iid, unitPrice: String(it?.unitPrice || 0) });
                    }}
                    className={inputCls}
                  >
                    <option value="">Select item...</option>
                    {preferredItems.map((it) => (
                      <option key={it.id} value={it.id}>{it.name} — Avail: {it.availableQty} {it.unit} ({inr(it.unitPrice)})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Quantity</label>
                  <input type="number" min={1} required value={form.quantity} onChange={(e) => setForm({ ...form, quantity: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Unit Price (₹)</label>
                  <input type="number" min={0} value={form.unitPrice} onChange={(e) => setForm({ ...form, unitPrice: e.target.value })} className={inputCls} />
                </div>
                <select value={form.paymentStatus} onChange={(e) => setForm({ ...form, paymentStatus: e.target.value })} className={inputCls}>
                  <option value="PAID">PAID</option>
                  <option value="PENDING">PENDING</option>
                  <option value="FREE">FREE / SCHOLARSHIP</option>
                </select>
                <select value={form.paymentMode} onChange={(e) => setForm({ ...form, paymentMode: e.target.value })} className={inputCls}>
                  <option value="CASH">CASH</option>
                  <option value="UPI">UPI</option>
                  <option value="CARD">CARD</option>
                  <option value="BANK_TRANSFER">BANK TRANSFER</option>
                  <option value="FREE">FREE</option>
                </select>
              </div>

              <div className="flex items-center justify-between rounded-xl bg-purple-50 border border-purple-200 px-4 py-2.5 text-xs font-black text-purple-900">
                <span>Total Amount</span>
                <span className="text-base">{inr((Number(form.quantity) || 0) * (Number(form.unitPrice) || 0))}</span>
              </div>

              <div className="pt-2 flex gap-2.5">
                <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-bold cursor-pointer">Cancel</button>
                <button type="submit" disabled={saving || items.length === 0} className="flex-1 py-2.5 rounded-xl bg-purple-700 text-white text-sm font-black cursor-pointer">{saving ? 'Issuing...' : 'Issue & Receipt'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
