import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  GraduationCap,
  MapPin,
  Phone,
  Printer,
  Search,
  Shield,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { useAuth } from '../../hooks/useAuth';
import { PageHeader } from '../../components/UI/PageHeader';
import { LoadingSpinner } from '../../components/UI/LoadingSpinner';
import { printGatePassSlip } from '../../components/gate-pass/GatePassPrint';
import type { SchoolSettingsData } from '../../components/gate-pass/GatePassPrint';
import { getPhotoUrl } from '../../utils/photo';
import { sortClasses } from '../../utils/sortClasses';

interface StudentOption {
  id: string;
  rollNo?: string;
  fatherName?: string;
  fatherPhone?: string;
  motherPhone?: string;
  guardianPhone?: string;
  user?: {
    id?: string;
    name?: string;
    phone?: string;
    photoUrl?: string;
  };
  class?: {
    id?: string;
    name?: string;
    section?: string;
  };
}

interface TeacherOption {
  id: string;
  userId?: string;
  employeeId?: string;
  designation?: string;
  user?: {
    id?: string;
    name?: string;
    phone?: string;
    photoUrl?: string;
  };
}

const PRESET_REASONS = [
  'Medical Checkup / Fever',
  'Family Emergency',
  'Parent Escort Early Leave',
  'Official School Duty',
  'Personal Urgent Work',
];

export const IssueGatePassPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';
  const isStudent = user?.role === 'STUDENT';

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [schoolSettings, setSchoolSettings] = useState<SchoolSettingsData | null>(null);
  const [students, setStudents] = useState<StudentOption[]>([]);
  const [teachers, setTeachers] = useState<TeacherOption[]>([]);

  const [requestType, setRequestType] = useState<'STUDENT' | 'TEACHER'>('STUDENT');
  const [selectedClassFilter, setSelectedClassFilter] = useState('ALL');
  const [personSearch, setPersonSearch] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [selectedTeacherId, setSelectedTeacherId] = useState('');

  const [reason, setReason] = useState('');
  const [destination, setDestination] = useState('');
  const [exitTime, setExitTime] = useState(() => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  });
  const [expectedReturn, setExpectedReturn] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    let mounted = true;
    const loadData = async () => {
      try {
        setLoading(true);
        if (isStudent) {
          const [settingsRes, profileRes] = await Promise.all([
            api.get('/api/settings').catch(() => null),
            api.get('/api/students/my-profile').catch(() => null),
          ]);
          if (!mounted) return;
          if (settingsRes?.data) {
            setSchoolSettings(settingsRes.data?.data ?? settingsRes.data);
          }
          const prof = profileRes?.data?.data ?? profileRes?.data;
          if (prof?.id) {
            setStudents([prof]);
            setSelectedStudentId(prof.id);
          }
          return;
        }

        const [settingsRes, studentsRes, teachersRes] = await Promise.all([
          api.get('/api/settings').catch(() => null),
          api.get('/api/students?limit=5000').catch(() => null),
          isAdmin ? api.get('/api/teachers?limit=1000').catch(() => null) : Promise.resolve(null),
        ]);
        if (!mounted) return;
        if (settingsRes?.data) {
          setSchoolSettings(settingsRes.data?.data ?? settingsRes.data);
        }
        const rawStudents = studentsRes?.data?.data ?? studentsRes?.data;
        if (Array.isArray(rawStudents)) setStudents(rawStudents);

        const rawTeachers = teachersRes?.data?.data ?? teachersRes?.data;
        if (Array.isArray(rawTeachers)) setTeachers(rawTeachers);
      } catch {
        toast.error('Failed to load students & gate pass setup');
      } finally {
        if (mounted) setLoading(false);
      }
    };
    loadData();
    return () => {
      mounted = false;
    };
  }, [isAdmin, isStudent]);

  const uniqueClasses = useMemo(() => {
    const map = new Map<string, { name: string }>();
    students.forEach((s) => {
      if (s.class?.name && !map.has(s.class.name)) {
        map.set(s.class.name, { name: s.class.name });
      }
    });
    return sortClasses(Array.from(map.values())).map((c) => c.name);
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = personSearch.trim().toLowerCase();
    return students.filter((s) => {
      if (selectedClassFilter !== 'ALL' && s.class?.name !== selectedClassFilter) return false;
      if (!q) return true;
      const name = String(s.user?.name || '').toLowerCase();
      const roll = String(s.rollNo || '').toLowerCase();
      const phone = String(s.fatherPhone || s.motherPhone || s.user?.phone || '').toLowerCase();
      return name.includes(q) || roll.includes(q) || phone.includes(q);
    });
  }, [students, selectedClassFilter, personSearch]);

  const filteredTeachers = useMemo(() => {
    const q = personSearch.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter((t) => {
      const name = String(t.user?.name || '').toLowerCase();
      const empId = String(t.employeeId || '').toLowerCase();
      const phone = String(t.user?.phone || '').toLowerCase();
      return name.includes(q) || empId.includes(q) || phone.includes(q);
    });
  }, [teachers, personSearch]);

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) || null,
    [students, selectedStudentId]
  );

  const selectedTeacher = useMemo(
    () => teachers.find((t) => t.id === selectedTeacherId) || null,
    [teachers, selectedTeacherId]
  );

  const handleIssue = async (e: React.FormEvent, printAfter = false) => {
    e.preventDefault();
    if (requestType === 'STUDENT' && !selectedStudentId) {
      toast.error('Please select a student');
      return;
    }
    if (requestType === 'TEACHER' && !selectedTeacherId) {
      toast.error('Please select a teacher / staff member');
      return;
    }
    if (!reason.trim()) {
      toast.error('Please enter a reason for departure');
      return;
    }

    try {
      setSubmitting(true);
      const res: any = await api.post('/api/gate-pass', {
        requestType,
        studentId: requestType === 'STUDENT' ? selectedStudentId : undefined,
        teacherId: requestType === 'TEACHER' ? selectedTeacherId : undefined,
        reason: reason.trim(),
        destination: destination.trim() || undefined,
        exitTime: exitTime || undefined,
        expectedReturn: expectedReturn || undefined,
        notes: notes.trim() || undefined,
      });
      const created = res?.data?.data ?? res?.data;
      toast.success(isAdmin ? 'Gate pass issued & approved!' : 'Gate pass request submitted!');
      if (printAfter && created) {
        printGatePassSlip(created, schoolSettings || undefined);
      }
      navigate('/leave/gate-pass');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to issue gate pass');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-[#F4F7FC]">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-[#F4F7FC] text-slate-800 overflow-hidden">
      <PageHeader
        title="Issue New Gate Pass"
        icon={<Shield className="w-5 h-5" />}
        action={
          <Link
            to="/leave/gate-pass"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-extrabold transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Gate Pass</span>
          </Link>
        }
      />

      <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6">
        <form
          onSubmit={(e) => handleIssue(e, false)}
          className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
        >
          {/* Left Form Panel */}
          <div className="lg:col-span-8 bg-white rounded-3xl border border-[#DDD7F3] shadow-sm p-5 sm:p-6 space-y-5">
            {!isStudent && isAdmin && (
              <div className="grid grid-cols-2 gap-2.5 p-1.5 rounded-2xl bg-slate-100 border border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setRequestType('STUDENT');
                    setPersonSearch('');
                  }}
                  className={`py-2.5 px-4 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer transition ${
                    requestType === 'STUDENT'
                      ? 'bg-white text-[#5B21B6] shadow-sm border border-[#DDD6FE]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <GraduationCap className="w-4 h-4" />
                  <span>Student Gate Pass</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRequestType('TEACHER');
                    setPersonSearch('');
                  }}
                  className={`py-2.5 px-4 rounded-xl text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer transition ${
                    requestType === 'TEACHER'
                      ? 'bg-white text-[#5B21B6] shadow-sm border border-[#DDD6FE]'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>Teacher / Staff Pass</span>
                </button>
              </div>
            )}

            {/* Person Selection */}
            {!isStudent && (
              <div className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                  <div className={requestType === 'STUDENT' ? 'sm:col-span-8 relative' : 'sm:col-span-12 relative'}>
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={personSearch}
                      onChange={(e) => setPersonSearch(e.target.value)}
                      placeholder={
                        requestType === 'STUDENT'
                          ? 'Search student name, roll no, or parent phone...'
                          : 'Search teacher name, employee ID, or phone...'
                      }
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500"
                    />
                  </div>

                  {requestType === 'STUDENT' && (
                    <div className="sm:col-span-4">
                      <select
                        value={selectedClassFilter}
                        onChange={(e) => {
                          setSelectedClassFilter(e.target.value);
                          setSelectedStudentId('');
                        }}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                      >
                        <option value="ALL">All Classes ({students.length})</option>
                        {uniqueClasses.map((cls) => (
                          <option key={cls} value={cls}>
                            {cls}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 mb-1.5">
                    {requestType === 'STUDENT'
                      ? `Select Student * (${filteredStudents.length} available)`
                      : `Select Teacher / Staff * (${filteredTeachers.length} available)`}
                  </label>
                  {requestType === 'STUDENT' ? (
                    <select
                      required
                      value={selectedStudentId}
                      onChange={(e) => setSelectedStudentId(e.target.value)}
                      className="w-full px-3.5 py-3 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                    >
                      <option value="">-- Choose from {filteredStudents.length} students --</option>
                      {filteredStudents.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.user?.name || 'Student'} ({s.rollNo || 'No Roll'}) — {s.class ? `${s.class.name} ${s.class.section || ''}`.trim() : 'No Class'}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <select
                      required
                      value={selectedTeacherId}
                      onChange={(e) => setSelectedTeacherId(e.target.value)}
                      className="w-full px-3.5 py-3 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                    >
                      <option value="">-- Choose from {filteredTeachers.length} staff --</option>
                      {filteredTeachers.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.user?.name || 'Staff'} ({t.employeeId || 'ID'}) — {t.designation || 'Faculty'}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
            )}

            {/* Reason for Departure */}
            <div className="space-y-2">
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600">
                Reason for Departure *
              </label>
              <div className="flex flex-wrap gap-2">
                {PRESET_REASONS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setReason(preset)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      reason === preset
                        ? 'bg-violet-600 text-white border-violet-600 shadow-2xs'
                        : 'bg-slate-50 hover:bg-violet-50 text-slate-700 border-slate-200'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
              <input
                required
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Specify departure reason..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-violet-500/20"
              />
            </div>

            {/* Destination, Exit Time, Expected Return */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 mb-1.5">
                  Destination / Escort
                </label>
                <input
                  type="text"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="e.g. Home / Hospital"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 mb-1.5">
                  Exit Time
                </label>
                <input
                  type="time"
                  value={exitTime}
                  onChange={(e) => setExitTime(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
                />
              </div>
              <div>
                <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 mb-1.5">
                  Expected Return
                </label>
                <input
                  type="time"
                  value={expectedReturn}
                  onChange={(e) => setExpectedReturn(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-600 mb-1.5">
                Security / Escort Notes (Optional)
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Parent ID verified, vehicle number, or special gate instructions..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
              />
            </div>

            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-end gap-2.5">
              <Link
                to="/leave/gate-pass"
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-extrabold hover:bg-slate-50"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#6D28D9] to-[#4C1D95] hover:opacity-95 text-white text-xs font-extrabold shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-60"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{submitting ? 'Issuing...' : isAdmin ? 'Issue & Approve' : 'Submit Pass Request'}</span>
              </button>
              {isAdmin && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={(e) => handleIssue(e as any, true)}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold shadow-sm flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <Printer className="w-4 h-4" />
                  <span>Issue &amp; Print Slip</span>
                </button>
              )}
            </div>
          </div>

          {/* Right Live Preview Card */}
          <div className="lg:col-span-4 space-y-4">
            <div className="bg-white rounded-3xl border border-[#DDD7F3] shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white flex items-center justify-between">
                <span className="text-xs font-black uppercase tracking-wider">Pass Summary</span>
                <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-black">
                  {isAdmin ? 'AUTO-APPROVED' : 'PENDING'}
                </span>
              </div>

              <div className="p-5 space-y-4">
                {requestType === 'STUDENT' && selectedStudent ? (
                  <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-violet-50/70 border border-violet-200">
                    <div className="w-12 h-12 rounded-xl bg-white border border-violet-200 overflow-hidden flex items-center justify-center shrink-0">
                      {selectedStudent.user?.photoUrl ? (
                        <img
                          src={getPhotoUrl(selectedStudent.user.photoUrl)}
                          alt={selectedStudent.user?.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <GraduationCap className="w-6 h-6 text-violet-600" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-black text-slate-900 truncate">{selectedStudent.user?.name}</div>
                      <div className="text-xs font-bold text-violet-700">
                        {selectedStudent.rollNo || 'No Roll'} • {selectedStudent.class?.name || ''} {selectedStudent.class?.section || ''}
                      </div>
                      {(selectedStudent.fatherPhone || selectedStudent.user?.phone) && (
                        <div className="text-[11px] text-slate-600 flex items-center gap-1 mt-0.5">
                          <Phone className="w-3 h-3" />
                          <span>{selectedStudent.fatherPhone || selectedStudent.user?.phone}</span>
                        </div>
                      )}
                    </div>
                  </div>
                ) : requestType === 'TEACHER' && selectedTeacher ? (
                  <div className="flex items-center gap-3 p-3.5 rounded-2xl bg-violet-50/70 border border-violet-200">
                    <div className="w-12 h-12 rounded-xl bg-white border border-violet-200 flex items-center justify-center shrink-0">
                      <UserCheck className="w-6 h-6 text-violet-600" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-black text-slate-900 truncate">{selectedTeacher.user?.name}</div>
                      <div className="text-xs font-bold text-violet-700">
                        {selectedTeacher.employeeId || 'Staff'} • {selectedTeacher.designation || 'Faculty'}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs font-semibold text-slate-500">
                    Select a {requestType === 'STUDENT' ? 'student' : 'staff member'} to preview pass details.
                  </div>
                )}

                <div className="space-y-2 text-xs">
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500 font-semibold flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-violet-500" /> Exit Time
                    </span>
                    <span className="font-black text-slate-900">{exitTime || 'Now'}</span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-slate-100">
                    <span className="text-slate-500 font-semibold flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-violet-500" /> Destination
                    </span>
                    <span className="font-bold text-slate-800">{destination || '—'}</span>
                  </div>
                  <div className="py-1.5">
                    <span className="text-slate-500 font-semibold block mb-1">Reason</span>
                    <span className="font-bold text-slate-900">{reason || 'Not specified yet'}</span>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2 text-[11px] font-semibold text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    {isAdmin
                      ? 'Admin passes are automatically approved for immediate gate slip print.'
                      : 'Request will be routed to the Principal / Admin for approval.'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default IssueGatePassPage;
