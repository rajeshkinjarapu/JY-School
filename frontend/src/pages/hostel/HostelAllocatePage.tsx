import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BedDouble,
  ArrowLeft,
  Search,
  CheckCircle2,
  User,
  Hotel,
  ChevronRight,
  RefreshCw,
} from 'lucide-react';
import { PageHeader } from '../../components/UI/PageHeader';
import api from '../../api/axios';
import { HostelNav } from './HostelNav';
import toast from 'react-hot-toast';

const unwrap = (res: any) => (res?.data?.data !== undefined ? res.data.data : res?.data);

export const HostelAllocatePage: React.FC = () => {
  const navigate = useNavigate();
  const [hostels, setHostels] = useState<any[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [search, setSearch] = useState('');

  const [hostelId, setHostelId] = useState('');
  const [roomId, setRoomId] = useState('');
  const [bedId, setBedId] = useState('');
  const [studentId, setStudentId] = useState('');
  const [checkInDate, setCheckInDate] = useState(new Date().toISOString().slice(0, 10));
  const [academicYear, setAcademicYear] = useState(`${new Date().getFullYear()}-${new Date().getFullYear() + 1}`);
  const [monthlyRent, setMonthlyRent] = useState('');
  const [depositAmount, setDepositAmount] = useState('');

  const [loadingRooms, setLoadingRooms] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get('/api/hostel/hostels').then((r: any) => setHostels(unwrap(r) || [])).catch(() => {});
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      api
        .get('/api/students', { params: { search, limit: 25 } })
        .then((r: any) => setStudents(unwrap(r) || []))
        .catch(() => {});
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    if (!hostelId) {
      setRooms([]);
      setRoomId('');
      setBedId('');
      return;
    }
    setLoadingRooms(true);
    api
      .get(`/api/hostel/hostels/${hostelId}/rooms`)
      .then((r: any) => setRooms(unwrap(r) || []))
      .catch(() => setRooms([]))
      .finally(() => setLoadingRooms(false));
  }, [hostelId]);

  const selectedRoom = useMemo(() => rooms.find((r) => r.id === roomId), [rooms, roomId]);
  const vacantBeds = useMemo(
    () => (selectedRoom?.beds || []).filter((b: any) => b.status === 'VACANT'),
    [selectedRoom],
  );
  const selectedStudent = useMemo(() => students.find((s) => s.id === studentId), [students, studentId]);
  const selectedHostel = useMemo(() => hostels.find((h) => h.id === hostelId), [hostels, hostelId]);
  const selectedBed = useMemo(() => (selectedRoom?.beds || []).find((b: any) => b.id === bedId), [selectedRoom, bedId]);

  const canSubmit = hostelId && roomId && bedId && studentId && checkInDate;

  const submit = async () => {
    if (!canSubmit) {
      toast.error('Please complete all required fields');
      return;
    }
    setSaving(true);
    try {
      await api.post('/api/hostel/allocations', {
        studentId,
        hostelId,
        roomId,
        bedId,
        checkInDate,
        academicYear,
        monthlyRent: Number(monthlyRent) || 0,
        depositAmount: Number(depositAmount) || 0,
      });
      toast.success('Student allocated successfully');
      navigate('/hostel/allocations');
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to allocate student');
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
        title="Allocate Student to Hostel"
        icon={<BedDouble className="w-5 h-5" />}
        action={
          <Link
            to="/hostel/allocations"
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
          {/* Left: form */}
          <div className="space-y-5">
            {/* Step 1: Hostel */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs">
              <div className="flex items-center gap-2 mb-4">
                <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-black flex items-center justify-center">1</span>
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <Hotel className="w-4 h-4 text-indigo-600" /> Select Hostel Block
                </h3>
              </div>
              <select value={hostelId} onChange={(e) => setHostelId(e.target.value)} className={inputCls}>
                <option value="">Choose a hostel...</option>
                {hostels.map((h) => (
                  <option key={h.id} value={h.id}>{h.name} ({h.type || 'HOSTEL'})</option>
                ))}
              </select>
              {hostels.length === 0 && (
                <p className="text-xs font-semibold text-amber-600 mt-2">
                  No hostel blocks found. Create a hostel block from the dashboard first.
                </p>
              )}
            </div>

            {/* Step 2: Room + Bed */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs">
              <div className="flex items-center gap-2 mb-4">
                <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-black flex items-center justify-center">2</span>
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <BedDouble className="w-4 h-4 text-indigo-600" /> Room & Bed
                </h3>
              </div>

              {!hostelId ? (
                <p className="text-xs font-semibold text-slate-400">Select a hostel block first.</p>
              ) : loadingRooms ? (
                <div className="py-6"><RefreshCw className="w-5 h-5 text-indigo-500 animate-spin mx-auto" /></div>
              ) : (
                <>
                  <label className={labelCls}>Room</label>
                  <select value={roomId} onChange={(e) => { setRoomId(e.target.value); setBedId(''); }} className={`${inputCls} mb-4`}>
                    <option value="">Choose a room...</option>
                    {rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        Room {r.roomNumber} · Floor {r.floor} · {r.currentOccupancy}/{r.capacity} filled
                      </option>
                    ))}
                  </select>

                  {roomId && (
                    <>
                      <label className={labelCls}>Vacant Bed ({vacantBeds.length} available)</label>
                      {vacantBeds.length === 0 ? (
                        <p className="text-xs font-semibold text-rose-600">This room is full. Choose another room.</p>
                      ) : (
                        <div className="flex flex-wrap gap-2">
                          {vacantBeds.map((b: any) => (
                            <button
                              key={b.id}
                              type="button"
                              onClick={() => setBedId(b.id)}
                              className={`px-4 py-2 rounded-xl text-sm font-black border transition-all cursor-pointer ${
                                bedId === b.id
                                  ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                                  : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'
                              }`}
                            >
                              {b.bedNumber}
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                </>
              )}
            </div>

            {/* Step 3: Student */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs">
              <div className="flex items-center gap-2 mb-4">
                <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-black flex items-center justify-center">3</span>
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <User className="w-4 h-4 text-indigo-600" /> Select Student
                </h3>
              </div>
              <div className="relative mb-3">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search student by name or roll number..."
                  className={`${inputCls} pl-9`}
                />
              </div>
              <div className="max-h-64 overflow-y-auto border border-slate-100 rounded-xl divide-y divide-slate-100">
                {students.length === 0 ? (
                  <p className="px-3 py-10 text-center text-xs font-semibold text-slate-400">No students found</p>
                ) : (
                  students.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setStudentId(s.id)}
                      className={`w-full px-3 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                        studentId === s.id ? 'bg-indigo-50' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-800 truncate">{s.user?.name || '—'}</p>
                        <p className="text-xs font-semibold text-slate-400">
                          Roll {s.rollNo || '—'} · {s.class ? `${s.class.name}-${s.class.section}` : 'No class'}
                        </p>
                      </div>
                      {studentId === s.id && <CheckCircle2 className="w-4 h-4 text-indigo-600 shrink-0" />}
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Step 4: Details */}
            <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs">
              <div className="flex items-center gap-2 mb-4">
                <span className="w-6 h-6 rounded-full bg-indigo-600 text-white text-xs font-black flex items-center justify-center">4</span>
                <h3 className="text-sm font-black text-slate-900">Stay & Fee Details</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Check-in Date *</label>
                  <input type="date" value={checkInDate} onChange={(e) => setCheckInDate(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Academic Year</label>
                  <input value={academicYear} onChange={(e) => setAcademicYear(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Monthly Rent (₹)</label>
                  <input type="number" value={monthlyRent} onChange={(e) => setMonthlyRent(e.target.value)} placeholder="0" className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Deposit Amount (₹)</label>
                  <input type="number" value={depositAmount} onChange={(e) => setDepositAmount(e.target.value)} placeholder="0" className={inputCls} />
                </div>
              </div>
            </div>
          </div>

          {/* Right: summary */}
          <aside className="lg:sticky lg:top-4 h-fit">
            <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs">
              <h3 className="text-sm font-black text-slate-900 mb-4">Allocation Summary</h3>
              <div className="space-y-3 text-sm">
                <Row label="Hostel" value={selectedHostel?.name || '—'} />
                <Row label="Room" value={selectedRoom ? `Room ${selectedRoom.roomNumber}` : '—'} />
                <Row label="Bed" value={selectedBed?.bedNumber || '—'} />
                <Row label="Student" value={selectedStudent?.user?.name || '—'} />
                <Row label="Class" value={selectedStudent?.class ? `${selectedStudent.class.name}-${selectedStudent.class.section}` : '—'} />
                <Row label="Check-in" value={checkInDate ? new Date(checkInDate).toLocaleDateString('en-IN') : '—'} />
                <Row label="Monthly Rent" value={`₹${Number(monthlyRent || 0).toLocaleString('en-IN')}`} />
              </div>

              <button
                type="button"
                disabled={!canSubmit || saving}
                onClick={submit}
                className="w-full mt-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-black flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                Confirm Allocation
                <ChevronRight className="w-4 h-4" />
              </button>
              {!canSubmit && (
                <p className="text-[11px] font-semibold text-slate-400 mt-2 text-center">
                  Fill hostel, room, bed, student & check-in date to continue
                </p>
              )}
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

export default HostelAllocatePage;
