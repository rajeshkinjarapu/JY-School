import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Hotel,
  BedDouble,
  Plus,
  RefreshCw,
  Search,
  ArrowRightLeft,
  LogOut,
  X,
  CheckCircle2,
  Users,
  Building2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { PageHeader } from '../../components/UI/PageHeader';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import api from '../../api/axios';
import { HostelNav } from './HostelNav';

const unwrap = (res: any) => (res?.data?.data !== undefined ? res.data.data : res?.data);

const STATUS_STYLE: Record<string, string> = {
  ACTIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  CHECKED_OUT: 'bg-slate-100 text-slate-600 border-slate-200',
  TRANSFERRED: 'bg-sky-50 text-sky-700 border-sky-200',
};

export const HostelAllocationsPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [hostels, setHostels] = useState<any[]>([]);
  const [allocations, setAllocations] = useState<any[]>([]);
  const [hostelFilter, setHostelFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('ACTIVE');
  const [search, setSearch] = useState('');

  const [checkoutRow, setCheckoutRow] = useState<any | null>(null);
  const [checkoutDate, setCheckoutDate] = useState(new Date().toISOString().slice(0, 10));
  const [refundDeposit, setRefundDeposit] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [hostelRes, allocRes] = await Promise.all([
        api.get('/api/hostel/hostels').catch(() => null),
        api.get('/api/hostel/allocations').catch(() => null),
      ]);
      setHostels(unwrap(hostelRes) || []);
      setAllocations(unwrap(allocRes) || []);
    } catch {
      toast.error('Failed to load allocations');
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
    return allocations.filter((a) => {
      if (hostelFilter && a.hostelId !== hostelFilter) return false;
      if (statusFilter && a.status !== statusFilter) return false;
      if (q) {
        const name = (a.student?.user?.name || '').toLowerCase();
        const roll = (a.student?.rollNo || '').toLowerCase();
        const room = (a.room?.roomNumber || '').toLowerCase();
        if (!name.includes(q) && !roll.includes(q) && !room.includes(q)) return false;
      }
      return true;
    });
  }, [allocations, hostelFilter, statusFilter, search]);

  const activeCount = allocations.filter((a) => a.status === 'ACTIVE').length;
  const checkedOutCount = allocations.filter((a) => a.status === 'CHECKED_OUT').length;
  const totalRent = allocations
    .filter((a) => a.status === 'ACTIVE')
    .reduce((sum, a) => sum + (Number(a.monthlyRent) || 0), 0);

  const handleCheckout = async () => {
    if (!checkoutRow) return;
    setSaving(true);
    try {
      await api.post('/api/hostel/allocations/checkout', {
        allocationId: checkoutRow.id,
        checkOutDate: checkoutDate,
        depositRefunded: refundDeposit,
      });
      toast.success('Student checked out successfully');
      setCheckoutRow(null);
      await load();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to check out');
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    'px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 focus:outline-none focus:border-violet-500 focus:bg-white';

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#EEF2FA] via-[#F5F7FC] to-[#F8FAFC] text-slate-800 pb-14">
      <PageHeader
        title="Hostel Allocations"
        icon={<BedDouble className="w-5 h-5" />}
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
              to="/hostel/allocations/new"
              className="px-4 py-2 rounded-xl bg-white text-violet-700 hover:bg-violet-50 text-xs font-black shadow-sm flex items-center gap-1.5 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Allocate Student</span>
            </Link>
          </div>
        }
      />
      <HostelNav />

      <div className="w-full px-4 sm:px-6 lg:px-8 pt-5 space-y-5">
        {/* Violet KPI Banner */}
        <div className="rounded-3xl bg-gradient-to-r from-violet-700 via-purple-700 to-indigo-700 text-white p-5 shadow-[0_14px_35px_-18px_rgba(124,58,237,0.55)] grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Active Stays', value: activeCount, icon: Users },
            { label: 'Hostel Blocks', value: hostels.length, icon: Building2 },
            { label: 'Checked Out', value: checkedOutCount, icon: LogOut },
            { label: 'Monthly Rent', value: `₹${totalRent.toLocaleString('en-IN')}`, icon: BedDouble },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className="rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 px-4 py-3">
                <Icon className="w-4 h-4 text-violet-200 mb-1" />
                <div className="text-xl sm:text-2xl font-black leading-none">{k.value}</div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-violet-100/85 mt-1">{k.label}</div>
              </div>
            );
          })}
        </div>

        {/* Filter Bar */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
            {[
              { key: 'ACTIVE', label: 'Active' },
              { key: 'CHECKED_OUT', label: 'Checked Out' },
              { key: '', label: 'All' },
            ].map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => setStatusFilter(s.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all cursor-pointer ${
                  statusFilter === s.key ? 'bg-violet-600 text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
          <select value={hostelFilter} onChange={(e) => setHostelFilter(e.target.value)} className={inputCls}>
            <option value="">All Hostels</option>
            {hostels.map((h) => (
              <option key={h.id} value={h.id}>{h.name}</option>
            ))}
          </select>
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student, roll no or room..."
              className={`${inputCls} w-full pl-9`}
            />
          </div>
          <span className="text-xs font-bold text-slate-400">
            Showing <span className="text-slate-900 font-black">{filtered.length}</span>
          </span>
        </div>

        {/* Allocations Card Grid */}
        {loading && allocations.length === 0 ? (
          <div className="py-16 bg-white rounded-3xl border border-slate-200"><LoadingSpinner size="lg" /></div>
        ) : filtered.length === 0 ? (
          <div className="py-16 bg-white rounded-3xl border border-slate-200 text-center">
            <Hotel className="w-8 h-8 text-violet-300 mx-auto mb-2" />
            <p className="text-sm font-black text-slate-700">No allocations found</p>
            <Link
              to="/hostel/allocations/new"
              className="inline-flex mt-3 items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-black"
            >
              <Plus className="w-3.5 h-3.5" /> Allocate Student
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filtered.map((a) => (
              <div
                key={a.id}
                className="bg-white border border-slate-200/80 hover:border-violet-300 rounded-2xl p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-violet-100 to-purple-100 text-violet-800 font-black text-sm flex items-center justify-center shrink-0">
                      {String(a.student?.user?.name || 'S').charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-sm font-black text-slate-900 truncate">{a.student?.user?.name || '—'}</h4>
                      <p className="text-xs font-semibold text-slate-400">
                        Roll {a.student?.rollNo || '—'}
                        {a.student?.class ? ` · ${a.student.class.name}-${a.student.class.section}` : ''}
                      </p>
                    </div>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border shrink-0 ${STATUS_STYLE[a.status] || STATUS_STYLE.CHECKED_OUT}`}>
                    {String(a.status || '').replace('_', ' ')}
                  </span>
                </div>

                <div className="rounded-xl bg-slate-50 border border-slate-100 p-3 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <p className="text-[10px] font-bold uppercase text-slate-400">Hostel</p>
                    <p className="font-bold text-slate-800 truncate">{a.hostel?.name || '—'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase text-slate-400">Room / Bed</p>
                    <p className="font-bold text-violet-700">Room {a.room?.roomNumber || '—'} · {a.bed?.bedNumber || '—'}</p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase text-slate-400">Since</p>
                    <p className="font-bold text-slate-700">
                      {a.checkInDate ? new Date(a.checkInDate).toLocaleDateString('en-IN') : '—'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase text-slate-400">Monthly Rent</p>
                    <p className="font-black text-slate-900">₹{(a.monthlyRent ?? 0).toLocaleString('en-IN')}</p>
                  </div>
                </div>

                {a.status === 'ACTIVE' && (
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/hostel/allocations/transfer/${a.id}`}
                      className="flex-1 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-black flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5" /> Transfer
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setCheckoutRow(a);
                        setCheckoutDate(new Date().toISOString().slice(0, 10));
                        setRefundDeposit(false);
                      }}
                      className="flex-1 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-black flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Check Out
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Check-out drawer */}
      {checkoutRow && (
        <>
          <div className="fixed inset-0 bg-blue-950/40 backdrop-blur-xs z-40" onClick={() => setCheckoutRow(null)} />
          <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-white shadow-2xl border-l border-slate-200 p-6 overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                <LogOut className="w-5 h-5 text-rose-600" /> Check Out Student
              </h3>
              <button
                type="button"
                onClick={() => setCheckoutRow(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 mb-5">
              <p className="text-sm font-black text-slate-900">{checkoutRow.student?.user?.name}</p>
              <p className="text-xs font-semibold text-slate-500 mt-0.5">
                {checkoutRow.hostel?.name} · Room {checkoutRow.room?.roomNumber} · {checkoutRow.bed?.bedNumber}
              </p>
            </div>
            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
              Check-out Date
            </label>
            <input
              type="date"
              value={checkoutDate}
              onChange={(e) => setCheckoutDate(e.target.value)}
              className="w-full mb-4 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-700 focus:outline-none focus:border-violet-400 focus:bg-white"
            />
            <label className="flex items-center gap-2 mb-6 cursor-pointer">
              <input
                type="checkbox"
                checked={refundDeposit}
                onChange={(e) => setRefundDeposit(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-violet-600 focus:ring-violet-500"
              />
              <span className="text-sm font-semibold text-slate-700">Deposit refunded</span>
            </label>
            <button
              type="button"
              disabled={saving}
              onClick={handleCheckout}
              className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-sm font-black flex items-center justify-center gap-2 cursor-pointer"
            >
              {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
              Confirm Check Out
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default HostelAllocationsPage;
