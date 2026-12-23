import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Hotel,
  Users,
  BedDouble,
  DoorOpen,
  CalendarCheck2,
  UtensilsCrossed,
  MessageSquareWarning,
  ArrowUpRight,
  RefreshCw,
  Clock,
  Building2,
  Plus,
  X,
  CheckCircle2,
  Sparkles,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { PageHeader } from '../../components/UI/PageHeader';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import api from '../../api/axios';
import { HostelNav } from './HostelNav';
import { useModuleVisuals } from '../../contexts/GlobalVisualsContext';

const unwrap = (res: any) => (res?.data?.data !== undefined ? res.data.data : res?.data);

const MEAL_META: Record<string, { label: string; bar: string; badge: string }> = {
  BREAKFAST: { label: 'Breakfast', bar: 'bg-amber-500', badge: 'bg-amber-50 text-amber-700 border-amber-200' },
  LUNCH: { label: 'Lunch', bar: 'bg-emerald-500', badge: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  SNACKS: { label: 'Snacks', bar: 'bg-sky-500', badge: 'bg-sky-50 text-sky-700 border-sky-200' },
  DINNER: { label: 'Dinner', bar: 'bg-indigo-500', badge: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
};

export const HostelDashboardPage: React.FC = () => {
  const { getCustomUrl } = useModuleVisuals('hostel');
  const [loading, setLoading] = useState(true);
  const [hostels, setHostels] = useState<any[]>([]);
  const [allocations, setAllocations] = useState<any[]>([]);
  const [pendingPasses, setPendingPasses] = useState<any[]>([]);
  const [activePasses, setActivePasses] = useState<any[]>([]);
  const [complaints, setComplaints] = useState<any[]>([]);
  const [messStats, setMessStats] = useState<any>(null);

  const [showAddBlock, setShowAddBlock] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newBlock, setNewBlock] = useState({
    name: '',
    type: 'BOYS',
    capacity: '100',
    totalFloors: '2',
    contactNumber: '',
    address: '',
  });

  const [addRoomHostel, setAddRoomHostel] = useState<any | null>(null);
  const [creatingRoom, setCreatingRoom] = useState(false);
  const [newRoom, setNewRoom] = useState({
    roomNumber: '',
    floor: '1',
    roomType: 'NON_AC',
    capacity: '4',
    rentPerBed: '0',
    hasAttachedBathroom: false,
  });

  const load = async () => {
    setLoading(true);
    try {
      const [hostelRes, allocRes, pendingRes, activeRes, compRes, messRes] = await Promise.all([
        api.get('/api/hostel/hostels').catch(() => null),
        api.get('/api/hostel/allocations', { params: { status: 'ACTIVE' } }).catch(() => null),
        api.get('/api/hostel/gate-passes', { params: { status: 'PENDING' } }).catch(() => null),
        api.get('/api/hostel/gate-passes/active').catch(() => null),
        api.get('/api/hostel/complaints').catch(() => null),
        api.get('/api/hostel/mess/stats/today').catch(() => null),
      ]);
      setHostels(unwrap(hostelRes) || []);
      setAllocations(unwrap(allocRes) || []);
      setPendingPasses(unwrap(pendingRes) || []);
      setActivePasses(unwrap(activeRes) || []);
      setComplaints(unwrap(compRes) || []);
      setMessStats(unwrap(messRes) || null);
    } catch {
      toast.error('Failed to load hostel summary');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreateBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBlock.name.trim()) {
      toast.error('Hostel block name is required');
      return;
    }
    setCreating(true);
    try {
      await api.post('/api/hostel/hostels', {
        name: newBlock.name.trim(),
        type: newBlock.type,
        capacity: Math.max(1, Number(newBlock.capacity) || 100),
        totalFloors: Math.max(1, Number(newBlock.totalFloors) || 1),
        contactNumber: newBlock.contactNumber.trim() || undefined,
        address: newBlock.address.trim() || undefined,
      });
      toast.success('Hostel block created!');
      setShowAddBlock(false);
      setNewBlock({ name: '', type: 'BOYS', capacity: '100', totalFloors: '2', contactNumber: '', address: '' });
      load();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create hostel block');
    } finally {
      setCreating(false);
    }
  };

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!addRoomHostel || !newRoom.roomNumber.trim()) {
      toast.error('Room number is required');
      return;
    }
    setCreatingRoom(true);
    try {
      const cap = Math.max(1, Number(newRoom.capacity) || 4);
      await api.post('/api/hostel/rooms', {
        hostelId: addRoomHostel.id,
        roomNumber: newRoom.roomNumber.trim(),
        floor: Math.max(0, Number(newRoom.floor) || 1),
        roomType: newRoom.roomType,
        capacity: cap,
        rentPerBed: Math.max(0, Number(newRoom.rentPerBed) || 0),
        hasAttachedBathroom: newRoom.hasAttachedBathroom,
      });
      toast.success(`Room ${newRoom.roomNumber.trim()} created with ${cap} beds (B1–B${cap})!`);
      setAddRoomHostel(null);
      setNewRoom({ roomNumber: '', floor: '1', roomType: 'NON_AC', capacity: '4', rentPerBed: '0', hasAttachedBathroom: false });
      load();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create room (check duplicate room number)');
    } finally {
      setCreatingRoom(false);
    }
  };

  if (loading && hostels.length === 0 && allocations.length === 0) {
    return <LoadingSpinner size="lg" className="h-[70vh]" />;
  }

  const totalRooms = hostels.reduce((sum, h) => sum + (h?._count?.rooms || 0), 0);
  const totalCapacity = hostels.reduce((sum, h) => sum + (Number(h?.capacity) || 0), 0);
  const activeStudents = allocations.length;
  const occupancyPct = totalCapacity > 0 ? Math.min(100, Math.round((activeStudents / totalCapacity) * 100)) : 0;
  const openComplaints = complaints.filter((c) => c.status === 'OPEN' || c.status === 'IN_PROGRESS').length;
  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference - (occupancyPct / 100) * ringCircumference;

  const moduleCards = [
    {
      visualKey: 'allocations',
      title: 'Allocations',
      subtitle: 'Rooms, beds & student transfers',
      badge: `${activeStudents} Active`,
      icon: BedDouble,
      gradient: 'from-violet-600 to-purple-600',
      soft: 'bg-violet-50 text-violet-700 border-violet-200',
      to: '/hostel/allocations',
    },
    {
      visualKey: 'attendance',
      title: 'Roll Call',
      subtitle: 'Morning & evening attendance',
      badge: 'Daily',
      icon: CalendarCheck2,
      gradient: 'from-emerald-600 to-teal-600',
      soft: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      to: '/hostel/attendance',
    },
    {
      visualKey: 'mess',
      title: 'Mess (QR)',
      subtitle: 'Live QR scan, plans & menu',
      badge: messStats?.activeMeal ? `${messStats.activeMeal} LIVE` : 'QR Ready',
      icon: UtensilsCrossed,
      gradient: 'from-amber-500 to-orange-600',
      soft: 'bg-amber-50 text-amber-700 border-amber-200',
      to: '/hostel/mess',
    },
    {
      visualKey: 'complaints',
      title: 'Complaints',
      subtitle: 'Student food & room tickets',
      badge: `${openComplaints} Open`,
      icon: MessageSquareWarning,
      gradient: 'from-rose-600 to-pink-600',
      soft: 'bg-rose-50 text-rose-700 border-rose-200',
      to: '/hostel/complaints',
    },
    {
      visualKey: 'gate-pass',
      title: 'Gate Pass',
      subtitle: 'Outpass approvals & live tracking',
      badge: `${pendingPasses.length} Pending`,
      icon: DoorOpen,
      gradient: 'from-sky-600 to-cyan-600',
      soft: 'bg-sky-50 text-sky-700 border-sky-200',
      to: '/hostel/gate-pass',
    },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#EEF2FA] via-[#F5F7FC] to-[#F8FAFC] text-slate-800 pb-14">
      <PageHeader
        title="Hostel & Mess"
        icon={<Hotel className="w-5 h-5" />}
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddBlock(true)}
              className="px-3.5 py-2 rounded-xl bg-white text-[#0E2666] hover:bg-indigo-50 text-xs font-black flex items-center gap-1.5 shadow-sm transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Block</span>
            </button>
            <button
              type="button"
              onClick={load}
              disabled={loading}
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        }
      />

      <HostelNav />

      <div className="w-full px-4 sm:px-6 lg:px-8 pt-5 space-y-6">
        {/* Hero Command Banner */}
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0E2666] via-[#17337C] to-[#1E40AF] text-white p-6 sm:p-7 shadow-[0_18px_45px_-20px_rgba(14,38,102,0.55)]">
          <div className="pointer-events-none absolute -top-24 -right-20 w-72 h-72 rounded-full bg-cyan-400/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 left-1/3 w-64 h-64 rounded-full bg-indigo-400/20 blur-3xl" />

          <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              {/* Occupancy Ring Gauge */}
              <div className="relative w-24 h-24 shrink-0">
                <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
                  <circle cx="48" cy="48" r={ringRadius} fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="8" />
                  <circle
                    cx="48"
                    cy="48"
                    r={ringRadius}
                    fill="none"
                    stroke="#38BDF8"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className="transition-all duration-700"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-xl font-black leading-none">{occupancyPct}%</span>
                  <span className="text-[9px] font-bold uppercase tracking-wider text-sky-200 mt-1">Occupied</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 border border-white/20 text-[10px] font-black uppercase tracking-wider">
                  <Sparkles className="w-3 h-3 text-amber-300" />
                  Residential Campus Command Center
                </div>
                <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
                  {activeStudents} <span className="text-sky-200 font-bold text-lg">/ {totalCapacity || 0} Beds Filled</span>
                </h2>
                <p className="text-xs sm:text-sm font-medium text-indigo-100/90">
                  {hostels.length} Hostel Blocks · {totalRooms} Rooms · {openComplaints} Open Complaints
                </p>
              </div>
            </div>

            {/* Hero Mini KPIs */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                { label: 'Blocks', value: hostels.length, icon: Building2, color: 'text-indigo-200' },
                { label: 'Staying', value: activeStudents, icon: Users, color: 'text-emerald-300' },
                { label: 'Out Now', value: activePasses.length, icon: DoorOpen, color: 'text-sky-300' },
                { label: 'Pending', value: pendingPasses.length, icon: Clock, color: 'text-amber-300' },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={stat.label}
                    className="rounded-2xl bg-white/10 backdrop-blur-sm border border-white/15 px-4 py-3 min-w-[100px]"
                  >
                    <Icon className={`w-4 h-4 ${stat.color} mb-1.5`} />
                    <div className="text-2xl font-black leading-none">{stat.value}</div>
                    <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-100/80 mt-1">
                      {stat.label}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* 5 Interactive Module Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {moduleCards.map((item) => {
            const Icon = item.icon;
            const customUrl = getCustomUrl(item.visualKey);
            if (customUrl) {
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  title={item.title}
                  className="group relative overflow-hidden bg-white border border-slate-200/80 hover:border-indigo-300 rounded-3xl shadow-xs hover:shadow-xl hover:-translate-y-1 transition-all min-h-[156px]"
                >
                  <img
                    src={customUrl}
                    alt={item.title}
                    decoding="async"
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </Link>
              );
            }
            return (
              <Link
                key={item.to}
                to={item.to}
                className="group bg-white border border-slate-200/80 hover:border-indigo-300 rounded-3xl p-5 shadow-[0_6px_22px_-12px_rgba(15,23,42,0.14)] hover:shadow-xl hover:-translate-y-1 transition-all flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${item.gradient} text-white flex items-center justify-center shadow-md group-hover:scale-105 transition-transform`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${item.soft}`}>
                    {item.badge}
                  </span>
                </div>
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <h3 className="text-base font-black text-slate-900 group-hover:text-indigo-700 transition-colors">
                      {item.title}
                    </h3>
                    <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-600 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </div>
                  <p className="text-xs font-medium text-slate-500 mt-1">{item.subtitle}</p>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Live Operations Bento Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Pending Gate Pass Approvals */}
          <div className="bg-white border border-slate-200/80 rounded-3xl shadow-[0_8px_28px_-14px_rgba(15,23,42,0.12)] overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-amber-50/70 to-white">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
                  <Clock className="w-4 h-4" />
                </span>
                <h3 className="text-sm font-black text-slate-900">Pending Outpasses</h3>
              </div>
              <Link to="/hostel/gate-pass" className="text-xs font-black text-indigo-600 hover:underline">
                View all →
              </Link>
            </div>
            {pendingPasses.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center py-10 px-4 text-center">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mb-2" />
                <p className="text-xs font-bold text-slate-500">All caught up! No pending approvals.</p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {pendingPasses.slice(0, 5).map((p) => (
                  <li key={p.id} className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{p.student?.user?.name || 'Student'}</p>
                      <p className="text-[11px] font-semibold text-slate-400">
                        {p.student?.class ? `${p.student.class.name}-${p.student.class.section}` : '—'} · {p.passType || 'LEAVE'}
                      </p>
                    </div>
                    <span className="shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-50 text-amber-700 border border-amber-200">
                      PENDING
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Students Currently Out */}
          <div className="bg-white border border-slate-200/80 rounded-3xl shadow-[0_8px_28px_-14px_rgba(15,23,42,0.12)] overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-sky-50/70 to-white">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
                  <DoorOpen className="w-4 h-4" />
                </span>
                <h3 className="text-sm font-black text-slate-900">Students Currently Out</h3>
              </div>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-sky-100 text-sky-700">
                {activePasses.length} Out
              </span>
            </div>
            {activePasses.length === 0 ? (
              <div className="flex-1 flex flex-col items-center justify-center py-10 px-4 text-center">
                <Hotel className="w-8 h-8 text-sky-400 mb-2" />
                <p className="text-xs font-bold text-slate-500">Everyone is safely inside the hostel.</p>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {activePasses.slice(0, 5).map((p) => (
                  <li key={p.id} className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-slate-50/70">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">{p.student?.user?.name || 'Student'}</p>
                      <p className="text-[11px] font-semibold text-slate-400">
                        {p.hostel?.name || '—'} · Out since{' '}
                        {p.actualOutTime
                          ? new Date(p.actualOutTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
                          : '—'}
                      </p>
                    </div>
                    <span className="shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-sky-50 text-sky-700 border border-sky-200">
                      OUT
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Today's Mess Live Pulse */}
          <div className="bg-white border border-slate-200/80 rounded-3xl shadow-[0_8px_28px_-14px_rgba(15,23,42,0.12)] overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-orange-50/70 to-white">
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-xl bg-orange-100 text-orange-700 flex items-center justify-center">
                  <UtensilsCrossed className="w-4 h-4" />
                </span>
                <h3 className="text-sm font-black text-slate-900">Today&apos;s Mess Pulse</h3>
              </div>
              <Link to="/hostel/mess" className="text-xs font-black text-indigo-600 hover:underline">
                Open Mess →
              </Link>
            </div>
            <div className="p-5 space-y-3.5">
              {(['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER'] as const).map((meal) => {
                const meta = MEAL_META[meal];
                const served = messStats?.counts?.[meal] ?? 0;
                const eligible = messStats?.eligible?.[meal] ?? 0;
                const pct = eligible > 0 ? Math.min(100, Math.round((served / eligible) * 100)) : 0;
                const isLive = messStats?.activeMeal === meal;
                return (
                  <div key={meal} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-black border ${meta.badge}`}>
                          {meta.label}
                        </span>
                        {isLive && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-black text-emerald-600">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            LIVE
                          </span>
                        )}
                      </div>
                      <span className="font-black text-slate-800">
                        {served} <span className="text-slate-400 font-bold">/ {eligible}</span>
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div className={`h-full rounded-full transition-all duration-500 ${meta.bar}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Hostel Blocks Showcase */}
        <div className="bg-white border border-slate-200/80 rounded-3xl shadow-[0_8px_28px_-14px_rgba(15,23,42,0.12)] overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                <Building2 className="w-5 h-5" />
              </span>
              <div>
                <h3 className="text-base font-black text-slate-900">Hostel Blocks</h3>
                <p className="text-[11px] font-semibold text-slate-400">Live room &amp; bed occupancy across campus</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowAddBlock(true)}
              className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" /> Add Hostel Block
            </button>
          </div>

          {hostels.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-3">
                <Building2 className="w-7 h-7" />
              </div>
              <p className="text-sm font-black text-slate-800">No hostel blocks added yet</p>
              <p className="text-xs font-medium text-slate-400 mt-1 max-w-md mx-auto">
                Start by creating your Boys / Girls hostel block, then add rooms &amp; beds to allocate students.
              </p>
              <button
                type="button"
                onClick={() => setShowAddBlock(true)}
                className="mt-4 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0E2666] to-indigo-600 text-white text-xs font-black inline-flex items-center gap-1.5 shadow-md cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Create First Hostel Block
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
              {hostels.map((h) => {
                const cap = Number(h.capacity) || 0;
                const count = h._count?.allocations ?? 0;
                const pct = cap > 0 ? Math.min(100, Math.round((count / cap) * 100)) : 0;
                return (
                  <div
                    key={h.id}
                    className="group rounded-2xl border border-slate-200 bg-gradient-to-br from-white to-slate-50/70 p-5 hover:border-indigo-300 hover:shadow-md transition-all"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h4 className="text-sm font-black text-slate-900 truncate">{h.name}</h4>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-indigo-50 text-indigo-700 border border-indigo-200 uppercase">
                        {h.type || 'HOSTEL'}
                      </span>
                    </div>
                    {h.warden?.user?.name && (
                      <p className="text-[11px] font-semibold text-slate-500 mt-1">
                        Warden: {h.warden.user.name}
                      </p>
                    )}
                    <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-xl bg-white border border-slate-100 py-2">
                        <p className="text-lg font-black text-slate-900">{h._count?.rooms ?? 0}</p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase">Rooms</p>
                      </div>
                      <div className="rounded-xl bg-white border border-slate-100 py-2">
                        <p className="text-lg font-black text-emerald-600">{count}</p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase">Students</p>
                      </div>
                      <div className="rounded-xl bg-white border border-slate-100 py-2">
                        <p className="text-lg font-black text-indigo-700">{cap}</p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase">Capacity</p>
                      </div>
                    </div>
                    <div className="mt-3">
                      <div className="flex justify-between text-[10px] font-bold text-slate-500 mb-1">
                        <span>Occupancy</span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-2 rounded-full bg-slate-200/70 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${pct >= 90 ? 'bg-rose-500' : 'bg-indigo-600'}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAddRoomHostel(h);
                        setNewRoom({ roomNumber: '', floor: '1', roomType: 'NON_AC', capacity: '4', rentPerBed: '0', hasAttachedBathroom: false });
                      }}
                      className="mt-4 w-full py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-black flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Room &amp; Beds
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Add Room Modal */}
      {addRoomHostel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-violet-700 to-indigo-700 text-white flex items-center justify-between">
              <div>
                <h3 className="text-base font-black flex items-center gap-2">
                  <BedDouble className="w-5 h-5" /> Add Room &amp; Beds
                </h3>
                <p className="text-[11px] font-semibold text-indigo-100">{addRoomHostel.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setAddRoomHostel(null)}
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateRoom} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-400 mb-1">Room No *</label>
                  <input
                    type="text"
                    required
                    value={newRoom.roomNumber}
                    onChange={(e) => setNewRoom({ ...newRoom, roomNumber: e.target.value })}
                    placeholder="e.g., 101"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold focus:outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-400 mb-1">Floor</label>
                  <input
                    type="number"
                    min={0}
                    value={newRoom.floor}
                    onChange={(e) => setNewRoom({ ...newRoom, floor: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold focus:outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-400 mb-1">Type</label>
                  <select
                    value={newRoom.roomType}
                    onChange={(e) => setNewRoom({ ...newRoom, roomType: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold focus:outline-none focus:border-indigo-500"
                  >
                    <option value="NON_AC">Non-AC</option>
                    <option value="AC">AC</option>
                    <option value="DELUXE">Deluxe</option>
                    <option value="DORMITORY">Dorm</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-400 mb-1">Beds</label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={newRoom.capacity}
                    onChange={(e) => setNewRoom({ ...newRoom, capacity: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-400 mb-1">Rent / Bed</label>
                  <input
                    type="number"
                    min={0}
                    value={newRoom.rentPerBed}
                    onChange={(e) => setNewRoom({ ...newRoom, rentPerBed: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={newRoom.hasAttachedBathroom}
                  onChange={(e) => setNewRoom({ ...newRoom, hasAttachedBathroom: e.target.checked })}
                  className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-xs font-bold text-slate-700">Attached Bathroom</span>
              </label>
              <div className="rounded-xl bg-indigo-50 border border-indigo-100 px-3 py-2 text-[11px] font-semibold text-indigo-700">
                Auto-creates <strong>{Math.max(1, Number(newRoom.capacity) || 4)}</strong> vacant beds (B1 to B{Math.max(1, Number(newRoom.capacity) || 4)}) ready for allocation.
              </div>
              <div className="pt-1 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setAddRoomHostel(null)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creatingRoom}
                  className="flex-1 py-2.5 rounded-xl bg-violet-700 hover:bg-violet-800 disabled:opacity-60 text-white text-sm font-black cursor-pointer"
                >
                  {creatingRoom ? 'Adding...' : 'Add Room'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Hostel Block Modal */}
      {showAddBlock && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-[#0E2666] to-indigo-700 text-white flex items-center justify-between">
              <h3 className="text-base font-black flex items-center gap-2">
                <Building2 className="w-5 h-5" /> Add Hostel Block
              </h3>
              <button
                type="button"
                onClick={() => setShowAddBlock(false)}
                className="p-1.5 rounded-lg hover:bg-white/15 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateBlock} className="p-6 space-y-4">
              <div>
                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-400 mb-1">Block Name *</label>
                <input
                  type="text"
                  required
                  value={newBlock.name}
                  onChange={(e) => setNewBlock({ ...newBlock, name: e.target.value })}
                  placeholder="e.g., Vivekananda Boys Hostel"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold focus:outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-400 mb-1">Type</label>
                  <select
                    value={newBlock.type}
                    onChange={(e) => setNewBlock({ ...newBlock, type: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold focus:outline-none focus:border-indigo-500"
                  >
                    <option value="BOYS">Boys</option>
                    <option value="GIRLS">Girls</option>
                    <option value="COED">Co-Ed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-400 mb-1">Capacity</label>
                  <input
                    type="number"
                    min={1}
                    value={newBlock.capacity}
                    onChange={(e) => setNewBlock({ ...newBlock, capacity: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-black uppercase tracking-wider text-slate-400 mb-1">Floors</label>
                  <input
                    type="number"
                    min={1}
                    value={newBlock.totalFloors}
                    onChange={(e) => setNewBlock({ ...newBlock, totalFloors: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-black uppercase tracking-wider text-slate-400 mb-1">Contact Number</label>
                <input
                  type="text"
                  value={newBlock.contactNumber}
                  onChange={(e) => setNewBlock({ ...newBlock, contactNumber: e.target.value })}
                  placeholder="Optional warden / desk phone"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold focus:outline-none focus:border-indigo-500 focus:bg-white"
                />
              </div>
              <div className="pt-2 flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowAddBlock(false)}
                  className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="flex-1 py-2.5 rounded-xl bg-[#0E2666] hover:bg-indigo-800 disabled:opacity-60 text-white text-sm font-black cursor-pointer"
                >
                  {creating ? 'Creating...' : 'Create Block'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default HostelDashboardPage;
