import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  MessageCircle,
  MessageSquare,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import * as XLSX from 'xlsx';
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
  teacherId?: string | null;
  employeeId?: string;
  submittedByUserId: string;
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

const PRIORITY_STYLE: Record<string, string> = {
  POSITIVE: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  NEUTRAL: 'bg-slate-100 text-slate-700 border-slate-200',
  NEEDS_ATTENTION: 'bg-amber-50 text-amber-800 border-amber-200',
  URGENT: 'bg-rose-50 text-rose-700 border-rose-200',
};

const STATUS_STYLE: Record<string, string> = {
  PENDING: 'bg-amber-50 text-amber-800 border-amber-200',
  REVIEWED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  ACTION_TAKEN: 'bg-sky-50 text-sky-700 border-sky-200',
  RESOLVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

const cleanWaNumber = (raw: string) => {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  return digits.length === 10 ? `91${digits}` : digits;
};

export const StudentFeedbackAdminPage: React.FC = () => {
  const [feedbacks, setFeedbacks] = useState<FeedbackRecord[]>([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, urgent: 0, resolved: 0, avgRating: 0 });
  const [loading, setLoading] = useState(true);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [teacherFilter, setTeacherFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  // Review Modal
  const [activeReview, setActiveReview] = useState<FeedbackRecord | null>(null);
  const [reviewStatus, setReviewStatus] = useState('REVIEWED');
  const [adminNote, setAdminNote] = useState('');
  const [savingReview, setSavingReview] = useState(false);

  const fetchFeedbacks = async () => {
    try {
      setLoading(true);
      const res: any = await api.get('/api/student-feedback/admin');
      const payload = res?.data || res || {};
      const list = Array.isArray(payload.data) ? payload.data : Array.isArray(payload) ? payload : [];
      setFeedbacks(list);
      if (payload.stats) setStats(payload.stats);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load student feedbacks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeedbacks();
  }, []);

  const classOptions = useMemo(() => {
    const map = new Map<string, string>();
    feedbacks.forEach((f) => {
      if (f.className) map.set(f.className, f.className);
    });
    return Array.from(map.keys()).sort();
  }, [feedbacks]);

  const teacherOptions = useMemo(() => {
    const map = new Map<string, string>();
    feedbacks.forEach((f) => {
      if (f.submittedByName) map.set(f.submittedByName, f.submittedByName);
    });
    return Array.from(map.keys()).sort();
  }, [feedbacks]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return feedbacks.filter((fb) => {
      if (classFilter !== 'ALL' && fb.className !== classFilter) return false;
      if (teacherFilter !== 'ALL' && fb.submittedByName !== teacherFilter) return false;
      if (categoryFilter !== 'ALL' && fb.category !== categoryFilter) return false;
      if (priorityFilter !== 'ALL') {
        if (priorityFilter === 'ATTENTION_OR_URGENT') {
          if (fb.priority !== 'URGENT' && fb.priority !== 'NEEDS_ATTENTION') return false;
        } else if (fb.priority !== priorityFilter) {
          return false;
        }
      }
      if (statusFilter !== 'ALL') {
        if (statusFilter === 'RESOLVED_OR_ACTION') {
          if (fb.status !== 'RESOLVED' && fb.status !== 'ACTION_TAKEN') return false;
        } else if (fb.status !== statusFilter) {
          return false;
        }
      }
      if (!q) return true;
      return `${fb.studentName} ${fb.rollNo} ${fb.className} ${fb.submittedByName} ${fb.remarks} ${fb.strengths} ${fb.improvements} ${fb.adminNote}`
        .toLowerCase()
        .includes(q);
    });
  }, [feedbacks, searchTerm, classFilter, teacherFilter, categoryFilter, priorityFilter, statusFilter]);

  const resetFilters = () => {
    setSearchTerm('');
    setClassFilter('ALL');
    setTeacherFilter('ALL');
    setCategoryFilter('ALL');
    setPriorityFilter('ALL');
    setStatusFilter('ALL');
  };

  const openReviewModal = (fb: FeedbackRecord) => {
    setActiveReview(fb);
    setReviewStatus(fb.status === 'PENDING' ? 'REVIEWED' : fb.status);
    setAdminNote(fb.adminNote || '');
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeReview) return;
    setSavingReview(true);
    try {
      await api.put(`/api/student-feedback/${activeReview.id}/review`, {
        status: reviewStatus,
        adminNote,
      });
      toast.success('Feedback review saved & teacher notified!');
      setActiveReview(null);
      fetchFeedbacks();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save review');
    } finally {
      setSavingReview(false);
    }
  };

  const handleDelete = async (fb: FeedbackRecord) => {
    if (!confirm(`Delete feedback entry for ${fb.studentName} (${fb.rollNo})?`)) return;
    try {
      await api.delete(`/api/student-feedback/${fb.id}`);
      toast.success('Feedback entry deleted');
      fetchFeedbacks();
    } catch {
      toast.error('Failed to delete feedback');
    }
  };

  const exportExcel = () => {
    if (filtered.length === 0) {
      toast.error('No records to export');
      return;
    }
    const rows = filtered.map((f, idx) => ({
      'S.No': idx + 1,
      Date: new Date(f.createdAt).toLocaleDateString('en-IN'),
      'Student Name': f.studentName,
      'Roll No': f.rollNo,
      Class: f.className,
      'Submitted By (Teacher)': f.submittedByName,
      Category: f.category,
      Priority: f.priority,
      'Overall Rating': f.overallRating,
      'Academic Rating': f.academicRating,
      'Discipline Rating': f.disciplineRating,
      'Homework Rating': f.homeworkRating,
      'Participation Rating': f.participationRating,
      Strengths: f.strengths,
      Improvements: f.improvements,
      'Teacher Remarks': f.remarks,
      'Parent Call Flag': f.notifyParentRequired ? 'Yes' : 'No',
      'Admin Status': f.status,
      'Admin Note': f.adminNote,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Student Feedback');
    XLSX.writeFile(wb, `Student_Feedback_Report_${new Date().toISOString().slice(0, 10)}.xlsx`);
    toast.success('Excel exported!');
  };

  return (
    <div className="min-h-screen bg-[#F4F7FC] text-slate-800 pb-10">
      <PageHeader
        title="Student Feedback & Principal Review"
        icon={<MessageSquare className="w-5 h-5" />}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={exportExcel}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black shadow-xs transition cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Export Excel
            </button>
            <button
              type="button"
              onClick={fetchFeedbacks}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
        {/* 4 Executive KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={resetFilters}
            className="text-left bg-white border border-indigo-100 rounded-2xl p-4 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition cursor-pointer flex items-center justify-between gap-3"
          >
            <div>
              <span className="text-[10.5px] font-black uppercase tracking-wider text-indigo-600">
                Total Feedbacks
              </span>
              <div className="text-2xl font-black text-slate-900 mt-1 tabular-nums">{stats.total}</div>
              <div className="text-[11px] font-bold text-slate-500 mt-0.5 flex items-center gap-1">
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                Avg Score: {stats.avgRating} / 5.0
              </div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <Users className="w-5 h-5" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              resetFilters();
              setStatusFilter('PENDING');
            }}
            className="text-left bg-white border border-amber-200/80 rounded-2xl p-4 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition cursor-pointer flex items-center justify-between gap-3"
          >
            <div>
              <span className="text-[10.5px] font-black uppercase tracking-wider text-amber-700">
                Pending Review
              </span>
              <div className="text-2xl font-black text-amber-700 mt-1 tabular-nums">{stats.pending}</div>
              <div className="text-[11px] font-bold text-slate-500 mt-0.5">Tap to filter pending</div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-white flex items-center justify-center shadow-sm shrink-0">
              <Clock className="w-5 h-5" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              resetFilters();
              setPriorityFilter('ATTENTION_OR_URGENT');
            }}
            className="text-left bg-white border border-rose-200/80 rounded-2xl p-4 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition cursor-pointer flex items-center justify-between gap-3"
          >
            <div>
              <span className="text-[10.5px] font-black uppercase tracking-wider text-rose-700">
                Needs Attention / Urgent
              </span>
              <div className="text-2xl font-black text-rose-600 mt-1 tabular-nums">{stats.urgent}</div>
              <div className="text-[11px] font-bold text-slate-500 mt-0.5">Parent call / follow-up</div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <AlertCircle className="w-5 h-5" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              resetFilters();
              setStatusFilter('RESOLVED_OR_ACTION');
            }}
            className="text-left bg-white border border-emerald-200/80 rounded-2xl p-4 shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition cursor-pointer flex items-center justify-between gap-3"
          >
            <div>
              <span className="text-[10.5px] font-black uppercase tracking-wider text-emerald-700">
                Actioned &amp; Resolved
              </span>
              <div className="text-2xl font-black text-emerald-700 mt-1 tabular-nums">{stats.resolved}</div>
              <div className="text-[11px] font-bold text-slate-500 mt-0.5">Tap to filter resolved</div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-sm shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </button>
        </div>

        {/* Filter Bar */}
        <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
            <div className="relative lg:col-span-2">
              <Search className="w-4 h-4 text-indigo-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search student, roll no, teacher, remarks..."
                className="w-full pl-9 pr-3 py-2 bg-[#FAF9FF] border border-[#EAE7F6] rounded-xl text-xs font-semibold outline-none focus:border-indigo-500"
              />
            </div>

            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="px-3 py-2 bg-[#FAF9FF] border border-[#EAE7F6] rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-indigo-500"
            >
              <option value="ALL">All Classes</option>
              {classOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              value={teacherFilter}
              onChange={(e) => setTeacherFilter(e.target.value)}
              className="px-3 py-2 bg-[#FAF9FF] border border-[#EAE7F6] rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-indigo-500"
            >
              <option value="ALL">All Teachers</option>
              {teacherOptions.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="px-3 py-2 bg-[#FAF9FF] border border-[#EAE7F6] rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-indigo-500"
            >
              <option value="ALL">All Priorities</option>
              <option value="URGENT">Urgent</option>
              <option value="NEEDS_ATTENTION">Needs Attention</option>
              <option value="POSITIVE">Positive</option>
              <option value="NEUTRAL">General Note</option>
            </select>

            <div className="flex gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="flex-1 px-3 py-2 bg-[#FAF9FF] border border-[#EAE7F6] rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-indigo-500"
              >
                <option value="ALL">All Statuses</option>
                <option value="PENDING">Pending</option>
                <option value="REVIEWED">Reviewed</option>
                <option value="ACTION_TAKEN">Action Taken</option>
                <option value="RESOLVED">Resolved</option>
              </select>
              <button
                type="button"
                onClick={resetFilters}
                title="Reset filters"
                className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer transition"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-1">
            {['ALL', 'ACADEMIC', 'BEHAVIOR', 'HOMEWORK', 'ATTENDANCE', 'APPRECIATION', 'HEALTH_WELLNESS'].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1 rounded-full text-[10.5px] font-black transition cursor-pointer ${
                  categoryFilter === cat
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-indigo-50'
                }`}
              >
                {cat === 'ALL' ? 'All Categories' : cat.replace('_', ' ')}
              </button>
            ))}
            <span className="ml-auto text-[11px] font-bold text-slate-500">
              Showing {filtered.length} of {feedbacks.length}
            </span>
          </div>
        </div>

        {/* Executive Feedback Table */}
        <div className="bg-white border border-[#EAE7F6] rounded-3xl overflow-hidden shadow-[0_8px_28px_rgba(91,33,182,0.06)]">
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-gradient-to-r from-[#5B21B6] via-[#4F46E5] to-[#4338CA] text-white uppercase text-[10.5px] font-black tracking-wider">
                  <th className="p-4">Student</th>
                  <th className="p-4">Submitted By</th>
                  <th className="p-4">Category &amp; Priority</th>
                  <th className="p-4">Rating</th>
                  <th className="p-4">Teacher Observation</th>
                  <th className="p-4">Status</th>
                  <th className="p-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EAE7F6]">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="p-10 text-center font-bold text-slate-400">
                      Loading student feedback entries...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-12 text-center space-y-2">
                      <Sparkles className="w-8 h-8 text-indigo-300 mx-auto" />
                      <div className="text-sm font-bold text-slate-600">No feedback entries match your filters</div>
                      <div className="text-xs text-slate-400">
                        Feedback submitted by teachers from Teacher Login appears here immediately.
                      </div>
                    </td>
                  </tr>
                ) : (
                  filtered.map((fb) => {
                    const waNum = cleanWaNumber(fb.fatherPhone);
                    const waText = `Hello ${fb.fatherName || 'Parent'}, regarding ${fb.studentName} (${fb.className}): ${fb.remarks}`;
                    return (
                      <tr key={fb.id} className="even:bg-[#FAF9FF] hover:bg-indigo-50/40 transition align-top">
                        <td className="p-4">
                          <div className="flex items-center gap-2.5 min-w-[170px]">
                            {fb.studentPhotoUrl ? (
                              <img
                                src={getPhotoUrl(fb.studentPhotoUrl)}
                                alt={fb.studentName}
                                className="w-10 h-10 rounded-xl object-cover border border-slate-200 shrink-0"
                              />
                            ) : (
                              <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 font-black text-sm flex items-center justify-center shrink-0">
                                {(fb.studentName || 'S').charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div>
                              <div className="font-black text-slate-900">{fb.studentName}</div>
                              <div className="flex flex-wrap items-center gap-1 mt-0.5">
                                <span className="px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-black">
                                  {fb.rollNo}
                                </span>
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-bold">
                                  {fb.className}
                                </span>
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="p-4 min-w-[140px]">
                          <div className="font-black text-slate-800">{fb.submittedByName}</div>
                          <div className="text-[10.5px] text-slate-500 mt-0.5">
                            {new Date(fb.createdAt).toLocaleDateString('en-IN')}{' '}
                            {new Date(fb.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </td>

                        <td className="p-4 space-y-1.5 min-w-[145px]">
                          <div className="inline-block px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-black">
                            {fb.category.replace('_', ' ')}
                          </div>
                          <div>
                            <span
                              className={`inline-block px-2 py-0.5 rounded-full border text-[10px] font-black ${
                                PRIORITY_STYLE[fb.priority] || PRIORITY_STYLE.NEUTRAL
                              }`}
                            >
                              {fb.priority.replace('_', ' ')}
                            </span>
                          </div>
                          {fb.notifyParentRequired && (
                            <div className="inline-flex items-center gap-1 text-[10px] font-black text-rose-600">
                              <Phone className="w-3 h-3" /> Call Parent
                            </div>
                          )}
                        </td>

                        <td className="p-4 whitespace-nowrap">
                          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 font-black">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            {fb.overallRating}
                          </div>
                          <div className="text-[10px] font-bold text-slate-500 mt-1">
                            A:{fb.academicRating} D:{fb.disciplineRating} H:{fb.homeworkRating} P:{fb.participationRating}
                          </div>
                        </td>

                        <td className="p-4 max-w-xs space-y-1.5">
                          <p className="text-slate-700 font-medium line-clamp-3">{fb.remarks}</p>
                          {fb.adminNote && (
                            <div className="px-2.5 py-1.5 rounded-lg bg-indigo-50 border border-indigo-100 text-[10.5px] font-bold text-indigo-800">
                              Admin: {fb.adminNote}
                            </div>
                          )}
                        </td>

                        <td className="p-4 whitespace-nowrap">
                          <span
                            className={`inline-block px-2.5 py-1 rounded-full border text-[10px] font-black ${
                              STATUS_STYLE[fb.status] || STATUS_STYLE.PENDING
                            }`}
                          >
                            {fb.status.replace('_', ' ')}
                          </span>
                        </td>

                        <td className="p-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openReviewModal(fb)}
                              className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-black cursor-pointer transition"
                            >
                              Review
                            </button>
                            {waNum && (
                              <a
                                href={`https://wa.me/${waNum}?text=${encodeURIComponent(waText)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 transition"
                                title="Message parent on WhatsApp"
                              >
                                <MessageCircle className="w-4 h-4" />
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDelete(fb)}
                              className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 cursor-pointer transition"
                              title="Delete entry"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Light-Theme Admin Review Modal */}
      {activeReview && (
        <div
          className="fixed inset-0 z-50 bg-slate-600/30 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setActiveReview(null)}
        >
          <div
            className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto border border-indigo-100 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between gap-3 bg-[#FAF9FF]">
              <div>
                <span className="text-[10px] font-black uppercase tracking-wider text-indigo-600">
                  Principal &amp; Admin Review
                </span>
                <h3 className="text-lg font-black text-slate-900">
                  {activeReview.studentName} ({activeReview.rollNo})
                </h3>
                <p className="text-xs font-semibold text-slate-500">
                  {activeReview.className} &bull; Submitted by {activeReview.submittedByName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveReview(null)}
                className="w-9 h-9 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveReview} className="p-5 sm:p-6 space-y-5">
              {/* Parent Contact & Rating Breakdown */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-center">
                {[
                  ['Academic', activeReview.academicRating],
                  ['Discipline', activeReview.disciplineRating],
                  ['Homework', activeReview.homeworkRating],
                  ['Participation', activeReview.participationRating],
                ].map(([lbl, val]) => (
                  <div key={String(lbl)} className="p-3 rounded-2xl bg-[#F8FAFF] border border-indigo-100">
                    <div className="text-[10px] font-black uppercase text-slate-500">{lbl}</div>
                    <div className="text-base font-black text-amber-600 mt-0.5">{val} / 5 ★</div>
                  </div>
                ))}
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
                  <div className="text-[10px] font-black uppercase text-slate-500 mb-1">Teacher Remarks</div>
                  <p className="text-slate-800 font-semibold leading-relaxed">{activeReview.remarks}</p>
                </div>

                {(activeReview.strengths || activeReview.improvements) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {activeReview.strengths && (
                      <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
                        <strong className="block text-[10px] uppercase">Strengths</strong>
                        {activeReview.strengths}
                      </div>
                    )}
                    {activeReview.improvements && (
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900">
                        <strong className="block text-[10px] uppercase">Needs Improvement</strong>
                        {activeReview.improvements}
                      </div>
                    )}
                  </div>
                )}

                {activeReview.fatherPhone && (
                  <div className="p-3 rounded-2xl bg-indigo-50/70 border border-indigo-100 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-black uppercase text-indigo-700 block">Parent Contact</span>
                      <strong className="text-slate-900">
                        {activeReview.fatherName || 'Parent'} &bull; {activeReview.fatherPhone}
                      </strong>
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={`tel:${activeReview.fatherPhone}`}
                        className="px-3 py-1.5 rounded-xl bg-white border border-indigo-200 text-indigo-700 text-[11px] font-black inline-flex items-center gap-1"
                      >
                        <Phone className="w-3.5 h-3.5" /> Call
                      </a>
                      {cleanWaNumber(activeReview.fatherPhone) && (
                        <a
                          href={`https://wa.me/${cleanWaNumber(activeReview.fatherPhone)}?text=${encodeURIComponent(
                            `Hello ${activeReview.fatherName || 'Parent'}, update regarding ${activeReview.studentName} (${activeReview.className}): ${activeReview.remarks}`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-[11px] font-black inline-flex items-center gap-1"
                        >
                          <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-[11px] font-black text-slate-600 uppercase mb-1.5">
                    Update Admin Review Status
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {['PENDING', 'REVIEWED', 'ACTION_TAKEN', 'RESOLVED'].map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setReviewStatus(st)}
                        className={`py-2 px-3 rounded-xl border text-[11px] font-black cursor-pointer transition ${
                          reviewStatus === st
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-indigo-50'
                        }`}
                      >
                        {st.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-black text-slate-600 uppercase mb-1">
                    Principal / Admin Action Note (Visible to Teacher)
                  </label>
                  <textarea
                    rows={3}
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                    placeholder="Record action taken, parent call summary, or instructions for teacher..."
                    className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setActiveReview(null)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingReview}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black cursor-pointer disabled:opacity-60"
                >
                  {savingReview ? 'Saving...' : 'Save Review & Notify Teacher'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentFeedbackAdminPage;
