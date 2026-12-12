import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarCheck2,
  RefreshCw,
  Save,
  CheckCircle2,
  Users,
} from 'lucide-react';
import { PageHeader } from '../../components/UI/PageHeader';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import api from '../../api/axios';
import { HostelNav } from './HostelNav';
import toast from 'react-hot-toast';

const unwrap = (res: any) => (res?.data?.data !== undefined ? res.data.data : res?.data);

const STATUSES = ['PRESENT', 'ABSENT', 'ON_LEAVE'] as const;
type Status = (typeof STATUSES)[number];

const statusBtn = (active: boolean, s: Status) => {
  const base = 'px-2.5 py-1 rounded-lg text-[11px] font-black border transition-all cursor-pointer';
  if (!active) return `${base} bg-white text-slate-400 border-slate-200 hover:border-slate-300`;
  if (s === 'PRESENT') return `${base} bg-emerald-500 text-white border-emerald-500`;
  if (s === 'ABSENT') return `${base} bg-rose-500 text-white border-rose-500`;
  return `${base} bg-amber-500 text-white border-amber-500`;
};

export const HostelAttendancePage: React.FC = () => {
  const [hostels, setHostels] = useState<any[]>([]);
  const [hostelId, setHostelId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [students, setStudents] = useState<any[]>([]);
  const [marks, setMarks] = useState<Record<string, { morningStatus: Status; eveningStatus: Status }>>({});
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

  const markAll = (slot: 'morningStatus' | 'eveningStatus', value: Status) => {
    setMarks((prev) => {
      const next: typeof prev = {};
      Object.keys(prev).forEach((k) => { next[k] = { ...prev[k], [slot]: value }; });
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

  const summary = useMemo(() => {
    const vals = Object.values(marks);
    const present = vals.filter((m) => m.morningStatus === 'PRESENT').length;
    const absent = vals.filter((m) => m.morningStatus === 'ABSENT').length;
    const leave = vals.filter((m) => m.morningStatus === 'ON_LEAVE').length;
    return { present, absent, leave };
  }, [marks]);

  const inputCls =
    'px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-700 focus:outline-none focus:border-indigo-400 focus:bg-white';

  return (
    <div className="min-h-screen bg-[#F4F7FC] text-slate-800 pb-12">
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

      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-5">
        {/* Controls */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs flex flex-wrap items-end gap-3">
          <div>
            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-400 mb-1.5">Hostel</label>
            <select value={hostelId} onChange={(e) => setHostelId(e.target.value)} className={inputCls}>
              {hostels.length === 0 && <option value="">No hostels</option>}
              {hostels.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-black uppercase tracking-wider text-slate-400 mb-1.5">Date</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
          </div>

          <div className="flex-1" />

          <div className="flex flex-wrap items-center gap-4">
            <SummaryPill label="Present" value={summary.present} cls="bg-emerald-50 text-emerald-700 border-emerald-200" />
            <SummaryPill label="Absent" value={summary.absent} cls="bg-rose-50 text-rose-700 border-rose-200" />
            <SummaryPill label="Leave" value={summary.leave} cls="bg-amber-50 text-amber-700 border-amber-200" />
            <button
              type="button"
              disabled={saving || students.length === 0}
              onClick={save}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-black flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              {saving ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Save Attendance
            </button>
          </div>
        </div>

        {/* Roster */}
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
          {loading ? (
            <div className="py-16"><LoadingSpinner size="lg" /></div>
          ) : students.length === 0 ? (
            <div className="py-16 text-center">
              <Users className="w-7 h-7 text-slate-300 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-500">No hostel students to mark</p>
              <p className="text-xs font-semibold text-slate-400 mt-1">
                Select a hostel block that already has active allocations.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-black uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Room</th>
                    <th className="px-4 py-3">Morning</th>
                    <th className="px-4 py-3">Evening</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {students.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-4 py-3">
                        <div className="text-sm font-bold text-slate-800">{s.name}</div>
                        <div className="text-xs font-semibold text-slate-400">Roll {s.rollNo} · {s.className}</div>
                      </td>
                      <td className="px-4 py-3 text-sm font-semibold text-slate-600">
                        {s.room ? `Room ${s.room} · ${s.bed}` : '—'}
                      </td>
                      {(['morningStatus', 'eveningStatus'] as const).map((slot) => (
                        <td key={slot} className="px-4 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            {STATUSES.map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => setStatus(s.id, slot, st)}
                                className={statusBtn(marks[s.id]?.[slot] === st, st)}
                              >
                                {st === 'ON_LEAVE' ? 'Leave' : st.charAt(0) + st.slice(1).toLowerCase()}
                              </button>
                            ))}
                          </div>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Bulk helpers */}
        {students.length > 0 && (
          <div className="bg-white border border-slate-200/80 rounded-2xl px-5 py-3.5 shadow-xs flex flex-wrap items-center gap-3">
            <span className="text-xs font-black uppercase tracking-wider text-slate-500">Quick Actions:</span>
            <button
              type="button"
              onClick={() => { markAll('morningStatus', 'PRESENT'); markAll('eveningStatus', 'PRESENT'); }}
              className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Mark All Present
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

const SummaryPill: React.FC<{ label: string; value: number; cls: string }> = ({ label, value, cls }) => (
  <div className={`px-3 py-1.5 rounded-xl border ${cls} flex items-center gap-2`}>
    <span className="text-xs font-black uppercase tracking-wider">{label}</span>
    <span className="text-sm font-black">{value}</span>
  </div>
);

export default HostelAttendancePage;
