import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck2,
  RefreshCw,
  Save,
  CheckCircle2,
  Users,
  Search,
  Sun,
  Moon,
} from 'lucide-react';
import toast from 'react-hot-toast';
import { PageHeader } from '../../components/UI/PageHeader';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import api from '../../api/axios';
import { HostelNav } from './HostelNav';

const unwrap = (res: any) => (res?.data?.data !== undefined ? res.data.data : res?.data);

const STATUSES = ['PRESENT', 'ABSENT', 'ON_LEAVE'] as const;
type Status = (typeof STATUSES)[number];

const statusPillCls = (active: boolean, s: Status) => {
  const base = 'px-3 py-1.5 rounded-xl text-[11px] font-black border transition-all cursor-pointer';
  if (!active) return `${base} bg-slate-50 text-slate-400 border-slate-200 hover:bg-white hover:text-slate-700`;
  if (s === 'PRESENT') return `${base} bg-emerald-600 text-white border-emerald-600 shadow-sm shadow-emerald-600/25`;
  if (s === 'ABSENT') return `${base} bg-rose-600 text-white border-rose-600 shadow-sm shadow-rose-600/25`;
  return `${base} bg-amber-500 text-white border-amber-500 shadow-sm shadow-amber-500/25`;
};

export const HostelAttendancePage: React.FC = () => {
  const [hostels, setHostels] = useState<any[]>([]);
  const [hostelId, setHostelId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [students, setStudents] = useState<any[]>([]);
  const [marks, setMarks] = useState<Record<string, { morningStatus: Status; eveningStatus: Status }>>({});
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/api/hostel/hostels').then((r: any) => {
      const list = unwrap(r) || [];
      setHostels(list);
      if (list.length > 0) setHostelId(list[0].id);
    }).catch(() => {});
  }, []);

  const loadRoster = async () => {
    if (!hostelId) {
      setStudents([]);
      setMarks({});
      return;
    }
    setLoading(true);
    try {
      const [allocRes, attRes] = await Promise.all([
        api.get('/api/hostel/allocations', { params: { hostelId, status: 'ACTIVE' } }).catch(() => null),
        api.get(`/api/hostel/attendance/${date}`, { params: { hostelId } }).catch(() => null),
      ]);
      const allocs = unwrap(allocRes) || [];
      const roster = allocs.map((a: any) => ({
        id: a.studentId,
        name: a.student?.user?.name || '—',
        rollNo: a.student?.rollNo || '—',
        className: a.student?.class ? `${a.student.class.name}-${a.student.class.section}` : '—',
        room: a.room?.roomNumber,
        bed: a.bed?.bedNumber,
      }));
      setStudents(roster);

      const existing = unwrap(attRes) || [];
      const map: Record<string, { morningStatus: Status; eveningStatus: Status }> = {};
      roster.forEach((s: any) => {
        map[s.id] = { morningStatus: 'PRESENT', eveningStatus: 'PRESENT' };
      });
      existing.forEach((rec: any) => {
        if (map[rec.studentId]) {
          map[rec.studentId] = {
            morningStatus: (rec.morningStatus as Status) || 'PRESENT',
            eveningStatus: (rec.eveningStatus as Status) || 'PRESENT',
          };
        }
      });
      setMarks(map);
    } catch {
      toast.error('Failed to load hostel roster');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRoster();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hostelId, date]);

  const setStatus = (studentId: string, slot: 'morningStatus' | 'eveningStatus', value: Status) => {
    setMarks((prev) => ({ ...prev, [studentId]: { ...prev[studentId], [slot]: value } }));
  };

  const markAll = (value: Status) => {
    setMarks((prev) => {
      const next: typeof prev = {};
      Object.keys(prev).forEach((k) => {
        next[k] = { morningStatus: value, eveningStatus: value };
      });
      return next;
    });
  };

  const save = async () => {
    if (!hostelId || students.length === 0) return;
    setSaving(true);
    try {
      const records = students.map((s) => ({
        studentId: s.id,
        morningStatus: marks[s.id]?.morningStatus || 'PRESENT',
        eveningStatus: marks[s.id]?.eveningStatus || 'PRESENT',
      }));
      await api.post('/api/hostel/attendance/bulk', { hostelId, date, records });
      toast.success(`Attendance saved for ${records.length} student(s)`);
      await loadRoster();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to save attendance');
    } finally {
      setSaving(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        String(s.name).toLowerCase().includes(q) ||
        String(s.rollNo).toLowerCase().includes(q) ||
        String(s.room || '').toLowerCase().includes(q),
    );
  }, [students, search]);

  const summary = useMemo(() => {
    const vals = Object.values(marks);
    const present = vals.filter((m) => m.morningStatus === 'PRESENT').length;
    const absent = vals.filter((m) => m.morningStatus === 'ABSENT').length;
    const leave = vals.filter((m) => m.morningStatus === 'ON_LEAVE').length;
    const total = vals.length || 1;
    return { present, absent, leave, total: vals.length, pct: Math.round((present / total) * 100) };
  }, [marks]);

  const inputCls =
    'px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 focus:outline-none focus:border-emerald-500 focus:bg-white';

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#EEF2FA] via-[#F5F7FC] to-[#F8FAFC] text-slate-800 pb-20">
      <PageHeader
        title="Hostel Attendance"
        icon={<CalendarCheck2 className="w-5 h-5" />}
        action={
          <button
            type="button"
            onClick={loadRoster}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        }
      />
      <HostelNav />

      <div className="w-full px-4 sm:px-6 lg:px-8 pt-5 space-y-5">
        {/* Emerald Summary Strip */}
        <div className="rounded-3xl bg-gradient-to-r from-emerald-700 via-teal-700 to-cyan-700 text-white p-5 shadow-[0_14px_35px_-18px_rgba(5,150,105,0.55)] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-[10px] font-black uppercase tracking-widest text-emerald-100">Daily Hostel Roll Call</p>
            <h2 className="text-xl sm:text-2xl font-black mt-0.5">
              {summary.total > 0 ? `${summary.present} / ${summary.total} Present (${summary.pct}%)` : 'Select a Hostel Block'}
            </h2>
            <div className="mt-2.5 h-2 w-64 max-w-full rounded-full bg-white/20 overflow-hidden">
              <div className="h-full rounded-full bg-emerald-200 transition-all duration-500" style={{ width: `${summary.total > 0 ? summary.pct : 0}%` }} />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {[
              { label: 'Present', value: summary.present, cls: 'bg-white/15 border-white/25' },
              { label: 'Absent', value: summary.absent, cls: 'bg-rose-500/30 border-rose-300/40' },
              { label: 'Leave', value: summary.leave, cls: 'bg-amber-500/30 border-amber-300/40' },
            ].map((pill) => (
              <div key={pill.label} className={`rounded-2xl border px-4 py-2 text-center min-w-[82px] ${pill.cls}`}>
                <div className="text-xl font-black leading-none">{pill.value}</div>
                <div className="text-[10px] font-bold uppercase tracking-wider text-white/85 mt-1">{pill.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Command Control Bar */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs flex flex-wrap items-center gap-3">
          <select value={hostelId} onChange={(e) => setHostelId(e.target.value)} className={inputCls}>
            {hostels.length === 0 && <option value="">No hostels</option>}
            {hostels.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
          </select>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search student, roll or room..."
              className={`${inputCls} w-full pl-9`}
            />
          </div>
          {students.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => markAll('PRESENT')}
                className="px-3.5 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-black flex items-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" /> All Present
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={save}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#0E2666] to-emerald-700 hover:opacity-95 disabled:opacity-50 text-white text-xs font-black flex items-center gap-1.5 shadow-md cursor-pointer"
              >
                {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                Save Attendance
              </button>
            </>
          )}
        </div>

        {/* Roster Cards */}
        {loading ? (
          <div className="py-16 bg-white rounded-3xl border border-slate-200"><LoadingSpinner size="lg" /></div>
        ) : filtered.length === 0 ? (
          <div className="py-16 bg-white rounded-3xl border border-slate-200 text-center">
            <Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-black text-slate-600">No hostel students to mark</p>
            <p className="text-xs font-semibold text-slate-400 mt-1">
              Select a hostel block with active allocations.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((s) => (
              <div
                key={s.id}
                className="bg-white border border-slate-200/80 hover:border-emerald-300 rounded-2xl p-4 shadow-xs transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-100 to-teal-100 text-emerald-800 font-black text-sm flex items-center justify-center shrink-0">
                    {String(s.name || 'S').charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-black text-slate-900 truncate">{s.name}</div>
                    <div className="text-xs font-semibold text-slate-400">
                      Roll {s.rollNo} · {s.className}
                      {s.room ? ` · Room ${s.room} (${s.bed})` : ''}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase text-amber-600 mr-1">
                      <Sun className="w-3.5 h-3.5" /> AM
                    </span>
                    {STATUSES.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatus(s.id, 'morningStatus', st)}
                        className={statusPillCls(marks[s.id]?.morningStatus === st, st)}
                      >
                        {st === 'ON_LEAVE' ? 'Leave' : st.charAt(0)}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 text-[10px] font-black uppercase text-indigo-600 mr-1">
                      <Moon className="w-3.5 h-3.5" /> PM
                    </span>
                    {STATUSES.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatus(s.id, 'eveningStatus', st)}
                        className={statusPillCls(marks[s.id]?.eveningStatus === st, st)}
                      >
                        {st === 'ON_LEAVE' ? 'Leave' : st.charAt(0)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default HostelAttendancePage;
