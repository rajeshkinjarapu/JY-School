import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  DoorOpen,
  ArrowLeft,
  Search,
  CheckCircle2,
  RefreshCw,
  ChevronRight,
  User,
} from 'lucide-react';
import { PageHeader } from '../../components/UI/PageHeader';
import api from '../../api/axios';
import { HostelNav } from './HostelNav';
import toast from 'react-hot-toast';

const unwrap = (res: any) => (res?.data?.data !== undefined ? res.data.data : res?.data);

const PASS_TYPES = [
  { value: 'LOCAL', label: 'Local (within city)' },
  { value: 'HOME', label: 'Home Visit' },
  { value: 'EMERGENCY', label: 'Emergency' },
];

export const HostelGatePassRequestPage: React.FC = () => {
  const navigate = useNavigate();
  const [allocations, setAllocations] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [studentId, setStudentId] = useState('');
  const [passType, setPassType] = useState('LOCAL');
  const [fromDate, setFromDate] = useState(new Date().toISOString().slice(0, 10));
  const [toDate, setToDate] = useState(new Date().toISOString().slice(0, 10));
  const [fromTime, setFromTime] = useState('09:00');
  const [toTime, setToTime] = useState('18:00');
  const [reason, setReason] = useState('');
  const [destination, setDestination] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/api/hostel/allocations', { params: { status: 'ACTIVE' } })
      .then((r: any) => setAllocations(unwrap(r) || []))
      .catch(() => {});
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return allocations;
    return allocations.filter((a) => {
      const name = (a.student?.user?.name || '').toLowerCase();
      const roll = (a.student?.rollNo || '').toLowerCase();
      return name.includes(q) || roll.includes(q);
    });
  }, [allocations, search]);

  const selected = useMemo(() => allocations.find((a) => a.studentId === studentId), [allocations, studentId]);

  const canSubmit = studentId && fromDate && toDate && reason.trim();

  const submit = async () => {
    if (!canSubmit || !selected) {
      toast.error('Please select a student and fill the required fields');
      return;
    }
    setSaving(true);
    try {
      await api.post('/api/hostel/gate-passes', {
        studentId: selected.studentId,
        hostelId: selected.hostelId,
        passType,
        fromDate,
        toDate,
        fromTime,
        toTime,
        reason,
        destination,
      });
      toast.success('Gate pass request submitted');
      navigate('/hostel/gate-pass');
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to submit request');
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    'w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-700 focus:outline-none focus:border-indigo-400 focus:bg-white';
  const labelCls = 'block text-[11px] font-black uppercase tracking-wider text-slate-400 mb-1.5';

  return (
    <div className="min-h-screen bg-[#F4F7FC] text-slate-800 pb-20">
      <PageHeader
        title="New Gate Pass Request"
        icon={<DoorOpen className="w-5 h-5" />}
        action={
          <Link
            to="/hostel/gate-pass"
            className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-extrabold flex items-center gap-1.5 transition-all"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </Link>
        }
      />
      <HostelNav />

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-5">
          <div className="space-y-5">
            {/* Student */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs">
              <h3 className="text-sm font-black text-slate-900 mb-4 flex items-center gap-2">
                <User className="w-4 h-4 text-indigo-600" /> Select Hostel Student
              </h3>
              <div className="relative mb-3">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by name or roll number..."
                  className={`${inputCls} pl-9`}
                />
              </div>
              <div className="max-h-60 overflow-y-auto border border-slate-100 rounded-xl divide-y divide-slate-100">
                {filtered.length === 0 ? (
                  <p className="px-3 py-10 text-center text-xs font-semibold text-slate-400">
                    No hostel students found
                  </p>
                ) : (
                  filtered.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => setStudentId(a.studentId)}
                      className={`w-full px-3 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                        studentId === a.studentId ? 'bg-indigo-50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-800 truncate">{a.student?.user?.name || '—'}</p>
                        <p className="text-xs font-semibold text-slate-400">
                          Roll {a.student?.rollNo || '—'} · {a.hostel?.name} · Room {a.room?.roomNumber}
                        </p>
                      </div>
                      {studentId === a.studentId && <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />}
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Pass details */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs">
              <h3 className="text-sm font-black text-slate-900 mb-4">Pass Details</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Pass Type</label>
                  <select value={passType} onChange={(e) => setPassType(e.target.value)} className={inputCls}>
                    {PASS_TYPES.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Destination</label>
                  <input value={destination} onChange={(e) => setDestination(e.target.value)} placeholder="e.g. Home / Hospital" className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>From Date *</label>
                  <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>To Date *</label>
                  <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>From Time</label>
                  <input type="time" value={fromTime} onChange={(e) => setFromTime(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>To Time</label>
                  <input type="time" value={toTime} onChange={(e) => setToTime(e.target.value)} className={inputCls} />
                </div>
                <div className="sm:col-span-2">
                  <label className={labelCls}>Reason *</label>
                  <textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    rows={2}
                    placeholder="Reason for gate pass..."
                    className={inputCls}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Summary */}
          <aside className="lg:sticky lg:top-4 h-fit">
            <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs">
              <h3 className="text-sm font-black text-slate-900 mb-4">Request Summary</h3>
              <div className="space-y-3">
                <Row label="Student" value={selected?.student?.user?.name || '—'} />
                <Row label="Hostel" value={selected?.hostel?.name || '—'} />
                <Row label="Room" value={selected?.room ? `Room ${selected.room.roomNumber}` : '—'} />
                <Row label="Type" value={PASS_TYPES.find((p) => p.value === passType)?.label || passType} />
                <Row label="From" value={fromDate ? new Date(fromDate).toLocaleDateString('en-IN') : '—'} />
                <Row label="To" value={toDate ? new Date(toDate).toLocaleDateString('en-IN') : '—'} />
              </div>
              <button
                type="button"
                disabled={!canSubmit || saving}
                onClick={submit}
                className="w-full mt-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-black flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                Submit Request
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};

const Row: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="flex items-center justify-between gap-3">
    <span className="text-xs font-bold text-slate-400">{label}</span>
    <span className="text-sm font-black text-slate-800 text-right truncate">{value}</span>
  </div>
);

export default HostelGatePassRequestPage;
