import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Heart,
  MessageSquare,
  Phone,
  RefreshCw,
  Search,
  Send,
  Shield,
  Sparkles,
  Star,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';
import { getPhotoUrl } from '../../utils/photo';

interface FeedbackRecord {
  id: string;
  studentId: string;
  studentName: string;
  studentPhotoUrl?: string | null;
  rollNo: string;
  fatherName: string;
  fatherPhone: string;
  classId?: string | null;
  className: string;
  submittedByName: string;
  academicRating: number;
  disciplineRating: number;
  homeworkRating: number;
  participationRating: number;
  overallRating: number;
  category: string;
  priority: string;
  strengths: string;
  improvements: string;
  remarks: string;
  notifyParentRequired: boolean;
  status: string;
  adminNote: string;
  reviewedByName: string;
  reviewedAt?: string | null;
  createdAt: string;
}

const CATEGORIES = [
  { id: 'ACADEMIC', label: 'Academics', icon: BookOpen, cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  { id: 'BEHAVIOR', label: 'Discipline & Behavior', icon: Shield, cls: 'bg-violet-50 text-violet-700 border-violet-200' },
  { id: 'HOMEWORK', label: 'Homework & Effort', icon: CheckCircle2, cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  { id: 'ATTENDANCE', label: 'Attendance & Punctuality', icon: Calendar, cls: 'bg-amber-50 text-amber-800 border-amber-200' },
  { id: 'APPRECIATION', label: 'Appreciation', icon: Award, cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { id: 'HEALTH_WELLNESS', label: 'Health & Care', icon: Heart, cls: 'bg-rose-50 text-rose-700 border-rose-200' },
];

const PRIORITIES = [
  { id: 'POSITIVE', label: 'Positive', activeCls: 'bg-emerald-600 text-white border-emerald-600', badgeCls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  { id: 'NEUTRAL', label: 'General Note', activeCls: 'bg-slate-700 text-white border-slate-700', badgeCls: 'bg-slate-100 text-slate-700 border-slate-200' },
  { id: 'NEEDS_ATTENTION', label: 'Needs Attention', activeCls: 'bg-amber-500 text-white border-amber-500', badgeCls: 'bg-amber-50 text-amber-800 border-amber-200' },
  { id: 'URGENT', label: 'Urgent (Call Parent)', activeCls: 'bg-rose-600 text-white border-rose-600', badgeCls: 'bg-rose-50 text-rose-700 border-rose-200' },
];

const STATUS_BADGE: Record<string, string> = {
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  REVIEWED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  ACTION_TAKEN: 'bg-sky-50 text-sky-700 border-sky-200',
  RESOLVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

const StarInput: React.FC<{
  label: string;
  value: number;
  onChange: (val: number) => void;
}> = ({ label, value, onChange }) => (
  <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F8FAFF] border border-indigo-100/80">
    <span className="text-xs font-bold text-slate-700">{label}</span>
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          onClick={() => onChange(star)}
          className="p-0.5 cursor-pointer transition-transform hover:scale-110"
          aria-label={`${label} ${star} star`}
        >
          <Star
            className={`w-4 h-4 ${
              star <= value ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
            }`}
          />
        </button>
      ))}
      <span className="ml-1.5 text-[11px] font-black text-indigo-700 tabular-nums w-5 text-right">
        {value}/5
      </span>
    </div>
  </div>
);

export const StudentFeedbackTeacherPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'ENTRY' | 'HISTORY'>('ENTRY');
  const [students, setStudents] = useState<any[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(true);
  const [myFeedbacks, setMyFeedbacks] = useState<FeedbackRecord[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  // Student Picker Filters
  const [classFilter, setClassFilter] = useState('ALL');
  const [studentSearch, setStudentSearch] = useState('');
  const [selectedStudent, setSelectedStudent] = useState<any | null>(null);

  // History Filters
  const [historySearch, setHistorySearch] = useState('');
  const [historyStatus, setHistoryStatus] = useState('ALL');

  // Form State
  const [category, setCategory] = useState('ACADEMIC');
  const [priority, setPriority] = useState('POSITIVE');
  const [academicRating, setAcademicRating] = useState(5);
  const [disciplineRating, setDisciplineRating] = useState(5);
  const [homeworkRating, setHomeworkRating] = useState(5);
  const [participationRating, setParticipationRating] = useState(5);
  const [strengths, setStrengths] = useState('');
  const [improvements, setImprovements] = useState('');
  const [remarks, setRemarks] = useState('');
  const [notifyParentRequired, setNotifyParentRequired] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const overallRating = useMemo(
    () => ((academicRating + disciplineRating + homeworkRating + participationRating) / 4).toFixed(1),
    [academicRating, disciplineRating, homeworkRating, participationRating]
  );

  const loadStudents = async () => {
    try {
      setLoadingStudents(true);
      const res: any = await api.get('/api/students', { params: { limit: 5000 } });
      const list = Array.isArray(res?.data?.data) ? res.data.data : Array.isArray(res?.data) ? res.data : [];
      setStudents(list);
    } catch {
      toast.error('Failed to load students list');
    } finally {
      setLoadingStudents(false);
    }
  };

  const stats = useMemo(
    () => ({
      total: myFeedbacks.length,
      pending: myFeedbacks.filter((f) => f.status === 'PENDING').length,
      reviewed: myFeedbacks.filter((f) => f.status === 'REVIEWED' || f.status === 'ACTION_TAKEN').length,
      resolved: myFeedbacks.filter((f) => f.status === 'RESOLVED').length,
      urgent: myFeedbacks.filter((f) => f.priority === 'URGENT' || f.priority === 'NEEDS_ATTENTION').length,
    }),
    [myFeedbacks]
  );

  const loadMyFeedbacks = async () => {
    try {
      setLoadingHistory(true);
      const res: any = await api.get('/api/student-feedback/my');
      const raw = res?.data;
      const list = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : [];
      setMyFeedbacks(list);
    } catch {
      toast.error('Failed to load your feedback history');
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    loadStudents();
    loadMyFeedbacks();
  }, []);

  const classOptions = useMemo(() => {
    const map = new Map<string, string>();
    students.forEach((s: any) => {
      if (s.classId && s.class?.name) {
        map.set(s.classId, `${s.class.name} ${s.class.section || ''}`.trim());
      }
    });
    return Array.from(map.entries()).sort((a, b) => a[1].localeCompare(b[1]));
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return students
      .filter((s: any) => {
        if (classFilter !== 'ALL' && s.classId !== classFilter) return false;
        if (!q) return true;
        const name = (s.user?.name || '').toLowerCase();
        const roll = (s.rollNo || '').toLowerCase();
        const father = (s.fatherName || '').toLowerCase();
        return name.includes(q) || roll.includes(q) || father.includes(q);
      })
      .slice(0, 40);
  }, [students, classFilter, studentSearch]);

  const filteredHistory = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return myFeedbacks.filter((fb) => {
      if (historyStatus !== 'ALL' && fb.status !== historyStatus) return false;
      if (!q) return true;
      return `${fb.studentName} ${fb.rollNo} ${fb.className} ${fb.remarks} ${fb.adminNote}`
        .toLowerCase()
        .includes(q);
    });
  }, [myFeedbacks, historySearch, historyStatus]);

  const handlePriorityChange = (nextPriority: string) => {
    setPriority(nextPriority);
    if (nextPriority === 'URGENT') {
      setNotifyParentRequired(true);
    }
  };

  const resetFormFields = () => {
    setSelectedStudent(null);
    setCategory('ACADEMIC');
    setPriority('POSITIVE');
    setAcademicRating(5);
    setDisciplineRating(5);
    setHomeworkRating(5);
    setParticipationRating(5);
    setStrengths('');
    setImprovements('');
    setRemarks('');
    setNotifyParentRequired(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent) {
      toast.error('Please select a student first');
      return;
    }
    if (!remarks.trim()) {
      toast.error('Please enter your observation remarks');
      return;
    }

    setSubmitting(true);
    try {
      await api.post('/api/student-feedback', {
        studentId: selectedStudent.id,
        category,
        priority,
        academicRating,
        disciplineRating,
        homeworkRating,
        participationRating,
        strengths,
        improvements,
        remarks,
        notifyParentRequired,
      });
      toast.success(`Feedback for ${selectedStudent.user?.name || 'student'} sent to Admin!`);
      resetFormFields();
      loadMyFeedbacks();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to submit feedback');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeletePending = async (fb: FeedbackRecord) => {
    if (!confirm(`Delete pending feedback for ${fb.studentName}?`)) return;
    try {
      await api.delete(`/api/student-feedback/${fb.id}`);
      toast.success('Feedback entry removed');
      loadMyFeedbacks();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Unable to delete feedback');
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F7FC] text-slate-800 pb-10">
      <PageHeader
        title="Student Feedback Portal"
        icon={<MessageSquare className="w-5 h-5" />}
        action={
          <div className="flex items-center gap-2">
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 border border-white/25 text-white text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              Direct to Admin Review
            </span>
            <button
              type="button"
              onClick={loadMyFeedbacks}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingHistory ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
        {/* Sub-Tabs Navigation */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-2xl p-2 shadow-2xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('ENTRY')}
              className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition cursor-pointer ${
                activeTab === 'ENTRY'
                  ? 'bg-gradient-to-r from-[#4F46E5] to-[#6366F1] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-indigo-50'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
              Enter Student Feedback
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('HISTORY')}
              className={`px-4 py-2 rounded-xl text-xs font-black flex items-center gap-2 transition cursor-pointer ${
                activeTab === 'HISTORY'
                  ? 'bg-gradient-to-r from-[#4F46E5] to-[#6366F1] text-white shadow-sm'
                  : 'text-slate-600 hover:bg-indigo-50'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              My Submitted Feedbacks
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                  activeTab === 'HISTORY' ? 'bg-white/20 text-white' : 'bg-indigo-100 text-indigo-700'
                }`}
              >
                {stats.total}
              </span>
            </button>
          </div>

          <div className="hidden md:flex items-center gap-3 pr-2 text-xs font-bold">
            <span className="px-2.5 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
              Pending: {stats.pending}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              Reviewed / Resolved: {stats.reviewed + stats.resolved}
            </span>
          </div>
        </div>

        {activeTab === 'ENTRY' ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Main Entry Form (8 cols) */}
            <form
              onSubmit={handleSubmit}
              className="lg:col-span-8 bg-white border border-slate-200/90 rounded-3xl shadow-[0_8px_28px_rgba(15,23,42,0.05)] overflow-hidden"
            >
              <div className="h-1.5 bg-gradient-to-r from-[#4F46E5] via-[#7C3AED] to-[#10B981]" />

              <div className="p-5 sm:p-6 space-y-6">
                {/* Step 1: Student Selection */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-700 text-xs font-black flex items-center justify-center">
                        1
                      </span>
                      Select Student
                    </h2>
                    {selectedStudent && (
                      <button
                        type="button"
                        onClick={() => setSelectedStudent(null)}
                        className="text-xs font-bold text-rose-600 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" /> Change Student
                      </button>
                    )}
                  </div>

                  {selectedStudent ? (
                    <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-50/90 via-white to-emerald-50/70 border-2 border-indigo-200 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3">
                        {selectedStudent.user?.photoUrl ? (
                          <img
                            src={getPhotoUrl(selectedStudent.user.photoUrl)}
                            alt={selectedStudent.user.name}
                            className="w-12 h-12 rounded-2xl object-cover border-2 border-white shadow-xs"
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white font-black text-lg flex items-center justify-center shadow-xs">
                            {(selectedStudent.user?.name || 'S').charAt(0).toUpperCase()}
                          </div>
                        )}
                        <div>
                          <div className="text-sm font-black text-slate-900">
                            {selectedStudent.user?.name || 'Student'}
                          </div>
                          <div className="text-xs font-semibold text-slate-600">
                            Roll No: <strong className="text-indigo-700">{selectedStudent.rollNo}</strong> &bull; Class:{' '}
                            <strong>
                              {selectedStudent.class?.name || '-'} {selectedStudent.class?.section || ''}
                            </strong>
                          </div>
                          {selectedStudent.fatherName && (
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              Father: {selectedStudent.fatherName}{' '}
                              {selectedStudent.fatherPhone ? `• ${selectedStudent.fatherPhone}` : ''}
                            </div>
                          )}
                        </div>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-black flex items-center gap-1">
                        <Check className="w-3.5 h-3.5" /> Selected
                      </span>
                    </div>
                  ) : (
                    <div className="space-y-3 p-4 rounded-2xl bg-[#FAF9FF] border border-[#EAE7F6]">
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                        <select
                          value={classFilter}
                          onChange={(e) => setClassFilter(e.target.value)}
                          className="sm:col-span-4 px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-indigo-500"
                        >
                          <option value="ALL">All Classes</option>
                          {classOptions.map(([id, label]) => (
                            <option key={id} value={id}>
                              {label}
                            </option>
                          ))}
                        </select>
                        <div className="relative sm:col-span-8">
                          <Search className="w-4 h-4 text-indigo-400 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            value={studentSearch}
                            onChange={(e) => setStudentSearch(e.target.value)}
                            placeholder="Search student by Name, Roll No, or Father Name..."
                            className="w-full pl-9 pr-3 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500"
                          />
                        </div>
                      </div>

                      <div className="max-h-52 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2 pr-1">
                        {loadingStudents ? (
                          <div className="col-span-full py-6 text-center text-xs font-bold text-slate-400">
                            Loading students...
                          </div>
                        ) : filteredStudents.length === 0 ? (
                          <div className="col-span-full py-6 text-center text-xs font-bold text-slate-400">
                            No students match your search
                          </div>
                        ) : (
                          filteredStudents.map((s) => (
                            <button
                              key={s.id}
                              type="button"
                              onClick={() => setSelectedStudent(s)}
                              className="text-left p-2.5 rounded-xl bg-white hover:bg-indigo-50/70 border border-slate-200 hover:border-indigo-300 flex items-center gap-2.5 transition cursor-pointer"
                            >
                              <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 font-black text-xs flex items-center justify-center shrink-0">
                                {(s.user?.name || 'S').charAt(0).toUpperCase()}
                              </div>
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-black text-slate-900 truncate">
                                  {s.user?.name || 'Student'}
                                </div>
                                <div className="text-[10.5px] font-semibold text-slate-500 truncate">
                                  {s.rollNo} &bull; {s.class?.name || ''} {s.class?.section || ''}
                                </div>
                              </div>
                            </button>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Step 2: Category & Priority */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-2 border-t border-slate-100">
                  <div className="space-y-2.5">
                    <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-700 text-xs font-black flex items-center justify-center">
                        2
                      </span>
                      Feedback Category
                    </h2>
                    <div className="grid grid-cols-2 gap-2">
                      {CATEGORIES.map((cat) => {
                        const Icon = cat.icon;
                        const active = category === cat.id;
                        return (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => setCategory(cat.id)}
                            className={`px-3 py-2 rounded-xl border text-left text-[11px] font-bold flex items-center gap-2 transition cursor-pointer ${
                              active
                                ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            <Icon className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{cat.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-700 text-xs font-black flex items-center justify-center">
                        3
                      </span>
                      Attention Priority
                    </h2>
                    <div className="grid grid-cols-2 gap-2">
                      {PRIORITIES.map((p) => {
                        const active = priority === p.id;
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => handlePriorityChange(p.id)}
                            className={`px-3 py-2.5 rounded-xl border text-[11px] font-black transition cursor-pointer ${
                              active ? p.activeCls : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                          >
                            {p.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Step 4: Ratings */}
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between">
                    <h2 className="text-sm font-black text-slate-900 flex items-center gap-2">
                      <span className="w-6 h-6 rounded-lg bg-indigo-100 text-indigo-700 text-xs font-black flex items-center justify-center">
                        4
                      </span>
                      Performance &amp; Conduct Ratings
                    </h2>
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-black">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      Overall: {overallRating} / 5.0
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <StarInput label="Academic Progress" value={academicRating} onChange={setAcademicRating} />
                    <StarInput label="Discipline & Conduct" value={disciplineRating} onChange={setDisciplineRating} />
                    <StarInput label="Homework & Effort" value={homeworkRating} onChange={setHomeworkRating} />
                    <StarInput label="Class Participation" value={participationRating} onChange={setParticipationRating} />
                  </div>
                </div>

                {/* Step 5: Observation Notes */}
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
                        Key Strengths (Optional)
                      </label>
                      <input
                        type="text"
                        value={strengths}
                        onChange={(e) => setStrengths(e.target.value)}
                        placeholder="e.g. Good problem solving, neat classwork"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500 focus:bg-white"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
                        Areas for Improvement (Optional)
                      </label>
                      <input
                        type="text"
                        value={improvements}
                        onChange={(e) => setImprovements(e.target.value)}
                        placeholder="e.g. Needs daily Maths practice, regularity"
                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500 focus:bg-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
                      Detailed Teacher Observation / Remarks *
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      placeholder="Write clear observation for Principal & Admin review..."
                      className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500 focus:bg-white"
                    />
                  </div>

                  <label className="flex items-center gap-3 p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={notifyParentRequired}
                      onChange={(e) => setNotifyParentRequired(e.target.checked)}
                      className="w-4 h-4 accent-indigo-600 rounded"
                    />
                    <div className="flex-1">
                      <div className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                        <Phone className="w-3.5 h-3.5 text-amber-700" />
                        Request Office / Parent Call Follow-up
                      </div>
                      <div className="text-[11px] text-slate-600">
                        Flags Admin to review urgently and contact parents if required.
                      </div>
                    </div>
                  </label>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={resetFormFields}
                    className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer transition"
                  >
                    Reset Form
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#4F46E5] to-[#6366F1] hover:from-[#4338CA] hover:to-[#4F46E5] text-white text-xs sm:text-sm font-black shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-60 transition"
                  >
                    <Send className="w-4 h-4" />
                    {submitting ? 'Submitting...' : 'Submit Feedback to Admin'}
                  </button>
                </div>
              </div>
            </form>

            {/* Right Sidebar: Live Summary & Recent Feed (4 cols) */}
            <div className="lg:col-span-4 space-y-4">
              <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-2xs space-y-4">
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-indigo-600" />
                  Your Feedback Overview
                </h3>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-2xl bg-indigo-50/70 border border-indigo-100">
                    <div className="text-[10px] font-black text-indigo-700 uppercase">Total Sent</div>
                    <div className="text-xl font-black text-slate-900 mt-0.5 tabular-nums">{stats.total}</div>
                  </div>
                  <div className="p-3 rounded-2xl bg-amber-50/80 border border-amber-200/80">
                    <div className="text-[10px] font-black text-amber-800 uppercase">Pending Review</div>
                    <div className="text-xl font-black text-amber-700 mt-0.5 tabular-nums">{stats.pending}</div>
                  </div>
                  <div className="p-3 rounded-2xl bg-emerald-50/80 border border-emerald-200/80">
                    <div className="text-[10px] font-black text-emerald-700 uppercase">Reviewed</div>
                    <div className="text-xl font-black text-emerald-700 mt-0.5 tabular-nums">
                      {stats.reviewed + stats.resolved}
                    </div>
                  </div>
                  <div className="p-3 rounded-2xl bg-rose-50/80 border border-rose-200/80">
                    <div className="text-[10px] font-black text-rose-700 uppercase">Needs Action</div>
                    <div className="text-xl font-black text-rose-700 mt-0.5 tabular-nums">{stats.urgent}</div>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-slate-200 rounded-3xl p-5 shadow-2xs space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-black text-slate-900">Recent Submissions</h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('HISTORY')}
                    className="text-[11px] font-black text-indigo-600 hover:underline cursor-pointer"
                  >
                    View All &rarr;
                  </button>
                </div>

                {myFeedbacks.length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">
                    No student feedbacks submitted yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {myFeedbacks.slice(0, 5).map((fb) => (
                      <div
                        key={fb.id}
                        className="p-3 rounded-2xl bg-[#FAF9FF] border border-[#EAE7F6] space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-black text-slate-900 truncate">
                            {fb.studentName}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full border text-[9.5px] font-black shrink-0 ${
                              STATUS_BADGE[fb.status] || STATUS_BADGE.PENDING
                            }`}
                          >
                            {fb.status.replace('_', ' ')}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-[10.5px] text-slate-500">
                          <span>
                            {fb.className} &bull; {fb.category.replace('_', ' ')}
                          </span>
                          <span className="font-black text-amber-600">{fb.overallRating} ★</span>
                        </div>
                        {fb.adminNote && (
                          <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-100 text-[10.5px] font-semibold text-emerald-800">
                            Admin: {fb.adminNote}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : (
          /* HISTORY TAB */
          <div className="bg-white border border-slate-200 rounded-3xl shadow-2xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-slate-100 bg-[#FAF9FF] flex flex-wrap items-center justify-between gap-3">
              <div className="relative flex-1 min-w-[220px] max-w-md">
                <Search className="w-4 h-4 text-indigo-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                  placeholder="Search submitted feedbacks..."
                  className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-indigo-500"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {['ALL', 'PENDING', 'REVIEWED', 'ACTION_TAKEN', 'RESOLVED'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setHistoryStatus(st)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-black transition cursor-pointer ${
                      historyStatus === st
                        ? 'bg-indigo-600 text-white'
                        : 'bg-white border border-slate-200 text-slate-600 hover:bg-indigo-50'
                    }`}
                  >
                    {st.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>

            {loadingHistory ? (
              <div className="p-10 text-center text-xs font-bold text-slate-400">
                Loading your submitted feedbacks...
              </div>
            ) : filteredHistory.length === 0 ? (
              <div className="p-12 text-center space-y-2">
                <Users className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-sm font-bold text-slate-600">No feedback records found</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {filteredHistory.map((fb) => {
                  const pMeta = PRIORITIES.find((p) => p.id === fb.priority) || PRIORITIES[0];
                  return (
                    <div key={fb.id} className="p-4 sm:p-5 hover:bg-[#FAF9FF]/60 transition space-y-2.5">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="text-sm font-black text-slate-900">{fb.studentName}</h4>
                            <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-[10px] font-black">
                              {fb.rollNo}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-bold">
                              {fb.className}
                            </span>
                            <span className={`px-2 py-0.5 rounded-full border text-[10px] font-black ${pMeta.badgeCls}`}>
                              {pMeta.label}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {fb.category.replace('_', ' ')} &bull; Submitted{' '}
                            {new Date(fb.createdAt).toLocaleString('en-IN')}
                          </p>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-black">
                            {fb.overallRating} ★
                          </span>
                          <span
                            className={`px-2.5 py-1 rounded-full border text-[10.5px] font-black ${
                              STATUS_BADGE[fb.status] || STATUS_BADGE.PENDING
                            }`}
                          >
                            {fb.status.replace('_', ' ')}
                          </span>
                          {fb.status === 'PENDING' && (
                            <button
                              type="button"
                              onClick={() => handleDeletePending(fb)}
                              className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 cursor-pointer"
                              title="Delete pending feedback"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>

                      <p className="text-xs text-slate-700 leading-relaxed bg-slate-50 p-3 rounded-xl border border-slate-100">
                        {fb.remarks}
                      </p>

                      {(fb.strengths || fb.improvements) && (
                        <div className="flex flex-wrap gap-3 text-[11px]">
                          {fb.strengths && (
                            <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 font-semibold">
                              <strong>Strengths:</strong> {fb.strengths}
                            </span>
                          )}
                          {fb.improvements && (
                            <span className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-900 font-semibold">
                              <strong>Improve:</strong> {fb.improvements}
                            </span>
                          )}
                        </div>
                      )}

                      {fb.adminNote && (
                        <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-200 text-xs text-indigo-900 flex items-start gap-2">
                          <AlertCircle className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                          <div>
                            <strong>Admin Reply ({fb.reviewedByName || 'Principal Office'}):</strong> {fb.adminNote}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentFeedbackTeacherPage;
