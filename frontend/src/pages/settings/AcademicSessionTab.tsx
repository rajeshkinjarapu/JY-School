import React, { useEffect, useState } from 'react';
import {
  CalendarDays,
  Plus,
  CheckCircle2,
  Lock,
  Unlock,
  Trash2,
  ArrowRight,
  Users,
  School,
  RefreshCw,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import api from '../../api/axios';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import { Badge, Button, Card, ConfirmDialog } from '../../components/shadcn';

interface SessionRow {
  id: string;
  name: string;
  startDate: string | null;
  endDate: string | null;
  isActive: boolean;
  isClosed: boolean;
  notes: string | null;
  classCount: number;
  studentCount: number;
}

const fmtDate = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '—';

export const AcademicSessionTab: React.FC<{ onActiveYearChange?: (year: string) => void }> = ({
  onActiveYearChange,
}) => {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [currentYear, setCurrentYear] = useState('');
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const [newName, setNewName] = useState('');
  const [newStart, setNewStart] = useState('');
  const [newEnd, setNewEnd] = useState('');
  const [newNotes, setNewNotes] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<SessionRow | null>(null);
  const [activateTarget, setActivateTarget] = useState<SessionRow | null>(null);

  const loadSessions = async () => {
    setLoading(true);
    try {
      const res: any = await api.get('/api/system-admin/sessions');
      const data = res.data?.data || res.data || {};
      setSessions(Array.isArray(data.sessions) ? data.sessions : []);
      setCurrentYear(data.currentYear || '');
      if (data.currentYear && onActiveYearChange) onActiveYearChange(data.currentYear);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load academic sessions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) {
      toast.error('Enter session name (e.g. 2027-2028)');
      return;
    }
    setCreating(true);
    try {
      await api.post('/api/system-admin/sessions', {
        name: newName.trim(),
        startDate: newStart || null,
        endDate: newEnd || null,
        notes: newNotes.trim() || null,
      });
      toast.success(`Academic session ${newName.trim()} created`);
      setNewName('');
      setNewStart('');
      setNewEnd('');
      setNewNotes('');
      loadSessions();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create session');
    } finally {
      setCreating(false);
    }
  };

  const handleActivate = async (session: SessionRow) => {
    try {
      await api.post(`/api/system-admin/sessions/${session.id}/activate`);
      toast.success(`Active session switched to ${session.name}`);
      loadSessions();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to switch active session');
    } finally {
      setActivateTarget(null);
    }
  };

  const handleToggleLock = async (session: SessionRow) => {
    try {
      await api.put(`/api/system-admin/sessions/${session.id}`, {
        startDate: session.startDate,
        endDate: session.endDate,
        notes: session.notes,
        isClosed: !session.isClosed,
      });
      toast.success(session.isClosed ? `${session.name} unlocked` : `${session.name} locked`);
      loadSessions();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update session');
    }
  };

  const handleDelete = async (session: SessionRow) => {
    try {
      await api.delete(`/api/system-admin/sessions/${session.id}`);
      toast.success(`Deleted ${session.name}`);
      loadSessions();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Cannot delete session');
    } finally {
      setDeleteTarget(null);
    }
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-white/80 rounded-2xl border border-slate-200">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto space-y-4 pb-3">
      {/* Create New Session Card */}
      <Card className="p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white flex items-center justify-center shadow-sm">
              <CalendarDays className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black text-slate-900">Academic Sessions</h2>
              <p className="text-xs text-slate-500">
                Active Session: <strong className="text-indigo-700">{currentYear || '—'}</strong>
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => navigate('/students/promotion')}>
              <span>Student Promotion</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
            <Button variant="outline" size="icon" onClick={loadSessions} title="Refresh">
              <RefreshCw className="w-4 h-4" />
            </Button>
          </div>
        </div>

        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Session Name *</label>
            <input
              type="text"
              placeholder="e.g. 2027-2028"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/15"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Start Date</label>
            <input
              type="date"
              value={newStart}
              onChange={(e) => setNewStart(e.target.value)}
              className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs font-medium text-slate-900 outline-none focus:border-indigo-400"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">End Date</label>
            <input
              type="date"
              value={newEnd}
              onChange={(e) => setNewEnd(e.target.value)}
              className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs font-medium text-slate-900 outline-none focus:border-indigo-400"
            />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Notes</label>
            <input
              type="text"
              placeholder="Optional note"
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
              className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs font-medium text-slate-900 outline-none focus:border-indigo-400"
            />
          </div>
          <Button type="submit" variant="gradient" size="sm" className="h-9" disabled={creating}>
            <Plus className="w-4 h-4" />
            <span>{creating ? 'Adding...' : 'Add Session'}</span>
          </Button>
        </form>
      </Card>

      {/* Session Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {sessions.map((s) => (
          <Card
            key={s.id}
            className={`p-4 flex flex-col gap-3 border transition-all ${
              s.isActive ? 'border-indigo-300 ring-2 ring-indigo-500/15 bg-indigo-50/20' : ''
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-black text-slate-900 tabular-nums">{s.name}</h3>
                <p className="text-[11px] font-medium text-slate-500 mt-0.5">
                  {fmtDate(s.startDate)} → {fmtDate(s.endDate)}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                {s.isActive && (
                  <Badge variant="success">
                    <CheckCircle2 className="w-3 h-3" /> Active
                  </Badge>
                )}
                {s.isClosed && (
                  <Badge variant="warning">
                    <Lock className="w-3 h-3" /> Locked
                  </Badge>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-slate-50 border border-slate-100 px-3 py-2 flex items-center gap-2">
                <School className="w-3.5 h-3.5 text-indigo-600" />
                <div>
                  <p className="text-xs font-black text-slate-900 tabular-nums">{s.classCount}</p>
                  <p className="text-[10px] font-semibold text-slate-500">Classes</p>
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-100 px-3 py-2 flex items-center gap-2">
                <Users className="w-3.5 h-3.5 text-sky-600" />
                <div>
                  <p className="text-xs font-black text-slate-900 tabular-nums">{s.studentCount}</p>
                  <p className="text-[10px] font-semibold text-slate-500">Students</p>
                </div>
              </div>
            </div>

            {s.notes && <p className="text-[11px] text-slate-500 truncate">{s.notes}</p>}

            <div className="pt-2 border-t border-slate-100 flex items-center gap-2">
              {!s.isActive && !s.isClosed && (
                <Button size="sm" variant="default" className="flex-1 h-8" onClick={() => setActivateTarget(s)}>
                  Set Active
                </Button>
              )}
              {!s.isActive && (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8"
                  onClick={() => handleToggleLock(s)}
                  title={s.isClosed ? 'Unlock Session' : 'Lock Session'}
                >
                  {s.isClosed ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                </Button>
              )}
              {!s.isActive && s.classCount === 0 && (
                <Button
                  size="sm"
                  variant="outline"
                  className="h-8 text-rose-600 hover:bg-rose-50 hover:border-rose-200"
                  onClick={() => setDeleteTarget(s)}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>

      <ConfirmDialog
        open={Boolean(activateTarget)}
        onOpenChange={(o) => !o && setActivateTarget(null)}
        title={`Switch Active Session to ${activateTarget?.name}?`}
        description="School branding, new records and default filters will switch to this academic year immediately."
        confirmText="Set Active"
        variant="default"
        onConfirm={() => activateTarget && handleActivate(activateTarget)}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title={`Delete Session ${deleteTarget?.name}?`}
        description="Only sessions with zero linked classes can be deleted."
        confirmText="Delete"
        variant="destructive"
        onConfirm={() => deleteTarget && handleDelete(deleteTarget)}
      />
    </div>
  );
};
