import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowRightLeft,
  ArrowLeft,
  BedDouble,
  CheckCircle2,
  RefreshCw,
  ChevronRight,
} from 'lucide-react';
import { PageHeader } from '../../components/UI/PageHeader';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import api from '../../api/axios';
import { HostelNav } from './HostelNav';
import toast from 'react-hot-toast';

const unwrap = (res: any) => (res?.data?.data !== undefined ? res.data.data : res?.data);

export const HostelTransferPage: React.FC = () => {
  const { allocationId } = useParams<{ allocationId: string }>();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [allocation, setAllocation] = useState<any | null>(null);
  const [rooms, setRooms] = useState<any[]>([]);
  const [roomId, setRoomId] = useState('');
  const [bedId, setBedId] = useState('');
  const [transferDate, setTransferDate] = useState(new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await api.get('/api/hostel/allocations');
        const list = unwrap(res) || [];
        const found = list.find((a: any) => a.id === allocationId);
        setAllocation(found || null);
        if (found?.hostelId) {
          const roomRes = await api.get(`/api/hostel/hostels/${found.hostelId}/rooms`);
          setRooms(unwrap(roomRes) || []);
        }
      } catch {
        toast.error('Failed to load allocation');
      } finally {
        setLoading(false);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allocationId]);

  const selectedRoom = useMemo(() => rooms.find((r) => r.id === roomId), [rooms, roomId]);
  const vacantBeds = useMemo(
    () => (selectedRoom?.beds || []).filter((b: any) => b.status === 'VACANT'),
    [selectedRoom],
  );
  const selectedBed = useMemo(() => (selectedRoom?.beds || []).find((b: any) => b.id === bedId), [selectedRoom, bedId]);

  const canSubmit = roomId && bedId && transferDate;

  const submit = async () => {
    if (!canSubmit) {
      toast.error('Please select a new room and bed');
      return;
    }
    setSaving(true);
    try {
      await api.post('/api/hostel/allocations/transfer', {
        allocationId,
        newRoomId: roomId,
        newBedId: bedId,
        transferDate,
        reason,
      });
      toast.success('Room transferred successfully');
      navigate('/hostel/allocations');
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to transfer room');
    } finally {
      setSaving(false);
    }
  };

  const inputCls =
    'w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-sm font-semibold text-slate-700 focus:outline-none focus:border-indigo-400 focus:bg-white';
  const labelCls = 'block text-[11px] font-black uppercase tracking-wider text-slate-400 mb-1.5';

  if (loading) return <LoadingSpinner size="lg" className="h-[70vh]" />;

  return (
    <div className="min-h-screen bg-[#F4F7FC] text-slate-800 pb-20">
      <PageHeader
        title="Transfer Room"
        icon={<ArrowRightLeft className="w-5 h-5" />}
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
        {!allocation ? (
          <div className="bg-white border border-slate-200/80 rounded-2xl p-10 text-center shadow-xs">
            <p className="text-sm font-bold text-slate-500">Allocation not found</p>
            <Link to="/hostel/allocations" className="inline-block mt-3 text-xs font-black text-indigo-600">
              Back to allocations
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-5">
            <div className="space-y-5">
              <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs">
                <h3 className="text-sm font-black text-slate-900 mb-4">Current Allocation</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <Info label="Student" value={allocation.student?.user?.name || '—'} />
                  <Info label="Hostel" value={allocation.hostel?.name || '—'} />
                  <Info label="Current Room" value={allocation.room ? `Room ${allocation.room.roomNumber}` : '—'} />
                  <Info label="Current Bed" value={allocation.bed?.bedNumber || '—'} />
                </div>
              </div>

              <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs">
                <h3 className="text-sm font-black text-slate-900 mb-4 flex items-center gap-2">
                  <BedDouble className="w-4 h-4 text-indigo-600" /> New Room & Bed
                </h3>
                <label className={labelCls}>New Room</label>
                <select
                  value={roomId}
                  onChange={(e) => { setRoomId(e.target.value); setBedId(''); }}
                  className={`${inputCls} mb-4`}
                >
                  <option value="">Choose a room...</option>
                  {rooms.filter((r) => r.id !== allocation.roomId).map((r) => (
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

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                  <div>
                    <label className={labelCls}>Transfer Date *</label>
                    <input type="date" value={transferDate} onChange={(e) => setTransferDate(e.target.value)} className={inputCls} />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelCls}>Reason</label>
                    <textarea
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      rows={2}
                      placeholder="Reason for room transfer..."
                      className={inputCls}
                    />
                  </div>
                </div>
              </div>
            </div>

            <aside className="lg:sticky lg:top-4 h-fit">
              <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-xs">
                <h3 className="text-sm font-black text-slate-900 mb-4">Transfer Summary</h3>
                <div className="space-y-3">
                  <Row label="Student" value={allocation.student?.user?.name || '—'} />
                  <Row label="From" value={allocation.room ? `Room ${allocation.room.roomNumber} · ${allocation.bed?.bedNumber}` : '—'} />
                  <Row label="To" value={selectedRoom ? `Room ${selectedRoom.roomNumber} · ${selectedBed?.bedNumber || '—'}` : '—'} />
                  <Row label="Date" value={transferDate ? new Date(transferDate).toLocaleDateString('en-IN') : '—'} />
                </div>
                <button
                  type="button"
                  disabled={!canSubmit || saving}
                  onClick={submit}
                  className="w-full mt-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-black flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                  Confirm Transfer
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
};

const Info: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div>
    <p className="text-[11px] font-black uppercase tracking-wider text-slate-400">{label}</p>
    <p className="text-sm font-bold text-slate-800 mt-0.5">{value}</p>
  </div>
);

const Row: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="flex items-center justify-between gap-3">
    <span className="text-xs font-bold text-slate-400">{label}</span>
    <span className="text-sm font-black text-slate-800 text-right truncate">{value}</span>
  </div>
);

export default HostelTransferPage;
