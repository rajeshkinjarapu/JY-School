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
  Filter,
  X,
  CheckCircle2,
} from 'lucide-react';
import { PageHeader } from '../../components/UI/PageHeader';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import api from '../../api/axios';
import { HostelNav } from './HostelNav';
import toast from 'react-hot-toast';

const unwrap = (res: any) => (res?.data?.data !== undefined ? res.data.data : res?.data);

const statusStyle: Record<string, string> = {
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

  // Check-out drawer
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

  return (
    <div className="min-h-screen bg-[#F4F7FC] text-slate-800 pb-12">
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
              className="px-4 py-2 rounded-xl bg-white text-indigo-700 hover:bg-indigo-50 text-xs font-black shadow-sm flex items-center gap-1.5 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Allocate Student</span>
            </Link>
          </div>
        }
      />
      <HostelNav />

      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="grid grid-cols-1 lg:grid-cols-[280px_1fr] gap-5">
          {/* Left: filters */}
          <aside className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs h-fit lg:sticky lg:top-4">
            <div className="flex items-center gap-2 mb-4">
              <Filter className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-black text-slate-900">Filters</h3>
            </div>

            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
              Hostel Block
            </label>
            <select
              value={hostelFilter}
              onChange={(e) => setHostelFilter(e.target.value)}
              className="w-full mb-4 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-700 focus:outline-none focus:border-indigo-400 focus:bg-white"
            >
              <option value="">All Hostels</option>
              {hostels.map((h) => (
                <option key={h.id} value={h.id}>{h.name}</option>
              ))}
            </select>

            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
              Status
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full mb-4 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-700 focus:outline-none focus:border-indigo-400 focus:bg-white"
            >
              <option value="ACTIVE">Active</option>
              <option value="CHECKED_OUT">Checked Out</option>
              <option value="">All</option>
            </select>

            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-400 mb-1.5">
              Search
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Name, roll no, room..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-700 focus:outline-none focus:border-indigo-400 focus:bg-white"
              />
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400">Showing</span>
              <span className="text-sm font-black text-slate-900">{filtered.length}</span>
            </div>
          </aside>

          {/* Right: table */}
          <section className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
            {loading && allocations.length === 0 ? (
              <div className="py-16"><LoadingSpinner size="lg" /></div>
            ) : filtered.length === 0 ? (
              <div className="py-16 text-center">
                <Hotel className="w-7 h-7 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-bold text-slate-500">No allocations found</p>
                <Link
                  to="/hostel/allocations/new"
                  className="inline-flex mt-3 items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black"
                >
                  <Plus className="w-3.5 h-3.5" /> Allocate Student
                </Link>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-black uppercase tracking-wider text-slate-500">
                      <th className="px-4 py-3">Student</th>
                      <th className="px-4 py-3">Class</th>
                      <th className="px-4 py-3">Hostel</th>
                      <th className="px-4 py-3">Room / Bed</th>
                      <th className="px-4 py-3">Since</th>
                      <th className="px-4 py-3">Rent</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filtered.map((a) => (
                      <tr key={a.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-4 py-3">
                          <div className="text-sm font-bold text-slate-800">{a.student?.user?.name || '—'}</div>
                          <div className="text-xs font-semibold text-slate-400">Roll {a.student?.rollNo || '—'}</div>
                        </td>
                        <td className="px-4 py-3 text-sm font-semibold text-slate-600">
                          {a.student?.class ? `${a.student.class.name}-${a.student.class.section}` : '—'}
                        </td>
                        <td className="px-4 py-3 text-sm font-semibold text-slate-600">{a.hostel?.name || '—'}</td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1 text-sm font-bold text-slate-700">
                            <BedDouble className="w-3.5 h-3.5 text-indigo-500" />
                            Room {a.room?.roomNumber || '—'} · {a.bed?.bedNumber || '—'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-sm font-semibold text-slate-600">
                          {a.checkInDate ? new Date(a.checkInDate).toLocaleDateString('en-IN') : '—'}
                        </td>
                        <td className="px-4 py-3 text-sm font-bold text-slate-700">
                          ₹{(a.monthlyRent ?? 0).toLocaleString('en-IN')}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`px-2.5 py-1 rounded-full text-[11px] font-black border ${statusStyle[a.status] || statusStyle.CHECKED_OUT}`}>
                            {String(a.status || '').replace('_', ' ')}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-1.5">
                            {a.status === 'ACTIVE' && (
                              <>
                                <Link
                                  to={`/hostel/allocations/transfer/${a.id}`}
                                  title="Transfer room"
                                  className="p-1.5 rounded-lg text-sky-600 hover:bg-sky-50 transition-colors"
                                >
                                  <ArrowRightLeft className="w-4 h-4" />
                                </Link>
                                <button
                                  type="button"
                                  title="Check out"
                                  onClick={() => {
                                    setCheckoutRow(a);
                                    setCheckoutDate(new Date().toISOString().slice(0, 10));
                                    setRefundDeposit(false);
                                  }}
                                  className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                                >
                                  <LogOut className="w-4 h-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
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
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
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
              className="w-full mb-4 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-700 focus:outline-none focus:border-indigo-400 focus:bg-white"
            />

            <label className="flex items-center gap-2 mb-6 cursor-pointer">
              <input
                type="checkbox"
                checked={refundDeposit}
                onChange={(e) => setRefundDeposit(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-sm font-semibold text-slate-700">Deposit refunded</span>
            </label>

            <button
              type="button"
              disabled={saving}
              onClick={handleCheckout}
              className="w-full py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-sm font-black flex items-center justify-center gap-2 transition-colors cursor-pointer"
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
