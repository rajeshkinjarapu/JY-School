import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Hotel,
  Users,
  BedDouble,
  DoorOpen,
  CalendarCheck2,
  ChevronRight,
  RefreshCw,
  AlertCircle,
  Clock,
  Building2,
} from 'lucide-react';
import { PageHeader } from '../../components/UI/PageHeader';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import api from '../../api/axios';
import { HostelNav } from './HostelNav';
import toast from 'react-hot-toast';
import { useModuleVisuals } from '../../contexts/GlobalVisualsContext';

const unwrap = (res: any) => (res?.data?.data !== undefined ? res.data.data : res?.data);

export const HostelDashboardPage: React.FC = () => {
  const { getCustomUrl } = useModuleVisuals('hostel');
  const [loading, setLoading] = useState(true);
  const [hostels, setHostels] = useState<any[]>([]);
  const [allocations, setAllocations] = useState<any[]>([]);
  const [pendingPasses, setPendingPasses] = useState<any[]>([]);
  const [activePasses, setActivePasses] = useState<any[]>([]);

  const load = async () => {
    setLoading(true);
    try {
      const [hostelRes, allocRes, pendingRes, activeRes] = await Promise.all([
        api.get('/api/hostel/hostels').catch(() => null),
        api.get('/api/hostel/allocations', { params: { status: 'ACTIVE' } }).catch(() => null),
        api.get('/api/hostel/gate-passes', { params: { status: 'PENDING' } }).catch(() => null),
        api.get('/api/hostel/gate-passes/active').catch(() => null),
      ]);
      setHostels(unwrap(hostelRes) || []);
      setAllocations(unwrap(allocRes) || []);
      setPendingPasses(unwrap(pendingRes) || []);
      setActivePasses(unwrap(activeRes) || []);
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

  if (loading && hostels.length === 0 && allocations.length === 0) {
    return <LoadingSpinner size="lg" className="h-[70vh]" />;
  }

  const totalRooms = hostels.reduce((sum, h) => sum + (h?._count?.rooms || 0), 0);
  const activeStudents = allocations.length;

  const kpis = [
    {
      label: 'Hostels',
      value: hostels.length,
      sub: 'Active blocks',
      icon: Hotel,
      iconText: 'text-indigo-600',
      iconBg: 'bg-indigo-50',
      border: 'border-indigo-100 hover:border-indigo-300',
    },
    {
      label: 'Hostel Students',
      value: activeStudents,
      sub: 'Currently staying',
      icon: Users,
      iconText: 'text-emerald-600',
      iconBg: 'bg-emerald-50',
      border: 'border-emerald-100 hover:border-emerald-300',
    },
    {
      label: 'Total Rooms',
      value: totalRooms,
      sub: 'Across all hostels',
      icon: BedDouble,
      iconText: 'text-sky-600',
      iconBg: 'bg-sky-50',
      border: 'border-sky-100 hover:border-sky-300',
    },
    {
      label: 'Students Out',
      value: activePasses.length,
      sub: `${pendingPasses.length} pass pending`,
      icon: DoorOpen,
      iconText: 'text-amber-600',
      iconBg: 'bg-amber-50',
      border: 'border-amber-100 hover:border-amber-300',
    },
  ];

  const sections = [
    {
      visualKey: 'allocations',
      title: 'Allocations & Rooms',
      subtitle: 'Allocate students, manage rooms, beds & transfers',
      countLabel: `${activeStudents} Active`,
      icon: BedDouble,
      iconBg: 'bg-indigo-600',
      to: '/hostel/allocations',
    },
    {
      visualKey: 'attendance',
      title: 'Hostel Attendance',
      subtitle: 'Mark morning / evening roll call for every hostel',
      countLabel: 'Daily',
      icon: CalendarCheck2,
      iconBg: 'bg-emerald-600',
      to: '/hostel/attendance',
    },
    {
      visualKey: 'gate-pass',
      title: 'Gate Pass',
      subtitle: 'Approve leave passes and track entry / exit of students',
      countLabel: `${pendingPasses.length} Pending`,
      icon: DoorOpen,
      iconBg: 'bg-amber-600',
      to: '/hostel/gate-pass',
    },
  ];

  return (
    <div className="min-h-screen bg-[#F4F7FC] text-slate-800 pb-12">
      <PageHeader
        title="Hostel & Mess"
        icon={<Hotel className="w-5 h-5" />}
        action={
          <button
            type="button"
            onClick={load}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        }
      />
      <HostelNav />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {kpis.map((k) => {
            const Icon = k.icon;
            return (
              <div
                key={k.label}
                className={`bg-white border ${k.border} rounded-2xl p-5 shadow-xs hover:shadow-md transition-all flex items-center gap-4`}
              >
                <div className={`w-12 h-12 rounded-2xl ${k.iconBg} ${k.iconText} flex items-center justify-center shrink-0`}>
                  <Icon className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">{k.label}</p>
                  <p className="text-2xl font-black text-slate-900 mt-0.5">{k.value}</p>
                  <p className={`text-xs font-bold ${k.iconText}`}>{k.sub}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Primary sections */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {sections.map((item) => {
            const Icon = item.icon;
            const customUrl = getCustomUrl(item.visualKey);
            if (customUrl) {
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  title={item.title}
                  className="group relative overflow-hidden bg-white border border-slate-200/80 hover:border-indigo-300 rounded-2xl shadow-xs hover:shadow-lg hover:-translate-y-0.5 transition-all min-h-[154px]"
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
                className="group bg-white border border-slate-200/80 hover:border-indigo-300 rounded-2xl p-5 shadow-xs hover:shadow-lg hover:-translate-y-0.5 transition-all flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className={`w-11 h-11 rounded-2xl ${item.iconBg} text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-black border bg-slate-50 text-slate-600 border-slate-200">
                    {item.countLabel}
                  </span>
                </div>
                <div>
                  <div className="flex items-center justify-between">
                    <h3 className="text-base font-black text-slate-900 group-hover:text-indigo-700 transition-colors">
                      {item.title}
                    </h3>
                    <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <p className="text-xs font-semibold text-slate-500 mt-1 leading-relaxed">{item.subtitle}</p>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Pending approvals + currently out */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-600" />
                <h3 className="text-sm font-black text-slate-900">Pending Gate Pass Approvals</h3>
              </div>
              <Link to="/hostel/gate-pass" className="text-xs font-bold text-indigo-600 hover:text-indigo-800">
                View all →
              </Link>
            </div>
            {pendingPasses.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs font-semibold text-slate-400">
                No pending approvals
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {pendingPasses.slice(0, 5).map((p) => (
                  <li key={p.id} className="px-5 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-800 truncate">
                        {p.student?.user?.name || 'Student'}
                      </p>
                      <p className="text-xs font-semibold text-slate-400">
                        {p.student?.class ? `${p.student.class.name}-${p.student.class.section}` : '—'} · {p.passType || 'LEAVE'}
                      </p>
                    </div>
                    <span className="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-black bg-amber-50 text-amber-700 border border-amber-200">
                      PENDING
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <DoorOpen className="w-4 h-4 text-sky-600" />
                <h3 className="text-sm font-black text-slate-900">Students Currently Out</h3>
              </div>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-black bg-sky-50 text-sky-700 border border-sky-200">
                {activePasses.length} Out
              </span>
            </div>
            {activePasses.length === 0 ? (
              <div className="px-5 py-8 text-center text-xs font-semibold text-slate-400">
                Everyone is inside the hostel
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {activePasses.slice(0, 5).map((p) => (
                  <li key={p.id} className="px-5 py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-800 truncate">
                        {p.student?.user?.name || 'Student'}
                      </p>
                      <p className="text-xs font-semibold text-slate-400">
                        {p.hostel?.name || '—'} · Out since{' '}
                        {p.actualOutTime ? new Date(p.actualOutTime).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—'}
                      </p>
                    </div>
                    <span className="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-black bg-sky-50 text-sky-700 border border-sky-200">
                      OUT
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Hostels list */}
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-100 flex items-center gap-2">
            <Building2 className="w-4 h-4 text-indigo-600" />
            <h3 className="text-sm font-black text-slate-900">Hostel Blocks</h3>
          </div>
          {hostels.length === 0 ? (
            <div className="px-5 py-10 text-center">
              <AlertCircle className="w-6 h-6 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-500">No hostel blocks added yet</p>
              <p className="text-xs font-semibold text-slate-400 mt-1">
                Create a hostel block, then add rooms & beds to start allocating students.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 p-5">
              {hostels.map((h) => (
                <div key={h.id} className="border border-slate-200 rounded-2xl p-4 hover:border-indigo-300 transition-all">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-black text-slate-900 truncate">{h.name}</h4>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-50 text-indigo-700 border border-indigo-200 uppercase">
                      {h.type || 'HOSTEL'}
                    </span>
                  </div>
                  <div className="mt-3 flex items-center gap-4">
                    <div>
                      <p className="text-lg font-black text-slate-900">{h._count?.rooms ?? 0}</p>
                      <p className="text-[11px] font-bold text-slate-400 uppercase">Rooms</p>
                    </div>
                    <div>
                      <p className="text-lg font-black text-slate-900">{h._count?.allocations ?? 0}</p>
                      <p className="text-[11px] font-bold text-slate-400 uppercase">Students</p>
                    </div>
                    <div>
                      <p className="text-lg font-black text-slate-900">{h.capacity ?? 0}</p>
                      <p className="text-[11px] font-bold text-slate-400 uppercase">Capacity</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default HostelDashboardPage;
