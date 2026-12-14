import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  GraduationCap,
  Plus,
  RefreshCw,
  Star,
  Trash2,
  TrendingUp,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';

interface TeacherMetric {
  teacherId: string;
  employeeCode: string;
  name: string;
  specialization: string;
  subjectsAssigned: number;
  attendanceRate: number;
  markedDays: number;
  avgReviewScore: number | null;
  trainingsCompleted: number;
}

interface ReviewItem {
  id: string;
  staffType: string;
  staffId: string;
  employeeCode: string;
  staffName: string;
  reviewPeriod: string;
  punctualityScore: number;
  qualityScore: number;
  teamworkScore: number;
  overallScore: number;
  rating: string;
  appraisalPercent: number;
  remarks: string;
  reviewedBy: string;
}

interface WorkReportItem {
  id: string;
  staffId: string;
  employeeCode: string;
  staffName: string;
  reportDate: string;
  taskTitle: string;
  summary: string;
  hoursSpent: number;
  status: string;
}

interface TrainingItem {
  id: string;
  staffId: string;
  employeeCode: string;
  staffName: string;
  programTitle: string;
  organizer: string;
  trainingDate: string;
  hours: number;
  certificateStatus: string;
}

interface StaffOption {
  id: string;
  staffType: 'TEACHER' | 'STAFF';
  employeeCode: string;
  fullName: string;
}

type PerfTab = 'TEACHER_METRICS' | 'EVALUATIONS' | 'WORK_REPORTS' | 'TRAINING';

export const HRPerformancePage: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<PerfTab>('TEACHER_METRICS');
  const [loading, setLoading] = useState(true);

  const [teacherMetrics, setTeacherMetrics] = useState<TeacherMetric[]>([]);
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [workReports, setWorkReports] = useState<WorkReportItem[]>([]);
  const [trainings, setTrainings] = useState<TrainingItem[]>([]);
  const [staffList, setStaffList] = useState<StaffOption[]>([]);

  const [reviewForm, setReviewForm] = useState({
    staffKey: '',
    reviewPeriod: 'Term 1 (2026-27)',
    punctualityScore: '85',
    qualityScore: '88',
    teamworkScore: '90',
    appraisalPercent: '10',
    remarks: '',
  });
  const [savingReview, setSavingReview] = useState(false);

  const [workForm, setWorkForm] = useState({
    staffKey: '',
    reportDate: new Date().toISOString().slice(0, 10),
    taskTitle: '',
    summary: '',
    hoursSpent: '2',
  });
  const [savingWork, setSavingWork] = useState(false);

  const [trainForm, setTrainForm] = useState({
    staffKey: '',
    programTitle: '',
    organizer: '',
    trainingDate: new Date().toISOString().slice(0, 10),
    hours: '6',
    certificateStatus: 'COMPLETED',
  });
  const [savingTrain, setSavingTrain] = useState(false);

  const loadData = async () => {
    try {
      setLoading(true);
      const [perfRes, staffRes]: any = await Promise.all([
        api.get('/api/hr/performance'),
        api.get('/api/hr/staff'),
      ]);
      const d = perfRes?.data || {};
      setTeacherMetrics(Array.isArray(d.teacherMetrics) ? d.teacherMetrics : []);
      setReviews(Array.isArray(d.reviews) ? d.reviews : []);
      setWorkReports(Array.isArray(d.workReports) ? d.workReports : []);
      setTrainings(Array.isArray(d.trainings) ? d.trainings : []);
      setStaffList(Array.isArray(staffRes?.data) ? staffRes.data : []);
    } catch {
      toast.error('Failed to load staff performance data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const stats = useMemo(() => {
    const avgScore =
      reviews.length > 0
        ? Math.round(reviews.reduce((a, r) => a + Number(r.overallScore || 0), 0) / reviews.length)
        : 0;
    return {
      teachers: teacherMetrics.length,
      reviews: reviews.length,
      avgScore,
      workReports: workReports.length,
      trainings: trainings.length,
    };
  }, [teacherMetrics, reviews, workReports, trainings]);

  const resolveStaff = (key: string) => {
    const [staffType, staffId] = key.split('__');
    return staffList.find((s) => s.id === staffId && s.staffType === staffType);
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    const st = resolveStaff(reviewForm.staffKey);
    if (!st) {
      toast.error('Please select a staff member');
      return;
    }
    try {
      setSavingReview(true);
      await api.post('/api/hr/performance/reviews', {
        staffType: st.staffType,
        staffId: st.id,
        employeeCode: st.employeeCode,
        staffName: st.fullName,
        reviewPeriod: reviewForm.reviewPeriod,
        punctualityScore: Number(reviewForm.punctualityScore),
        qualityScore: Number(reviewForm.qualityScore),
        teamworkScore: Number(reviewForm.teamworkScore),
        appraisalPercent: Number(reviewForm.appraisalPercent) || 0,
        remarks: reviewForm.remarks,
      });
      toast.success('Performance evaluation saved!');
      setReviewForm((p) => ({ ...p, remarks: '' }));
      await loadData();
    } catch {
      toast.error('Failed to save evaluation');
    } finally {
      setSavingReview(false);
    }
  };

  const handleSaveWork = async (e: React.FormEvent) => {
    e.preventDefault();
    const st = resolveStaff(workForm.staffKey);
    if (!st || !workForm.taskTitle.trim()) {
      toast.error('Select staff and enter task title');
      return;
    }
    try {
      setSavingWork(true);
      await api.post('/api/hr/performance/work-reports', {
        staffType: st.staffType,
        staffId: st.id,
        employeeCode: st.employeeCode,
        staffName: st.fullName,
        reportDate: workForm.reportDate,
        taskTitle: workForm.taskTitle,
        summary: workForm.summary,
        hoursSpent: Number(workForm.hoursSpent) || 1,
      });
      toast.success('Work report logged!');
      setWorkForm((p) => ({ ...p, taskTitle: '', summary: '' }));
      await loadData();
    } catch {
      toast.error('Failed to save work report');
    } finally {
      setSavingWork(false);
    }
  };

  const handleSaveTraining = async (e: React.FormEvent) => {
    e.preventDefault();
    const st = resolveStaff(trainForm.staffKey);
    if (!st || !trainForm.programTitle.trim()) {
      toast.error('Select staff and enter training title');
      return;
    }
    try {
      setSavingTrain(true);
      await api.post('/api/hr/performance/trainings', {
        staffType: st.staffType,
        staffId: st.id,
        employeeCode: st.employeeCode,
        staffName: st.fullName,
        programTitle: trainForm.programTitle,
        organizer: trainForm.organizer,
        trainingDate: trainForm.trainingDate,
        hours: Number(trainForm.hours) || 4,
        certificateStatus: trainForm.certificateStatus,
      });
      toast.success('Training record added!');
      setTrainForm((p) => ({ ...p, programTitle: '', organizer: '' }));
      await loadData();
    } catch {
      toast.error('Failed to save training record');
    } finally {
      setSavingTrain(false);
    }
  };

  return (
    <div className="flex-1 overflow-auto bg-[#F4F7FC]" style={{ minHeight: 'calc(100vh - 64px)' }}>
      <PageHeader
        title="Staff Performance, Appraisals & Training"
        icon={<TrendingUp className="w-5 h-5" />}
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/hr')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-extrabold cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              HR Hub
            </button>
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-bold cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        }
      />

      <div className="max-w-[1440px] mx-auto p-4 sm:p-6 space-y-5">
        {/* 4 Pastel KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            type="button"
            onClick={() => setActiveTab('TEACHER_METRICS')}
            className="text-left px-5 py-4 rounded-2xl bg-[#EAF3FF] border border-[#CFE2FF] flex items-center gap-4 cursor-pointer"
          >
            <div className="w-11 h-11 rounded-2xl bg-white/80 border border-blue-200 flex items-center justify-center shrink-0">
              <GraduationCap className="w-6 h-6 text-[#0B63CE]" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#1E3A8A]">Tracked Faculty</div>
              <div className="text-2xl font-black text-[#0F172A]">{stats.teachers}</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('EVALUATIONS')}
            className="text-left px-5 py-4 rounded-2xl bg-[#EEF2FF] border border-indigo-200 flex items-center gap-4 cursor-pointer"
          >
            <div className="w-11 h-11 rounded-2xl bg-white/80 border border-indigo-200 flex items-center justify-center shrink-0">
              <Star className="w-6 h-6 text-indigo-600" />
            </div>
            <div>
              <div className="text-xs font-bold text-indigo-900">Evaluations ({stats.reviews})</div>
              <div className="text-2xl font-black text-[#0F172A]">{stats.avgScore}% Avg</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('WORK_REPORTS')}
            className="text-left px-5 py-4 rounded-2xl bg-[#FEF6DC] border border-[#FDE68A] flex items-center gap-4 cursor-pointer"
          >
            <div className="w-11 h-11 rounded-2xl bg-white/80 border border-amber-200 flex items-center justify-center shrink-0">
              <ClipboardList className="w-6 h-6 text-[#D97706]" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#78350F]">Work Reports</div>
              <div className="text-2xl font-black text-[#0F172A]">{stats.workReports}</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('TRAINING')}
            className="text-left px-5 py-4 rounded-2xl bg-[#E7F9EE] border border-[#BBF7D0] flex items-center gap-4 cursor-pointer"
          >
            <div className="w-11 h-11 rounded-2xl bg-white/80 border border-emerald-200 flex items-center justify-center shrink-0">
              <Award className="w-6 h-6 text-[#059669]" />
            </div>
            <div>
              <div className="text-xs font-bold text-[#064E3B]">Training Records</div>
              <div className="text-2xl font-black text-[#0F172A]">{stats.trainings}</div>
            </div>
          </button>
        </div>

        {/* Sub-Nav Pills */}
        <div className="bg-white rounded-2xl border border-slate-200/90 p-2 shadow-2xs flex flex-wrap gap-2">
          {[
            { key: 'TEACHER_METRICS' as PerfTab, label: 'Teacher Academic Performance', icon: GraduationCap },
            { key: 'EVALUATIONS' as PerfTab, label: 'Performance Evaluation & Appraisals', icon: Star },
            { key: 'WORK_REPORTS' as PerfTab, label: 'Work Reports', icon: ClipboardList },
            { key: 'TRAINING' as PerfTab, label: 'Training / FDP Records', icon: BookOpen },
          ].map((t) => {
            const Icon = t.icon;
            const active = activeTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setActiveTab(t.key)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition ${
                  active ? 'bg-[#0B63CE] text-white shadow-xs' : 'bg-slate-50 text-slate-700 hover:bg-indigo-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        {/* TAB 1: TEACHER LIVE METRICS */}
        {activeTab === 'TEACHER_METRICS' && (
          <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
            <div className="px-5 py-3.5 bg-[#EFF6FF] border-b border-slate-200 text-xs font-black text-[#1E293B]">
              Live Teacher Attendance, Subject Load &amp; Review Scorecard
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-black text-slate-600 uppercase">
                    <th className="py-3 px-4">Teacher</th>
                    <th className="py-3 px-4">Specialization</th>
                    <th className="py-3 px-4 text-center">Subjects</th>
                    <th className="py-3 px-4 text-center">Attendance %</th>
                    <th className="py-3 px-4 text-center">Avg Evaluation</th>
                    <th className="py-3 px-4 text-center">Trainings</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {teacherMetrics.map((m) => (
                    <tr key={m.teacherId} className="hover:bg-slate-50">
                      <td className="py-3.5 px-4">
                        <div className="font-extrabold text-slate-900">{m.name}</div>
                        <div className="text-[11px] font-mono text-[#0B63CE]">{m.employeeCode}</div>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-700">{m.specialization}</td>
                      <td className="py-3.5 px-4 text-center font-black">{m.subjectsAssigned}</td>
                      <td className="py-3.5 px-4 text-center">
                        <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-black">
                          {m.attendanceRate}%
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center font-black text-indigo-700">
                        {m.avgReviewScore !== null ? `${m.avgReviewScore}%` : 'Pending'}
                      </td>
                      <td className="py-3.5 px-4 text-center font-bold">{m.trainingsCompleted}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2: EVALUATIONS & APPRAISALS */}
        {activeTab === 'EVALUATIONS' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form
              onSubmit={handleSaveReview}
              className="lg:col-span-4 bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs space-y-3 h-fit"
            >
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#0B63CE]" />
                Add Evaluation &amp; Appraisal
              </h3>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Staff Member *</label>
                <select
                  required
                  value={reviewForm.staffKey}
                  onChange={(e) => setReviewForm((p) => ({ ...p, staffKey: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                >
                  <option value="">-- Select Staff --</option>
                  {staffList.map((s) => (
                    <option key={`${s.staffType}__${s.id}`} value={`${s.staffType}__${s.id}`}>
                      {s.fullName} ({s.employeeCode})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Review Period</label>
                <input
                  type="text"
                  required
                  value={reviewForm.reviewPeriod}
                  onChange={(e) => setReviewForm((p) => ({ ...p, reviewPeriod: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Punctuality</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={reviewForm.punctualityScore}
                    onChange={(e) => setReviewForm((p) => ({ ...p, punctualityScore: e.target.value }))}
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Quality</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={reviewForm.qualityScore}
                    onChange={(e) => setReviewForm((p) => ({ ...p, qualityScore: e.target.value }))}
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Teamwork</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={reviewForm.teamworkScore}
                    onChange={(e) => setReviewForm((p) => ({ ...p, teamworkScore: e.target.value }))}
                    className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Recommended Appraisal Increment (%)</label>
                <input
                  type="number"
                  step="0.5"
                  value={reviewForm.appraisalPercent}
                  onChange={(e) => setReviewForm((p) => ({ ...p, appraisalPercent: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Reviewer Remarks</label>
                <textarea
                  rows={2}
                  value={reviewForm.remarks}
                  onChange={(e) => setReviewForm((p) => ({ ...p, remarks: e.target.value }))}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={savingReview}
                className="w-full py-2.5 rounded-xl bg-[#0B63CE] text-white text-xs font-black cursor-pointer"
              >
                {savingReview ? 'Saving...' : 'Save Evaluation'}
              </button>
            </form>

            <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 bg-[#EFF6FF] border-b border-slate-200 text-xs font-black text-[#1E293B]">
                Evaluation &amp; Appraisal History ({reviews.length})
              </div>
              <div className="divide-y divide-slate-100">
                {reviews.map((r) => (
                  <div key={r.id} className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-slate-50">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-sm text-slate-900">{r.staffName}</span>
                        <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[10px] font-black">
                          {r.overallScore}% · {r.rating}
                        </span>
                        {r.appraisalPercent > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-black">
                            +{r.appraisalPercent}% Appraisal
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {r.reviewPeriod} · {r.remarks || 'Evaluated by ' + r.reviewedBy}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.delete(`/api/hr/performance/reviews/${r.id}`);
                        setReviews((p) => p.filter((x) => x.id !== r.id));
                      }}
                      className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: WORK REPORTS */}
        {activeTab === 'WORK_REPORTS' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form
              onSubmit={handleSaveWork}
              className="lg:col-span-4 bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs space-y-3 h-fit"
            >
              <h3 className="text-sm font-black text-slate-900">Log Daily / Weekly Work Report</h3>
              <select
                required
                value={workForm.staffKey}
                onChange={(e) => setWorkForm((p) => ({ ...p, staffKey: e.target.value }))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
              >
                <option value="">-- Select Staff --</option>
                {staffList.map((s) => (
                  <option key={`${s.staffType}__${s.id}`} value={`${s.staffType}__${s.id}`}>
                    {s.fullName}
                  </option>
                ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={workForm.reportDate}
                  onChange={(e) => setWorkForm((p) => ({ ...p, reportDate: e.target.value }))}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                />
                <input
                  type="number"
                  step="0.5"
                  value={workForm.hoursSpent}
                  onChange={(e) => setWorkForm((p) => ({ ...p, hoursSpent: e.target.value }))}
                  placeholder="Hours"
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                />
              </div>
              <input
                type="text"
                required
                value={workForm.taskTitle}
                onChange={(e) => setWorkForm((p) => ({ ...p, taskTitle: e.target.value }))}
                placeholder="Task / Syllabus / Office Work Title *"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
              />
              <textarea
                rows={2}
                value={workForm.summary}
                onChange={(e) => setWorkForm((p) => ({ ...p, summary: e.target.value }))}
                placeholder="Summary details..."
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
              />
              <button
                type="submit"
                disabled={savingWork}
                className="w-full py-2.5 rounded-xl bg-[#0B63CE] text-white text-xs font-black cursor-pointer"
              >
                {savingWork ? 'Saving...' : 'Submit Work Report'}
              </button>
            </form>

            <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 bg-[#EFF6FF] border-b border-slate-200 text-xs font-black text-[#1E293B]">
                Work Reports ({workReports.length})
              </div>
              <div className="divide-y divide-slate-100">
                {workReports.map((w) => (
                  <div key={w.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-extrabold text-sm text-slate-900">
                        {w.taskTitle}{' '}
                        <span className="text-xs font-bold text-[#0B63CE]">· {w.staffName}</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {w.reportDate} · {w.hoursSpent}h · {w.summary || 'Completed'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          await api.patch(`/api/hr/performance/work-reports/${w.id}`, { status: 'REVIEWED' });
                          setWorkReports((p) =>
                            p.map((x) => (x.id === w.id ? { ...x, status: 'REVIEWED' } : x))
                          );
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-extrabold cursor-pointer border ${
                          w.status === 'REVIEWED'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        {w.status}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.delete(`/api/hr/performance/work-reports/${w.id}`);
                          setWorkReports((p) => p.filter((x) => x.id !== w.id));
                        }}
                        className="p-1.5 rounded-xl bg-rose-50 text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: TRAINING RECORDS */}
        {activeTab === 'TRAINING' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form
              onSubmit={handleSaveTraining}
              className="lg:col-span-4 bg-white rounded-3xl border border-slate-200/90 p-5 shadow-xs space-y-3 h-fit"
            >
              <h3 className="text-sm font-black text-slate-900">Add Staff Training / FDP Record</h3>
              <select
                required
                value={trainForm.staffKey}
                onChange={(e) => setTrainForm((p) => ({ ...p, staffKey: e.target.value }))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold outline-none"
              >
                <option value="">-- Select Staff --</option>
                {staffList.map((s) => (
                  <option key={`${s.staffType}__${s.id}`} value={`${s.staffType}__${s.id}`}>
                    {s.fullName}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required
                value={trainForm.programTitle}
                onChange={(e) => setTrainForm((p) => ({ ...p, programTitle: e.target.value }))}
                placeholder="Workshop / CBSE Training Program Title *"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
              />
              <input
                type="text"
                value={trainForm.organizer}
                onChange={(e) => setTrainForm((p) => ({ ...p, organizer: e.target.value }))}
                placeholder="Organizer / Academy"
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="date"
                  value={trainForm.trainingDate}
                  onChange={(e) => setTrainForm((p) => ({ ...p, trainingDate: e.target.value }))}
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                />
                <input
                  type="number"
                  value={trainForm.hours}
                  onChange={(e) => setTrainForm((p) => ({ ...p, hours: e.target.value }))}
                  placeholder="Hours"
                  className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold"
                />
              </div>
              <button
                type="submit"
                disabled={savingTrain}
                className="w-full py-2.5 rounded-xl bg-[#0B63CE] text-white text-xs font-black cursor-pointer"
              >
                {savingTrain ? 'Saving...' : 'Add Training Record'}
              </button>
            </form>

            <div className="lg:col-span-8 bg-white rounded-3xl border border-slate-200/90 shadow-xs overflow-hidden">
              <div className="px-5 py-3.5 bg-[#EFF6FF] border-b border-slate-200 text-xs font-black text-[#1E293B]">
                Training &amp; Workshop Records ({trainings.length})
              </div>
              <div className="divide-y divide-slate-100">
                {trainings.map((tr) => (
                  <div key={tr.id} className="px-5 py-3.5 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-extrabold text-sm text-slate-900">
                        {tr.programTitle}{' '}
                        <span className="text-xs font-bold text-[#0B63CE]">· {tr.staffName}</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {tr.organizer || 'Internal FDP'} · {tr.trainingDate} · {tr.hours} hrs
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.delete(`/api/hr/performance/trainings/${tr.id}`);
                        setTrainings((p) => p.filter((x) => x.id !== tr.id));
                      }}
                      className="p-2 rounded-xl bg-rose-50 text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default HRPerformancePage;
