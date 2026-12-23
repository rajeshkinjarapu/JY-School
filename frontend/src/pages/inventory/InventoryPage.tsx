import React, { useEffect, useMemo, useState } from 'react';
import {
  Package,
  LayoutDashboard,
  Boxes,
  ArrowLeftRight,
  FileBarChart2,
  Plus,
  RefreshCw,
  Search,
  AlertTriangle,
  TrendingUp,
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  Printer,
  Edit3,
  Trash2,
  X,
  CheckCircle2,
  RotateCcw,
  MapPin,
  Store,
  FileSpreadsheet,
  Wallet,
  QrCode,
  Shirt,
  ArrowLeft,
  ChevronRight,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { PageHeader } from '../../components/UI/PageHeader';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import api from '../../api/axios';
import { SCHOOL_NAME } from '../../config/branding';
import { VendorsTab, PurchaseOrdersTab, ExpensesAnalyticsTab } from './InventoryPhase2Tabs';
import { FixedAssetsTab, UniformBooksTab } from './InventoryPhase3Tabs';

type TabKey = 'dashboard' | 'items' | 'issue' | 'vendors' | 'po' | 'expenses' | 'assets' | 'uniforms' | 'reports';

const unwrap = (res: any) => (res?.data?.data !== undefined ? res.data.data : res?.data);

const CATEGORY_META: Record<string, { label: string; color: string; bg: string; border: string; bar: string }> = {
  STATIONERY: { label: 'Stationery', color: 'text-indigo-700', bg: 'bg-indigo-50', border: 'border-indigo-200', bar: 'bg-indigo-500' },
  BOOKS_UNIFORMS: { label: 'Books & Uniforms', color: 'text-violet-700', bg: 'bg-violet-50', border: 'border-violet-200', bar: 'bg-violet-500' },
  SPORTS: { label: 'Sports', color: 'text-emerald-700', bg: 'bg-emerald-50', border: 'border-emerald-200', bar: 'bg-emerald-500' },
  LAB_EQUIPMENT: { label: 'Lab Equipment', color: 'text-cyan-700', bg: 'bg-cyan-50', border: 'border-cyan-200', bar: 'bg-cyan-500' },
  FURNITURE: { label: 'Furniture', color: 'text-amber-700', bg: 'bg-amber-50', border: 'border-amber-200', bar: 'bg-amber-500' },
  ELECTRONICS: { label: 'Electronics', color: 'text-sky-700', bg: 'bg-sky-50', border: 'border-sky-200', bar: 'bg-sky-500' },
  CLEANING: { label: 'Cleaning', color: 'text-teal-700', bg: 'bg-teal-50', border: 'border-teal-200', bar: 'bg-teal-500' },
  MESS_KITCHEN: { label: 'Mess / Kitchen', color: 'text-orange-700', bg: 'bg-orange-50', border: 'border-orange-200', bar: 'bg-orange-500' },
  OTHER: { label: 'Other', color: 'text-slate-700', bg: 'bg-slate-100', border: 'border-slate-200', bar: 'bg-slate-500' },
};

const CATEGORY_KEYS = Object.keys(CATEGORY_META);

const TABS: Array<{ key: TabKey; label: string; Icon: React.ComponentType<{ className?: string }>; activeCls: string; iconBg: string }> = [
  { key: 'dashboard', label: 'Dashboard', Icon: LayoutDashboard, activeCls: 'bg-gradient-to-r from-[#0E2666] to-[#1E3A8A] text-white shadow-md shadow-indigo-900/20', iconBg: 'bg-indigo-100 text-indigo-700' },
  { key: 'items', label: 'Items & Stock', Icon: Boxes, activeCls: 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-600/25', iconBg: 'bg-emerald-100 text-emerald-700' },
  { key: 'issue', label: 'Issue & Return', Icon: ArrowLeftRight, activeCls: 'bg-gradient-to-r from-amber-500 to-orange-600 text-white shadow-md shadow-orange-600/25', iconBg: 'bg-amber-100 text-amber-700' },
  { key: 'vendors', label: 'Vendors', Icon: Store, activeCls: 'bg-gradient-to-r from-sky-600 to-blue-700 text-white shadow-md shadow-sky-600/25', iconBg: 'bg-sky-100 text-sky-700' },
  { key: 'po', label: 'Purchase Orders', Icon: FileSpreadsheet, activeCls: 'bg-gradient-to-r from-indigo-600 to-blue-700 text-white shadow-md shadow-indigo-600/25', iconBg: 'bg-indigo-100 text-indigo-700' },
  { key: 'expenses', label: 'Expenses', Icon: Wallet, activeCls: 'bg-gradient-to-r from-teal-600 to-emerald-700 text-white shadow-md shadow-teal-600/25', iconBg: 'bg-teal-100 text-teal-700' },
  { key: 'assets', label: 'Fixed Assets', Icon: QrCode, activeCls: 'bg-gradient-to-r from-slate-800 to-[#0E2666] text-white shadow-md shadow-slate-900/25', iconBg: 'bg-slate-200 text-slate-800' },
  { key: 'uniforms', label: 'Uniform / Books', Icon: Shirt, activeCls: 'bg-gradient-to-r from-fuchsia-600 to-purple-700 text-white shadow-md shadow-purple-600/25', iconBg: 'bg-fuchsia-100 text-fuchsia-700' },
  { key: 'reports', label: 'Reports', Icon: FileBarChart2, activeCls: 'bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-md shadow-violet-600/25', iconBg: 'bg-violet-100 text-violet-700' },
];

const inr = (v: any) => `₹${Math.round(Number(v) || 0).toLocaleString('en-IN')}`;
const csvCell = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;

export const InventoryPage: React.FC = () => {
  const [tab, setTab] = useState<TabKey>('dashboard');
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [transactions, setTransactions] = useState<any[]>([]);
  const [vendors, setVendors] = useState<any[]>([]);
  const [purchaseOrders, setPurchaseOrders] = useState<any[]>([]);
  const [expensesData, setExpensesData] = useState<{ expenses: any[]; totalAmount: number; syncedCount: number }>({
    expenses: [],
    totalAmount: 0,
    syncedCount: 0,
  });
  const [deptAnalytics, setDeptAnalytics] = useState<any>(null);
  const [assets, setAssets] = useState<any[]>([]);
  const [distributionsData, setDistributionsData] = useState<{ distributions: any[]; totalCollected: number; totalPending: number }>({
    distributions: [],
    totalCollected: 0,
    totalPending: 0,
  });
  const [students, setStudents] = useState<any[]>([]);

  const [itemSearch, setItemSearch] = useState('');
  const [itemCatFilter, setItemCatFilter] = useState('ALL');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [txStatusFilter, setTxStatusFilter] = useState('ISSUED');

  // Modals
  const [showItemModal, setShowItemModal] = useState(false);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [itemForm, setItemForm] = useState({
    name: '',
    code: '',
    category: 'STATIONERY',
    unit: 'pcs',
    openingQty: '0',
    minStockAlert: '5',
    unitPrice: '0',
    location: '',
    description: '',
  });

  const [stockInItem, setStockInItem] = useState<any | null>(null);
  const [stockInForm, setStockInForm] = useState({ quantity: '', unitPrice: '', supplierName: '', billNumber: '', remarks: '', paymentMode: 'CASH', syncToExpense: true });

  const [issueItem, setIssueItem] = useState<any | null>(null);
  const [issueForm, setIssueForm] = useState({ quantity: '1', personName: '', department: '', remarks: '' });

  const [saving, setSaving] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [sumRes, itemRes, txRes, venRes, poRes, expRes, anaRes, astRes, distRes, stuRes] = await Promise.all([
        api.get('/api/inventory/summary').catch(() => null),
        api.get('/api/inventory/items').catch(() => null),
        api.get('/api/inventory/transactions').catch(() => null),
        api.get('/api/inventory/vendors').catch(() => null),
        api.get('/api/inventory/purchase-orders').catch(() => null),
        api.get('/api/inventory/expenses').catch(() => null),
        api.get('/api/inventory/analytics/departments').catch(() => null),
        api.get('/api/inventory/assets').catch(() => null),
        api.get('/api/inventory/distributions').catch(() => null),
        api.get('/api/students?limit=500').catch(() => null),
      ]);
      setSummary(unwrap(sumRes) || null);
      const itData = unwrap(itemRes);
      setItems(Array.isArray(itData) ? itData : []);
      const txData = unwrap(txRes);
      setTransactions(Array.isArray(txData) ? txData : []);
      const venData = unwrap(venRes);
      setVendors(Array.isArray(venData) ? venData : []);
      const poData = unwrap(poRes);
      setPurchaseOrders(Array.isArray(poData) ? poData : []);
      const expData = unwrap(expRes);
      setExpensesData(expData && Array.isArray(expData.expenses) ? expData : { expenses: [], totalAmount: 0, syncedCount: 0 });
      setDeptAnalytics(unwrap(anaRes) || null);
      const astData = unwrap(astRes);
      setAssets(Array.isArray(astData) ? astData : []);
      const distData = unwrap(distRes);
      setDistributionsData(
        distData && Array.isArray(distData.distributions)
          ? distData
          : { distributions: [], totalCollected: 0, totalPending: 0 },
      );
      const stuData = unwrap(stuRes);
      const stuList = Array.isArray(stuData) ? stuData : Array.isArray(stuData?.students) ? stuData.students : [];
      setStudents(stuList);
    } catch {
      toast.error('Failed to load inventory data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const filteredItems = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    return items.filter((i) => {
      if (itemCatFilter !== 'ALL' && i.category !== itemCatFilter) return false;
      if (lowStockOnly && Number(i.availableQty) > Number(i.minStockAlert)) return false;
      if (q && !`${i.name || ''} ${i.code || ''} ${i.location || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, itemSearch, itemCatFilter, lowStockOnly]);

  const issuedTxns = useMemo(
    () =>
      transactions.filter((t) => {
        if (t.type !== 'ISSUE') return false;
        if (txStatusFilter !== 'ALL' && t.status !== txStatusFilter) return false;
        return true;
      }),
    [transactions, txStatusFilter],
  );

  const purchaseTxns = useMemo(() => transactions.filter((t) => t.type === 'STOCK_IN'), [transactions]);

  const openAddItem = () => {
    setEditingItem(null);
    setItemForm({ name: '', code: '', category: 'STATIONERY', unit: 'pcs', openingQty: '0', minStockAlert: '5', unitPrice: '0', location: '', description: '' });
    setShowItemModal(true);
  };

  const openEditItem = (it: any) => {
    setEditingItem(it);
    setItemForm({
      name: it.name || '',
      code: it.code || '',
      category: it.category || 'STATIONERY',
      unit: it.unit || 'pcs',
      openingQty: String(it.availableQty ?? 0),
      minStockAlert: String(it.minStockAlert ?? 5),
      unitPrice: String(it.unitPrice ?? 0),
      location: it.location || '',
      description: it.description || '',
    });
    setShowItemModal(true);
  };

  const submitItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemForm.name.trim()) {
      toast.error('Item name is required');
      return;
    }
    setSaving(true);
    try {
      if (editingItem) {
        await api.put(`/api/inventory/items/${editingItem.id}`, itemForm);
        toast.success('Item updated!');
      } else {
        await api.post('/api/inventory/items', itemForm);
        toast.success('Item added to inventory!');
      }
      setShowItemModal(false);
      await loadAll();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save item');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteItem = async (it: any) => {
    if (!window.confirm(`Remove "${it.name}" from active inventory?`)) return;
    try {
      await api.delete(`/api/inventory/items/${it.id}`);
      toast.success('Item removed');
      loadAll();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to remove item');
    }
  };

  const submitStockIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stockInItem || Number(stockInForm.quantity) <= 0) {
      toast.error('Enter a valid quantity');
      return;
    }
    setSaving(true);
    try {
      await api.post('/api/inventory/stock-in', {
        itemId: stockInItem.id,
        quantity: Number(stockInForm.quantity),
        unitPrice: Number(stockInForm.unitPrice || stockInItem.unitPrice || 0),
        supplierName: stockInForm.supplierName,
        billNumber: stockInForm.billNumber,
        remarks: stockInForm.remarks,
        paymentMode: stockInForm.paymentMode,
        syncToExpense: stockInForm.syncToExpense,
      });
      toast.success(`Added ${stockInForm.quantity} ${stockInItem.unit} to ${stockInItem.name}`);
      setStockInItem(null);
      setStockInForm({ quantity: '', unitPrice: '', supplierName: '', billNumber: '', remarks: '', paymentMode: 'CASH', syncToExpense: true });
      await loadAll();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to restock item');
    } finally {
      setSaving(false);
    }
  };

  const submitIssue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!issueItem || !issueForm.personName.trim() || Number(issueForm.quantity) <= 0) {
      toast.error('Enter recipient name and valid quantity');
      return;
    }
    setSaving(true);
    try {
      await api.post('/api/inventory/issue', {
        itemId: issueItem.id,
        quantity: Number(issueForm.quantity),
        personName: issueForm.personName.trim(),
        department: issueForm.department.trim(),
        remarks: issueForm.remarks.trim(),
      });
      toast.success(`Issued ${issueForm.quantity} ${issueItem.unit} to ${issueForm.personName}`);
      setIssueItem(null);
      setIssueForm({ quantity: '1', personName: '', department: '', remarks: '' });
      await loadAll();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to issue item');
    } finally {
      setSaving(false);
    }
  };

  const handleReturnStatus = async (tx: any, status: 'RETURNED' | 'DAMAGED' | 'LOST') => {
    try {
      await api.put(`/api/inventory/transactions/${tx.id}/return`, { status });
      toast.success(`Marked as ${status}`);
      loadAll();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update status');
    }
  };

  const handleExportCsv = () => {
    const headers = ['Code', 'Item Name', 'Category', 'Available Qty', 'Unit', 'Min Alert', 'Unit Price', 'Stock Value', 'Location'];
    const rows = items.map((i) => [
      i.code || '',
      i.name || '',
      CATEGORY_META[i.category]?.label || i.category,
      i.availableQty ?? 0,
      i.unit || 'pcs',
      i.minStockAlert ?? 0,
      i.unitPrice ?? 0,
      Math.round((Number(i.availableQty) || 0) * (Number(i.unitPrice) || 0)),
      i.location || '',
    ]);
    const csv = [headers.map(csvCell).join(','), ...rows.map((r) => r.map(csvCell).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `school-inventory-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${rows.length} items to CSV`);
  };

  const handlePrintReport = () => {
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
    const esc = (v: any) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const tbody = items
      .map(
        (i, idx) =>
          `<tr><td>${idx + 1}</td><td>${esc(i.code)}</td><td><strong>${esc(i.name)}</strong></td><td>${esc(CATEGORY_META[i.category]?.label || i.category)}</td><td>${esc(i.availableQty)} ${esc(i.unit)}</td><td>${esc(inr(i.unitPrice))}</td><td>${esc(inr((Number(i.availableQty) || 0) * (Number(i.unitPrice) || 0)))}</td><td>${esc(i.location || '—')}</td></tr>`,
      )
      .join('');
    doc.open();
    doc.write(`<!DOCTYPE html>
<html><head><meta charset="utf-8" /><title>School Inventory Report</title>
<style>
  @page { size: A4 landscape; margin: 10mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { margin: 0; font-family: system-ui, -apple-system, sans-serif; color: #0f172a; }
  .hdr { text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 8px; margin-bottom: 12px; }
  .hdr h1 { margin: 0; font-size: 16px; text-transform: uppercase; }
  .hdr p { margin: 3px 0 0; font-size: 11px; color: #475569; font-weight: 600; }
  table { width: 100%; border-collapse: collapse; font-size: 10.5px; }
  th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
  th { background: #f1f5f9; font-size: 9.5px; text-transform: uppercase; font-weight: 800; }
</style></head>
<body>
  <div class="hdr">
    <h1>${esc(SCHOOL_NAME)}</h1>
    <p>School Inventory Stock Valuation Report &bull; Total Value: ${esc(inr(summary?.totalStockValue || 0))} &bull; Generated: ${esc(new Date().toLocaleString('en-IN'))}</p>
  </div>
  <table>
    <thead><tr><th>#</th><th>Code</th><th>Item</th><th>Category</th><th>Available</th><th>Unit Price</th><th>Total Value</th><th>Location</th></tr></thead>
    <tbody>${tbody || '<tr><td colspan="8" style="text-align:center;padding:18px;">No inventory items found</td></tr>'}</tbody>
  </table>
</body></html>`);
    doc.close();
    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } finally {
        setTimeout(() => iframe.remove(), 1000);
      }
    }, 250);
  };

  const inputCls =
    'w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500 focus:bg-white';

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#EEF2FA] via-[#F5F7FC] to-[#F8FAFC] text-slate-800 pb-16">
      <PageHeader
        title={tab === 'dashboard' ? 'Inventory Management' : (TABS.find((t) => t.key === tab)?.label || 'Inventory')}
        icon={<Package className="w-5 h-5" />}
        action={
          <div className="flex flex-wrap items-center gap-2">
            {tab !== 'dashboard' && (
              <>
                <button
                  type="button"
                  onClick={() => setTab('dashboard')}
                  className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Inventory Hub
                </button>
                <select
                  value={tab}
                  onChange={(e) => setTab(e.target.value as TabKey)}
                  aria-label="Switch inventory module"
                  className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-extrabold cursor-pointer outline-none"
                >
                  {TABS.map((t) => (
                    <option key={t.key} value={t.key} className="text-slate-900 bg-white">
                      {t.label}
                    </option>
                  ))}
                </select>
              </>
            )}
            <button
              type="button"
              onClick={openAddItem}
              className="px-3.5 py-2 rounded-xl bg-white text-[#0E2666] hover:bg-indigo-50 text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Add Item
            </button>
            <button
              type="button"
              onClick={loadAll}
              disabled={loading}
              className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
              title="Refresh"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        }
      />

      <div className="w-full px-4 sm:px-6 lg:px-8 pt-5 space-y-6">
        {loading && items.length === 0 ? (
          <div className="py-20 bg-white rounded-3xl border border-slate-200"><LoadingSpinner size="lg" /></div>
        ) : (
          <>
            {/* ── HUB HOME: EXECUTIVE DASHBOARD + 8 MODULE CARDS ── */}
            {tab === 'dashboard' && (
              <div className="space-y-6">
                {/* Hero Command Banner */}
                <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0E2666] via-[#1E3A8A] to-indigo-700 text-white p-6 sm:p-7 shadow-[0_18px_45px_-20px_rgba(14,38,102,0.55)]">
                  <div className="pointer-events-none absolute -top-20 -right-16 w-72 h-72 rounded-full bg-emerald-400/15 blur-3xl" />
                  <div className="pointer-events-none absolute -bottom-24 left-1/3 w-64 h-64 rounded-full bg-cyan-400/15 blur-3xl" />
                  <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                    <div>
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[10px] font-black uppercase tracking-wider">
                        <Package className="w-3 h-3 text-amber-300" /> School Assets &amp; Stock Command Center
                      </span>
                      <h2 className="text-3xl sm:text-4xl font-black tracking-tight mt-2">
                        {inr(summary?.totalStockValue || 0)}
                      </h2>
                      <p className="text-xs sm:text-sm font-medium text-indigo-100/90 mt-1">
                        Total live stock value across {summary?.totalItems || 0} items &bull; {assets.length} QR assets &bull; {vendors.length} vendors
                      </p>
                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={openAddItem}
                          className="px-4 py-2 rounded-xl bg-white text-[#0E2666] hover:bg-indigo-50 text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" /> Add New Item
                        </button>
                        <button
                          type="button"
                          onClick={() => setTab('po')}
                          className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-extrabold cursor-pointer"
                        >
                          Purchase Orders →
                        </button>
                        <button
                          type="button"
                          onClick={() => setTab('assets')}
                          className="px-4 py-2 rounded-xl bg-cyan-500/25 hover:bg-cyan-500/35 border border-cyan-300/30 text-white text-xs font-extrabold cursor-pointer"
                        >
                          Asset QR Stickers →
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      {[
                        { label: 'Total Items', value: summary?.totalItems ?? 0, icon: Boxes, color: 'text-indigo-200' },
                        { label: 'Low Stock', value: summary?.lowStockCount ?? 0, icon: AlertTriangle, color: 'text-rose-300' },
                        { label: 'Issued (Mo)', value: summary?.issuedThisMonth ?? 0, icon: ArrowUpRight, color: 'text-amber-300' },
                        { label: 'Purchases', value: inr(summary?.purchasedThisMonth || 0), icon: TrendingUp, color: 'text-emerald-300' },
                      ].map((k) => {
                        const Icon = k.icon;
                        return (
                          <div key={k.label} className="rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 px-4 py-3 min-w-[112px]">
                            <Icon className={`w-4 h-4 ${k.color} mb-1.5`} />
                            <div className="text-xl font-black leading-none">{k.value}</div>
                            <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-100/80 mt-1">{k.label}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* 8-Card Executive Module Hub Grid (4 x 2) */}
                <div>
                  <div className="flex items-center justify-between mb-3 px-1">
                    <h3 className="text-xs font-black uppercase tracking-wider text-slate-500">
                      Inventory Modules
                    </h3>
                    <span className="text-[11px] font-bold text-slate-400">Select any module to open</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      {
                        key: 'items' as TabKey,
                        title: 'Items & Stock',
                        desc: 'Catalog, stock levels & restock entries',
                        badge: `${items.length} Items`,
                        Icon: Boxes,
                        grad: 'from-emerald-500 to-teal-600',
                        ring: 'hover:border-emerald-300',
                        pill: 'bg-emerald-50 text-emerald-700 border-emerald-200',
                      },
                      {
                        key: 'issue' as TabKey,
                        title: 'Issue & Return',
                        desc: 'Staff & class allocation tracking',
                        badge: `${transactions.filter((t) => t.type === 'ISSUE' && t.status === 'ISSUED').length} Out`,
                        Icon: ArrowLeftRight,
                        grad: 'from-amber-500 to-orange-600',
                        ring: 'hover:border-amber-300',
                        pill: 'bg-amber-50 text-amber-700 border-amber-200',
                      },
                      {
                        key: 'vendors' as TabKey,
                        title: 'Vendors & Suppliers',
                        desc: 'GST directory, contacts & total spend',
                        badge: `${vendors.length} Active`,
                        Icon: Store,
                        grad: 'from-sky-500 to-blue-600',
                        ring: 'hover:border-sky-300',
                        pill: 'bg-sky-50 text-sky-700 border-sky-200',
                      },
                      {
                        key: 'po' as TabKey,
                        title: 'Purchase Orders',
                        desc: 'Approvals, bill upload & auto stock-in',
                        badge: `${purchaseOrders.filter((p) => p.status === 'PENDING' || p.status === 'APPROVED').length} Open`,
                        Icon: FileSpreadsheet,
                        grad: 'from-indigo-600 to-blue-700',
                        ring: 'hover:border-indigo-300',
                        pill: 'bg-indigo-50 text-indigo-700 border-indigo-200',
                      },
                      {
                        key: 'expenses' as TabKey,
                        title: 'Expenses & Analytics',
                        desc: 'Finance sync, 6-mo trend & depts',
                        badge: inr(expensesData.totalAmount || 0),
                        Icon: Wallet,
                        grad: 'from-teal-600 to-emerald-700',
                        ring: 'hover:border-teal-300',
                        pill: 'bg-teal-50 text-teal-700 border-teal-200',
                      },
                      {
                        key: 'assets' as TabKey,
                        title: 'Fixed Assets (QR)',
                        desc: 'QR stickers, warranty & repair logs',
                        badge: `${assets.length} Assets`,
                        Icon: QrCode,
                        grad: 'from-slate-800 to-[#0E2666]',
                        ring: 'hover:border-slate-400',
                        pill: 'bg-slate-100 text-slate-800 border-slate-200',
                      },
                      {
                        key: 'uniforms' as TabKey,
                        title: 'Uniform & Books',
                        desc: 'Student kits, billing & receipts',
                        badge: inr(distributionsData.totalCollected || 0),
                        Icon: Shirt,
                        grad: 'from-fuchsia-600 to-purple-700',
                        ring: 'hover:border-fuchsia-300',
                        pill: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200',
                      },
                      {
                        key: 'reports' as TabKey,
                        title: 'Purchases & Reports',
                        desc: 'Audit register, CSV export & A4 print',
                        badge: `${purchaseTxns.length} Logs`,
                        Icon: FileBarChart2,
                        grad: 'from-violet-600 to-purple-600',
                        ring: 'hover:border-violet-300',
                        pill: 'bg-violet-50 text-violet-700 border-violet-200',
                      },
                    ].map(({ key, title, desc, badge, Icon, grad, ring, pill }) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setTab(key)}
                        className={`group text-left bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between gap-4 cursor-pointer ${ring}`}
                      >
                        <div className="flex items-start justify-between gap-3 w-full">
                          <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${grad} text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform`}>
                            <Icon className="w-6 h-6" />
                          </div>
                          <span className={`px-2.5 py-1 rounded-full text-[10px] font-black border whitespace-nowrap ${pill}`}>
                            {badge}
                          </span>
                        </div>
                        <div className="w-full">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="text-sm font-black text-slate-900 group-hover:text-[#0E2666] transition-colors">
                              {title}
                            </h4>
                            <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-[#0E2666] group-hover:translate-x-0.5 transition-all shrink-0" />
                          </div>
                          <p className="text-[11.5px] font-semibold text-slate-500 mt-1 leading-snug">
                            {desc}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Middle Grid: Low Stock Alerts + Category Breakdown + Recent Activity */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                  {/* Low Stock Alerts */}
                  <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden flex flex-col">
                    <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-rose-50/80 to-white">
                      <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-rose-600" /> Low Stock Alerts
                      </h3>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-100 text-rose-700">
                        {summary?.lowStockCount ?? 0}
                      </span>
                    </div>
                    {(summary?.lowStockItems || []).length === 0 ? (
                      <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
                        <CheckCircle2 className="w-9 h-9 text-emerald-400 mb-2" />
                        <p className="text-xs font-bold text-slate-500">All items are well-stocked!</p>
                      </div>
                    ) : (
                      <ul className="divide-y divide-slate-100">
                        {(summary.lowStockItems as any[]).map((it) => (
                          <li key={it.id} className="px-5 py-3 flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs font-black text-slate-900 truncate">{it.name}</p>
                              <p className="text-[11px] font-bold text-rose-600">
                                Left: {it.availableQty} {it.unit} (Min: {it.minStockAlert})
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setStockInItem(it);
                                setStockInForm({ quantity: '10', unitPrice: String(it.unitPrice || 0), supplierName: '', billNumber: '', remarks: '', paymentMode: 'CASH', syncToExpense: true });
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[10px] font-black cursor-pointer shrink-0"
                            >
                              + Restock
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Category Valuation Breakdown */}
                  <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-100 bg-gradient-to-r from-indigo-50/70 to-white">
                      <h3 className="text-sm font-black text-slate-900">Stock by Category</h3>
                    </div>
                    <div className="p-5 space-y-3">
                      {(summary?.categoryBreakdown || []).length === 0 ? (
                        <p className="text-xs font-semibold text-slate-400 text-center py-8">Add your first item to see category breakdown.</p>
                      ) : (
                        (summary.categoryBreakdown as any[]).map((c) => {
                          const meta = CATEGORY_META[c.category] || CATEGORY_META.OTHER;
                          const totalVal = Number(summary?.totalStockValue) || 1;
                          const pct = Math.min(100, Math.round((c.value / totalVal) * 100));
                          return (
                            <div key={c.category} className="space-y-1">
                              <div className="flex items-center justify-between text-xs">
                                <span className={`px-2 py-0.5 rounded-md text-[10px] font-black border ${meta.bg} ${meta.color} ${meta.border}`}>
                                  {meta.label} ({c.items})
                                </span>
                                <span className="font-black text-slate-800">{inr(c.value)}</span>
                              </div>
                              <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                                <div className={`h-full rounded-full ${meta.bar}`} style={{ width: `${pct}%` }} />
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Recent Stock Activity */}
                  <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
                    <div className="px-5 py-4 border-b border-slate-100 bg-gradient-to-r from-amber-50/70 to-white">
                      <h3 className="text-sm font-black text-slate-900">Recent Stock Movements</h3>
                    </div>
                    {(summary?.recentTransactions || []).length === 0 ? (
                      <p className="text-xs font-semibold text-slate-400 text-center py-12">No movements recorded yet.</p>
                    ) : (
                      <ul className="divide-y divide-slate-100">
                        {(summary.recentTransactions as any[]).slice(0, 7).map((tx) => {
                          const isIn = tx.type === 'STOCK_IN';
                          return (
                            <li key={tx.id} className="px-5 py-3 flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${isIn ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                                  {isIn ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                                </span>
                                <div className="min-w-0">
                                  <p className="text-xs font-black text-slate-900 truncate">{tx.itemName || 'Item'}</p>
                                  <p className="text-[10.5px] font-semibold text-slate-400 truncate">
                                    {isIn ? tx.supplierName || 'Purchase' : tx.personName || 'Issued'}
                                  </p>
                                </div>
                              </div>
                              <span className={`text-xs font-black shrink-0 ${isIn ? 'text-emerald-600' : 'text-amber-600'}`}>
                                {isIn ? '+' : '-'}{tx.quantity} {tx.itemUnit || ''}
                              </span>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ── TAB 2: ITEMS & STOCK ── */}
            {tab === 'items' && (
              <div className="space-y-4">
                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-wrap items-center gap-3">
                  <div className="relative flex-1 min-w-[220px]">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      value={itemSearch}
                      onChange={(e) => setItemSearch(e.target.value)}
                      placeholder="Search item name, code or location..."
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold focus:bg-white focus:border-emerald-500 outline-none"
                    />
                  </div>
                  <select
                    value={itemCatFilter}
                    onChange={(e) => setItemCatFilter(e.target.value)}
                    className="px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700"
                  >
                    <option value="ALL">All Categories</option>
                    {CATEGORY_KEYS.map((k) => (
                      <option key={k} value={k}>{CATEGORY_META[k].label}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setLowStockOnly((p) => !p)}
                    className={`px-3.5 py-2.5 rounded-xl border text-xs font-black flex items-center gap-1.5 cursor-pointer ${
                      lowStockOnly ? 'bg-rose-600 text-white border-rose-600' : 'bg-rose-50 text-rose-700 border-rose-200'
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5" /> Low Stock
                  </button>
                  <button
                    type="button"
                    onClick={openAddItem}
                    className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Item
                  </button>
                </div>

                {filteredItems.length === 0 ? (
                  <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-14 text-center">
                    <Boxes className="w-10 h-10 text-emerald-300 mx-auto mb-3" />
                    <p className="text-sm font-black text-slate-700">No inventory items found</p>
                    <button
                      type="button"
                      onClick={openAddItem}
                      className="mt-4 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-4 h-4" /> Add First Item
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {filteredItems.map((it) => {
                      const meta = CATEGORY_META[it.category] || CATEGORY_META.OTHER;
                      const avail = Number(it.availableQty) || 0;
                      const total = Math.max(avail, Number(it.totalQty) || 0, 1);
                      const min = Number(it.minStockAlert) || 0;
                      const isLow = avail <= min;
                      const pct = Math.min(100, Math.round((avail / total) * 100));
                      return (
                        <div
                          key={it.id}
                          className={`bg-white rounded-2xl border p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4 ${
                            isLow ? 'border-rose-300' : 'border-slate-200/80 hover:border-emerald-300'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className={`px-2 py-0.5 rounded-md text-[10px] font-black border ${meta.bg} ${meta.color} ${meta.border}`}>
                                  {meta.label}
                                </span>
                                <span className="font-mono text-[10px] font-bold text-slate-400">{it.code}</span>
                              </div>
                              <h4 className="text-sm font-black text-slate-900 mt-2 truncate">{it.name}</h4>
                              {it.location && (
                                <p className="text-[11px] font-semibold text-slate-400 flex items-center gap-1 mt-0.5">
                                  <MapPin className="w-3 h-3" /> {it.location}
                                </p>
                              )}
                            </div>
                            <div className="text-right shrink-0">
                              <div className={`text-2xl font-black leading-none ${isLow ? 'text-rose-600' : 'text-emerald-700'}`}>
                                {avail}
                              </div>
                              <div className="text-[10px] font-bold uppercase text-slate-400 mt-0.5">{it.unit}</div>
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            <div className="flex justify-between text-[11px] font-bold">
                              <span className={isLow ? 'text-rose-600' : 'text-slate-500'}>
                                {isLow ? `Low Stock (Min ${min})` : `Unit Price: ${inr(it.unitPrice)}`}
                              </span>
                              <span className="text-slate-900">{inr(avail * (Number(it.unitPrice) || 0))}</span>
                            </div>
                            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                              <div className={`h-full rounded-full ${isLow ? 'bg-rose-500' : meta.bar}`} style={{ width: `${pct}%` }} />
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setStockInItem(it);
                                setStockInForm({ quantity: '', unitPrice: String(it.unitPrice || 0), supplierName: '', billNumber: '', remarks: '', paymentMode: 'CASH', syncToExpense: true });
                              }}
                              className="flex-1 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[11px] font-black cursor-pointer"
                            >
                              + Restock
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setIssueItem(it);
                                setIssueForm({ quantity: '1', personName: '', department: '', remarks: '' });
                              }}
                              className="flex-1 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 text-[11px] font-black cursor-pointer"
                            >
                              Issue Out
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditItem(it)}
                              className="p-2 rounded-xl bg-slate-50 hover:bg-indigo-50 text-slate-500 hover:text-indigo-700 border border-slate-200 cursor-pointer"
                              title="Edit"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteItem(it)}
                              className="p-2 rounded-xl bg-slate-50 hover:bg-rose-50 text-slate-500 hover:text-rose-600 border border-slate-200 cursor-pointer"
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
              </div>
            )}

            {/* ── TAB 3: ISSUE & RETURN ── */}
            {tab === 'issue' && (
              <div className="space-y-4">
                <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                    {['ISSUED', 'RETURNED', 'DAMAGED', 'LOST', 'ALL'].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setTxStatusFilter(st)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-black cursor-pointer ${
                          txStatusFilter === st ? 'bg-amber-500 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('items')}
                    className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-black cursor-pointer"
                  >
                    + Issue from Stock
                  </button>
                </div>

                <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
                  {issuedTxns.length === 0 ? (
                    <div className="p-14 text-center text-sm font-bold text-slate-400">
                      No issued items matching this filter.
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {issuedTxns.map((tx) => (
                        <div key={tx.id} className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-slate-50/70">
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-black text-slate-900">{tx.itemName || 'Item'}</span>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-50 text-indigo-700 border border-indigo-200">
                                {tx.quantity} {tx.itemUnit || ''}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-black border ${
                                  tx.status === 'RETURNED'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : tx.status === 'ISSUED'
                                      ? 'bg-amber-50 text-amber-700 border-amber-200'
                                      : 'bg-rose-50 text-rose-700 border-rose-200'
                                }`}
                              >
                                {tx.status}
                              </span>
                            </div>
                            <p className="text-xs font-semibold text-slate-500">
                              Issued to <strong className="text-slate-800">{tx.personName || '—'}</strong>
                              {tx.department ? ` (${tx.department})` : ''} · {new Date(tx.createdAt).toLocaleString('en-IN')}
                            </p>
                          </div>
                          {tx.status === 'ISSUED' && (
                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleReturnStatus(tx, 'RETURNED')}
                                className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black flex items-center gap-1 cursor-pointer"
                              >
                                <RotateCcw className="w-3.5 h-3.5" /> Return
                              </button>
                              <button
                                type="button"
                                onClick={() => handleReturnStatus(tx, 'DAMAGED')}
                                className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 text-xs font-black cursor-pointer"
                              >
                                Damaged
                              </button>
                              <button
                                type="button"
                                onClick={() => handleReturnStatus(tx, 'LOST')}
                                className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-black cursor-pointer"
                              >
                                Lost
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ── PHASE 2 TABS: VENDORS, PURCHASE ORDERS, EXPENSES & ANALYTICS ── */}
            {tab === 'vendors' && <VendorsTab vendors={vendors} onRefresh={loadAll} />}
            {tab === 'po' && <PurchaseOrdersTab orders={purchaseOrders} vendors={vendors} items={items} onRefresh={loadAll} />}
            {tab === 'expenses' && <ExpensesAnalyticsTab expensesData={expensesData} analytics={deptAnalytics} onRefresh={loadAll} />}
            {tab === 'assets' && <FixedAssetsTab assets={assets} onRefresh={loadAll} />}
            {tab === 'uniforms' && <UniformBooksTab distributionsData={distributionsData} items={items} students={students} onRefresh={loadAll} />}

            {/* ── TAB 4: PURCHASES & REPORTS ── */}
            {tab === 'reports' && (
              <div className="space-y-5">
                <div className="rounded-3xl bg-gradient-to-r from-violet-700 via-purple-700 to-indigo-700 text-white p-5 shadow-md flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-violet-200">Purchases &amp; Stock Audit</p>
                    <h2 className="text-xl font-black mt-0.5">{purchaseTxns.length} Purchase Entries · Total Stock {inr(summary?.totalStockValue || 0)}</h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleExportCsv}
                      className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" /> Export CSV
                    </button>
                    <button
                      type="button"
                      onClick={handlePrintReport}
                      className="px-4 py-2 rounded-xl bg-white text-violet-800 hover:bg-violet-50 text-xs font-black flex items-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" /> Print A4
                    </button>
                  </div>
                </div>

                <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-100">
                    <h3 className="text-sm font-black text-slate-900">Purchase / Stock-In Register</h3>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-slate-50 border-b border-slate-200 text-[10.5px] font-black uppercase text-slate-500">
                        <tr>
                          <th className="px-4 py-3">Date</th>
                          <th className="px-4 py-3">Item</th>
                          <th className="px-4 py-3">Supplier</th>
                          <th className="px-4 py-3">Bill No</th>
                          <th className="px-4 py-3">Qty</th>
                          <th className="px-4 py-3 text-right">Total Cost</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {purchaseTxns.length === 0 ? (
                          <tr>
                            <td colSpan={6} className="px-4 py-12 text-center text-slate-400 font-semibold">
                              No purchases recorded yet.
                            </td>
                          </tr>
                        ) : (
                          purchaseTxns.map((tx) => (
                            <tr key={tx.id} className="hover:bg-slate-50">
                              <td className="px-4 py-3 font-semibold text-slate-600">{new Date(tx.createdAt).toLocaleDateString('en-IN')}</td>
                              <td className="px-4 py-3 font-black text-slate-900">{tx.itemName || '—'}</td>
                              <td className="px-4 py-3 font-semibold text-slate-600">{tx.supplierName || '—'}</td>
                              <td className="px-4 py-3 font-mono font-bold text-slate-500">{tx.billNumber || '—'}</td>
                              <td className="px-4 py-3 font-black text-emerald-600">+{tx.quantity} {tx.itemUnit || ''}</td>
                              <td className="px-4 py-3 text-right font-black text-slate-900">{inr(tx.totalCost)}</td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Add / Edit Item Modal */}
      {showItemModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-[#0E2666] to-indigo-700 text-white flex items-center justify-between">
              <h3 className="text-base font-black">{editingItem ? 'Edit Inventory Item' : 'Add New Inventory Item'}</h3>
              <button type="button" onClick={() => setShowItemModal(false)} className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={submitItem} className="p-6 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Item Name *</label>
                  <input required value={itemForm.name} onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })} placeholder="e.g., Whiteboard Markers (Blue)" className={inputCls} />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Category</label>
                  <select value={itemForm.category} onChange={(e) => setItemForm({ ...itemForm, category: e.target.value })} className={inputCls}>
                    {CATEGORY_KEYS.map((k) => <option key={k} value={k}>{CATEGORY_META[k].label}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Unit</label>
                  <input value={itemForm.unit} onChange={(e) => setItemForm({ ...itemForm, unit: e.target.value })} placeholder="pcs / box / kg / set" className={inputCls} />
                </div>
                {!editingItem && (
                  <div>
                    <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Opening Qty</label>
                    <input type="number" min={0} value={itemForm.openingQty} onChange={(e) => setItemForm({ ...itemForm, openingQty: e.target.value })} className={inputCls} />
                  </div>
                )}
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Min Alert Qty</label>
                  <input type="number" min={0} value={itemForm.minStockAlert} onChange={(e) => setItemForm({ ...itemForm, minStockAlert: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Unit Price (₹)</label>
                  <input type="number" min={0} value={itemForm.unitPrice} onChange={(e) => setItemForm({ ...itemForm, unitPrice: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Storage Location</label>
                  <input value={itemForm.location} onChange={(e) => setItemForm({ ...itemForm, location: e.target.value })} placeholder="e.g., Store Room A" className={inputCls} />
                </div>
              </div>
              <div className="pt-2 flex gap-2.5">
                <button type="button" onClick={() => setShowItemModal(false)} className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-bold cursor-pointer">Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 py-2.5 rounded-xl bg-[#0E2666] text-white text-sm font-black cursor-pointer">{saving ? 'Saving...' : editingItem ? 'Save Changes' : 'Add Item'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock In Modal */}
      {stockInItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center justify-between">
              <h3 className="text-base font-black">Restock — {stockInItem.name}</h3>
              <button type="button" onClick={() => setStockInItem(null)} className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={submitStockIn} className="p-6 space-y-3.5">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Quantity ({stockInItem.unit}) *</label>
                  <input type="number" min={1} required value={stockInForm.quantity} onChange={(e) => setStockInForm({ ...stockInForm, quantity: e.target.value })} className={inputCls} />
                </div>
                <div>
                  <label className="block text-[10px] font-black uppercase text-slate-400 mb-1">Unit Price (₹)</label>
                  <input type="number" min={0} value={stockInForm.unitPrice} onChange={(e) => setStockInForm({ ...stockInForm, unitPrice: e.target.value })} className={inputCls} />
                </div>
              </div>
              <input value={stockInForm.supplierName} onChange={(e) => setStockInForm({ ...stockInForm, supplierName: e.target.value })} placeholder="Supplier Name" className={inputCls} />
              <div className="grid grid-cols-2 gap-3">
                <input value={stockInForm.billNumber} onChange={(e) => setStockInForm({ ...stockInForm, billNumber: e.target.value })} placeholder="Bill / Invoice Number" className={inputCls} />
                <select value={stockInForm.paymentMode} onChange={(e) => setStockInForm({ ...stockInForm, paymentMode: e.target.value })} className={inputCls}>
                  <option value="CASH">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                  <option value="CHEQUE">Cheque</option>
                  <option value="CARD">Card</option>
                </select>
              </div>
              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-indigo-50 border border-indigo-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={stockInForm.syncToExpense}
                  onChange={(e) => setStockInForm({ ...stockInForm, syncToExpense: e.target.checked })}
                  className="w-4 h-4 accent-indigo-700"
                />
                <span className="text-xs font-black text-indigo-900">Sync purchase to School Expenses ledger</span>
              </label>
              <div className="pt-2 flex gap-2.5">
                <button type="button" onClick={() => setStockInItem(null)} className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-bold cursor-pointer">Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-black cursor-pointer">{saving ? 'Saving...' : 'Add Stock'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Issue Item Modal */}
      {issueItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-amber-500 to-orange-600 text-white flex items-center justify-between">
              <h3 className="text-base font-black">Issue Item — {issueItem.name}</h3>
              <button type="button" onClick={() => setIssueItem(null)} className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={submitIssue} className="p-6 space-y-3.5">
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-3 py-2 text-xs font-bold text-amber-800">
                Available in stock: <strong>{issueItem.availableQty} {issueItem.unit}</strong>
              </div>
              <input type="number" min={1} max={issueItem.availableQty} required value={issueForm.quantity} onChange={(e) => setIssueForm({ ...issueForm, quantity: e.target.value })} placeholder="Quantity" className={inputCls} />
              <input required value={issueForm.personName} onChange={(e) => setIssueForm({ ...issueForm, personName: e.target.value })} placeholder="Recipient Name (Teacher / Staff / Student) *" className={inputCls} />
              <input value={issueForm.department} onChange={(e) => setIssueForm({ ...issueForm, department: e.target.value })} placeholder="Department / Class (e.g., Science Lab, 10th-A)" className={inputCls} />
              <div className="pt-2 flex gap-2.5">
                <button type="button" onClick={() => setIssueItem(null)} className="flex-1 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-bold cursor-pointer">Cancel</button>
                <button type="submit" disabled={saving} className="flex-1 py-2.5 rounded-xl bg-amber-500 text-white text-sm font-black cursor-pointer">{saving ? 'Issuing...' : 'Confirm Issue'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default InventoryPage;
