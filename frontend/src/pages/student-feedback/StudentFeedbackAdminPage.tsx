import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  MessageCircle,
  MessageSquare,
  Phone,
  Printer,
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
import { SCHOOL_NAME, getSchoolBranding, getEffectiveSchoolAddress } from '../../config/branding';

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

const CATEGORY_STYLE: Record<string, string> = {
  ACADEMIC: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  BEHAVIOR: 'bg-violet-50 text-violet-700 border-violet-200',
  HOMEWORK: 'bg-amber-50 text-amber-800 border-amber-200',
  ATTENDANCE: 'bg-sky-50 text-sky-700 border-sky-200',
  APPRECIATION: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  HEALTH_WELLNESS: 'bg-rose-50 text-rose-700 border-rose-200',
};

const STATUS_STYLE: Record<string, string> = {
  PENDING: 'bg-amber-50 text-amber-800 border-amber-300',
  REVIEWED: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  ACTION_TAKEN: 'bg-sky-50 text-sky-700 border-sky-200',
  RESOLVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
};

const escHtml = (val: any) =>
  String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const cleanWaNumber = (raw: string) => {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  return digits.length === 10 ? `91${digits}` : digits;
};

const printHtmlViaIframe = (html: string) => {
  const existing = document.getElementById('feedback-print-frame');
  if (existing) existing.remove();

  const iframe = document.createElement('iframe');
  iframe.id = 'feedback-print-frame';
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document;
  if (!doc) return;
  doc.open();
  doc.write(html);
  doc.close();

  setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
  }, 250);
};

export const StudentFeedbackAdminPage: React.FC = () => {
  const [feedbacks, setFeedbacks] = useState<FeedbackRecord[]>([]);
  const [schoolInfo, setSchoolInfo] = useState<{ schoolName?: string; address?: string; phone?: string }>({});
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
      const [fbRes, setRes]: any = await Promise.all([
        api.get('/api/student-feedback/admin'),
        api.get('/api/settings').catch(() => null),
      ]);
      const raw = fbRes?.data;
      const list: FeedbackRecord[] = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.data)
          ? raw.data
          : [];
      setFeedbacks(list);
      const sData = setRes?.data || {};
      if (sData.schoolName) {
        setSchoolInfo({
          schoolName: sData.schoolName,
          address: sData.address,
          phone: sData.phone,
        });
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load student feedbacks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeedbacks();
  }, []);

  // Compute live KPI metrics directly from loaded list
  const stats = useMemo(() => {
    const total = feedbacks.length;
    const pending = feedbacks.filter((f) => f.status === 'PENDING').length;
    const urgent = feedbacks.filter(
      (f) => f.priority === 'URGENT' || f.priority === 'NEEDS_ATTENTION' || f.notifyParentRequired
    ).length;
    const resolved = feedbacks.filter(
      (f) => f.status === 'RESOLVED' || f.status === 'ACTION_TAKEN' || f.status === 'REVIEWED'
    ).length;
    const avgRating =
      total > 0
        ? Number((feedbacks.reduce((sum, r) => sum + (Number(r.overallRating) || 0), 0) / total).toFixed(1))
        : 0;
    return { total, pending, urgent, resolved, avgRating };
  }, [feedbacks]);

  const classOptions = useMemo(() => {
    const set = new Set<string>();
    feedbacks.forEach((f) => {
      if (f.className) set.add(f.className);
    });
    return Array.from(set).sort();
  }, [feedbacks]);

  const teacherOptions = useMemo(() => {
    const set = new Set<string>();
    feedbacks.forEach((f) => {
      if (f.submittedByName) set.add(f.submittedByName);
    });
    return Array.from(set).sort();
  }, [feedbacks]);

  const filtered = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return feedbacks.filter((fb) => {
      if (classFilter !== 'ALL' && fb.className !== classFilter) return false;
      if (teacherFilter !== 'ALL' && fb.submittedByName !== teacherFilter) return false;
      if (categoryFilter !== 'ALL' && fb.category !== categoryFilter) return false;
      if (priorityFilter !== 'ALL') {
        if (priorityFilter === 'ATTENTION_OR_URGENT') {
          if (fb.priority !== 'URGENT' && fb.priority !== 'NEEDS_ATTENTION' && !fb.notifyParentRequired) {
            return false;
          }
        } else if (fb.priority !== priorityFilter) {
          return false;
        }
      }
      if (statusFilter !== 'ALL') {
        if (statusFilter === 'RESOLVED_OR_ACTION') {
          if (fb.status !== 'RESOLVED' && fb.status !== 'ACTION_TAKEN' && fb.status !== 'REVIEWED') return false;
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

  const printSingleSlip = (fb: FeedbackRecord) => {
    const b = getSchoolBranding();
    const sName = escHtml(schoolInfo.schoolName || b.schoolName);
    const sAddr = escHtml(getEffectiveSchoolAddress(schoolInfo.address));
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Student Feedback Slip - ${escHtml(fb.studentName)}</title>
      <style>
        @page { size: A4 portrait; margin: 14mm; }
        body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 0; background: #fff; }
        .sheet { border: 2px solid #0c2e7a; border-radius: 12px; padding: 20px; }
        .header { text-align: center; border-bottom: 2px solid #e2e8f0; padding-bottom: 12px; margin-bottom: 16px; }
        .header h1 { margin: 0; font-size: 20px; color: #0c2e7a; letter-spacing: 0.4px; }
        .header p { margin: 4px 0 0; font-size: 11px; color: #475569; font-weight: 600; }
        .badge { display: inline-block; margin-top: 8px; padding: 4px 12px; border-radius: 999px; background: #eef2ff; color: #0c2e7a; font-size: 11px; font-weight: 800; text-transform: uppercase; }
        .grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-bottom: 16px; }
        .box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 10px 12px; font-size: 12px; }
        .lbl { font-size: 10px; text-transform: uppercase; color: #64748b; font-weight: 700; display: block; margin-bottom: 3px; }
        .ratings { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin-bottom: 16px; text-align: center; }
        .rbox { border: 1px solid #cbd5e1; border-radius: 8px; padding: 8px; background: #fffbeb; }
        .rval { font-size: 16px; font-weight: 800; color: #b45309; }
        .section { border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; margin-bottom: 12px; font-size: 12.5px; line-height: 1.5; }
        .signs { display: flex; justify-content: space-between; margin-top: 42px; padding-top: 8px; font-size: 11px; font-weight: 700; color: #334155; }
        .sigline { border-top: 1px solid #94a3b8; width: 150px; text-align: center; padding-top: 5px; }
      </style></head><body>
      <div class="sheet">
        <div class="header">
          <h1>${sName}</h1>
          <p>${sAddr}</p>
          <span class="badge">Student Feedback &amp; Counselling Report</span>
        </div>
        <div class="grid">
          <div class="box"><span class="lbl">Student Name</span><strong>${escHtml(fb.studentName)}</strong></div>
          <div class="box"><span class="lbl">Roll No &amp; Class</span><strong>${escHtml(fb.rollNo)} &bull; ${escHtml(fb.className)}</strong></div>
          <div class="box"><span class="lbl">Father / Parent</span><strong>${escHtml(fb.fatherName || '-')} ${fb.fatherPhone ? `(${escHtml(fb.fatherPhone)})` : ''}</strong></div>
          <div class="box"><span class="lbl">Submitted By Teacher</span><strong>${escHtml(fb.submittedByName)} &bull; ${new Date(fb.createdAt).toLocaleDateString('en-IN')}</strong></div>
          <div class="box"><span class="lbl">Category &amp; Priority</span><strong>${escHtml(fb.category.replace('_', ' '))} (${escHtml(fb.priority.replace('_', ' '))})</strong></div>
          <div class="box"><span class="lbl">Admin Review Status</span><strong>${escHtml(fb.status.replace('_', ' '))}${fb.notifyParentRequired ? ' • Parent Follow-up' : ''}</strong></div>
        </div>
        <div class="ratings">
          <div class="rbox"><span class="lbl">Academic</span><div class="rval">${fb.academicRating}/5</div></div>
          <div class="rbox"><span class="lbl">Discipline</span><div class="rval">${fb.disciplineRating}/5</div></div>
          <div class="rbox"><span class="lbl">Homework</span><div class="rval">${fb.homeworkRating}/5</div></div>
          <div class="rbox"><span class="lbl">Participation</span><div class="rval">${fb.participationRating}/5</div></div>
          <div class="rbox" style="background:#eef2ff;"><span class="lbl">Overall</span><div class="rval" style="color:#0c2e7a;">${fb.overallRating}/5</div></div>
        </div>
        <div class="section"><span class="lbl">Teacher Observation Remarks</span>${escHtml(fb.remarks)}</div>
        ${fb.strengths ? `<div class="section"><span class="lbl">Key Strengths</span>${escHtml(fb.strengths)}</div>` : ''}
        ${fb.improvements ? `<div class="section"><span class="lbl">Areas for Improvement</span>${escHtml(fb.improvements)}</div>` : ''}
        ${fb.adminNote ? `<div class="section" style="background:#f0fdf4;border-color:#bbf7d0;"><span class="lbl">Principal / Admin Note (${escHtml(fb.reviewedByName || 'Office')})</span>${escHtml(fb.adminNote)}</div>` : ''}
        <div class="signs">
          <div class="sigline">Class Teacher</div>
          <div class="sigline">Parent Signature</div>
          <div class="sigline">Principal / Admin</div>
        </div>
      </div></body></html>`;
    printHtmlViaIframe(html);
  };

  const printFullReport = () => {
    if (filtered.length === 0) {
      toast.error('No feedback records to print');
      return;
    }
    const b = getSchoolBranding();
    const sName = escHtml(schoolInfo.schoolName || b.schoolName);
    const sAddr = escHtml(getEffectiveSchoolAddress(schoolInfo.address));
    const rowsHtml = filtered
      .map(
        (fb, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td><strong>${escHtml(fb.studentName)}</strong><br><small>${escHtml(fb.rollNo)} • ${escHtml(fb.className)}</small></td>
        <td>${escHtml(fb.submittedByName)}<br><small>${new Date(fb.createdAt).toLocaleDateString('en-IN')}</small></td>
        <td>${escHtml(fb.category.replace('_', ' '))}<br><small><strong>${escHtml(fb.priority.replace('_', ' '))}</strong></small></td>
        <td style="text-align:center;font-weight:800;">${fb.overallRating}/5<br><small>A:${fb.academicRating} D:${fb.disciplineRating} H:${fb.homeworkRating} P:${fb.participationRating}</small></td>
        <td>${escHtml(fb.remarks)}${fb.adminNote ? `<br><small><em>Admin: ${escHtml(fb.adminNote)}</em></small>` : ''}</td>
        <td style="font-weight:700;">${escHtml(fb.status.replace('_', ' '))}</td>
      </tr>`
      )
      .join('');

    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Student Feedback Register</title>
      <style>
        @page { size: A4 landscape; margin: 10mm; }
        body { font-family: Arial, Helvetica, sans-serif; color: #0f172a; margin: 0; }
        .top { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #0c2e7a; padding-bottom: 8px; margin-bottom: 12px; }
        .top h1 { margin: 0; font-size: 18px; color: #0c2e7a; }
        .top p { margin: 2px 0 0; font-size: 11px; color: #475569; }
        .meta { text-align: right; font-size: 11px; color: #334155; }
        table { width: 100%; border-collapse: collapse; font-size: 11px; }
        th { background: #0c2e7a; color: #fff; padding: 7px 8px; text-align: left; font-size: 10px; text-transform: uppercase; }
        td { border: 1px solid #cbd5e1; padding: 6px 8px; vertical-align: top; }
        tr:nth-child(even) td { background: #f8fafc; }
      </style></head><body>
      <div class="top">
        <div>
          <h1>${sName} — Student Feedback Register</h1>
          <p>${sAddr}</p>
        </div>
        <div class="meta">
          <div>Printed: ${new Date().toLocaleString('en-IN')}</div>
          <div>Total Entries: <strong>${filtered.length}</strong> &bull; Pending: <strong>${stats.pending}</strong> &bull; Avg Rating: <strong>${stats.avgRating}/5</strong></div>
        </div>
      </div>
      <table>
        <thead>
          <tr>
            <th style="width:32px;">S.No</th>
            <th>Student Details</th>
            <th>Submitted By</th>
            <th>Category / Priority</th>
            <th>Rating</th>
            <th>Observation &amp; Admin Note</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table></body></html>`;
    printHtmlViaIframe(html);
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
        action={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={printFullReport}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white text-[#0C2E7A] hover:bg-indigo-50 text-xs font-black shadow-xs transition cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Report
            </button>
            <button
              type="button"
              onClick={exportExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-black shadow-xs transition cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Export Excel
            </button>
            <button
              type="button"
              onClick={fetchFeedbacks}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold border border-white/20 transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        }
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 space-y-5">
        {/* 4 Vibrant Tap-to-Filter KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <button
            type="button"
            onClick={resetFilters}
            className="text-left bg-gradient-to-br from-white via-[#F5F7FF] to-[#E0E7FF]/70 border border-indigo-200/80 rounded-2xl p-4 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition cursor-pointer flex items-center justify-between gap-3 group"
          >
            <div>
              <span className="text-[10.5px] font-black uppercase tracking-wider text-indigo-700">
                Total Feedbacks
              </span>
              <div className="text-2xl font-black text-slate-900 mt-1 tabular-nums">{stats.total}</div>
              <div className="text-[11px] font-bold text-slate-600 mt-1 flex items-center gap-1">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                Avg Score: {stats.avgRating} / 5.0
              </div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white flex items-center justify-center shadow-sm shrink-0 group-hover:scale-105 transition">
              <Users className="w-5 h-5" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              resetFilters();
              setStatusFilter('PENDING');
            }}
            className="text-left bg-gradient-to-br from-white via-[#FFFBEB] to-[#FEF3C7]/75 border border-amber-200/90 rounded-2xl p-4 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition cursor-pointer flex items-center justify-between gap-3 group"
          >
            <div>
              <span className="text-[10.5px] font-black uppercase tracking-wider text-amber-800">
                Pending Review
              </span>
              <div className="text-2xl font-black text-amber-900 mt-1 tabular-nums">{stats.pending}</div>
              <div className="text-[11px] font-bold text-amber-800/80 mt-1">Tap to filter pending →</div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-white flex items-center justify-center shadow-sm shrink-0 group-hover:scale-105 transition">
              <Clock className="w-5 h-5" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              resetFilters();
              setPriorityFilter('ATTENTION_OR_URGENT');
            }}
            className="text-left bg-gradient-to-br from-white via-[#FFF1F2] to-[#FFE4E6]/75 border border-rose-200/90 rounded-2xl p-4 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition cursor-pointer flex items-center justify-between gap-3 group"
          >
            <div>
              <span className="text-[10.5px] font-black uppercase tracking-wider text-rose-700">
                Needs Attention / Urgent
              </span>
              <div className="text-2xl font-black text-rose-700 mt-1 tabular-nums">{stats.urgent}</div>
              <div className="text-[11px] font-bold text-rose-700/80 mt-1">Parent call / follow-up →</div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-rose-500 to-pink-600 text-white flex items-center justify-center shadow-sm shrink-0 group-hover:scale-105 transition">
              <AlertCircle className="w-5 h-5" />
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              resetFilters();
              setStatusFilter('RESOLVED_OR_ACTION');
            }}
            className="text-left bg-gradient-to-br from-white via-[#ECFDF5] to-[#D1FAE5]/75 border border-emerald-200/90 rounded-2xl p-4 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition cursor-pointer flex items-center justify-between gap-3 group"
          >
            <div>
              <span className="text-[10.5px] font-black uppercase tracking-wider text-emerald-800">
                Reviewed &amp; Resolved
              </span>
              <div className="text-2xl font-black text-emerald-800 mt-1 tabular-nums">{stats.resolved}</div>
              <div className="text-[11px] font-bold text-emerald-800/80 mt-1">Tap to filter reviewed →</div>
            </div>
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-sm shrink-0 group-hover:scale-105 transition">
              <CheckCircle2 className="w-5 h-5" />
            </div>
          </button>
        </div>

        {/* Unified Workspace Card: Filters + Category Chips + Crisp Contrast Table */}
        <div className="bg-white border border-slate-200/90 rounded-3xl overflow-hidden shadow-[0_12px_32px_-10px_rgba(79,70,229,0.10)]">
          {/* Filter Controls Inside Unified Card */}
          <div className="p-4 bg-gradient-to-r from-[#EEF2FF]/50 via-white to-[#ECFDF5]/40 border-b border-slate-200/80 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
              <div className="relative lg:col-span-2">
                <Search className="w-4 h-4 text-indigo-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search student, roll no, teacher, remarks..."
                  className="w-full pl-9 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold outline-none focus:border-indigo-500 shadow-2xs"
                />
              </div>

              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-indigo-500 shadow-2xs cursor-pointer"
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
                className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-indigo-500 shadow-2xs cursor-pointer"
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
                className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-indigo-500 shadow-2xs cursor-pointer"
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
                  className="flex-1 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 outline-none focus:border-indigo-500 shadow-2xs cursor-pointer"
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
                  className="px-2.5 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 cursor-pointer transition shadow-2xs"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <div className="flex flex-wrap items-center gap-1.5">
                {['ALL', 'ACADEMIC', 'BEHAVIOR', 'HOMEWORK', 'ATTENDANCE', 'APPRECIATION', 'HEALTH_WELLNESS'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1 rounded-full text-[10.5px] font-black transition cursor-pointer border ${
                      categoryFilter === cat
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-indigo-50 hover:text-indigo-700'
                    }`}
                  >
                    {cat === 'ALL' ? 'All Categories' : cat.replace('_', ' ')}
                  </button>
                ))}
              </div>

              <span className="px-2.5 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-[11px] font-black text-indigo-700">
                Showing {filtered.length} of {feedbacks.length}
              </span>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="custom-report-table w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-gradient-to-r from-[#4F46E5] via-[#6366F1] to-[#7C3AED] text-white uppercase text-[11px] font-black tracking-wider">
                  <th className="!text-white px-4 py-3.5">Student</th>
                  <th className="!text-white px-4 py-3.5">Submitted By</th>
                  <th className="!text-white px-4 py-3.5">Category &amp; Priority</th>
                  <th className="!text-white px-4 py-3.5">Rating Breakdown</th>
                  <th className="!text-white px-4 py-3.5">Teacher Observation</th>
                  <th className="!text-white px-4 py-3.5">Status</th>
                  <th className="!text-white px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="p-12 text-center font-bold text-slate-400">
                      Loading student feedback entries...
                    </td>
                  </tr>
                ) : filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-14 text-center space-y-2">
                      <Sparkles className="w-8 h-8 text-indigo-300 mx-auto" />
                      <div className="text-sm font-black text-slate-700">No feedback entries match your filters</div>
                      <div className="text-xs text-slate-500">
                        Feedback submitted by teachers from Teacher Login appears here immediately.
                      </div>
                    </td>
                  </tr>
                ) : (
                  filtered.map((fb) => {
                    const waNum = cleanWaNumber(fb.fatherPhone);
                    const waText = `Hello ${fb.fatherName || 'Parent'}, regarding ${fb.studentName} (${fb.className}): ${fb.remarks}`;
                    return (
                      <tr key={fb.id} className="even:bg-[#FAF9FF]/60 hover:bg-indigo-50/45 transition align-middle">
                        <td className="px-4 py-3.5 border-r border-slate-100">
                          <div className="flex items-center gap-3 min-w-[190px]">
                            {fb.studentPhotoUrl ? (
                              <img
                                src={getPhotoUrl(fb.studentPhotoUrl)}
                                alt={fb.studentName}
                                className="w-11 h-11 rounded-xl object-cover border-2 border-indigo-100 shadow-2xs shrink-0"
                              />
                            ) : (
                              <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white font-black text-sm flex items-center justify-center shadow-2xs shrink-0">
                                {(fb.studentName || 'S').charAt(0).toUpperCase()}
                              </div>
                            )}
                            <div>
                              <div className="font-black text-slate-900 text-[13px]">{fb.studentName}</div>
                              <div className="flex flex-wrap items-center gap-1 mt-1">
                                <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-100 text-[10px] font-black font-mono">
                                  {fb.rollNo}
                                </span>
                                <span className="px-2 py-0.5 rounded-md bg-sky-50 text-sky-700 border border-sky-100 text-[10px] font-bold">
                                  {fb.className}
                                </span>
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 border-r border-slate-100 min-w-[145px]">
                          <div className="font-extrabold text-slate-800">{fb.submittedByName}</div>
                          <div className="text-[10.5px] font-semibold text-slate-500 mt-1">
                            {new Date(fb.createdAt).toLocaleDateString('en-IN')} &bull;{' '}
                            {new Date(fb.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </td>

                        <td className="px-4 py-3.5 border-r border-slate-100 space-y-1.5 min-w-[155px]">
                          <div>
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-md border text-[10px] font-black ${
                                CATEGORY_STYLE[fb.category] || 'bg-slate-100 text-slate-700 border-slate-200'
                              }`}
                            >
                              {fb.category.replace('_', ' ')}
                            </span>
                          </div>
                          <div>
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full border text-[10px] font-black ${
                                PRIORITY_STYLE[fb.priority] || PRIORITY_STYLE.NEUTRAL
                              }`}
                            >
                              {fb.priority === 'NEUTRAL' ? 'GENERAL' : fb.priority.replace('_', ' ')}
                            </span>
                          </div>
                          {fb.notifyParentRequired && (
                            <div className="inline-flex items-center gap-1 text-[10px] font-black text-rose-600">
                              <Phone className="w-3 h-3" /> Call Parent
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3.5 border-r border-slate-100 whitespace-nowrap">
                          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 font-black">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            <span>{fb.overallRating} / 5</span>
                          </div>
                          <div className="grid grid-cols-2 gap-1 mt-1.5 text-[9.5px] font-bold text-slate-600">
                            <span className="px-1.5 py-0.5 rounded bg-indigo-50/70">Acad: {fb.academicRating}</span>
                            <span className="px-1.5 py-0.5 rounded bg-violet-50/70">Disc: {fb.disciplineRating}</span>
                            <span className="px-1.5 py-0.5 rounded bg-amber-50/70">HW: {fb.homeworkRating}</span>
                            <span className="px-1.5 py-0.5 rounded bg-emerald-50/70">Part: {fb.participationRating}</span>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 border-r border-slate-100 max-w-xs space-y-1.5">
                          <p className="text-slate-700 font-medium line-clamp-3 leading-relaxed">{fb.remarks}</p>
                          {fb.adminNote && (
                            <div className="px-2.5 py-1.5 rounded-lg bg-indigo-50 border border-indigo-100 text-[10.5px] font-bold text-indigo-800">
                              Principal: {fb.adminNote}
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3.5 border-r border-slate-100 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10.5px] font-black ${
                              STATUS_STYLE[fb.status] || STATUS_STYLE.PENDING
                            }`}
                          >
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${
                                fb.status === 'RESOLVED'
                                  ? 'bg-emerald-500'
                                  : fb.status === 'REVIEWED'
                                    ? 'bg-indigo-500'
                                    : fb.status === 'ACTION_TAKEN'
                                      ? 'bg-sky-500'
                                      : 'bg-amber-500'
                              }`}
                            />
                            {fb.status.replace('_', ' ')}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openReviewModal(fb)}
                              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#4F46E5] to-[#6D28D9] hover:opacity-95 text-white text-[11px] font-black cursor-pointer shadow-2xs transition"
                            >
                              Review
                            </button>
                            <button
                              type="button"
                              onClick={() => printSingleSlip(fb)}
                              className="p-2 rounded-xl bg-sky-50 hover:bg-sky-600 text-sky-700 hover:text-white border border-sky-200 cursor-pointer transition"
                              title="Print student feedback slip"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                            {waNum && (
                              <a
                                href={`https://wa.me/${waNum}?text=${encodeURIComponent(waText)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-2 rounded-xl bg-emerald-50 hover:bg-emerald-600 text-emerald-700 hover:text-white border border-emerald-200 transition"
                                title="Message parent on WhatsApp"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => handleDelete(fb)}
                              className="p-2 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 cursor-pointer transition"
                              title="Delete entry"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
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
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => printSingleSlip(activeReview)}
                  className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-[#0C2E7A] hover:bg-indigo-50 text-xs font-black inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> Print Slip
                </button>
                <button
                  type="button"
                  onClick={() => setActiveReview(null)}
                  className="w-9 h-9 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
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
