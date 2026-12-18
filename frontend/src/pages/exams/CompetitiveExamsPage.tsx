import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../hooks/useAuth';
import {
  Play, Plus, Clock, FileText, CheckCircle, Edit, ShieldAlert, Award, FileQuestion, Users, RefreshCw, Trash2, BarChart3, Activity, TrendingUp, AlertTriangle, BookOpen, ChevronRight, CheckCircle2, XCircle, MinusCircle, Database, LayoutDashboard, List, UploadCloud, Download, Sparkles, Zap, Shield, HelpCircle, Check, ArrowRight, ArrowLeft, ArrowUp, ArrowDown, ExternalLink, X, Calendar, Hash, Target, Layers, Settings2, Sliders, Eye, Printer, Upload, Image as ImageIcon, Search, Trophy, UserCheck, Menu, ZoomIn, ZoomOut, FileSpreadsheet, FolderOpen, Radio, FilePlus, KeyRound, FileBarChart2, Atom, FlaskConical, Leaf, Globe, Stethoscope, GraduationCap, School, Ban, FilePenLine, Settings, MoreVertical
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import api from '../../api/axios';
import { DataCache } from '../../services/dataCache';
import toast from 'react-hot-toast';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { SingleRawBoxQuestionStudio } from './CompetitiveQuestionBankDashboard';
import { LiveLatexPreview } from '../../components/QuestionBank/LiveLatexPreview';
import { printPaper } from '../question-bank/MCQPaperGeneratorPage';
import { PageHeader } from '../../components/UI/PageHeader';
import { MasterQuestionBankWorkspace } from '../../components/Exams/MasterQuestionBankWorkspace';
import { SCHOOL_SHORT_NAME } from '../../config/branding';
import { useModuleVisuals } from '../../contexts/GlobalVisualsContext';

// ═══════════════════════════════════════════════════════════════
// KATEX LATEX MATH FORMULA RENDERER
// ═══════════════════════════════════════════════════════════════
export const LatexRenderer: React.FC<{ text?: string; content?: string; className?: string }> = React.memo(({ text, content, className = '' }) => {
  const raw = text ?? content ?? '';
  if (!raw) return null;
  const trimmed = raw.trim();

  // If text is purely an image URL or data URI
  if (trimmed.startsWith('data:image/') || trimmed.match(/^https?:\/\/.*\.(png|jpg|jpeg|gif|webp|svg)($|\?)/i)) {
    return (
      <div className="my-1.5 inline-block">
        <img src={trimmed} alt="Diagram" className="max-h-44 max-w-full rounded-xl object-contain border border-slate-200 shadow-xs" />
      </div>
    );
  }

  // Handle markdown images: ![alt](url)
  if (trimmed.includes('![') && trimmed.includes('](')) {
    const mdParts = trimmed.split(/(!\[.*?\]\(.*?\))/g);
    return (
      <span className={className}>
        {mdParts.map((part, pIdx) => {
          const match = part.match(/^!\[(.*?)\]\((.*?)\)$/);
          if (match) {
            return (
              <span key={pIdx} className="block my-2">
                <img src={match[2]} alt={match[1] || 'Diagram'} className="max-h-48 max-w-full rounded-xl object-contain border border-slate-200 shadow-xs" />
              </span>
            );
          }
          return <LatexRenderer key={pIdx} text={part} />;
        })}
      </span>
    );
  }

  // Auto-detect bare LaTeX formulas without $ (e.g. \frac{1}{4\pi\varepsilon_0}\frac{q}{a}, \sqrt{3}/2, x^2)
  const hasDollar = raw.includes('$');
  const hasLatexCommands = /\\[a-zA-Z]+|\^\{?[0-9a-zA-Z+\-]+\}?|_\{?[0-9a-zA-Z+\-]+\}?/.test(trimmed);

  if (!hasDollar && hasLatexCommands) {
    try {
      const html = katex.renderToString(trimmed, { displayMode: false, throwOnError: false });
      return <span className={className} dangerouslySetInnerHTML={{ __html: html }} />;
    } catch {
      // Fallback
    }
  }

  let normalized = raw;
  const dollars = (normalized.match(/(?<!\\)\$/g) || []).length;
  if (dollars % 2 !== 0) {
    normalized = normalized + '$';
  }

  const parts = [];
  const regex = /(\$\$[\s\S]+?\$\$|\$[^\$]+?\$)/g;
  let lastIndex = 0;
  let match;
  let keyIndex = 0;

  while ((match = regex.exec(normalized)) !== null) {
    if (match.index > lastIndex) {
      parts.push(<span key={`text-${keyIndex++}`}>{normalized.substring(lastIndex, match.index)}</span>);
    }
    const mathStr = match[0];
    const isDisplay = mathStr.startsWith('$$');
    const math = isDisplay ? mathStr.slice(2, -2) : mathStr.slice(1, -1);
    try {
      const html = katex.renderToString(math, { displayMode: isDisplay, throwOnError: false });
      parts.push(<span key={`math-${keyIndex++}`} dangerouslySetInnerHTML={{ __html: html }} />);
    } catch {
      parts.push(<span key={`math-${keyIndex++}`}>{mathStr}</span>);
    }
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < normalized.length) {
    parts.push(<span key={`text-${keyIndex++}`}>{normalized.substring(lastIndex)}</span>);
  }

  return <span className={className}>{parts.length > 0 ? parts : raw}</span>;
});

export const CompetitiveExamsPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const role = (user?.role || '').toUpperCase();
  const isStudent = role === 'STUDENT';

  if (isStudent) {
    return <StudentCompetitivePortal navigate={navigate} />;
  }

  return <AdminCompetitiveDashboard navigate={navigate} />;
};

// ═══════════════════════════════════════════════════════════════
// ADMIN / TEACHER DASHBOARD
// ═══════════════════════════════════════════════════════════════

// Helper to safely extract exams array from various API response formats
const extractExams = (payload: any): any[] => {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  if (Array.isArray(payload?.exams)) return payload.exams;
  return [];
};

const getExamScheduleWindow = (exam: any, nowMs: number) => {
  const start = exam?.startTime ? new Date(exam.startTime).getTime() : 0;
  const end = exam?.endTime ? new Date(exam.endTime).getTime() : 0;
  const formatDelta = (ms: number) => {
    const mins = Math.max(1, Math.floor(ms / 60000));
    const days = Math.floor(mins / (60 * 24));
    const hours = Math.floor((mins % (60 * 24)) / 60);
    const remMins = mins % 60;
    if (days > 0) return `${days}d ${hours}h`;
    if (hours > 0) return `${hours}h ${remMins}m`;
    return `${remMins}m`;
  };
  if (start && nowMs < start) {
    return { status: 'UPCOMING' as const, label: `Opens in ${formatDelta(start - nowMs)}` };
  }
  if (end && nowMs > end) {
    return { status: 'ENDED' as const, label: 'Window Ended' };
  }
  if (end && end - nowMs < 1000 * 60 * 60 * 48) {
    return { status: 'LIVE' as const, label: `Closes in ${formatDelta(end - nowMs)}` };
  }
  return { status: 'LIVE' as const, label: 'Available Now' };
};

const AdminCompetitiveDashboard = ({ navigate }: { navigate: any }) => {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();

  // ══════════════════════════════════════════════════════
  // TEACHER ROLE RESTRICTIONS
  // Teacher can ONLY: Create Exam, Question Bank, Paper Preview & Download
  // Teacher CANNOT: Answer Keys, Results, Students, Reports
  // ══════════════════════════════════════════════════════
  const isTeacher = (user?.role || '').toUpperCase() === 'TEACHER';
  const { getCustomUrl } = useModuleVisuals('online-exams');

  // If teacher tries to access restricted tab via URL, redirect to dashboard
  const restrictedPaths = ['/competitive-exams/answer-keys', '/competitive-exams/results', '/competitive-exams/students', '/competitive-exams/reports'];
  React.useEffect(() => {
    if (isTeacher && restrictedPaths.some(p => location.pathname.startsWith(p))) {
      navigate('/competitive-exams', { replace: true });
    }
  }, [isTeacher, location.pathname]);

  const activeTab: 'DASHBOARD' | 'EXAMS' | 'QUESTIONS' | 'ANSWER_KEYS' | 'RESULTS' | 'STUDENTS' | 'REPORTS' = useMemo(() => {
    const p = location.pathname;
    if (p.includes('/competitive-exams/exams')) return 'EXAMS';
    if (p.includes('/competitive-exams/question-bank')) return 'QUESTIONS';
    if (p.includes('/competitive-exams/answer-keys')) return 'ANSWER_KEYS';
    if (p.includes('/competitive-exams/students')) return 'STUDENTS';
    if (p.includes('/competitive-exams/results')) return 'RESULTS';
    if (p.includes('/competitive-exams/reports')) return 'REPORTS';
    return 'DASHBOARD';
  }, [location.pathname]);

  const [exams, setExams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Inline Create Form & Modals
  const [showInlineCreate, setShowInlineCreate] = useState(false);
  const [aiModalExam, setAiModalExam] = useState<any | null>(null);
  const [selectedExamIdForQB, setSelectedExamIdForQB] = useState<string>('');
  const [createdExamModal, setCreatedExamModal] = useState<any | null>(null);
  const [editingExam, setEditingExam] = useState<any | null>(null);
  const [previewExamPaper, setPreviewExamPaper] = useState<any | null>(null);
  const [importPaperTargetExam, setImportPaperTargetExam] = useState<any | null>(null);
  const [masterQuestionStats, setMasterQuestionStats] = useState<{
    total: number;
    dashboardSubjectCounts?: Record<string, number>;
    uniqueSubjectCount?: number;
    uniqueTopicCount?: number;
  } | null>(null);
  const [totalSchoolStudents, setTotalSchoolStudents] = useState<number>(0);

  const qbPresetSubject = searchParams.get('subject') || 'ALL';
  const openBulkImportOnQB = searchParams.get('bulkImport') === 'true';

  useEffect(() => {
    if (activeTab === 'EXAMS' && searchParams.get('create') === 'true') {
      setShowInlineCreate(true);
    }
    const examIdParam = searchParams.get('examId');
    if (activeTab === 'QUESTIONS' && examIdParam) {
      setSelectedExamIdForQB(examIdParam);
    }
  }, [activeTab, searchParams]);

  const fetchExams = async () => {
    setLoading(true);
    try {
      const [res, mqStatsRes, stRes] = await Promise.all([
        api.get('/api/competitive-exams/admin'),
        api.get('/api/master-questions/stats').catch(() => ({ data: { data: null } })),
        api.get('/api/students?limit=1').catch(() => null),
      ]);
      const loadedExams = extractExams(res.data);
      setExams(loadedExams);
      let statsData = mqStatsRes?.data?.data || null;
      if (!statsData) {
        // Fallback for un-rebuilt backend or transient /stats error: derive counts from /api/master-questions
        try {
          const fallbackMq = await api.get('/api/master-questions');
          const rows: any[] = Array.isArray(fallbackMq?.data?.data) ? fallbackMq.data.data : [];
          if (rows.length > 0) {
            const dashboardSubjectCounts: Record<string, number> = {
              Mathematics: 0,
              Physics: 0,
              Chemistry: 0,
              Biology: 0,
              English: 0,
              'Social Studies': 0,
              Other: 0,
            };
            const subSet = new Set<string>();
            const chSet = new Set<string>();
            rows.forEach((q: any) => {
              const s = String(q.subjectName || q.subject?.name || q.chapterName || '').toLowerCase();
              const subKey = s.includes('math')
                ? 'Mathematics'
                : s.includes('phys')
                  ? 'Physics'
                  : s.includes('chem')
                    ? 'Chemistry'
                    : s.includes('bio') || s.includes('botan') || s.includes('zool')
                      ? 'Biology'
                      : s.includes('eng')
                        ? 'English'
                        : s.includes('soc') || s.includes('hist') || s.includes('geog') || s.includes('civ')
                          ? 'Social Studies'
                          : 'Other';
              dashboardSubjectCounts[subKey] = (dashboardSubjectCounts[subKey] || 0) + 1;
              subSet.add((q.subjectName || q.subject?.name || subKey).toLowerCase());
              chSet.add((q.topicName || q.chapterName || 'General').toLowerCase());
            });
            statsData = {
              total: fallbackMq?.data?.pagination?.total || rows.length,
              dashboardSubjectCounts,
              uniqueSubjectCount: subSet.size,
              uniqueTopicCount: chSet.size,
            };
          }
        } catch { }
      }
      setMasterQuestionStats(statsData);
      const stTotal = stRes?.data?.pagination?.total || stRes?.data?.meta?.total || (Array.isArray(stRes?.data?.data) ? stRes.data.data.length : 0);
      if (stTotal > 0) setTotalSchoolStudents(stTotal);
      if (loadedExams.length > 0 && !selectedExamIdForQB) {
        setSelectedExamIdForQB(loadedExams[0].id);
      }
    } catch (err: any) {
      console.warn('Admin route error, trying student route fallback:', err);
      try {
        const res2 = await api.get('/api/competitive-exams/student');
        const fallback = extractExams(res2.data);
        setExams(fallback);
      } catch (err2) {
        console.warn('Competitive exams not loaded yet:', err2);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExams();
  }, []);

  const examQuestionsCount = exams.reduce((acc, e) => acc + (e._count?.questions || e.questions?.length || 0), 0);
  const totalQuestions = Math.max(masterQuestionStats?.total || 0, examQuestionsCount);
  const totalSubmissions = exams.reduce((acc, e) => acc + (e._count?.submissions || e.submissions?.length || 0), 0);

  const nowTs = Date.now();
  const liveExams = useMemo(() => exams.filter((e: any) => {
    const start = e.startTime ? new Date(e.startTime).getTime() : 0;
    const end = e.endTime ? new Date(e.endTime).getTime() : 0;
    if (start && end) return nowTs >= start && nowTs <= end;
    return e.isPublished !== false;
  }), [exams, nowTs]);

  const upcomingExams = useMemo(() => exams.filter((e: any) => {
    const start = e.startTime ? new Date(e.startTime).getTime() : 0;
    return start > nowTs;
  }), [exams, nowTs]);

  // Compute Active Students across all exams
  const activeStudents = useMemo(() => {
    const studentMap = new Map<string, any>();
    exams.forEach((ex: any) => {
      (ex.submissions || []).forEach((sub: any) => {
        const student = sub.student;
        if (!student) return;
        const sId = student.id || sub.studentId;
        if (!studentMap.has(sId)) {
          studentMap.set(sId, {
            id: sId,
            name: student.user?.name || 'Student',
            photoUrl: student.user?.photoUrl,
            rollNo: student.rollNo || '-',
            className: student.class ? `${student.class.name} ${student.class.section ? `(${student.class.section})` : ''}` : '-',
            rawClassName: student.class?.name || '',
            attempts: 1,
            bestScore: sub.marksObtained || 0,
            latestDate: sub.submittedAt || sub.createdAt,
            latestExam: ex.title,
            examId: ex.id,
            submissionId: sub.id,
          });
        } else {
          const item = studentMap.get(sId);
          item.attempts += 1;
          if ((sub.marksObtained || 0) > item.bestScore) {
            item.bestScore = sub.marksObtained || 0;
          }
          const subDt = sub.submittedAt || sub.createdAt;
          if (subDt && (!item.latestDate || new Date(subDt) > new Date(item.latestDate))) {
            item.latestDate = subDt;
            item.latestExam = ex.title;
            item.examId = ex.id;
            item.submissionId = sub.id;
          }
        }
      });
    });
    return Array.from(studentMap.values()).sort((a, b) => b.attempts - a.attempts);
  }, [exams]);

  const kpiMetrics = useMemo(() => {
    const publishedExamsCount = exams.filter((e: any) => e.isPublished !== false).length;
    const draftExamsCount = Math.max(0, exams.length - publishedExamsCount);

    const subjectSet = new Set<string>();
    const topicSet = new Set<string>();
    exams.forEach((ex: any) => {
      (ex.questions || []).forEach((q: any) => {
        const sub = (q.subjectName || q.subject || q.subject?.name || '').toString().trim().toLowerCase();
        if (sub) subjectSet.add(sub);
        const top = (q.topic || q.topicName || q.chapterName || '').toString().trim().toLowerCase();
        if (top) topicSet.add(top);
      });
    });

    const uniqueSubjectCount = Math.max(subjectSet.size, masterQuestionStats?.uniqueSubjectCount || 0);
    const uniqueTopicCount = Math.max(topicSet.size, masterQuestionStats?.uniqueTopicCount || 0);

    const studentBase = totalSchoolStudents || activeStudents.length;
    const participationPct =
      studentBase > 0 ? Math.min(100, Math.round((activeStudents.length / studentBase) * 100)) : 0;

    let subCount = 0;
    let passCount = 0;
    let sumPct = 0;
    let highestScorePct = 0;
    let topScorerName = '';

    exams.forEach((ex: any) => {
      const totalMarks = Number(ex.totalMarks) > 0 ? Number(ex.totalMarks) : 100;
      const passMarks =
        Number(ex.passMarks) > 0 ? Number(ex.passMarks) : Math.round(totalMarks * 0.35);

      (ex.submissions || []).forEach((sub: any) => {
        const obtained = Number(sub.marksObtained) || 0;
        const pct = Math.max(0, Math.min(100, Math.round((obtained / totalMarks) * 100)));
        subCount += 1;
        sumPct += pct;
        if (obtained >= passMarks) passCount += 1;
        if (pct >= highestScorePct) {
          highestScorePct = pct;
          topScorerName = sub.student?.user?.name || topScorerName;
        }
      });
    });

    const overallPassRatePct = subCount > 0 ? Math.round((passCount / subCount) * 100) : 0;
    const avgScorePct = subCount > 0 ? Math.round(sumPct / subCount) : 0;

    const sortedUpcoming = [...upcomingExams].sort(
      (a: any, b: any) => new Date(a.startTime || 0).getTime() - new Date(b.startTime || 0).getTime()
    );
    const nextUpcomingLabel =
      sortedUpcoming.length > 0 && sortedUpcoming[0].startTime
        ? `Next: ${new Date(sortedUpcoming[0].startTime).toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
        })}`
        : 'None scheduled';

    return {
      publishedExamsCount,
      draftExamsCount,
      uniqueSubjectCount,
      uniqueTopicCount,
      studentBase,
      participationPct,
      overallPassRatePct,
      avgScorePct,
      highestScorePct,
      topScorerName,
      nextUpcomingLabel,
    };
  }, [exams, masterQuestionStats, totalSchoolStudents, activeStudents, upcomingExams]);

  const handleDeleteExam = async (id: string, title: string) => {
    if (!window.confirm(`Are you sure you want to delete "${title}"?`)) return;
    try {
      await api.delete(`/api/competitive-exams/${id}`);
      toast.success('Exam deleted successfully');
      fetchExams();
    } catch (e) {
      toast.error('Failed to delete exam');
    }
  };

  const handleOpenQuestionBankForExam = (examId: string) => {
    setSelectedExamIdForQB(examId);
    navigate(`/competitive-exams/question-bank?examId=${examId}`);
  };

  // Real subject question counts for the 6 Subject Wise Question Bank cards + Other bucket
  const subjectQuestionCounts = useMemo(() => {
    if (masterQuestionStats?.dashboardSubjectCounts && (masterQuestionStats.total || 0) > 0) {
      return masterQuestionStats.dashboardSubjectCounts;
    }
    const counts: Record<string, number> = {
      Mathematics: 0,
      Physics: 0,
      Chemistry: 0,
      Biology: 0,
      English: 0,
      'Social Studies': 0,
      Other: 0,
    };
    const pool = exams.flatMap((ex: any) => ex.questions || []);

    pool.forEach((q: any) => {
      const s = String(q.subjectName || q.subject?.name || q.chapterName || '').toLowerCase();
      if (s.includes('math')) counts.Mathematics += 1;
      else if (s.includes('phys')) counts.Physics += 1;
      else if (s.includes('chem')) counts.Chemistry += 1;
      else if (s.includes('bio') || s.includes('botan') || s.includes('zool')) counts.Biology += 1;
      else if (s.includes('eng')) counts.English += 1;
      else if (s.includes('soc') || s.includes('hist') || s.includes('geog') || s.includes('civ') || s.includes('econ')) counts['Social Studies'] += 1;
      else counts.Other += 1;
    });
    return counts;
  }, [masterQuestionStats, exams]);

  const pageMeta: Record<string, { title: string; subtitle: string; badge: string }> = {
    DASHBOARD: {
      title: 'Online Exam Module',
      subtitle: 'Dashboard Overview, Live & Upcoming Exams, Subject & Topic Question Bank, Results & Reports',
      badge: 'CBT Testing Suite',
    },
    EXAMS: {
      title: 'Exam Management',
      subtitle: 'Create, schedule, publish exams, launch CBT simulator, and manage exam papers',
      badge: 'Exams & Scheduling',
    },
    QUESTIONS: {
      title: 'Master Question Bank',
      subtitle: 'Subject-wise & Topic-wise permanent PostgreSQL Question Bank with Bulk Excel Import & AI Parser',
      badge: 'Question Repository',
    },
    ANSWER_KEYS: {
      title: 'Online Exam Answer Keys',
      subtitle: 'Official Question-by-Question Answer Keys, Explanations & Printable Key Sheets for Online Exams',
      badge: 'Official Key Repository',
    },
    STUDENTS: {
      title: 'Student Management',
      subtitle: 'Participating students, exam attempts, best scores, and individual performance tracking',
      badge: 'Candidate Directory',
    },
    RESULTS: {
      title: 'Results & Result Cards',
      subtitle: 'Exam rankings, scorecards, accuracy analytics, and printable A4 Result Cards',
      badge: 'Merit & Scorecards',
    },
    REPORTS: {
      title: 'Performance Reports & Analytics',
      subtitle: 'Pass/Fail percentages, average & highest scores, and Excel report export',
      badge: 'Analytics & Export',
    },
  };
  const currentMeta = pageMeta[activeTab] || pageMeta.DASHBOARD;

  return (
    <div className="flex flex-col min-h-screen bg-[#F4F7FC]">
      {/* Standard App PageHeader matching all other modules */}
      <PageHeader
        title={currentMeta.title}
        icon={<BookOpen className="w-5 h-5" />}
        showDesktopSidebarToggle={activeTab === 'QUESTIONS'}
        action={
          <div className="flex flex-wrap items-center gap-2">
            {activeTab !== 'DASHBOARD' && (
              <button
                onClick={() => {
                  setShowInlineCreate(false);
                  navigate('/competitive-exams');
                }}
                className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 transition flex items-center gap-1.5 text-xs font-bold cursor-pointer"
                title="Back to Online Exam Dashboard"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Exam Dashboard</span>
              </button>
            )}

            <button
              onClick={() => fetchExams()}
              className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 transition cursor-pointer"
              title="Refresh Data"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>

            {activeTab !== 'QUESTIONS' && (
              <>
                {/* Bulk Import — only for non-teachers */}
                {!isTeacher && (
                  <button
                    onClick={() => navigate('/competitive-exams/bulk-import')}
                    className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <FileSpreadsheet className="w-4 h-4" />
                    <span>Bulk Import</span>
                  </button>
                )}

                <button
                  onClick={() => {
                    setShowInlineCreate(true);
                    navigate('/competitive-exams/exams?create=true');
                  }}
                  className="px-4 py-2 rounded-xl bg-white hover:bg-indigo-50 text-indigo-900 font-black text-xs shadow-sm flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ Create Exam</span>
                </button>
              </>
            )}
          </div>
        }
      />

      <div
        className={`w-full flex-1 ${activeTab === 'QUESTIONS'
          ? 'px-3 sm:px-5 lg:px-7 py-4 space-y-4'
          : 'p-4 md:p-6 space-y-5'
          }`}
      >
        {/* 100% EXACT PROFESSIONAL PASTEL DASHBOARD UI */}
        {activeTab === 'DASHBOARD' && (
          <div className="space-y-5">
            {/* ROW 1: PASTEL KPI CARDS (Teacher sees only Exam/Question/Paper KPIs) */}
            <div className={`grid grid-cols-1 sm:grid-cols-2 ${isTeacher ? 'lg:grid-cols-3' : 'lg:grid-cols-4'} gap-4`}>
              {/* 1. Total Students — ADMIN/PRINCIPAL only */}
              {!isTeacher && (
                <button
                  type="button"
                  onClick={() => navigate('/competitive-exams/students')}
                  className="rounded-2xl p-4 sm:p-5 bg-gradient-to-br from-[#EDF4FF] to-[#E2EEFF] border border-[#D4E4FF] shadow-[0_2px_8px_rgba(37,99,235,0.06)] hover:shadow-md transition-all text-left cursor-pointer flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-12 h-12 rounded-full bg-[#D7E8FF] text-[#2563EB] flex items-center justify-center shrink-0">
                      <Users className="w-6 h-6" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-[13px] font-bold text-slate-600 truncate">Total Students</div>
                      <div className="text-2xl sm:text-[28px] font-black text-slate-900 leading-tight mt-0.5">
                        {kpiMetrics.studentBase}
                      </div>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-[#CCF5DF] text-[#059669] text-[11px] font-extrabold shrink-0">
                    {activeStudents.length > 0 ? `↑ ${activeStudents.length} active` : '0 active'}
                  </span>
                </button>
              )}

              {/* 2. Total Exams */}
              <button
                type="button"
                onClick={() => navigate('/competitive-exams/exams')}
                className="rounded-2xl p-4 sm:p-5 bg-gradient-to-br from-[#F4EFFF] to-[#EAE2FF] border border-[#DDD2FE] shadow-[0_2px_8px_rgba(109,40,217,0.06)] hover:shadow-md transition-all text-left cursor-pointer flex items-center gap-3.5"
              >
                <div className="w-12 h-12 rounded-full bg-[#E5DCFE] text-[#6D28D9] flex items-center justify-center shrink-0">
                  <FileText className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-[13px] font-bold text-slate-600 truncate">Total Exams</div>
                  <div className="text-2xl sm:text-[28px] font-black text-slate-900 leading-tight mt-0.5">
                    {exams.length}
                  </div>
                </div>
              </button>

              {/* Teacher-only Question Bank KPI Card */}
              {isTeacher && (
                <button
                  type="button"
                  onClick={() => navigate('/competitive-exams/question-bank')}
                  className="rounded-2xl p-4 sm:p-5 bg-gradient-to-br from-[#EDF4FF] to-[#E2EEFF] border border-[#D4E4FF] shadow-[0_2px_8px_rgba(37,99,235,0.06)] hover:shadow-md transition-all text-left cursor-pointer flex items-center gap-3.5"
                >
                  <div className="w-12 h-12 rounded-full bg-[#D7E8FF] text-[#2563EB] flex items-center justify-center shrink-0">
                    <Layers className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-[13px] font-bold text-slate-600 truncate">Question Bank</div>
                    <div className="text-2xl sm:text-[28px] font-black text-slate-900 leading-tight mt-0.5">
                      {totalQuestions}
                    </div>
                  </div>
                </button>
              )}

              {/* Teacher-only Ready Papers KPI Card */}
              {isTeacher && (
                <button
                  type="button"
                  onClick={() => navigate('/competitive-exams/exams')}
                  className="rounded-2xl p-4 sm:p-5 bg-gradient-to-br from-[#ECFAF2] to-[#DCF6E7] border border-[#C6EED7] shadow-[0_2px_8px_rgba(22,163,74,0.06)] hover:shadow-md transition-all text-left cursor-pointer flex items-center gap-3.5"
                >
                  <div className="w-12 h-12 rounded-full bg-[#CEF3DD] text-[#16A34A] flex items-center justify-center shrink-0">
                    <Printer className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-[13px] font-bold text-slate-600 truncate">Papers Ready to Download</div>
                    <div className="text-2xl sm:text-[28px] font-black text-slate-900 leading-tight mt-0.5">
                      {exams.filter((e: any) => (e._count?.questions || e.questions?.length || 0) > 0).length}
                    </div>
                  </div>
                </button>
              )}

              {/* 3. Live Exams — ADMIN/PRINCIPAL only */}
              {!isTeacher && (
                <button
                  type="button"
                  onClick={() => navigate('/competitive-exams/exams?filter=LIVE')}
                  className="rounded-2xl p-4 sm:p-5 bg-gradient-to-br from-[#ECFAF2] to-[#DCF6E7] border border-[#C6EED7] shadow-[0_2px_8px_rgba(22,163,74,0.06)] hover:shadow-md transition-all text-left cursor-pointer flex items-center gap-3.5"
                >
                  <div className="w-12 h-12 rounded-full bg-[#CEF3DD] text-[#16A34A] flex items-center justify-center shrink-0">
                    <Radio className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-[13px] font-bold text-slate-600 truncate">Live Exams</div>
                    <div className="text-2xl sm:text-[28px] font-black text-slate-900 leading-tight mt-0.5">
                      {liveExams.length}
                    </div>
                  </div>
                </button>
              )}

              {/* 4. Upcoming Exams — ADMIN/PRINCIPAL only */}
              {!isTeacher && (
                <button
                  type="button"
                  onClick={() => navigate('/competitive-exams/exams?filter=UPCOMING')}
                  className="rounded-2xl p-4 sm:p-5 bg-gradient-to-br from-[#FFF6EA] to-[#FFEDD6] border border-[#FDE0B6] shadow-[0_2px_8px_rgba(234,88,12,0.06)] hover:shadow-md transition-all text-left cursor-pointer flex items-center gap-3.5"
                >
                  <div className="w-12 h-12 rounded-full bg-[#FDE4C0] text-[#EA580C] flex items-center justify-center shrink-0">
                    <Calendar className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs sm:text-[13px] font-bold text-slate-600 truncate">Upcoming Exams</div>
                    <div className="text-2xl sm:text-[28px] font-black text-slate-900 leading-tight mt-0.5">
                      {upcomingExams.length}
                    </div>
                  </div>
                </button>
              )}
            </div>

            {/* ROW 2: FULL-WIDTH QUICK ACTIONS + SUBJECT WISE QUESTION BANK */}
            <div className="space-y-5">
              {/* Quick Actions Card */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
                <div className="flex items-center gap-2 mb-4">
                  <Zap className="w-4 h-4 text-amber-500 fill-amber-400" />
                  <h3 className="text-base font-black text-slate-900">Quick Actions</h3>
                </div>

                <div className={`grid gap-3 ${isTeacher ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-6'}`}>
                  {/* 1. Create New Exam */}
                  <button
                    type="button"
                    onClick={() => {
                      setShowInlineCreate(true);
                      navigate('/competitive-exams/exams?create=true');
                    }}
                    className="group relative overflow-hidden rounded-2xl p-4 bg-[#F2EDFF] hover:bg-[#EAE1FF] border border-[#E4DAFE] transition-all cursor-pointer flex flex-col items-center justify-center text-center gap-2.5 min-h-[126px] hover:-translate-y-0.5"
                  >
                    {getCustomUrl('create-exam') && <img src={getCustomUrl('create-exam')} alt="Create New Exam" decoding="async" className="absolute inset-0 z-10 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />}<FilePlus className="w-7 h-7 text-[#6D28D9]" />
                    <span className="text-xs font-extrabold text-slate-800 leading-tight">
                      Create<br />New Exam
                    </span>
                  </button>

                  {/* 2. Question Bank */}
                  <button
                    type="button"
                    onClick={() => navigate('/competitive-exams/question-bank')}
                    className="group relative overflow-hidden rounded-2xl p-4 bg-[#EAF2FE] hover:bg-[#DCEAFE] border border-[#D5E4FE] transition-all cursor-pointer flex flex-col items-center justify-center text-center gap-2.5 min-h-[126px] hover:-translate-y-0.5"
                  >
                    {getCustomUrl('add-questions') && <img src={getCustomUrl('add-questions')} alt="Add Questions" decoding="async" className="absolute inset-0 z-10 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />}<Layers className="w-7 h-7 text-[#2563EB]" />
                    <span className="text-xs font-extrabold text-slate-800 leading-tight">
                      Add Questions<br />(Question Bank)
                    </span>
                  </button>

                  {/* Teacher-only: Preview & Download Paper */}
                  {isTeacher && (
                    <button
                      type="button"
                      onClick={() => navigate('/competitive-exams/exams')}
                      className="rounded-2xl p-4 bg-[#E8F9EF] hover:bg-[#D7F4E3] border border-[#CBEFD9] transition-all cursor-pointer flex flex-col items-center justify-center text-center gap-2.5 min-h-[126px] hover:-translate-y-0.5"
                    >
                      <Printer className="w-7 h-7 text-[#16A34A]" />
                      <span className="text-xs font-extrabold text-slate-800 leading-tight">
                        Exam Preview<br />&amp; Paper Download
                      </span>
                    </button>
                  )}

                  {/* 3. Import Questions — ADMIN/PRINCIPAL only */}
                  {!isTeacher && (
                    <button
                      type="button"
                      onClick={() => navigate('/competitive-exams/bulk-import')}
                      className="group relative overflow-hidden rounded-2xl p-4 bg-[#E8F9EF] hover:bg-[#D7F4E3] border border-[#CBEFD9] transition-all cursor-pointer flex flex-col items-center justify-center text-center gap-2 min-h-[126px] hover:-translate-y-0.5"
                    >
                      {getCustomUrl('import-questions') && <img src={getCustomUrl('import-questions')} alt="Import Questions" decoding="async" className="absolute inset-0 z-10 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />}<Upload className="w-7 h-7 text-[#16A34A]" />
                      <div className="leading-tight">
                        <div className="text-xs font-extrabold text-slate-800">Import<br />Questions</div>
                        <div className="text-[10px] font-bold text-[#16A34A] mt-0.5">(Excel / CSV)</div>
                      </div>
                    </button>
                  )}

                  {/* 4. Answer Keys — ADMIN/PRINCIPAL only */}
                  {!isTeacher && (
                    <button
                      type="button"
                      onClick={() => navigate('/competitive-exams/answer-keys')}
                      className="group relative overflow-hidden rounded-2xl p-4 bg-[#FFF3E2] hover:bg-[#FFE9CB] border border-[#FDE2BE] transition-all cursor-pointer flex flex-col items-center justify-center text-center gap-2.5 min-h-[126px] hover:-translate-y-0.5"
                    >
                      {getCustomUrl('answer-keys') && <img src={getCustomUrl('answer-keys')} alt="Answer Keys" decoding="async" className="absolute inset-0 z-10 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />}<KeyRound className="w-7 h-7 text-[#D97706]" />
                      <span className="text-xs font-extrabold text-slate-800 leading-tight">
                        Answer<br />Keys
                      </span>
                    </button>
                  )}

                  {/* 5. View Results — ADMIN/PRINCIPAL only */}
                  {!isTeacher && (
                    <button
                      type="button"
                      onClick={() => navigate('/competitive-exams/results')}
                      className="group relative overflow-hidden rounded-2xl p-4 bg-[#FEEBF1] hover:bg-[#FDDCE7] border border-[#FCD2E0] transition-all cursor-pointer flex flex-col items-center justify-center text-center gap-2.5 min-h-[126px] hover:-translate-y-0.5"
                    >
                      {getCustomUrl('view-results') && <img src={getCustomUrl('view-results')} alt="View Results" decoding="async" className="absolute inset-0 z-10 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />}<BarChart3 className="w-7 h-7 text-[#E11D48]" />
                      <span className="text-xs font-extrabold text-slate-800 leading-tight">
                        View<br />Results
                      </span>
                    </button>
                  )}

                  {/* 6. Reports — ADMIN/PRINCIPAL only */}
                  {!isTeacher && (
                    <button
                      type="button"
                      onClick={() => navigate('/competitive-exams/reports')}
                      className="group relative overflow-hidden rounded-2xl p-4 bg-[#EBF4FF] hover:bg-[#DCEBFF] border border-[#D4E6FE] transition-all cursor-pointer flex flex-col items-center justify-center text-center gap-2.5 min-h-[126px] hover:-translate-y-0.5"
                    >
                      {getCustomUrl('reports') && <img src={getCustomUrl('reports')} alt="Reports" decoding="async" className="absolute inset-0 z-10 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />}<FileBarChart2 className="w-7 h-7 text-[#2563EB]" />
                      <span className="text-xs font-extrabold text-slate-800 leading-tight">
                        Reports
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* Subject Wise Question Bank Card */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-indigo-600" />
                    <h3 className="text-base font-black text-slate-900">Subject Wise Question Bank</h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {subjectQuestionCounts.Other > 0 && (
                      <button
                        type="button"
                        onClick={() => navigate('/competitive-exams/question-bank')}
                        className="px-3 py-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer transition"
                        title="Questions with other subject tags (e.g., General, Telugu, Hindi)"
                      >
                        Other Subjects : {subjectQuestionCounts.Other}
                      </button>
                    )}
                    <span className="px-3.5 py-1 rounded-full bg-[#EFEAFE] text-[#5B21B6] text-xs font-extrabold">
                      Total Questions : {totalQuestions}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
                  {[
                    {
                      name: 'Mathematics',
                      count: subjectQuestionCounts.Mathematics,
                      bg: 'bg-[#F2EDFF] hover:bg-[#EAE1FF] border-[#E4DAFE]',
                      icon: <span className="text-[28px] font-serif font-bold text-[#6D28D9] leading-none">π</span>,
                    },
                    {
                      name: 'Physics',
                      count: subjectQuestionCounts.Physics,
                      bg: 'bg-[#EAF2FE] hover:bg-[#DCEAFE] border-[#D5E4FE]',
                      icon: <Atom className="w-7 h-7 text-[#2563EB]" />,
                    },
                    {
                      name: 'Chemistry',
                      count: subjectQuestionCounts.Chemistry,
                      bg: 'bg-[#FFF3E2] hover:bg-[#FFE9CB] border-[#FDE2BE]',
                      icon: <FlaskConical className="w-7 h-7 text-[#D97706]" />,
                    },
                    {
                      name: 'Biology',
                      count: subjectQuestionCounts.Biology,
                      bg: 'bg-[#E8F9EF] hover:bg-[#D7F4E3] border-[#CBEFD9]',
                      icon: <Leaf className="w-7 h-7 text-[#16A34A]" />,
                    },
                    {
                      name: 'English',
                      count: subjectQuestionCounts.English,
                      bg: 'bg-[#FEEBF1] hover:bg-[#FDDCE7] border-[#FCD2E0]',
                      icon: <BookOpen className="w-7 h-7 text-[#E11D48]" />,
                    },
                    {
                      name: 'Social Studies',
                      count: subjectQuestionCounts['Social Studies'],
                      bg: 'bg-[#EBF4FF] hover:bg-[#DCEBFF] border-[#D4E6FE]',
                      icon: <Globe className="w-7 h-7 text-[#2563EB]" />,
                    },
                  ].map((sub) => (
                    <button
                      key={sub.name}
                      type="button"
                      onClick={() =>
                        navigate(`/competitive-exams/question-bank?subject=${encodeURIComponent(sub.name)}`)
                      }
                      className={`group relative overflow-hidden rounded-2xl p-4 border transition-all cursor-pointer flex flex-col items-center justify-center text-center gap-2 min-h-[126px] hover:-translate-y-0.5 ${sub.bg}`}
                    >
                      <div className="h-8 flex items-center justify-center">{sub.icon}</div>
                      {(() => { const k = sub.name === 'Social Studies' ? 'subj-social' : `subj-${sub.name.toLowerCase()}`; const u = getCustomUrl(k); return u ? <img src={u} alt={sub.name} decoding="async" className="absolute inset-0 z-10 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" /> : null; })()}
                      <div>
                        <div className="text-xs font-black text-slate-900 leading-tight">{sub.name}</div>
                        <div className="text-[11px] font-semibold text-slate-500 mt-0.5">
                          {sub.count} {sub.count === 1 ? 'Question' : 'Questions'}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Dedicated Sub-Page Contents (Dashboard stays clean with KPI cards only) */}
        {activeTab !== 'DASHBOARD' && (
          <div className="mt-2">
            {activeTab === 'EXAMS' && (
              <ManageExamsTab
                exams={exams}
                liveExams={liveExams}
                upcomingExams={upcomingExams}
                isTeacher={isTeacher}
                examFilter={searchParams.get('filter') || 'ALL'}
                selectedExamId={searchParams.get('examId') || ''}
                workspaceTab={(searchParams.get('wtab') || 'questions') as 'questions' | 'results' | 'monitor' | 'settings'}
                onSelectExam={(id: string, tab?: string) => {
                  const next = new URLSearchParams(searchParams);
                  if (id) {
                    next.set('examId', id);
                    if (tab) next.set('wtab', tab);
                    else next.set('wtab', 'questions');
                  } else {
                    next.delete('examId');
                    next.delete('wtab');
                  }
                  setSearchParams(next, { replace: true });
                }}
                onChangeWorkspaceTab={(tab: string) => {
                  const next = new URLSearchParams(searchParams);
                  next.set('wtab', tab);
                  setSearchParams(next, { replace: true });
                }}
                onChangeFilter={(filterVal: string) => {
                  const next = new URLSearchParams(searchParams);
                  if (filterVal === 'ALL') next.delete('filter');
                  else next.set('filter', filterVal);
                  setSearchParams(next, { replace: true });
                }}
                loading={loading}
                showInlineCreate={showInlineCreate}
                setShowInlineCreate={setShowInlineCreate}
                onCloseCreate={() => {
                  setShowInlineCreate(false);
                  if (searchParams.get('create')) {
                    const next = new URLSearchParams(searchParams);
                    next.delete('create');
                    setSearchParams(next, { replace: true });
                  }
                }}
                onRefresh={fetchExams}
                onOpenAiModal={(exam: any) => setAiModalExam(exam)}
                onOpenImportPaperModal={(exam: any) => setImportPaperTargetExam(exam)}
                onOpenQuestionBank={handleOpenQuestionBankForExam}
                onDelete={handleDeleteExam}
                onEditExam={(exam: any) => setEditingExam(exam)}
                onExamCreated={(newExam: any) => {
                  setCreatedExamModal(newExam);
                }}
                onPreviewPaper={(exam: any) => navigate(`/competitive-exams/${exam.id}/paper`)}
                navigate={navigate}
              />
            )}

            {activeTab === 'QUESTIONS' && (
              <MasterQuestionBankWorkspace
                exams={exams}
                selectedExamId={searchParams.get('examId') || ''}
                setSelectedExamId={(id: string) => {
                  setSelectedExamIdForQB(id);
                  const next = new URLSearchParams(searchParams);
                  if (id) next.set('examId', id);
                  else next.delete('examId');
                  setSearchParams(next, { replace: true });
                }}
                onExamsUpdated={fetchExams}
                presetSubject={qbPresetSubject}
                openBulkImportInitially={openBulkImportOnQB}
                onConsumeBulkImportFlag={() => {
                  const next = new URLSearchParams(searchParams);
                  next.delete('bulkImport');
                  setSearchParams(next, { replace: true });
                }}
                navigate={navigate}
              />
            )}

            {activeTab === 'ANSWER_KEYS' && (
              <OnlineAnswerKeysTab exams={exams} navigate={navigate} onRefresh={fetchExams} />
            )}

            {activeTab === 'RESULTS' && (
              <ResultsAndRanksTab exams={exams} navigate={navigate} />
            )}

            {activeTab === 'STUDENTS' && (
              <ActiveStudentsTab exams={exams} navigate={navigate} />
            )}

            {activeTab === 'REPORTS' && (
              <OnlineExamReportsTab exams={exams} masterQuestionCount={masterQuestionStats?.total || 0} navigate={navigate} />
            )}
          </div>
        )}
      </div>

      {/* AI Question Generator Modal */}
      {aiModalExam && (
        <AiQuestionGeneratorModal
          exam={aiModalExam}
          onClose={() => setAiModalExam(null)}
          onGenerated={() => {
            setAiModalExam(null);
            fetchExams();
          }}
        />
      )}

      {/* Created Exam Success Launch Modal */}
      {createdExamModal && (
        <ExamLaunchSuccessModal
          exam={createdExamModal}
          isTeacher={isTeacher}
          onClose={() => setCreatedExamModal(null)}
          onLaunchExam={() => navigate(`/take-competitive-exam/${createdExamModal.id}`)}
          onPreviewPaper={() => {
            const targetId = createdExamModal.id;
            setCreatedExamModal(null);
            navigate(`/competitive-exams/${targetId}/paper`);
          }}
          onOpenQuestionBank={() => {
            setSelectedExamIdForQB(createdExamModal.id);
            setCreatedExamModal(null);
            navigate(`/competitive-exams/question-bank?examId=${createdExamModal.id}`);
          }}
          onOpenWorkspace={() => {
            const targetId = createdExamModal.id;
            setCreatedExamModal(null);
            navigate(`/competitive-exams/exams?examId=${targetId}&wtab=questions`);
          }}
        />
      )}

      {/* Edit Exam Settings & Schedule Modal */}
      {editingExam && (
        <EditCompetitiveExamModal
          exam={editingExam}
          onClose={() => setEditingExam(null)}
          onSaved={() => {
            setEditingExam(null);
            fetchExams();
          }}
        />
      )}

      {/* Exam Paper Full Preview Modal */}
      {previewExamPaper && (
        <ExamPaperPreviewModal
          exam={previewExamPaper}
          isTeacher={isTeacher}
          onClose={() => setPreviewExamPaper(null)}
          navigate={navigate}
        />
      )}

      {/* Import Questions from Saved Offline Papers Modal */}
      {importPaperTargetExam && (
        <ImportSavedPaperModal
          exam={importPaperTargetExam}
          onClose={() => setImportPaperTargetExam(null)}
          onImported={() => {
            setImportPaperTargetExam(null);
            fetchExams();
          }}
        />
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// MANAGE EXAMS TAB
// ═══════════════════════════════════════════════════════════════

const ManageExamsTab = ({
  exams,
  liveExams = [],
  upcomingExams = [],
  isTeacher = false,
  examFilter = 'ALL',
  selectedExamId = '',
  workspaceTab = 'questions',
  onSelectExam,
  onChangeWorkspaceTab,
  onChangeFilter,
  loading,
  showInlineCreate,
  setShowInlineCreate,
  onCloseCreate,
  onRefresh,
  onOpenAiModal,
  onOpenImportPaperModal,
  onOpenQuestionBank,
  onDelete,
  onEditExam,
  onExamCreated,
  onPreviewPaper,
  navigate
}: any) => {
  const [searchExamQuery, setSearchExamQuery] = useState('');
  const [openCardMenuId, setOpenCardMenuId] = useState<string | null>(null);
  const [removingQuestion, setRemovingQuestion] = useState<{ id: string; text: string } | null>(null);
  const [removingQuestionBusy, setRemovingQuestionBusy] = useState(false);

  const normalizedFilter = isTeacher ? 'ALL' : (examFilter || 'ALL').toUpperCase();
  const baseVisibleExams =
    normalizedFilter === 'LIVE'
      ? liveExams
      : normalizedFilter === 'UPCOMING'
        ? upcomingExams
        : exams;

  const visibleExams = useMemo(() => {
    const q = searchExamQuery.trim().toLowerCase();
    if (!q) return baseVisibleExams;
    return baseVisibleExams.filter((ex: any) =>
      String(ex.title || '').toLowerCase().includes(q) ||
      String(ex.class?.name || '').toLowerCase().includes(q) ||
      String(ex.subject?.name || '').toLowerCase().includes(q)
    );
  }, [baseVisibleExams, searchExamQuery]);

  // Dedicated clean view when creating an exam (no exam list clutter underneath)
  if (showInlineCreate) {
    return (
      <EduracleCreateExamWizard
        onClose={() => (onCloseCreate ? onCloseCreate() : setShowInlineCreate(false))}
        onCreated={(newExam: any) => {
          if (onCloseCreate) onCloseCreate();
          else setShowInlineCreate(false);
          onRefresh();
          if (onExamCreated && newExam) onExamCreated(newExam);
        }}
      />
    );
  }

  // Dedicated Single-Exam 4-Tab Workspace when user clicks "Open Exam"
  const activeWorkspaceExam = selectedExamId
    ? exams.find((e: any) => e.id === selectedExamId)
    : null;

  if (activeWorkspaceExam) {
    const ex = activeWorkspaceExam;
    const qs: any[] = ex.questions || [];
    const qCount = ex._count?.questions || qs.length || 0;
    const subs: any[] = [...(ex.submissions || [])].sort((a: any, b: any) => {
      if ((b.marksObtained || 0) !== (a.marksObtained || 0)) {
        return (b.marksObtained || 0) - (a.marksObtained || 0);
      }
      return (a.totalTimeTaken || 0) - (b.totalTimeTaken || 0);
    });
    const subCount = ex._count?.submissions || subs.length || 0;
    const mpq = Number(ex.marksPerQuestion || 2);
    const negM = Number(ex.negativeMarks || 0);
    const syncedMarks = Number(
      qs.reduce((acc: number, q: any) => acc + Number(q.marks || mpq), 0).toFixed(2)
    );
    const passM = Number(ex.passMarks || Math.round((ex.totalMarks || 100) * 0.35));
    const highestScore = subCount > 0 ? Math.max(...subs.map((s: any) => Number(s.marksObtained) || 0)) : 0;
    const avgScore = subCount > 0 ? Math.round(subs.reduce((a: number, s: any) => a + (Number(s.marksObtained) || 0), 0) / subCount) : 0;
    const passCount = subs.filter((s: any) => (Number(s.marksObtained) || 0) >= passM).length;
    const passRate = subCount > 0 ? Math.round((passCount / subCount) * 100) : 0;
    const win = getExamScheduleWindow(ex, Date.now());
    const effectiveTab = isTeacher && (workspaceTab === 'results' || workspaceTab === 'monitor')
      ? 'questions'
      : workspaceTab;

    const handleTogglePublish = async () => {
      try {
        await api.put(`/api/competitive-exams/${ex.id}`, { isPublished: ex.isPublished === false });
        toast.success(ex.isPublished === false ? 'Exam Published & Live for Students!' : 'Moved to Draft Mode');
        onRefresh();
      } catch {
        toast.error('Failed to update publish status');
      }
    };

    const formatSecs = (secs: number) => {
      const safe = Math.max(0, Number(secs) || 0);
      const m = Math.floor(safe / 60);
      const s = safe % 60;
      return m > 0 ? `${m}m ${s}s` : `${s}s`;
    };

    const classLabel = Array.isArray(ex.targetClassNames) && ex.targetClassNames.length > 0
      ? ex.targetClassNames.map((c: string) => `Class ${c}`).join(', ')
      : (ex.class?.name ? `Class ${ex.class.name}` : 'All Classes');
    const isStudentTargeted = ex.targetMode === 'STUDENTS'
      && Array.isArray(ex.targetStudentIds) && ex.targetStudentIds.length > 0;
    const audienceLabel = isStudentTargeted
      ? `${classLabel} · ${ex.targetStudentIds.length} Students`
      : classLabel;

    return (
      <div className="space-y-4">
        {/* Clean Minimal Workspace Header */}
        <div className="bg-white rounded-2xl border border-slate-200/80 px-5 py-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3.5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => onSelectExam && onSelectExam('')}
                className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0 transition"
              >
                <ArrowLeft size={14} /> Back
              </button>
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-black text-slate-900 truncate">
                  {ex.title}
                </h2>
                <p className="text-xs font-semibold text-slate-500 truncate mt-0.5">
                  {audienceLabel} &bull; {ex.duration} mins &bull; +{mpq} / -{negM} &bull; {win.label}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {!isTeacher && (
                <button
                  type="button"
                  onClick={handleTogglePublish}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition ${ex.isPublished !== false
                    ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 hover:bg-amber-100 text-amber-700 border-amber-200'
                    }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${ex.isPublished !== false ? 'bg-emerald-600' : 'bg-amber-600'}`} />
                  {ex.isPublished !== false ? 'Published' : 'Draft'}
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate(`/competitive-exams/${ex.id}/paper`)}
                className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
              >
                <Printer size={14} className="text-slate-500" /> Print
              </button>
              {!isTeacher && (
                <button
                  type="button"
                  onClick={() => navigate(`/take-competitive-exam/${ex.id}`)}
                  className="px-3.5 py-1.5 rounded-xl bg-[#5B3DF5] hover:bg-[#4C2EE0] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer transition"
                >
                  <Play size={13} className="fill-white" /> Preview CBT
                </button>
              )}
            </div>
          </div>

          {/* Clean Underline Tab Bar */}
          <div className="flex flex-wrap items-center gap-1 pt-2 border-t border-slate-100">
            {[
              { id: 'questions', label: `Questions (${qCount})`, icon: FileQuestion, show: true },
              { id: 'results', label: `Results (${subCount})`, icon: BarChart3, show: !isTeacher },
              { id: 'monitor', label: 'Live Monitor', icon: Activity, show: !isTeacher },
              { id: 'settings', label: 'Settings', icon: Settings, show: true },
            ].filter(t => t.show).map((tab) => {
              const Icon = tab.icon;
              const active = effectiveTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onChangeWorkspaceTab && onChangeWorkspaceTab(tab.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${active
                    ? 'bg-[#EFEAFE] text-[#5B3DF5]'
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                    }`}
                >
                  <Icon size={14} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* TAB 1: QUESTIONS & BUILDER */}
        {effectiveTab === 'questions' && (
          <div className="space-y-3">
            {qs.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-[#EFEAFE] text-[#5B3DF5] flex items-center justify-center mx-auto">
                  <FileQuestion size={24} />
                </div>
                <div>
                  <h4 className="text-base font-black text-slate-900">No Questions Added Yet</h4>
                  <p className="text-xs text-slate-500 mt-1">
                    Add questions to this exam from Question Bank, Saved Papers, or AI.
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenQuestionBank(ex.id)}
                    className="px-4 py-2 rounded-xl bg-[#5B3DF5] hover:bg-[#4C2EE0] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs cursor-pointer transition"
                  >
                    <Plus size={14} /> Add Questions
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/competitive-exams/${ex.id}/paste-ai`)}
                    className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <FileText size={14} className="text-emerald-600" /> Paste Text
                  </button>
                  {onOpenImportPaperModal && (
                    <button
                      type="button"
                      onClick={() => onOpenImportPaperModal(ex)}
                      className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
                    >
                      <FolderOpen size={14} className="text-sky-600" /> Saved Paper
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenAiModal(ex)}
                    className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <Sparkles size={14} className="text-amber-500" /> AI Generate
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="bg-white rounded-2xl border border-slate-200/80 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-slate-700">
                    {qCount} Questions &bull; {syncedMarks} Marks
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenQuestionBank(ex.id)}
                      className="px-3.5 py-1.5 rounded-xl bg-[#5B3DF5] hover:bg-[#4C2EE0] text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
                    >
                      <Plus size={14} /> Add Questions
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`/competitive-exams/${ex.id}/paste-ai`)}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
                    >
                      <FileText size={13} className="text-emerald-600" /> Paste Text
                    </button>
                    {onOpenImportPaperModal && (
                      <button
                        type="button"
                        onClick={() => onOpenImportPaperModal(ex)}
                        className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
                      >
                        <FolderOpen size={13} className="text-sky-600" /> Saved Paper
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenAiModal(ex)}
                      className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
                    >
                      <Sparkles size={13} className="text-amber-500" /> AI Generate
                    </button>
                  </div>
                </div>
                {qs.map((q: any, idx: number) => {
                  let opts: string[] = [];
                  try {
                    opts = typeof q.options === 'string' ? JSON.parse(q.options) : (q.options || []);
                  } catch { }
                  return (
                    <div
                      key={q.id || idx}
                      className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-[0_2px_8px_rgba(15,23,42,0.02)] space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-1 rounded-lg bg-[#EFEAFE] text-[#5B3DF5] font-black text-xs">
                            Q{idx + 1}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold uppercase">
                            {q.questionType || 'MCQ'}
                          </span>
                          {q.chapterName && (
                            <span className="px-2 py-0.5 rounded-md bg-[#EAF3FF] text-[#2563EB] text-[10px] font-bold">
                              {q.chapterName}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-[#EAFAEE] text-[#15803D] border border-[#CBEFD6] text-[11px] font-extrabold">
                            +{q.marks || mpq} Marks
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setRemovingQuestion({
                                id: q.id,
                                text: String(q.questionText || '').slice(0, 120),
                              })
                            }
                            className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer transition"
                            title="Remove question from this exam"
                          >
                            <Trash2 size={12} /> Remove
                          </button>
                        </div>
                      </div>

                      <div className="text-sm font-bold text-slate-900 leading-relaxed">
                        <LatexRenderer text={q.questionText} />
                      </div>

                      {q.imageUrl && (
                        <img
                          src={q.imageUrl}
                          alt="Question diagram"
                          className="max-h-40 rounded-xl border border-slate-200 object-contain"
                        />
                      )}

                      {opts.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                          {opts.map((opt: string, oIdx: number) => {
                            const letter = String.fromCharCode(65 + oIdx);
                            const isAns =
                              String(q.correctAnswer || '').trim() === String(opt).trim() ||
                              String(q.correctAnswer || '').trim().toUpperCase() === letter;
                            return (
                              <div
                                key={oIdx}
                                className={`px-3 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 ${isAns
                                  ? 'bg-[#EAFAEE] border-[#86EFAC] text-[#15803D]'
                                  : 'bg-slate-50 border-slate-200/80 text-slate-700'
                                  }`}
                              >
                                <span className="font-black shrink-0">({letter})</span>
                                <span className="min-w-0 truncate">
                                  <LatexRenderer text={opt} />
                                </span>
                                {isAns && <Check size={13} className="ml-auto shrink-0 text-[#16A34A]" />}
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="px-3 py-2 rounded-xl bg-[#EAFAEE] border border-[#CBEFD6] text-xs font-black text-[#15803D] w-fit">
                          Answer Key: <LatexRenderer text={q.correctAnswer} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {/* Light-Theme Question Removal Confirmation Modal */}
            {removingQuestion && (
              <div className="fixed inset-0 z-50 bg-slate-200/70 backdrop-blur-xs flex items-center justify-center p-4">
                <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full shadow-2xl overflow-hidden">
                  <div className="px-5 py-4 bg-rose-50 border-b border-rose-100 flex items-center justify-between">
                    <h4 className="text-sm font-black text-slate-900 flex items-center gap-2">
                      <Trash2 size={16} className="text-rose-600" /> Remove Question from Exam?
                    </h4>
                    <button
                      type="button"
                      disabled={removingQuestionBusy}
                      onClick={() => setRemovingQuestion(null)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white cursor-pointer"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <div className="p-5 space-y-3">
                    <p className="text-xs font-medium text-slate-600">
                      This removes the question from this exam only. Your Master Question Bank copy remains safe.
                    </p>
                    <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 line-clamp-3">
                      {removingQuestion.text || 'Selected question'}
                    </div>
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        disabled={removingQuestionBusy}
                        onClick={() => setRemovingQuestion(null)}
                        className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        disabled={removingQuestionBusy}
                        onClick={async () => {
                          setRemovingQuestionBusy(true);
                          try {
                            await api.delete(`/api/competitive-exams/question/${removingQuestion.id}`);
                            toast.success('Question removed from exam');
                            setRemovingQuestion(null);
                            onRefresh();
                          } catch {
                            toast.error('Failed to remove question');
                          } finally {
                            setRemovingQuestionBusy(false);
                          }
                        }}
                        className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
                      >
                        {removingQuestionBusy ? 'Removing...' : 'Remove Question'}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: RESULTS & MERIT RANKS */}
        {effectiveTab === 'results' && !isTeacher && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="rounded-2xl p-4 bg-gradient-to-r from-[#5B3DF5] to-[#7B3DF5] text-white shadow-sm">
                <div className="text-[11px] font-bold text-indigo-100 uppercase">Submissions</div>
                <div className="text-2xl font-black mt-0.5">{subCount}</div>
              </div>
              <div className="rounded-2xl p-4 bg-[#EAFAEE] border border-[#CBEFD6]">
                <div className="text-[11px] font-bold text-[#16A34A] uppercase">Highest Score</div>
                <div className="text-2xl font-black text-slate-900 mt-0.5">{highestScore}</div>
              </div>
              <div className="rounded-2xl p-4 bg-[#EAF3FF] border border-[#D4E6FF]">
                <div className="text-[11px] font-bold text-[#2563EB] uppercase">Average Score</div>
                <div className="text-2xl font-black text-slate-900 mt-0.5">{avgScore}</div>
              </div>
              <div className="rounded-2xl p-4 bg-[#FFF4E5] border border-[#FDE2BA]">
                <div className="text-[11px] font-bold text-[#D97706] uppercase">Pass Rate</div>
                <div className="text-2xl font-black text-slate-900 mt-0.5">{passRate}%</div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs font-bold text-slate-600">
                Inspect individual student scorecards, publish answer keys, or view rank podium.
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => navigate(`/competitive-exams/answer-keys?examId=${ex.id}`)}
                  className="px-3.5 py-2 rounded-xl bg-[#FFF4E5] hover:bg-amber-100 text-[#D97706] border border-[#FDE2BA] text-xs font-extrabold cursor-pointer transition"
                >
                  Answer Keys &amp; Re-Evaluate
                </button>
                <button
                  type="button"
                  onClick={() => navigate(`/competitive-exam-leaderboard/${ex.id}`)}
                  className="px-3.5 py-2 rounded-xl bg-[#EFEAFE] hover:bg-indigo-100 text-[#5B3DF5] border border-[#DDD4FE] text-xs font-extrabold cursor-pointer transition"
                >
                  Open Merit Leaderboard →
                </button>
              </div>
            </div>

            {subs.length === 0 ? (
              <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-[#EAF3FF] text-[#2563EB] flex items-center justify-center mx-auto">
                  <BarChart3 size={26} />
                </div>
                <h4 className="text-base font-black text-slate-900">No Student Submissions Yet</h4>
                <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                  Student attempts will appear here automatically once students submit from their portal or mobile app. Want to verify how the result screen looks? Run a quick preview test now!
                </p>
                <button
                  type="button"
                  onClick={() => navigate(`/take-competitive-exam/${ex.id}`)}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#5B3DF5] to-[#7B3DF5] text-white text-xs font-black inline-flex items-center gap-1.5 shadow-sm cursor-pointer transition"
                >
                  <Play size={14} className="fill-white" /> Preview CBT &amp; View Sample Result
                </button>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[10.5px] font-black uppercase tracking-wider text-slate-500">
                        <th className="py-3.5 px-4">Rank</th>
                        <th className="py-3.5 px-4">Student</th>
                        <th className="py-3.5 px-4 text-center">Class</th>
                        <th className="py-3.5 px-4 text-center">Score</th>
                        <th className="py-3.5 px-4 text-center">Time</th>
                        <th className="py-3.5 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {subs.map((sub: any, idx: number) => (
                        <tr key={sub.id} className="hover:bg-slate-50">
                          <td className="py-3 px-4 font-black text-indigo-700">#{idx + 1}</td>
                          <td className="py-3 px-4">
                            <div className="font-black text-slate-900">{sub.student?.user?.name || 'Student'}</div>
                            <div className="text-[11px] text-slate-500 font-semibold">Roll: {sub.student?.rollNo || '-'}</div>
                          </td>
                          <td className="py-3 px-4 text-center font-bold text-slate-600">
                            {sub.student?.class?.name || '-'}
                          </td>
                          <td className="py-3 px-4 text-center font-black text-slate-900">
                            {sub.marksObtained} / {ex.totalMarks || syncedMarks || 100}
                          </td>
                          <td className="py-3 px-4 text-center font-bold text-slate-600">
                            {formatSecs(sub.totalTimeTaken)}
                          </td>
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => navigate(`/competitive-exam-result/${ex.id}?submissionId=${sub.id}`)}
                              className="px-3 py-1.5 rounded-lg bg-[#EFEAFE] hover:bg-indigo-100 text-[#5B3DF5] font-extrabold text-xs cursor-pointer transition"
                            >
                              View Scorecard →
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: LIVE PROCTORING MONITOR */}
        {effectiveTab === 'monitor' && !isTeacher && (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center space-y-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
            <div className="w-14 h-14 rounded-2xl bg-[#FEECEF] text-[#E11D48] flex items-center justify-center mx-auto">
              <Activity size={28} />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">Real-Time CBT Proctoring &amp; Live Monitor</h3>
              <p className="text-xs text-slate-500 max-w-lg mx-auto mt-1 leading-relaxed">
                Track students currently writing the test, inspect tab-switch / fullscreen warnings, view question progress %, or force-submit active sessions.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate(`/live-exam-monitor/${ex.id}`)}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-[#E11D48] to-[#BE123C] text-white text-xs font-black inline-flex items-center gap-2 shadow-sm cursor-pointer transition"
            >
              <Activity size={15} /> Open Live Exam Monitor →
            </button>
          </div>
        )}

        {/* TAB 4: SETTINGS & SCHEDULE */}
        {effectiveTab === 'settings' && (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base font-black text-slate-900">Exam Configuration &amp; Rules</h3>
                <p className="text-xs text-slate-500">Review duration, marking scheme, and student attempt controls</p>
              </div>
              <div className="flex items-center gap-2">
                {onEditExam && (
                  <button
                    type="button"
                    onClick={() => onEditExam(ex)}
                    className="px-4 py-2 rounded-xl bg-[#EFEAFE] hover:bg-indigo-100 text-[#5B3DF5] border border-[#DDD4FE] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <Edit size={14} /> Edit Settings
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onDelete(ex.id, ex.title)}
                  className="px-4 py-2 rounded-xl bg-[#FEECEF] hover:bg-rose-100 text-[#E11D48] border border-[#FBD0D8] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition"
                >
                  <Trash2 size={14} /> Delete Exam
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="text-[10px] font-black uppercase text-slate-400">Configured Total Marks</div>
                <div className="text-sm font-black text-slate-900 mt-1">
                  {ex.totalMarks} Marks {qCount > 0 ? `(${syncedMarks}M from ${qCount} Qs)` : ''}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="text-[10px] font-black uppercase text-slate-400">Marking &amp; Pass Marks</div>
                <div className="text-sm font-black text-slate-900 mt-1">
                  +{mpq} / -{negM} &bull; Pass: {passM}M
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="text-[10px] font-black uppercase text-slate-400">Duration</div>
                <div className="text-sm font-black text-slate-900 mt-1">{ex.duration} Minutes</div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="text-[10px] font-black uppercase text-slate-400">Retakes &amp; Shuffle</div>
                <div className="text-sm font-black text-slate-900 mt-1">
                  Retake: {ex.allowRetake === false ? 'Disabled' : 'Allowed'} &bull; Shuffle: {ex.shuffleQuestions ? 'On' : 'Off'}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="text-[10px] font-black uppercase text-slate-400">Result Visibility</div>
                <div className="text-sm font-black text-slate-900 mt-1">
                  {ex.resultsPublished === true ? 'Published to Students' : 'Held by Admin'}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="text-[10px] font-black uppercase text-slate-400">Answer Key Visibility</div>
                <div className="text-sm font-black text-slate-900 mt-1">
                  {ex.answerKeyPublished === false ? 'Hidden from Students' : 'Visible After Submit'}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  const totalManageQs = exams.reduce((a: number, e: any) => a + (e._count?.questions || e.questions?.length || 0), 0);
  const totalManageSubs = exams.reduce((a: number, e: any) => a + (e._count?.submissions || e.submissions?.length || 0), 0);
  const readyPapersCount = exams.filter((e: any) => (e._count?.questions || e.questions?.length || 0) > 0).length;

  return (
    <div className="space-y-5">
      {/* Unified Pastel KPI + Clean Search/Filter Toolbar (No Duplicate Create Button!) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3.5">
        <div className={`grid grid-cols-2 sm:grid-cols-3 ${isTeacher ? 'lg:grid-cols-3' : 'lg:grid-cols-5'} gap-2.5`}>
          <button
            type="button"
            onClick={() => onChangeFilter && onChangeFilter('ALL')}
            className={`rounded-xl px-3.5 py-2.5 bg-gradient-to-r from-[#5B3DF5] to-[#7B3DF5] text-white shadow-sm flex items-center gap-3 text-left cursor-pointer transition hover:opacity-95 ${normalizedFilter === 'ALL' ? 'ring-2 ring-[#5B3DF5]/30' : ''
              }`}
          >
            <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="text-lg sm:text-xl font-black leading-tight">{exams.length}</div>
              <div className="text-[11px] font-semibold text-indigo-100 truncate">Total Exams</div>
            </div>
          </button>

          {!isTeacher && (
            <button
              type="button"
              onClick={() => onChangeFilter && onChangeFilter('LIVE')}
              className={`rounded-xl px-3.5 py-2.5 bg-[#EAFAEE] border flex items-center gap-3 text-left cursor-pointer transition ${normalizedFilter === 'LIVE' ? 'border-emerald-500 ring-2 ring-emerald-500/20' : 'border-[#CBEFD6] hover:border-emerald-300'
                }`}
            >
              <div className="w-9 h-9 rounded-xl bg-[#D1F4DC] text-[#16A34A] flex items-center justify-center shrink-0">
                <Radio className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-lg sm:text-xl font-black text-slate-900 leading-tight">{liveExams.length}</div>
                <div className="text-[11px] font-bold text-[#16A34A] truncate">Live Exams</div>
              </div>
            </button>
          )}

          {!isTeacher && (
            <button
              type="button"
              onClick={() => onChangeFilter && onChangeFilter('UPCOMING')}
              className={`rounded-xl px-3.5 py-2.5 bg-[#FFF4E5] border flex items-center gap-3 text-left cursor-pointer transition ${normalizedFilter === 'UPCOMING' ? 'border-amber-500 ring-2 ring-amber-500/20' : 'border-[#FDE2BA] hover:border-amber-300'
                }`}
            >
              <div className="w-9 h-9 rounded-xl bg-[#FFE7C4] text-[#D97706] flex items-center justify-center shrink-0">
                <Calendar className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-lg sm:text-xl font-black text-slate-900 leading-tight">{upcomingExams.length}</div>
                <div className="text-[11px] font-bold text-[#D97706] truncate">Upcoming</div>
              </div>
            </button>
          )}

          <div className="rounded-xl px-3.5 py-2.5 bg-[#EAF3FF] border border-[#D4E6FF] flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#D7E8FF] text-[#2563EB] flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-lg sm:text-xl font-black text-slate-900 leading-tight">{totalManageQs}</div>
              <div className="text-[11px] font-semibold text-slate-600 truncate">Total Questions</div>
            </div>
          </div>

          {isTeacher ? (
            <div className="rounded-xl px-3.5 py-2.5 bg-[#EAFAEE] border border-[#CBEFD6] flex items-center gap-3 col-span-2 sm:col-span-1">
              <div className="w-9 h-9 rounded-xl bg-[#D1F4DC] text-[#16A34A] flex items-center justify-center shrink-0">
                <Printer className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-lg sm:text-xl font-black text-slate-900 leading-tight">{readyPapersCount}</div>
                <div className="text-[11px] font-bold text-[#16A34A] truncate">Ready Papers</div>
              </div>
            </div>
          ) : (
            <div className="rounded-xl px-3.5 py-2.5 bg-[#FEECEF] border border-[#FBD0D8] flex items-center gap-3 col-span-2 sm:col-span-1">
              <div className="w-9 h-9 rounded-xl bg-[#FAD8DF] text-[#E11D48] flex items-center justify-center shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-lg sm:text-xl font-black text-slate-900 leading-tight">{totalManageSubs}</div>
                <div className="text-[11px] font-semibold text-slate-600 truncate">Submissions</div>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-0.5">
          <div className="relative flex-1 sm:max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchExamQuery}
              onChange={(e) => setSearchExamQuery(e.target.value)}
              placeholder="Search exams by title, class or subject..."
              className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-bold text-slate-800 outline-none focus:border-[#5B3DF5] transition"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/competitive-exams/question-bank')}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
            >
              <Layers size={14} className="text-[#2563EB]" /> Question Bank
            </button>

            {!isTeacher && exams.length > 0 && onChangeFilter && (
              <div className="inline-flex items-center p-1 bg-slate-50 border border-slate-200 rounded-xl">
                {[
                  { key: 'ALL', label: `All (${exams.length})` },
                  { key: 'LIVE', label: `Live (${liveExams.length})` },
                  { key: 'UPCOMING', label: `Upcoming (${upcomingExams.length})` },
                ].map((pill) => (
                  <button
                    key={pill.key}
                    type="button"
                    onClick={() => onChangeFilter(pill.key)}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${normalizedFilter === pill.key
                      ? 'bg-[#5B3DF5] text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-white'
                      }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="p-16 flex flex-col items-center justify-center bg-white rounded-3xl border border-slate-200 shadow-sm">
          <RefreshCw className="w-10 h-10 animate-spin text-indigo-600 mb-3" />
          <p className="text-slate-600 font-bold">Loading Competitive Exams...</p>
        </div>
      ) : visibleExams.length === 0 ? (
        <div className="p-16 flex flex-col items-center justify-center text-center bg-white rounded-3xl border border-slate-200 shadow-sm">
          <div className="w-20 h-20 rounded-3xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
            <BookOpen className="w-10 h-10 text-indigo-600" />
          </div>
          <h3 className="text-xl font-black text-slate-800">
            {normalizedFilter === 'LIVE'
              ? 'No Live Exams Right Now'
              : normalizedFilter === 'UPCOMING'
                ? 'No Upcoming Exams Scheduled'
                : 'No Online Exams Found'}
          </h3>
          <p className="text-slate-500 max-w-md mt-2 text-sm">
            {searchExamQuery
              ? 'No exams match your search text. Clear the search box to see all exams.'
              : normalizedFilter !== 'ALL'
                ? 'Switch back to All Exams to view all tests, or create a new scheduled exam.'
                : 'Create an objective CBT exam for your school classes (10th, 9th, 8th). Configure questions, answer options, time duration, and marking scheme.'}
          </p>
          <div className="flex items-center justify-center gap-3 mt-6">
            {normalizedFilter !== 'ALL' && onChangeFilter && (
              <button
                onClick={() => onChangeFilter('ALL')}
                className="px-5 py-3 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-black text-xs transition cursor-pointer"
              >
                Show All Exams ({exams.length})
              </button>
            )}
            <button
              onClick={() => setShowInlineCreate(true)}
              className="px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs flex items-center gap-2 shadow-md transition cursor-pointer hover:scale-105"
            >
              <Plus size={16} /> Create School Online Exam
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {visibleExams.map((exam: any) => {
            const qCount = exam._count?.questions || exam.questions?.length || 0;
            const subCount = exam._count?.submissions || exam.submissions?.length || 0;
            const mpq = Number(exam.marksPerQuestion || 2);
            const syncedMarks = Number(
              (exam.questions || []).reduce((acc: number, q: any) => acc + Number(q.marks || mpq), 0).toFixed(2)
            );
            const isJee = exam.title.toUpperCase().includes('JEE');
            const isNeet = exam.title.toUpperCase().includes('NEET');
            const isNavodaya = exam.title.toUpperCase().includes('NAVODAYA');
            const isEamcet = exam.title.toUpperCase().includes('EAMCET');

            let patternTag = exam.pattern && exam.pattern !== 'CUSTOM' ? `${exam.pattern.replace(/_/g, ' ')} PATTERN` : 'NTA CBT PATTERN';
            let patternBadgeBg = 'bg-[#EAF3FF] text-[#2563EB] border-[#D4E6FF]';
            if (isJee) {
              patternTag = 'JEE MAINS PATTERN (+4, -1)';
              patternBadgeBg = 'bg-[#F3EEFF] text-[#5B3DF5] border-[#DDD4FE]';
            } else if (isNeet) {
              patternTag = 'NEET UG PATTERN (+4, -1)';
              patternBadgeBg = 'bg-[#EAFAEE] text-[#16A34A] border-[#CBEFD6]';
            } else if (isEamcet) {
              patternTag = 'EAMCET PATTERN (NO NEGATIVE)';
              patternBadgeBg = 'bg-[#EAF3FF] text-[#0284C7] border-[#D4E6FF]';
            } else if (isNavodaya) {
              patternTag = 'NAVODAYA ENTRANCE (+5, 0)';
              patternBadgeBg = 'bg-[#FFF4E5] text-[#D97706] border-[#FDE2BA]';
            }

            const handleTogglePublish = async () => {
              try {
                await api.put(`/api/competitive-exams/${exam.id}`, { isPublished: !exam.isPublished });
                toast.success(exam.isPublished ? 'Moved to Draft Mode' : 'Exam Published & Live for Students!');
                onRefresh();
              } catch {
                toast.error('Failed to update publish status');
              }
            };

            const isMenuOpen = openCardMenuId === exam.id;

            return (
              <div
                key={exam.id}
                className="bg-white rounded-2xl p-6 shadow-[0_2px_10px_rgba(15,23,42,0.03)] border border-slate-200/80 hover:shadow-md transition-all flex flex-col justify-between group relative"
              >
                <div>
                  {/* Header row */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <span className={`text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full border ${patternBadgeBg}`}>
                      {patternTag}
                    </span>
                    {!isTeacher ? (
                      <button
                        type="button"
                        onClick={handleTogglePublish}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold inline-flex items-center gap-1.5 border cursor-pointer transition ${exam.isPublished !== false
                          ? 'bg-[#EAFAEE] text-[#16A34A] border-[#CBEFD6] hover:bg-emerald-100'
                          : 'bg-[#FFF4E5] text-[#D97706] border-[#FDE2BA] hover:bg-amber-100'
                          }`}
                        title="Click to toggle Published / Draft"
                      >
                        <span className={`w-2 h-2 rounded-full ${exam.isPublished !== false ? 'bg-[#16A34A] animate-pulse' : 'bg-[#D97706]'}`} />
                        <span>{exam.isPublished !== false ? 'Published' : 'Draft'}</span>
                      </button>
                    ) : (
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold inline-flex items-center gap-1.5 border ${qCount > 0
                          ? 'bg-[#EAFAEE] text-[#16A34A] border-[#CBEFD6]'
                          : 'bg-[#FFF4E5] text-[#D97706] border-[#FDE2BA]'
                          }`}
                      >
                        <span className={`w-2 h-2 rounded-full ${qCount > 0 ? 'bg-[#16A34A]' : 'bg-[#D97706]'}`} />
                        <span>{qCount > 0 ? 'Paper Ready' : 'Needs Questions'}</span>
                      </span>
                    )}
                  </div>

                  {/* Exam Title */}
                  <h3
                    onClick={() => onSelectExam && onSelectExam(exam.id, 'questions')}
                    className="text-lg font-black text-slate-900 group-hover:text-[#5B3DF5] transition-colors line-clamp-2 cursor-pointer"
                  >
                    {exam.title}
                  </h3>

                  {/* Meta Tags */}
                  <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-500 mt-2.5">
                    <span className="bg-slate-50 border border-slate-100 px-2.5 py-1 rounded-lg">
                      Class: {exam.class?.name || 'All'}
                    </span>
                    {!isTeacher && (
                      <span className="bg-slate-50 border border-slate-100 px-2.5 py-1 rounded-lg">
                        Submissions: {subCount}
                      </span>
                    )}
                    {(() => {
                      const win = getExamScheduleWindow(exam, Date.now());
                      const chipCls =
                        win.status === 'UPCOMING'
                          ? 'bg-[#FFF4E5] text-[#D97706] border-[#FDE2BA]'
                          : win.status === 'ENDED'
                            ? 'bg-slate-100 text-slate-600 border-slate-200'
                            : 'bg-[#EAFAEE] text-[#15803D] border-[#CBEFD6]';
                      return (
                        <span className={`px-2.5 py-1 rounded-lg border text-[11px] font-extrabold ${chipCls}`}>
                          {win.label}
                        </span>
                      );
                    })()}
                  </div>

                  {/* Stats Grid */}
                  <div className="grid grid-cols-4 gap-2 my-4 p-3 rounded-2xl bg-slate-50 border border-slate-100 text-center">
                    <div>
                      <div className="text-[10px] text-slate-400 font-bold uppercase">Duration</div>
                      <div className="text-sm font-black text-slate-800">{exam.duration}m</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 font-bold uppercase">Total Marks</div>
                      <div className="text-sm font-black text-indigo-600">{exam.totalMarks}</div>
                      {qCount > 0 && syncedMarks !== Number(exam.totalMarks) && (
                        <div className="text-[9.5px] font-bold text-amber-600">({syncedMarks}M added)</div>
                      )}
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 font-bold uppercase">Questions</div>
                      <div className="text-sm font-black text-emerald-600">{qCount}</div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 font-bold uppercase">Marking</div>
                      <div className="text-sm font-black text-rose-600">+{mpq} / -{exam.negativeMarks || 0}</div>
                    </div>
                  </div>
                </div>

                {/* Clean 3-Action Card Footer (Clutter-Free) */}
                <div className="flex items-center gap-2 pt-3 border-t border-slate-100 relative">
                  <button
                    type="button"
                    onClick={() => onSelectExam && onSelectExam(exam.id, 'questions')}
                    className="flex-1 py-2.5 px-3.5 rounded-xl bg-gradient-to-r from-[#5B3DF5] to-[#7B3DF5] hover:opacity-95 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow-sm transition cursor-pointer"
                  >
                    <span>{isTeacher ? `Manage Questions (${qCount})` : 'Open Exam'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>

                  {isTeacher ? (
                    <button
                      type="button"
                      onClick={() => navigate(`/competitive-exams/${exam.id}/paper`)}
                      className="py-2.5 px-3.5 rounded-xl bg-white hover:bg-[#EFEAFE] border border-slate-200 hover:border-[#DDD4FE] text-slate-800 hover:text-[#5B3DF5] font-black text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0"
                    >
                      <Printer className="w-3.5 h-3.5 text-[#5B3DF5]" />
                      <span>Print Paper</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => navigate(`/take-competitive-exam/${exam.id}`)}
                      className="py-2.5 px-3.5 rounded-xl bg-white hover:bg-[#EFEAFE] border border-slate-200 hover:border-[#DDD4FE] text-slate-800 hover:text-[#5B3DF5] font-black text-xs flex items-center justify-center gap-1.5 transition cursor-pointer shrink-0"
                    >
                      <Play className="w-3.5 h-3.5 text-[#5B3DF5]" />
                      <span>Preview Test</span>
                    </button>
                  )}

                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setOpenCardMenuId(isMenuOpen ? null : exam.id)}
                      className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 cursor-pointer transition"
                      title="More Exam Actions"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>

                    {isMenuOpen && (
                      <>
                        <div className="fixed inset-0 z-30" onClick={() => setOpenCardMenuId(null)} />
                        <div className="absolute right-0 bottom-full mb-2 w-52 bg-white rounded-2xl border border-slate-200 shadow-xl p-1.5 z-40 space-y-0.5 text-xs font-bold">
                          <button
                            type="button"
                            onClick={() => {
                              setOpenCardMenuId(null);
                              navigate(`/competitive-exams/${exam.id}/paper`);
                            }}
                            className="w-full px-3 py-2 rounded-xl hover:bg-slate-50 text-slate-700 flex items-center gap-2 text-left cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#5B3DF5]" /> View / Print Paper
                          </button>
                          {!isTeacher && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenCardMenuId(null);
                                  onSelectExam && onSelectExam(exam.id, 'results');
                                }}
                                className="w-full px-3 py-2 rounded-xl hover:bg-slate-50 text-slate-700 flex items-center gap-2 text-left cursor-pointer"
                              >
                                <BarChart3 className="w-3.5 h-3.5 text-[#2563EB]" /> Results &amp; Ranks ({subCount})
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenCardMenuId(null);
                                  navigate(`/live-exam-monitor/${exam.id}`);
                                }}
                                className="w-full px-3 py-2 rounded-xl hover:bg-slate-50 text-slate-700 flex items-center gap-2 text-left cursor-pointer"
                              >
                                <Activity className="w-3.5 h-3.5 text-[#E11D48]" /> Live Monitor
                              </button>
                              {onEditExam && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setOpenCardMenuId(null);
                                    onEditExam(exam);
                                  }}
                                  className="w-full px-3 py-2 rounded-xl hover:bg-slate-50 text-slate-700 flex items-center gap-2 text-left cursor-pointer"
                                >
                                  <Edit className="w-3.5 h-3.5 text-[#D97706]" /> Edit Settings
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenCardMenuId(null);
                                  onDelete(exam.id, exam.title);
                                }}
                                className="w-full px-3 py-2 rounded-xl hover:bg-rose-50 text-rose-600 flex items-center gap-2 text-left cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" /> Delete Exam
                              </button>
                            </>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// EDURACLE EXAM CREATION WIZARD (REAL STANDARD TEMPLATES & SETTINGS ENGINE)
// ═══════════════════════════════════════════════════════════════

export interface ExamBlueprintSection {
  name: string;
  count: number;
  marks: number;
}

export interface ExamPatternPreset {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  defaultTitle: string;
  description: string;
  duration: number;
  totalMarks: number;
  marksPerQuestion: number;
  passMarks: number;
  negativeMarks: number;
  color: string;
  tagColor: string;
  sections: ExamBlueprintSection[];
}

const PATTERN_PRESETS: ExamPatternPreset[] = [
  {
    id: 'SCHOOL_GRAND_TEST',
    badge: 'CBSE / STATE BOARD',
    title: 'School Grand Test',
    subtitle: 'Annual & Pre-Final Exam Pattern',
    defaultTitle: '10th Class Grand Test - Mathematics',
    description: 'Comprehensive School Assessment • 100 Marks • 120 Mins • Zero Negative',
    duration: 120,
    totalMarks: 100,
    marksPerQuestion: 2,
    passMarks: 35,
    negativeMarks: 0,
    color: 'from-blue-600 to-indigo-700',
    tagColor: 'bg-blue-100 text-blue-800 border-blue-200',
    sections: [
      { name: 'Section A: Objective & Conceptual MCQs', count: 25, marks: 50 },
      { name: 'Section B: Application & Problem Solving', count: 25, marks: 50 },
    ],
  },
  {
    id: 'SSC_BOARD',
    badge: 'SSC 10TH BOARD',
    title: 'SSC 10th Board Model Paper',
    subtitle: 'State Board Objective Evaluation',
    defaultTitle: 'SSC 10th Board Practice Examination',
    description: 'Part-B Standard Pattern • 50 Marks • 60 Mins • Zero Negative',
    duration: 60,
    totalMarks: 50,
    marksPerQuestion: 1,
    passMarks: 18,
    negativeMarks: 0,
    color: 'from-emerald-600 to-teal-700',
    tagColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    sections: [
      { name: 'Section A: Multiple Choice (Part-B)', count: 20, marks: 20 },
      { name: 'Section B: Conceptual & Analytical', count: 15, marks: 15 },
      { name: 'Section C: Very Short Objective Qs', count: 15, marks: 15 },
    ],
  },
  {
    id: 'JEE_MAINS',
    badge: 'NTA JEE MAINS',
    title: 'IIT-JEE Mains Mock Exam',
    subtitle: 'Official NTA Examination Pattern',
    defaultTitle: 'JEE Mains Grand Mock Test (Full Syllabus)',
    description: 'Mathematics, Physics, Chemistry • 300 Marks • 180 Mins • +4 / -1 Marking',
    duration: 180,
    totalMarks: 300,
    marksPerQuestion: 4,
    passMarks: 100,
    negativeMarks: 1,
    color: 'from-indigo-600 to-purple-700',
    tagColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    sections: [
      { name: 'Section 1: Mathematics', count: 25, marks: 100 },
      { name: 'Section 2: Physics', count: 25, marks: 100 },
      { name: 'Section 3: Chemistry', count: 25, marks: 100 },
    ],
  },
  {
    id: 'NEET',
    badge: 'NTA NEET UG',
    title: 'NEET UG Medical Mock Exam',
    subtitle: 'National Medical Foundation Pattern',
    defaultTitle: 'NEET UG Grand Mock Test (Full Syllabus)',
    description: 'Physics, Chemistry, Botany, Zoology • 720 Marks • 200 Mins • +4 / -1 Marking',
    duration: 200,
    totalMarks: 720,
    marksPerQuestion: 4,
    passMarks: 250,
    negativeMarks: 1,
    color: 'from-teal-600 to-emerald-700',
    tagColor: 'bg-teal-100 text-teal-800 border-teal-200',
    sections: [
      { name: 'Physics (Sec A & B)', count: 45, marks: 180 },
      { name: 'Chemistry (Sec A & B)', count: 45, marks: 180 },
      { name: 'Botany (Sec A & B)', count: 45, marks: 180 },
      { name: 'Zoology (Sec A & B)', count: 45, marks: 180 },
    ],
  },
  {
    id: 'EAMCET',
    badge: 'AP / TS EAPCET',
    title: 'State EAPCET / EAMCET Pattern',
    subtitle: 'Engineering & Agriculture Common Entrance',
    defaultTitle: 'State EAPCET Grand Practice Examination',
    description: 'Maths (80M), Physics (40M), Chemistry (40M) • 160 Marks • 180 Mins • Zero Negative',
    duration: 180,
    totalMarks: 160,
    marksPerQuestion: 1,
    passMarks: 40,
    negativeMarks: 0,
    color: 'from-cyan-600 to-blue-700',
    tagColor: 'bg-cyan-100 text-cyan-800 border-cyan-200',
    sections: [
      { name: 'Mathematics (Part 1)', count: 80, marks: 80 },
      { name: 'Physics (Part 2)', count: 40, marks: 40 },
      { name: 'Chemistry (Part 3)', count: 40, marks: 40 },
    ],
  },
  {
    id: 'NAVODAYA',
    badge: 'NAVODAYA / SAINIK',
    title: 'Navodaya & Sainik School JNVST',
    subtitle: 'Class 6th & 9th Entrance Pattern',
    defaultTitle: 'Navodaya & Sainik School Entrance Practice Test',
    description: 'Mental Ability (50M), Arithmetic (25M), Language (25M) • 100 Marks • 120 Mins',
    duration: 120,
    totalMarks: 100,
    marksPerQuestion: 1.25,
    passMarks: 40,
    negativeMarks: 0,
    color: 'from-amber-600 to-orange-700',
    tagColor: 'bg-amber-100 text-amber-800 border-amber-200',
    sections: [
      { name: 'Mental Ability Test (MAT)', count: 40, marks: 50 },
      { name: 'Arithmetic Test (Maths)', count: 20, marks: 25 },
      { name: 'Language Comprehension', count: 20, marks: 25 },
    ],
  },
  {
    id: 'SLIP_TEST',
    badge: 'WEEKLY SLIP TEST',
    title: 'Weekly Classroom Slip Test',
    subtitle: 'Formative Assessment (FA / ST)',
    defaultTitle: 'Weekly Objective Slip Test',
    description: 'Quick Evaluation • 25 Marks • 45 Mins • Zero Negative',
    duration: 45,
    totalMarks: 25,
    marksPerQuestion: 1,
    passMarks: 10,
    negativeMarks: 0,
    color: 'from-rose-600 to-pink-700',
    tagColor: 'bg-rose-100 text-rose-800 border-rose-200',
    sections: [
      { name: 'Section 1: Objective & Concept MCQs', count: 25, marks: 25 },
    ],
  },
  {
    id: 'CUSTOM',
    badge: 'CUSTOM BLUEPRINT',
    title: 'Custom Flexible Examination',
    subtitle: 'Teacher Configured Blueprint',
    defaultTitle: 'School Custom Objective Examination',
    description: 'Completely customizable time, questions, marks, and negative marking',
    duration: 60,
    totalMarks: 50,
    marksPerQuestion: 1,
    passMarks: 20,
    negativeMarks: 0,
    color: 'from-purple-600 to-violet-800',
    tagColor: 'bg-purple-100 text-purple-800 border-purple-200',
    sections: [
      { name: 'General Objective Questions', count: 50, marks: 50 },
    ],
  },
];

const MULTI_SUBJECT_PATTERNS = new Set(['JEE_MAINS', 'NEET', 'EAMCET', 'NAVODAYA']);
const PRE_PRIMARY_RE = /^(nur|nursery|lkg|ukg|pp1|pp2|pp-1|pp-2|play|kg|pre)/i;

const getClassNumericRank = (name: string = '') => {
  const m = name.match(/\d+/);
  return m ? parseInt(m[0], 10) : 0;
};

const formatSubjectDisplayName = (raw: string = '') => {
  const trimmed = raw.trim();
  if (!trimmed) return 'General';
  return trimmed
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
};

const EduracleCreateExamWizard = ({ onClose, onCreated }: { onClose: () => void; onCreated: (exam: any) => void }) => {
  const [classes, setClasses] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const [selectedPattern, setSelectedPattern] = useState<string>('SCHOOL_GRAND_TEST');
  const [marksPerQuestion, setMarksPerQuestion] = useState<number>(2);
  const [enableSections, setEnableSections] = useState<boolean>(false);
  const [questionCountTarget, setQuestionCountTarget] = useState<number>(50);
  const [sections, setSections] = useState<ExamBlueprintSection[]>(PATTERN_PRESETS[0].sections);
  const [selectedClassIds, setSelectedClassIds] = useState<string[]>([]);
  const [classDropdownOpen, setClassDropdownOpen] = useState<boolean>(false);
  // Hand-picked student targeting: every student of the selected classes is
  // selected by default, the teacher can untick the ones who should not appear.
  const [classStudents, setClassStudents] = useState<any[]>([]);
  const [selectedStudentIds, setSelectedStudentIds] = useState<string[]>([]);
  const [loadingStudents, setLoadingStudents] = useState<boolean>(false);
  const [studentSearch, setStudentSearch] = useState<string>('');
  const [studentPanelOpen, setStudentPanelOpen] = useState<boolean>(false);
  const [wizardStep, setWizardStep] = useState<'PATTERNS' | 'SETTINGS'>('PATTERNS');

  const [formData, setFormData] = useState({
    title: PATTERN_PRESETS[0].defaultTitle,
    pattern: 'SCHOOL_GRAND_TEST',
    duration: 120,
    totalMarks: 100,
    passMarks: 35,
    negativeMarks: 0,
    examDate: new Date().toISOString().split('T')[0],
    startTime: '09:00',
    endTime: '11:00',
    classId: '',
    subjectId: '',
    allowRetake: true,
    shuffleQuestions: true,
    strictLockMode: true,
  });

  // Clean eligible classes (exclude Nursery/LKG/UKG/PP1/PP2, sort 10th -> 9th -> 8th -> ... -> 1st)
  const eligibleClasses = useMemo(() => {
    const filtered = classes.filter((c: any) => !PRE_PRIMARY_RE.test((c.name || '').trim()));
    const base = filtered.length > 0 ? filtered : classes;
    return [...base].sort((a: any, b: any) => {
      const diff = getClassNumericRank(b.name) - getClassNumericRank(a.name);
      if (diff !== 0) return diff;
      return String(a.name || '').localeCompare(String(b.name || ''));
    });
  }, [classes]);

  // Unique Class Names (e.g. "10th", "9th", "8th" instead of repeating A/B/C in main dropdown)
  const uniqueClassGroups = useMemo(() => {
    const map = new Map<string, { name: string; primaryId: string; sections: any[] }>();
    eligibleClasses.forEach((c: any) => {
      const cname = (c.name || '').trim();
      if (!cname) return;
      if (!map.has(cname)) {
        map.set(cname, { name: cname, primaryId: c.id, sections: [c] });
      } else {
        map.get(cname)!.sections.push(c);
      }
    });
    return Array.from(map.values());
  }, [eligibleClasses]);

  // Sort sections within each class alphabetically (A, B, C...)
  const sortedEligibleClasses = useMemo(() => {
    return [...eligibleClasses].sort((a: any, b: any) => {
      const diff = getClassNumericRank(b.name) - getClassNumericRank(a.name);
      if (diff !== 0) return diff;
      const nameCmp = String(a.name || '').localeCompare(String(b.name || ''));
      if (nameCmp !== 0) return nameCmp;
      return String(a.section || '').localeCompare(String(b.section || ''));
    });
  }, [eligibleClasses]);

  const formatClassSectionLabel = (c: any) => {
    const cname = (c?.name || '').trim();
    const sec = (c?.section || '').trim();
    return sec ? `Class ${cname} - ${sec}` : `Class ${cname}`;
  };

  // Unique Deduplicated Subjects (scoped to selected class-sections first, never repeating "HINDI" 15 times!)
  const uniqueSubjects = useMemo(() => {
    const groupClassIds = new Set(selectedClassIds);

    const classScoped = groupClassIds.size > 0
      ? subjects.filter((s: any) => groupClassIds.has(s.classId))
      : [];
    const pool = classScoped.length > 0 ? classScoped : subjects;

    const seen = new Set<string>();
    const deduped: any[] = [];
    pool.forEach((s: any) => {
      const key = (s.name || '').trim().toLowerCase();
      if (!key || seen.has(key)) return;
      seen.add(key);
      deduped.push({ ...s, displayName: formatSubjectDisplayName(s.name) });
    });

    return deduped.sort((a, b) => a.displayName.localeCompare(b.displayName));
  }, [subjects, selectedClassIds]);

  useEffect(() => {
    const loadClassesAndSubjects = async () => {
      try {
        let clsList: any[] = [];
        try {
          clsList = await DataCache.get('classes');
        } catch {
          const res = await api.get('/api/classes');
          clsList = res.data?.data || res.data || [];
        }
        if (Array.isArray(clsList) && clsList.length > 0) {
          setClasses(clsList);
          const eligible = clsList
            .filter((c: any) => !PRE_PRIMARY_RE.test((c.name || '').trim()))
            .sort((a: any, b: any) => getClassNumericRank(b.name) - getClassNumericRank(a.name));
          const defaultCls = eligible.find((c: any) => (c.name || '').includes('10')) || eligible[0] || clsList[0];
          if (defaultCls) {
            setSelectedClassIds([defaultCls.id]);
            setFormData(prev => ({ ...prev, classId: defaultCls.id }));
          }
        }
      } catch (e) {
        console.warn('Failed to load classes in wizard:', e);
      }

      try {
        let subList: any[] = [];
        try {
          subList = await DataCache.get('subjects');
        } catch {
          const res2 = await api.get('/api/subjects');
          subList = res2.data?.data || res2.data || [];
        }
        if (Array.isArray(subList) && subList.length > 0) {
          setSubjects(subList);
          const mathOrScience = subList.find((s: any) =>
            (s.name || '').toLowerCase().includes('math') ||
            (s.name || '').toLowerCase().includes('phys') ||
            (s.name || '').toLowerCase().includes('scien')
          ) || subList[0];
          if (mathOrScience) {
            setFormData(prev => ({ ...prev, subjectId: mathOrScience.id }));
          }
        }
      } catch (e) {
        console.warn('Failed to load subjects in wizard:', e);
      }
    };

    loadClassesAndSubjects();
  }, []);

  const selectedClassKey = selectedClassIds.join(',');

  // Load students of the selected classes and tick them all by default; the
  // teacher can then untick the students who should not get this exam.
  useEffect(() => {
    let cancelled = false;
    if (!selectedClassKey) {
      setClassStudents([]);
      setSelectedStudentIds([]);
      return;
    }
    setLoadingStudents(true);
    api.get(`/api/competitive-exams/target-students?classIds=${encodeURIComponent(selectedClassKey)}`)
      .then(res => {
        if (cancelled) return;
        // The axios interceptor already unwraps { success, data } to the bare array,
        // so accept both shapes to stay safe.
        const payload: any = res.data;
        const list = Array.isArray(payload)
          ? payload
          : Array.isArray(payload?.data)
            ? payload.data
            : [];
        setClassStudents(list);
        setSelectedStudentIds(list.map((s: any) => s.id));
        if (list.length > 0) setStudentPanelOpen(true);
      })
      .catch(() => {
        if (cancelled) return;
        setClassStudents([]);
        setSelectedStudentIds([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingStudents(false);
      });
    return () => { cancelled = true; };
  }, [selectedClassKey]);

  // Students currently listed in the picker (search applied).
  const visibleStudents = useMemo(() => {
    const term = studentSearch.trim().toLowerCase();
    if (!term) return classStudents;
    return classStudents.filter((s: any) =>
      String(s.name || '').toLowerCase().includes(term) ||
      String(s.rollNo || '').toLowerCase().includes(term));
  }, [classStudents, studentSearch]);

  // Hand-picked mode kicks in only when the teacher unticked at least one student.
  const isHandPicked = classStudents.length > 0 && selectedStudentIds.length < classStudents.length;

  // Keep valid subject selected when switching class
  useEffect(() => {
    if (uniqueSubjects.length === 0) return;
    const stillValid = uniqueSubjects.some((s) => s.id === formData.subjectId);
    if (!stillValid) {
      const preferred = uniqueSubjects.find((s) =>
        s.displayName.toLowerCase().includes('math') || s.displayName.toLowerCase().includes('scien')
      ) || uniqueSubjects[0];
      if (preferred) {
        setFormData((prev) => ({ ...prev, subjectId: preferred.id }));
      }
    }
  }, [uniqueSubjects, formData.subjectId]);

  const handleSelectPattern = (preset: ExamPatternPreset) => {
    const isMulti = MULTI_SUBJECT_PATTERNS.has(preset.id);
    const qSum = preset.sections.reduce((acc, s) => acc + (Number(s.count) || 0), 0);
    setSelectedPattern(preset.id);
    setMarksPerQuestion(preset.marksPerQuestion);
    setEnableSections(isMulti);
    setQuestionCountTarget(qSum || 50);
    setSections(preset.sections.map(s => ({ ...s })));
    setFormData(prev => ({
      ...prev,
      pattern: preset.id,
      title: preset.defaultTitle,
      duration: preset.duration,
      totalMarks: preset.totalMarks,
      passMarks: preset.passMarks,
      negativeMarks: preset.negativeMarks,
    }));
    setWizardStep('SETTINGS');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleResetDefaults = () => {
    const preset = PATTERN_PRESETS.find(p => p.id === selectedPattern) || PATTERN_PRESETS[0];
    const isMulti = MULTI_SUBJECT_PATTERNS.has(preset.id);
    const qSum = preset.sections.reduce((acc, s) => acc + (Number(s.count) || 0), 0);
    setMarksPerQuestion(preset.marksPerQuestion);
    setEnableSections(isMulti);
    setQuestionCountTarget(qSum || 50);
    setSections(preset.sections.map(s => ({ ...s })));
    setFormData(prev => ({
      ...prev,
      title: preset.defaultTitle,
      duration: preset.duration,
      totalMarks: preset.totalMarks,
      passMarks: preset.passMarks,
      negativeMarks: preset.negativeMarks,
    }));
    toast.success('Reset settings to template defaults');
  };

  const currentPreset = PATTERN_PRESETS.find(p => p.id === selectedPattern) || PATTERN_PRESETS[0];
  const isMultiSubjectPattern = MULTI_SUBJECT_PATTERNS.has(selectedPattern);
  const totalQuestionsCount = enableSections
    ? sections.reduce((acc, s) => acc + (Number(s.count) || 0), 0)
    : questionCountTarget;

  const handleMarksPerQuestionChange = (val: number) => {
    const safeVal = Math.max(0.5, val);
    setMarksPerQuestion(safeVal);
  };

  const handleTargetQuestionsChange = (cnt: number) => {
    const safeCnt = Math.max(1, cnt);
    setQuestionCountTarget(safeCnt);
  };

  const handleAddSection = () => {
    setSections(prev => [
      ...prev,
      { name: `Section ${prev.length + 1}: Subject / Topic`, count: 10, marks: Math.round(10 * marksPerQuestion) }
    ]);
  };

  const handleRemoveSection = (idx: number) => {
    if (sections.length <= 1) {
      toast.error('At least one section is required');
      return;
    }
    setSections(prev => prev.filter((_, i) => i !== idx));
  };

  const handleMoveSection = (idx: number, dir: -1 | 1) => {
    setSections(prev => {
      const target = idx + dir;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const handleUpdateSection = (idx: number, field: keyof ExamBlueprintSection, val: any) => {
    setSections(prev => {
      const next = [...prev];
      next[idx] = { ...next[idx], [field]: val };
      if (field === 'count') {
        next[idx].marks = Math.round(Number(val || 0) * marksPerQuestion);
      }
      return next;
    });
  };

  const handleSyncTotalMarksFromSections = () => {
    const totalFromSec = sections.reduce((acc, s) => acc + (Number(s.marks) || 0), 0);
    setFormData(prev => ({ ...prev, totalMarks: totalFromSec }));
    toast.success(`Total marks updated to ${totalFromSec}M`);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title.trim()) {
      toast.error('Please enter exam title');
      return;
    }
    if (classStudents.length > 0 && selectedStudentIds.length === 0) {
      toast.error('Select at least one student for this exam');
      return;
    }

    setLoading(true);
    try {
      const startDateTime = new Date(`${formData.examDate}T${formData.startTime}:00`);
      const endDateTime = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000); // 1 year active window

      const resolvedClassId = formData.classId || (classes.length > 0 ? classes[0].id : undefined);
      const resolvedSubjectId = formData.subjectId || (subjects.length > 0 ? subjects[0].id : undefined);

      const selectedClsObj = classes.find((c: any) => c.id === resolvedClassId);
      const selectedObjects = sortedEligibleClasses.filter((c: any) => selectedClassIds.includes(c.id));
      const resolvedTargetNames = Array.from(
        new Set(selectedObjects.map((c: any) => (c.name || '').trim()).filter(Boolean))
      );
      const resolvedTargets = resolvedTargetNames.length > 0
        ? resolvedTargetNames
        : (selectedClsObj?.name ? [selectedClsObj.name] : []);
      const resolvedTargetIds = selectedClassIds.length > 0
        ? selectedClassIds
        : (resolvedClassId ? [resolvedClassId] : []);
      // Only switch to hand-picked students when the teacher actually unticked
      // someone — otherwise keep the class-wide (dynamic) targeting.
      const payload = {
        title: formData.title,
        pattern: formData.pattern,
        sections: enableSections ? sections : [],
        marksPerQuestion: Number(marksPerQuestion) || 4,
        targetClassNames: resolvedTargets,
        targetClassIds: resolvedTargetIds,
        targetMode: isHandPicked ? 'STUDENTS' : 'CLASS',
        targetStudentIds: isHandPicked ? selectedStudentIds : [],
        allowRetake: Boolean(formData.allowRetake),
        shuffleQuestions: Boolean(formData.shuffleQuestions),
        strictLockMode: Boolean(formData.strictLockMode),
        duration: Number(formData.duration) || 120,
        totalMarks: Number(formData.totalMarks) || 100,
        passMarks: Number(formData.passMarks) || 35,
        negativeMarks: Number(formData.negativeMarks) || 0,
        startTime: startDateTime.toISOString(),
        endTime: endDateTime.toISOString(),
        classId: resolvedClassId,
        subjectId: resolvedSubjectId,
        isPublished: true,
      };

      const res = await api.post('/api/competitive-exams', payload);
      toast.success('Exam created successfully! Now add questions in Question Bank.');
      const newExam = res.data?.data || res.data;
      onCreated(newExam);
    } catch (err: any) {
      console.error('Create exam error:', err);
      const msg = err.response?.data?.message || err.message || 'Failed to create exam';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleTargetClassId = (clsId: string) => {
    setSelectedClassIds(prev => {
      const exists = prev.includes(clsId);
      let next: string[];
      if (exists) {
        if (prev.length <= 1) {
          toast.error('Select at least one class / section');
          return prev;
        }
        next = prev.filter(id => id !== clsId);
      } else {
        next = [...prev, clsId];
      }
      setFormData(f => ({ ...f, classId: next[0] }));
      return next;
    });
  };

  const selectedClassSections = useMemo(() => {
    return sortedEligibleClasses.filter((c: any) => selectedClassIds.includes(c.id));
  }, [sortedEligibleClasses, selectedClassIds]);

  const selectedClassSummaryLabel = useMemo(() => {
    if (selectedClassSections.length === 0) return 'Select Classes & Sections';
    if (selectedClassSections.length <= 2) {
      return selectedClassSections.map(formatClassSectionLabel).join(', ');
    }
    return `${selectedClassSections.length} Sections Selected (${selectedClassSections.slice(0, 2).map(formatClassSectionLabel).join(', ')}...)`;
  }, [selectedClassSections]);

  return (
    <div className="space-y-5 pb-8">
      {/* 100% EXACT TOP STEPPER BAR */}
      <div className="bg-white rounded-2xl px-4 sm:px-6 py-3.5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] border border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          <button
            type="button"
            onClick={() => setWizardStep('PATTERNS')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold transition cursor-pointer inline-flex items-center gap-2 ${wizardStep === 'PATTERNS'
              ? 'bg-[#EFEAFE] text-[#5B21B6]'
              : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
          >
            <span
              className={`w-6 h-6 rounded-full text-xs font-black flex items-center justify-center ${wizardStep === 'PATTERNS'
                ? 'bg-[#6D28D9] text-white'
                : 'bg-[#10B981] text-white'
                }`}
            >
              {wizardStep === 'SETTINGS' ? '✓' : '1'}
            </span>
            <span>Choose Pattern</span>
          </button>

          <span className="hidden sm:inline-flex items-center text-slate-300 text-xs select-none">
            <span className="w-8 h-[1.5px] bg-slate-200" />
            <ArrowRight className="w-3.5 h-3.5 -ml-1 text-slate-300" />
          </span>

          <button
            type="button"
            onClick={() => setWizardStep('SETTINGS')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold transition cursor-pointer inline-flex items-center gap-2 ${wizardStep === 'SETTINGS'
              ? 'bg-[#EFEAFE] text-[#5B21B6]'
              : 'bg-[#F1F5F9] text-slate-600 hover:bg-slate-200/70'
              }`}
          >
            <span
              className={`w-6 h-6 rounded-full text-xs font-black flex items-center justify-center ${wizardStep === 'SETTINGS'
                ? 'bg-[#6D28D9] text-white'
                : 'bg-[#94A3B8] text-white'
                }`}
            >
              2
            </span>
            <span>Exam Settings</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="px-4 py-1.5 rounded-full bg-white hover:bg-rose-50 text-slate-600 hover:text-rose-600 border border-slate-200 hover:border-rose-200 text-xs font-bold inline-flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
        >
          <X size={14} />
          <span>Close</span>
        </button>
      </div>

      {/* PAGE 1: 100% EXACT 8 PASTEL PATTERN CARDS */}
      {wizardStep === 'PATTERNS' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PATTERN_PRESETS.map((preset) => {
            const isSelected = selectedPattern === preset.id;
            const exactThemes: Record<
              string,
              {
                card: string;
                wave: string;
                badge: string;
                iconWrap: string;
                icon: React.ReactNode;
                metaColor: string;
                btn: string;
              }
            > = {
              SCHOOL_GRAND_TEST: {
                card: 'bg-gradient-to-br from-[#F7FAFF] via-[#F2F7FF] to-[#E9F1FF] border-[#D3E2FE]',
                wave: 'bg-[#DCEAFE]/60',
                badge: 'bg-[#DFEAFF] text-[#1E40AF]',
                iconWrap: 'bg-[#DFEAFF] text-[#2563EB]',
                icon: <FilePenLine className="w-6 h-6" />,
                metaColor: 'text-[#3B82F6]',
                btn: 'bg-gradient-to-r from-[#5B4CEB] to-[#7C3AED] hover:from-[#4F46E5] hover:to-[#6D28D9] text-white shadow-sm',
              },
              SSC_BOARD: {
                card: 'bg-gradient-to-br from-[#F4FCF7] via-[#EDFAF2] to-[#E2F7EB] border-[#C6EED8]',
                wave: 'bg-[#CCF3DC]/60',
                badge: 'bg-[#D6F5E3] text-[#166534]',
                iconWrap: 'bg-[#D6F5E3] text-[#16A34A]',
                icon: <BookOpen className="w-6 h-6" />,
                metaColor: 'text-[#16A34A]',
                btn: 'bg-gradient-to-r from-[#A7F3B8] to-[#86EFAC] hover:from-[#86EFAC] hover:to-[#4ADE80] text-[#14532D] shadow-sm',
              },
              JEE_MAINS: {
                card: 'bg-gradient-to-br from-[#F9F7FF] via-[#F3EEFF] to-[#ECE4FF] border-[#DDD2FE]',
                wave: 'bg-[#E4DAFE]/60',
                badge: 'bg-[#E9E2FE] text-[#5B21B6]',
                iconWrap: 'bg-[#E5DCFE] text-[#6D28D9]',
                icon: <Atom className="w-6 h-6" />,
                metaColor: 'text-[#6D28D9]',
                btn: 'bg-gradient-to-r from-[#7C69EF] to-[#9368F7] hover:from-[#6D28D9] hover:to-[#7C3AED] text-white shadow-sm',
              },
              NEET: {
                card: 'bg-gradient-to-br from-[#F3FDFB] via-[#E9FBF7] to-[#DDF8F2] border-[#BCEEE3]',
                wave: 'bg-[#C9F3EA]/60',
                badge: 'bg-[#CCF5EC] text-[#0F766E]',
                iconWrap: 'bg-[#C8F3EA] text-[#0D9488]',
                icon: <Stethoscope className="w-6 h-6" />,
                metaColor: 'text-[#0D9488]',
                btn: 'bg-gradient-to-r from-[#72E8CB] to-[#4ADEB9] hover:from-[#5EEAD4] hover:to-[#2DD4BF] text-[#064E3B] shadow-sm',
              },
              EAMCET: {
                card: 'bg-gradient-to-br from-[#F4FAFF] via-[#EBF5FF] to-[#E1F0FF] border-[#CBE4FE]',
                wave: 'bg-[#D2EAFF]/60',
                badge: 'bg-[#D8ECFF] text-[#0369A1]',
                iconWrap: 'bg-[#D5ECFF] text-[#0284C7]',
                icon: <GraduationCap className="w-6 h-6" />,
                metaColor: 'text-[#0284C7]',
                btn: 'bg-gradient-to-r from-[#3B82F6] to-[#1D74F2] hover:from-[#2563EB] hover:to-[#1D4ED8] text-white shadow-sm',
              },
              NAVODAYA: {
                card: 'bg-gradient-to-br from-[#FFFAF2] via-[#FFF4E4] to-[#FFEDD4] border-[#FCE0B8]',
                wave: 'bg-[#FDE4BF]/60',
                badge: 'bg-[#FEE8C8] text-[#B45309]',
                iconWrap: 'bg-[#FDE4C0] text-[#D97706]',
                icon: <School className="w-6 h-6" />,
                metaColor: 'text-[#D97706]',
                btn: 'bg-gradient-to-r from-[#F59E0B] to-[#EA8004] hover:from-[#D97706] hover:to-[#B45309] text-white shadow-sm',
              },
              SLIP_TEST: {
                card: 'bg-gradient-to-br from-[#FFF6F9] via-[#FEEDF3] to-[#FCE3EC] border-[#F9CEE0]',
                wave: 'bg-[#FBD6E5]/60',
                badge: 'bg-[#FCDCE9] text-[#BE185D]',
                iconWrap: 'bg-[#FCD7E6] text-[#DB2777]',
                icon: <Calendar className="w-6 h-6" />,
                metaColor: 'text-[#DB2777]',
                btn: 'bg-gradient-to-r from-[#F472B6] to-[#E1387A] hover:from-[#EC4899] hover:to-[#BE185D] text-white shadow-sm',
              },
              CUSTOM: {
                card: 'bg-gradient-to-br from-[#F8F7FF] via-[#F1EEFF] to-[#E9E4FF] border-[#D8D0FE]',
                wave: 'bg-[#E1DAFE]/60',
                badge: 'bg-[#E8E2FE] text-[#5B21B6]',
                iconWrap: 'bg-[#E5DDFE] text-[#6D28D9]',
                icon: <Layers className="w-6 h-6" />,
                metaColor: 'text-[#6D28D9]',
                btn: 'bg-gradient-to-r from-[#7B6AF0] to-[#635BFF] hover:from-[#6D28D9] hover:to-[#4F46E5] text-white shadow-sm',
              },
            };
            const theme = exactThemes[preset.id] || exactThemes.SCHOOL_GRAND_TEST;

            return (
              <div
                key={preset.id}
                onClick={() => handleSelectPattern(preset)}
                className={`relative overflow-hidden rounded-2xl p-4 sm:p-5 border transition-all duration-200 cursor-pointer flex flex-col justify-between gap-4 hover:-translate-y-0.5 hover:shadow-md ${theme.card} ${isSelected ? 'ring-2 ring-[#6D28D9]/35 shadow-sm' : 'shadow-[0_2px_8px_rgba(15,23,42,0.03)]'
                  }`}
              >
                {/* Decorative soft wave accent */}
                <div className={`pointer-events-none absolute -top-10 -right-10 w-32 h-32 rounded-full blur-2xl opacity-70 ${theme.wave}`} />

                {/* Top Badge + Checkmark */}
                <div className="relative flex items-center justify-center min-h-[24px]">
                  <span className={`text-[10px] font-black uppercase tracking-wide px-3 py-1 rounded-full ${theme.badge}`}>
                    {preset.badge}
                  </span>
                  {isSelected && (
                    <span className="absolute right-0 top-0 w-6 h-6 rounded-full bg-[#6D28D9] text-white flex items-center justify-center shadow-xs">
                      <Check size={13} strokeWidth={3} />
                    </span>
                  )}
                </div>

                {/* Center Icon + Title */}
                <div className="relative flex items-center gap-3.5 my-1">
                  <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${theme.iconWrap}`}>
                    {theme.icon}
                  </div>
                  <h4 className="font-black text-[15px] text-slate-900 leading-snug">
                    {preset.title}
                  </h4>
                </div>

                {/* Bottom Metrics + Gradient CTA */}
                <div className="relative space-y-3">
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-700 pt-1">
                    <span className="inline-flex items-center gap-1">
                      <Clock className={`w-3.5 h-3.5 ${theme.metaColor}`} />
                      {preset.duration} Mins
                    </span>
                    <span className="text-slate-300">|</span>
                    <span className="inline-flex items-center gap-1">
                      <Trophy className={`w-3.5 h-3.5 ${theme.metaColor}`} />
                      {preset.totalMarks} Marks
                    </span>
                    <span className="text-slate-300">|</span>
                    <span className={`inline-flex items-center gap-1 font-extrabold ${preset.negativeMarks > 0 ? 'text-rose-600' : 'text-emerald-700'}`}>
                      <Ban className="w-3.5 h-3.5" />
                      {preset.negativeMarks > 0 ? `-${preset.negativeMarks} Neg` : 'No Neg'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleSelectPattern(preset);
                    }}
                    className={`w-full py-2.5 px-3 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition cursor-pointer ${theme.btn}`}
                  >
                    <Settings size={14} />
                    <span>Settings & Customize</span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* PAGE 2: ULTRA-PREMIUM UNIFIED PASTEL EXAM SETTINGS STUDIO */}
      {wizardStep === 'SETTINGS' && (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Selected Pattern Identity Ribbon */}
          <div className="rounded-2xl bg-gradient-to-r from-[#F4EFFF] via-white to-[#EAF3FF] border border-[#DDD4FE] p-4 sm:px-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 shadow-[0_2px_10px_rgba(91,61,245,0.05)]">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#5B3DF5] to-[#7B3DF5] text-white flex items-center justify-center shrink-0 shadow-sm">
                <Sliders size={20} />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider border ${currentPreset.tagColor}`}>
                    {currentPreset.badge}
                  </span>
                  <span className="text-[11px] font-bold text-slate-500">
                    {currentPreset.duration} Mins • {currentPreset.totalMarks} Marks • {currentPreset.negativeMarks > 0 ? `-${currentPreset.negativeMarks} Neg` : 'No Negative'}
                  </span>
                </div>
                <h4 className="text-base sm:text-lg font-black text-slate-900 mt-0.5 truncate">{currentPreset.title}</h4>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setWizardStep('PATTERNS')}
                className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer shadow-2xs"
              >
                <ArrowLeft size={14} />
                <span>Change Pattern</span>
              </button>
              <button
                type="button"
                onClick={handleResetDefaults}
                className="px-3.5 py-2 rounded-xl bg-[#F3EEFF] hover:bg-[#EAE1FF] text-[#5B3DF5] border border-[#DDD4FE] text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer"
              >
                <RefreshCw size={13} />
                <span>Reset Defaults</span>
              </button>
            </div>
          </div>

          {/* 2-Column Compact Settings & Live Blueprint Layout */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-8 space-y-4">
              {/* Card 1: Basic Exam Info */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <h5 className="text-sm font-black text-slate-900 flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-xl bg-[#EAF3FF] text-[#2563EB] flex items-center justify-center shrink-0">
                      <Target size={16} />
                    </span>
                    <span>1. Basic Exam Details</span>
                  </h5>
                  <span className="text-[10.5px] font-extrabold text-[#2563EB] bg-[#EAF3FF] px-2.5 py-1 rounded-full">
                    Title, Class &amp; Subject
                  </span>
                </div>

                <div className="space-y-3.5">
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">Exam Title *</label>
                    <input
                      type="text"
                      required
                      value={formData.title}
                      onChange={e => setFormData({ ...formData, title: e.target.value })}
                      placeholder="e.g. 10th Class Grand Test - Mathematics"
                      className="w-full px-4 py-2.5 bg-[#F8FAFD] focus:bg-white border border-slate-200 rounded-xl text-slate-900 font-extrabold focus:border-[#5B3DF5] focus:ring-2 focus:ring-[#5B3DF5]/10 outline-none text-sm transition"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="relative">
                      <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                        Target Class &amp; Sections * <span className="text-[#16A34A] normal-case font-bold">({selectedClassIds.length} selected)</span>
                      </label>

                      <button
                        type="button"
                        onClick={() => setClassDropdownOpen(v => !v)}
                        className="w-full px-3.5 py-2.5 bg-[#F8FAFD] hover:bg-white border border-slate-200 focus:border-[#5B3DF5] rounded-xl text-slate-900 font-bold text-sm flex items-center justify-between gap-2 cursor-pointer transition text-left"
                      >
                        <span className="truncate">{selectedClassSummaryLabel}</span>
                        <span className="flex items-center gap-1.5 shrink-0">
                          <span className="px-2 py-0.5 rounded-md bg-[#EFEAFE] text-[#5B3DF5] text-[10px] font-black">
                            {selectedClassIds.length}
                          </span>
                          <ChevronRight className={`w-4 h-4 text-slate-500 transition-transform ${classDropdownOpen ? 'rotate-90' : ''}`} />
                        </span>
                      </button>

                      {classDropdownOpen && (
                        <>
                          <div
                            className="fixed inset-0 z-20"
                            onClick={() => setClassDropdownOpen(false)}
                          />
                          <div className="absolute left-0 right-0 mt-1.5 z-30 bg-white border border-slate-200 rounded-2xl shadow-xl overflow-hidden">
                            <div className="px-3 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between gap-2">
                              <span className="text-[11px] font-extrabold text-slate-500 uppercase">
                                Select Sections from Database
                              </span>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (selectedClassIds.length === sortedEligibleClasses.length) {
                                      const first = sortedEligibleClasses[0];
                                      if (first) {
                                        setSelectedClassIds([first.id]);
                                        setFormData(prev => ({ ...prev, classId: first.id }));
                                      }
                                    } else {
                                      const allIds = sortedEligibleClasses.map((c: any) => c.id);
                                      setSelectedClassIds(allIds);
                                      if (allIds[0]) {
                                        setFormData(prev => ({ ...prev, classId: allIds[0] }));
                                      }
                                    }
                                  }}
                                  className="text-[11px] font-extrabold text-[#5B3DF5] hover:underline cursor-pointer"
                                >
                                  {selectedClassIds.length === sortedEligibleClasses.length ? 'Reset' : 'Select All'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setClassDropdownOpen(false)}
                                  className="px-2.5 py-1 rounded-lg bg-[#5B3DF5] text-white text-[11px] font-bold cursor-pointer"
                                >
                                  Done
                                </button>
                              </div>
                            </div>

                            <div className="max-h-64 overflow-y-auto divide-y divide-slate-100 p-1.5">
                              {sortedEligibleClasses.length === 0 ? (
                                <div className="p-3 text-xs font-bold text-slate-400 text-center">Loading classes...</div>
                              ) : (
                                sortedEligibleClasses.map((cls: any) => {
                                  const isChecked = selectedClassIds.includes(cls.id);
                                  return (
                                    <button
                                      key={cls.id}
                                      type="button"
                                      onClick={() => handleToggleTargetClassId(cls.id)}
                                      className={`w-full px-3 py-2 rounded-xl text-left flex items-center justify-between gap-2 transition cursor-pointer ${isChecked
                                        ? 'bg-[#F3EEFF] text-[#5B3DF5]'
                                        : 'hover:bg-slate-50 text-slate-700'
                                        }`}
                                    >
                                      <div className="flex items-center gap-2.5 min-w-0">
                                        <span
                                          className={`w-4 h-4 rounded flex items-center justify-center text-[11px] border shrink-0 ${isChecked
                                            ? 'bg-[#5B3DF5] border-[#5B3DF5] text-white'
                                            : 'bg-white border-slate-300 text-transparent'
                                            }`}
                                        >
                                          ✓
                                        </span>
                                        <span className="text-xs font-extrabold truncate">
                                          {formatClassSectionLabel(cls)}
                                        </span>
                                      </div>
                                      {cls.section && (
                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-500 shrink-0">
                                          Sec {cls.section}
                                        </span>
                                      )}
                                    </button>
                                  );
                                })
                              )}
                            </div>
                          </div>
                        </>
                      )}
                    </div>

                    <div>
                      <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                        {isMultiSubjectPattern ? 'Primary Category / Subject *' : 'Subject *'}
                      </label>
                      {isMultiSubjectPattern ? (
                        <div className="w-full px-3.5 py-2.5 bg-[#F3EEFF] border border-[#DDD4FE] rounded-xl text-[#5B3DF5] font-extrabold text-sm flex items-center justify-between">
                          <span>Multi-Subject ({sections.length} Sections)</span>
                          <span className="text-[10px] font-black uppercase bg-white px-2 py-0.5 rounded-md">Combined</span>
                        </div>
                      ) : (
                        <select
                          value={formData.subjectId}
                          onChange={e => setFormData({ ...formData, subjectId: e.target.value })}
                          className="w-full px-3.5 py-2.5 bg-[#F8FAFD] focus:bg-white border border-slate-200 rounded-xl text-slate-900 font-bold focus:border-[#5B3DF5] outline-none text-sm cursor-pointer transition"
                        >
                          {uniqueSubjects.length === 0 && <option value="">Loading subjects...</option>}
                          {uniqueSubjects.map(s => (
                            <option key={s.id} value={s.id}>{s.displayName}</option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>

                  {selectedClassIds.length > 0 && (
                    <div className="mt-1.5 border border-slate-200 rounded-xl bg-[#F8FAFD] overflow-hidden">
                      <button
                        type="button"
                        onClick={() => setStudentPanelOpen(v => !v)}
                        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 cursor-pointer hover:bg-white transition"
                      >
                        <span className="flex items-center gap-2 text-xs font-extrabold text-slate-700 min-w-0">
                          <Users size={14} className="text-[#5B3DF5] shrink-0" />
                          <span className="truncate">Students for this Exam</span>
                          <span className="px-2 py-0.5 rounded-md bg-[#EFEAFE] text-[#5B3DF5] text-[10px] font-black shrink-0">
                            {selectedStudentIds.length} / {classStudents.length} selected
                          </span>
                        </span>
                        <span className="flex items-center gap-2 shrink-0">
                          <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-md ${isHandPicked ? 'bg-[#FFF4E5] text-[#B45309]' : 'bg-[#EAFAEE] text-[#16A34A]'}`}>
                            {isHandPicked ? 'Selected Students' : 'Whole Class'}
                          </span>
                          <ChevronRight className={`w-4 h-4 text-slate-500 transition-transform ${studentPanelOpen ? 'rotate-90' : ''}`} />
                        </span>
                      </button>

                      {studentPanelOpen && (
                        <div className="border-t border-slate-200 bg-white">
                          <div className="px-3 py-2 bg-slate-50 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2">
                            <div className="relative flex-1 min-w-[160px]">
                              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                              <input
                                type="text"
                                value={studentSearch}
                                onChange={e => setStudentSearch(e.target.value)}
                                placeholder="Search student name or roll no..."
                                className="w-full pl-8 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-900 outline-none focus:border-[#5B3DF5] transition"
                              />
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setSelectedStudentIds(classStudents.map((s: any) => s.id))}
                                className="text-[11px] font-extrabold text-[#16A34A] hover:underline cursor-pointer"
                              >
                                Select All
                              </button>
                              <button
                                type="button"
                                onClick={() => setSelectedStudentIds([])}
                                className="text-[11px] font-extrabold text-rose-600 hover:underline cursor-pointer"
                              >
                                Clear
                              </button>
                            </div>
                          </div>

                          <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                            {loadingStudents ? (
                              <div className="p-3 text-xs font-bold text-slate-400 text-center">Loading students...</div>
                            ) : classStudents.length === 0 ? (
                              <div className="p-3 text-xs font-bold text-slate-400 text-center">No students found in the selected classes.</div>
                            ) : visibleStudents.length === 0 ? (
                              <div className="p-3 text-xs font-bold text-slate-400 text-center">No student matches "{studentSearch}".</div>
                            ) : (
                              visibleStudents.map((s: any) => {
                                const checked = selectedStudentIds.includes(s.id);
                                return (
                                  <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => setSelectedStudentIds(prev => prev.includes(s.id) ? prev.filter(id => id !== s.id) : [...prev, s.id])}
                                    className={`w-full px-3.5 py-2 text-left flex items-center justify-between gap-2 transition cursor-pointer ${checked ? 'bg-[#F3EEFF]' : 'hover:bg-slate-50'}`}
                                  >
                                    <span className="flex items-center gap-2.5 min-w-0">
                                      <span className={`w-4 h-4 rounded flex items-center justify-center text-[11px] border shrink-0 ${checked ? 'bg-[#5B3DF5] border-[#5B3DF5] text-white' : 'bg-white border-slate-300 text-transparent'}`}>
                                        ✓
                                      </span>
                                      <span className={`text-xs font-extrabold truncate ${checked ? 'text-[#5B3DF5]' : 'text-slate-700'}`}>
                                        {s.name || 'Unnamed Student'}
                                      </span>
                                    </span>
                                    <span className="flex items-center gap-1.5 shrink-0">
                                      {s.rollNo && (
                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-500">
                                          #{s.rollNo}
                                        </span>
                                      )}
                                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                                        {formatClassSectionLabel({ name: s.className, section: s.section })}
                                      </span>
                                    </span>
                                  </button>
                                );
                              })
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Card 2: Schedule & Duration */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <h5 className="text-sm font-black text-slate-900 flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-xl bg-[#EAFAEE] text-[#16A34A] flex items-center justify-center shrink-0">
                      <Clock size={16} />
                    </span>
                    <span>2. Date, Start Time &amp; Duration</span>
                  </h5>
                  <div className="flex items-center gap-1.5 text-[11px] font-extrabold">
                    <button
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, examDate: new Date().toISOString().split('T')[0] }))}
                      className="text-[#16A34A] bg-[#EAFAEE] hover:bg-[#DCFCE7] border border-[#CBEFD6] px-2.5 py-1 rounded-lg cursor-pointer transition"
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const tm = new Date();
                        tm.setDate(tm.getDate() + 1);
                        setFormData(prev => ({ ...prev, examDate: tm.toISOString().split('T')[0] }));
                      }}
                      className="text-[#2563EB] bg-[#EAF3FF] hover:bg-[#DCEAFE] border border-[#D4E6FF] px-2.5 py-1 rounded-lg cursor-pointer transition"
                    >
                      Tomorrow
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">Exam Date *</label>
                    <input
                      type="date"
                      required
                      value={formData.examDate}
                      onChange={e => setFormData({ ...formData, examDate: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-[#F8FAFD] focus:bg-white border border-slate-200 rounded-xl text-slate-900 font-bold outline-none text-sm cursor-pointer focus:border-[#16A34A] transition"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">Start Time *</label>
                    <input
                      type="time"
                      required
                      value={formData.startTime}
                      onChange={e => setFormData({ ...formData, startTime: e.target.value })}
                      className="w-full px-3.5 py-2.5 bg-[#F8FAFD] focus:bg-white border border-slate-200 rounded-xl text-slate-900 font-bold outline-none text-sm cursor-pointer focus:border-[#16A34A] transition"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">
                      Duration (Mins) *
                    </label>
                    <input
                      type="number"
                      min={5}
                      required
                      value={formData.duration}
                      onChange={e => setFormData({ ...formData, duration: Number(e.target.value) })}
                      className="w-full px-3.5 py-2.5 bg-[#F8FAFD] focus:bg-white border border-slate-200 rounded-xl text-slate-900 font-black outline-none text-sm focus:border-[#16A34A] transition"
                    />
                  </div>
                </div>

                {/* Clean Single-Row Quick Duration Presets */}
                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
                  <span className="text-[11px] font-extrabold text-slate-400 mr-1">Quick Duration:</span>
                  {[30, 45, 60, 90, 120, 180, 200].map(mins => {
                    const label = mins === 200 ? '3h 20m' : mins >= 60 ? `${mins / 60}h` : `${mins}m`;
                    const isAct = formData.duration === mins;
                    return (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, duration: mins }))}
                        className={`px-3 py-1 rounded-lg text-xs font-extrabold transition cursor-pointer ${isAct
                          ? 'bg-gradient-to-r from-[#5B3DF5] to-[#7B3DF5] text-white shadow-2xs'
                          : 'bg-[#F4F7FC] text-slate-600 hover:bg-[#EFEAFE] hover:text-[#5B3DF5]'
                          }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Card 3: Marks & Negative Marking */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
                <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <h5 className="text-sm font-black text-slate-900 flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-xl bg-[#FFF4E5] text-[#D97706] flex items-center justify-center shrink-0">
                      <Award size={16} />
                    </span>
                    <span>3. Marks, Pass Criteria &amp; Negative Marking</span>
                  </h5>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">Marks / Question *</label>
                    <input
                      type="number"
                      min={0.5}
                      step={0.5}
                      required
                      value={marksPerQuestion}
                      onChange={e => handleMarksPerQuestionChange(Number(e.target.value) || 1)}
                      className="w-full px-3.5 py-2.5 bg-[#F8FAFD] focus:bg-white border border-slate-200 rounded-xl text-slate-900 font-black outline-none text-sm focus:border-[#D97706]"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">Negative Marking</label>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <button
                        type="button"
                        onClick={() => setFormData(prev => ({ ...prev, negativeMarks: 0 }))}
                        className={`p-3 rounded-xl border text-left transition cursor-pointer flex items-center justify-between ${formData.negativeMarks === 0
                          ? 'bg-[#EAFAEE] border-[#16A34A] text-[#15803D]'
                          : 'bg-[#F8FAFD] border-slate-200 text-slate-700 hover:bg-white'
                          }`}
                      >
                        <span className="text-xs font-black">No Negative (0)</span>
                        {formData.negativeMarks === 0 && <Check size={15} className="text-[#16A34A] stroke-[3]" />}
                      </button>

                      <div
                        onClick={() => {
                          if (formData.negativeMarks === 0) {
                            setFormData(prev => ({ ...prev, negativeMarks: 1 }));
                          }
                        }}
                        className={`p-3 rounded-xl border transition cursor-pointer flex flex-col justify-between ${formData.negativeMarks > 0
                          ? 'bg-[#FEECEF] border-[#E11D48] text-[#BE123C]'
                          : 'bg-[#F8FAFD] border-slate-200 text-slate-700 hover:bg-white'
                          }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black">Deduct Marks</span>
                          {formData.negativeMarks > 0 && <Check size={15} className="text-[#E11D48] stroke-[3]" />}
                        </div>

                        {formData.negativeMarks > 0 && (
                          <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-rose-200">
                            {[1, 0.5, 0.25].map(pen => (
                              <button
                                key={pen}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setFormData(prev => ({ ...prev, negativeMarks: pen }));
                                }}
                                className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${formData.negativeMarks === pen
                                  ? 'bg-[#E11D48] text-white'
                                  : 'bg-white text-[#E11D48] border border-rose-200'
                                  }`}
                              >
                                -{pen}
                              </button>
                            ))}
                            <input
                              type="number"
                              step={0.25}
                              min={0.1}
                              value={formData.negativeMarks}
                              onChange={e => setFormData(prev => ({ ...prev, negativeMarks: Math.max(0, Number(e.target.value)) }))}
                              className="w-14 px-1.5 py-0.5 bg-white border border-rose-300 rounded text-center text-xs font-black text-rose-800 outline-none ml-auto"
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-slate-100">
                  <div>
                    <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500 mb-1.5">Total Marks *</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={1}
                        required
                        value={formData.totalMarks}
                        onChange={e => setFormData({ ...formData, totalMarks: Number(e.target.value) })}
                        className="flex-1 px-3.5 py-2.5 bg-[#F8FAFD] focus:bg-white border border-slate-200 rounded-xl text-slate-900 font-black outline-none text-sm focus:border-[#D97706]"
                      />
                      <button
                        type="button"
                        onClick={handleSyncTotalMarksFromSections}
                        className="px-3.5 py-2.5 rounded-xl bg-[#FFF4E5] hover:bg-[#FFE9CC] text-[#D97706] border border-[#FDE2BA] text-xs font-extrabold cursor-pointer shrink-0 transition"
                      >
                        Sync
                      </button>
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-1.5">
                      <label className="block text-[11px] font-extrabold uppercase tracking-wider text-slate-500">Pass Marks *</label>
                      <div className="flex items-center gap-1 text-[11px] font-extrabold">
                        {[
                          { label: '35%', pct: 0.35 },
                          { label: '40%', pct: 0.40 },
                          { label: '50%', pct: 0.50 },
                        ].map(item => (
                          <button
                            key={item.label}
                            type="button"
                            onClick={() => setFormData(prev => ({ ...prev, passMarks: Math.round(prev.totalMarks * item.pct) }))}
                            className="text-[#5B3DF5] bg-[#F3EEFF] px-2 py-0.5 rounded-md hover:bg-[#EAE1FF] cursor-pointer"
                          >
                            {item.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      type="number"
                      min={1}
                      required
                      value={formData.passMarks}
                      onChange={e => setFormData({ ...formData, passMarks: Number(e.target.value) })}
                      className="w-full px-3.5 py-2.5 bg-[#F8FAFD] focus:bg-white border border-slate-200 rounded-xl text-slate-900 font-black outline-none text-sm focus:border-[#5B3DF5]"
                    />
                  </div>
                </div>
              </div>

              {/* Card 4: Optional Exam Sections (Hidden by default for single-subject School Exams unless enabled) */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-xl bg-[#F3EEFF] text-[#5B3DF5] flex items-center justify-center shrink-0">
                      <Sliders size={16} />
                    </span>
                    <div>
                      <h5 className="text-sm font-black text-slate-900">
                        4. Question Count {enableSections ? `& Multi-Subject Sections (${totalQuestionsCount} Qs)` : ''}
                      </h5>
                      <p className="text-[11px] font-semibold text-slate-500">
                        {enableSections
                          ? 'Divide exam into multiple subject tabs (e.g. Physics, Chemistry, Maths)'
                          : 'Single-subject test — no complex section division needed'}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setEnableSections(v => !v)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold border transition cursor-pointer ${enableSections
                      ? 'bg-[#F3EEFF] text-[#5B3DF5] border-[#DDD4FE]'
                      : 'bg-[#F8FAFD] text-slate-700 border-slate-200 hover:bg-[#F3EEFF] hover:text-[#5B3DF5]'
                      }`}
                  >
                    {enableSections ? '✓ Multi-Section Enabled' : '+ Enable Sections (Optional)'}
                  </button>
                </div>

                {!enableSections ? (
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <label className="text-xs font-bold text-slate-600">Target Questions:</label>
                      <input
                        type="number"
                        min={1}
                        value={questionCountTarget}
                        onChange={e => handleTargetQuestionsChange(Number(e.target.value) || 1)}
                        className="w-24 px-3 py-2 bg-[#F8FAFD] focus:bg-white border border-slate-200 rounded-xl text-sm font-black text-slate-900 text-center outline-none focus:border-[#5B3DF5]"
                      />
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[10, 20, 25, 30, 50, 100].map(cnt => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => handleTargetQuestionsChange(cnt)}
                          className={`px-3 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition ${questionCountTarget === cnt
                            ? 'bg-[#5B3DF5] text-white'
                            : 'bg-[#F4F7FC] text-slate-600 hover:bg-[#F3EEFF] hover:text-[#5B3DF5]'
                            }`}
                        >
                          {cnt} Qs
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-2.5 pt-3 border-t border-slate-100">
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleAddSection}
                        className="px-3.5 py-1.5 rounded-xl bg-[#F3EEFF] hover:bg-[#EAE1FF] text-[#5B3DF5] border border-[#DDD4FE] text-xs font-extrabold flex items-center gap-1 cursor-pointer transition"
                      >
                        <Plus size={14} /> Add Section
                      </button>
                    </div>
                    {sections.map((sec, idx) => (
                      <div
                        key={idx}
                        className="bg-[#F8FAFD] p-3 rounded-xl border border-slate-200/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-2.5 flex-1 w-full">
                          <span className="w-7 h-7 rounded-lg bg-[#EFEAFE] text-[#5B3DF5] font-black text-xs flex items-center justify-center shrink-0">
                            {idx + 1}
                          </span>
                          <input
                            type="text"
                            value={sec.name}
                            onChange={e => handleUpdateSection(idx, 'name', e.target.value)}
                            className="flex-1 w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs sm:text-sm font-bold text-slate-800 outline-none focus:border-[#5B3DF5]"
                          />
                        </div>
                        <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                          <input
                            type="number"
                            min={1}
                            value={sec.count}
                            onChange={e => handleUpdateSection(idx, 'count', Number(e.target.value) || 1)}
                            title="Questions"
                            className="w-16 px-2 py-2 bg-white border border-slate-200 rounded-lg text-xs font-black text-slate-800 text-center outline-none focus:border-[#5B3DF5]"
                          />
                          <span className="text-[11px] font-bold text-slate-400">Qs</span>
                          <input
                            type="number"
                            min={1}
                            value={sec.marks}
                            onChange={e => handleUpdateSection(idx, 'marks', Number(e.target.value) || 1)}
                            title="Marks"
                            className="w-16 px-2 py-2 bg-white border border-slate-200 rounded-lg text-xs font-black text-[#5B3DF5] text-center outline-none focus:border-[#5B3DF5]"
                          />
                          <span className="text-[11px] font-bold text-slate-400">M</span>
                          <button
                            type="button"
                            onClick={() => handleMoveSection(idx, -1)}
                            disabled={idx === 0}
                            title="Move Up"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[#5B3DF5] hover:bg-[#F3EEFF] transition cursor-pointer disabled:opacity-30"
                          >
                            <ArrowUp size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveSection(idx, 1)}
                            disabled={idx === sections.length - 1}
                            title="Move Down"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-[#5B3DF5] hover:bg-[#F3EEFF] transition cursor-pointer disabled:opacity-30"
                          >
                            <ArrowDown size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveSection(idx)}
                            disabled={sections.length <= 1}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer disabled:opacity-30"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right 4 Columns: Ultra-Premium Live Exam Blueprint & Summary Card */}
            <div className="lg:col-span-4 lg:sticky lg:top-4">
              <div className="bg-white rounded-2xl border border-[#DDD4FE] shadow-[0_4px_20px_rgba(91,61,245,0.08)] overflow-hidden">
                {/* Signature Purple Hero Header */}
                <div className="bg-gradient-to-r from-[#5B3DF5] to-[#7B3DF5] text-white p-5">
                  <span className="text-[10px] font-black uppercase tracking-widest bg-white/20 px-2.5 py-0.5 rounded-full">
                    Live Exam Summary
                  </span>
                  <h4 className="text-base font-black text-white mt-2 leading-snug">
                    {formData.title || 'Untitled Exam'}
                  </h4>
                  <p className="text-[11px] font-semibold text-indigo-100 mt-1">
                    {currentPreset.title} • {selectedClassSections.length > 0 ? `${selectedClassSummaryLabel} • ` : ''}{enableSections ? `${sections.length} ${sections.length === 1 ? 'Section' : 'Sections'}` : 'Single Subject'}
                  </p>
                </div>

                <div className="p-5 space-y-4">
                  {/* 4 Pastel Summary Tiles */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="p-3 rounded-xl bg-[#EAF3FF] border border-[#D4E6FF]">
                      <div className="text-[10px] font-extrabold text-[#2563EB] uppercase">Duration</div>
                      <div className="text-sm font-black text-slate-900 mt-0.5">{formData.duration} Mins</div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#F3EEFF] border border-[#DDD4FE]">
                      <div className="text-[10px] font-extrabold text-[#5B3DF5] uppercase">Total Marks</div>
                      <div className="text-sm font-black text-slate-900 mt-0.5">{formData.totalMarks}</div>
                    </div>
                    <div className="p-3 rounded-xl bg-[#FFF4E5] border border-[#FDE2BA]">
                      <div className="text-[10px] font-extrabold text-[#D97706] uppercase">Questions</div>
                      <div className="text-sm font-black text-slate-900 mt-0.5">{totalQuestionsCount}</div>
                    </div>
                    <div className={`p-3 rounded-xl border ${formData.negativeMarks > 0 ? 'bg-[#FEECEF] border-[#FBD0D8]' : 'bg-[#EAFAEE] border-[#CBEFD6]'}`}>
                      <div className={`text-[10px] font-extrabold uppercase ${formData.negativeMarks > 0 ? 'text-[#E11D48]' : 'text-[#16A34A]'}`}>
                        Marking
                      </div>
                      <div className="text-sm font-black text-slate-900 mt-0.5">
                        +{marksPerQuestion} / {formData.negativeMarks > 0 ? `-${formData.negativeMarks}` : '0'}
                      </div>
                    </div>
                  </div>

                  {/* Pass Marks Strip */}
                  <div className="px-3.5 py-2.5 rounded-xl bg-[#F8FAFD] border border-slate-200/80 flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-500">Minimum Pass Score</span>
                    <span className="font-black text-[#16A34A]">{formData.passMarks} Marks</span>
                  </div>

                  {/* Exam Proctoring & Retake Rules */}
                  <div className="p-3.5 rounded-xl bg-[#F8FAFD] border border-slate-200/80 space-y-2.5 text-xs">
                    <div className="text-[10px] font-black uppercase tracking-wider text-slate-400">Exam Rules</div>
                    <label className="flex items-center justify-between gap-2 cursor-pointer font-bold text-slate-700">
                      <span>Shuffle Question Order</span>
                      <input
                        type="checkbox"
                        checked={formData.shuffleQuestions}
                        onChange={e => setFormData({ ...formData, shuffleQuestions: e.target.checked })}
                        className="w-4 h-4 text-[#5B3DF5] rounded"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 cursor-pointer font-bold text-slate-700">
                      <span>Allow Multiple Attempts</span>
                      <input
                        type="checkbox"
                        checked={formData.allowRetake}
                        onChange={e => setFormData({ ...formData, allowRetake: e.target.checked })}
                        className="w-4 h-4 text-[#5B3DF5] rounded"
                      />
                    </label>
                    <label className="flex items-center justify-between gap-2 cursor-pointer font-bold text-rose-700 pt-1 border-t border-slate-200/70">
                      <span className="flex items-center gap-1.5">
                        <Shield className="w-3.5 h-3.5 text-rose-600" />
                        Strict Lock Mode (Instant Tab-Switch Freeze)
                      </span>
                      <input
                        type="checkbox"
                        checked={formData.strictLockMode}
                        onChange={e => setFormData({ ...formData, strictLockMode: e.target.checked })}
                        className="w-4 h-4 text-rose-600 rounded"
                      />
                    </label>
                  </div>

                  {/* Actions */}
                  <div className="space-y-2 pt-1">
                    <button
                      type="submit"
                      disabled={loading}
                      className="w-full py-3.5 px-4 rounded-xl font-black text-white bg-gradient-to-r from-[#5B3DF5] to-[#7B3DF5] hover:opacity-95 shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 text-sm"
                    >
                      {loading ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" /> Creating Exam...
                        </>
                      ) : (
                        <>
                          <Zap className="w-4 h-4" /> Publish Online Exam
                        </>
                      )}
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setWizardStep('PATTERNS')}
                        className="py-2.5 px-3 rounded-xl font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 transition cursor-pointer text-xs flex items-center justify-center gap-1"
                      >
                        <ArrowLeft size={14} /> Patterns
                      </button>
                      <button
                        type="button"
                        onClick={onClose}
                        className="py-2.5 px-3 rounded-xl font-bold text-rose-600 bg-[#FEECEF] hover:bg-[#FAD8DF] border border-[#FBD0D8] transition cursor-pointer text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};


// EXAM LAUNCH SUCCESS MODAL
// ═══════════════════════════════════════════════════════════════

const ExamLaunchSuccessModal = ({ exam, isTeacher = false, onClose, onLaunchExam, onPreviewPaper, onOpenQuestionBank, onOpenWorkspace }: any) => {
  const qCount = exam?._count?.questions || exam?.questions?.length || 0;
  const hasNoQuestions = qCount === 0;

  return (
    <div className="fixed inset-0 z-50 bg-slate-200/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-200">
        <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white p-6 text-center relative">
          <div className="w-16 h-16 rounded-3xl bg-white/20 backdrop-blur-md flex items-center justify-center mx-auto mb-3 shadow-inner">
            <CheckCircle2 size={36} className="text-emerald-300" />
          </div>
          <h3 className="text-xl font-black">{isTeacher ? 'Exam Created Successfully!' : 'CBT Examination Created!'}</h3>
          <p className="text-xs text-indigo-100 mt-1">
            {hasNoQuestions
              ? 'Next step: Select or Auto-Pick questions for this exam'
              : isTeacher
                ? 'Add more questions or preview & download the question paper'
                : 'Configured for Eduracle Computer Based Testing'}
          </p>
        </div>

        <div className="p-6 space-y-4">
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <p className="text-[10px] font-bold text-slate-400 uppercase">Exam Title</p>
            <h4 className="text-base font-black text-slate-900 mt-0.5">{exam?.title}</h4>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 font-bold mt-2">
              <span>⏱️ {exam?.duration} Mins</span>
              <span>•</span>
              <span>🎯 {exam?.totalMarks} Marks</span>
              <span>•</span>
              <span className="text-rose-600">Neg: -{exam?.negativeMarks || 0}</span>
              <span>•</span>
              <span className={hasNoQuestions ? 'text-amber-600' : 'text-emerald-700'}>
                {qCount} Questions
              </span>
            </div>
          </div>

          <div className="space-y-2 pt-1">
            {hasNoQuestions ? (
              <>
                <button
                  onClick={onOpenQuestionBank}
                  className="w-full py-3.5 px-4 rounded-xl text-white font-black text-xs shadow-lg bg-gradient-to-r from-indigo-600 via-violet-600 to-purple-600 hover:opacity-95 transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <FileQuestion size={16} />
                  Select / Auto-Pick Questions from Bank
                </button>
                {onOpenWorkspace && (
                  <button
                    onClick={onOpenWorkspace}
                    className="w-full py-3 px-4 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-extrabold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
                  >
                    <Layers size={15} />
                    Open Exam Builder Workspace (Paste Text / AI / Saved Paper)
                  </button>
                )}
              </>
            ) : isTeacher ? (
              <>
                <button
                  onClick={onPreviewPaper}
                  className="w-full py-3.5 px-4 rounded-xl text-white font-black text-xs shadow-lg bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  Preview &amp; Download Question Paper
                </button>
                <button
                  onClick={onOpenQuestionBank}
                  className="w-full py-3 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <FileQuestion size={16} className="text-indigo-600" />
                  Add Questions in Question Bank
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={onLaunchExam}
                  className="w-full py-3.5 px-4 rounded-xl text-white font-black text-xs shadow-lg bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-white" />
                  Launch CBT Exam Simulator Now (Test Mode)
                </button>
                <button
                  onClick={onOpenQuestionBank}
                  className="w-full py-3 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs flex items-center justify-center gap-2 transition cursor-pointer"
                >
                  <FileQuestion size={16} className="text-indigo-600" />
                  Add Questions in Question Bank
                </button>
              </>
            )}

            <button
              onClick={onClose}
              className="w-full py-2.5 text-slate-400 hover:text-slate-600 font-bold text-xs transition cursor-pointer"
            >
              Close &amp; Back to Exams Directory
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// EXAM PAPER FULL PREVIEW MODAL (OFFICIAL QUESTION PAPER VIEW)
// ═══════════════════════════════════════════════════════════════

const ExamPaperPreviewModal: React.FC<{ exam: any; isTeacher?: boolean; onClose: () => void; navigate: any }> = ({ exam, isTeacher = false, onClose, navigate }) => {
  const [loading, setLoading] = useState(true);
  const [populating, setPopulating] = useState(false);
  const [examData, setExamData] = useState<any>(exam);
  const [activeSection, setActiveSection] = useState<string>('ALL');
  const [isDoubleColumn, setIsDoubleColumn] = useState<boolean>(true);
  const [zoomLevel, setZoomLevel] = useState<number>(0.85);
  const [schoolLogo, setSchoolLogo] = useState<string>(() => localStorage.getItem('jy_school_logo') || '/logo.png');

  const loadDetails = async () => {
    try {
      const [res, settingsRes] = await Promise.all([
        api.get(`/api/competitive-exams/${exam.id}`),
        api.get('/api/settings').catch(() => null),
      ]);
      if (res.data?.data) {
        setExamData(res.data.data);
      }
      const sData = settingsRes?.data?.data || settingsRes?.data;
      if (sData?.schoolLogoUrl || sData?.logoUrl) {
        setSchoolLogo(sData.schoolLogoUrl || sData.logoUrl);
      }
    } catch (err) {
      console.warn('Failed to load full exam paper details:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetails();
  }, [exam.id]);

  const questions: any[] = examData?.questions || [];

  // Group chapters / subjects into sections
  const sections = Array.from(new Set(questions.map((q: any) => {
    if (!q.chapterName) return 'General';
    if (q.chapterName.includes(':')) return q.chapterName.split(':')[0].trim();
    return q.chapterName;
  })));

  const filteredQuestions = activeSection === 'ALL'
    ? questions
    : questions.filter((q: any) => {
      if (!q.chapterName) return activeSection === 'General';
      return q.chapterName.startsWith(activeSection) || q.chapterName.includes(activeSection);
    });

  // Convert questions into MCQ Paper Generator LiveLatexPreview format
  const formattedPaperContent = useMemo(() => {
    return filteredQuestions.map((q: any, qIdx: number) => {
      let parsedOptions: string[] = [];
      try {
        parsedOptions = typeof q.options === 'string' ? JSON.parse(q.options) : (q.options || []);
      } catch {
        parsedOptions = ['Option A', 'Option B', 'Option C', 'Option D'];
      }
      const optLetters = ['A', 'B', 'C', 'D', 'E', 'F'];
      const qBody = (q.questionText || '').trim();
      const imgPart = q.imageUrl ? `\n[IMAGE:${q.imageUrl}]` : '';
      const optsPart = parsedOptions
        .map((opt: string, idx: number) => `(${optLetters[idx] || idx + 1}) ${String(opt || '').trim()}`)
        .join('\n');
      return `${qIdx + 1}. ${qBody}${imgPart}\n${optsPart}`;
    }).join('\n\n');
  }, [filteredQuestions]);

  const paperInstructions = useMemo(() => [
    `This paper contains ${filteredQuestions.length} objective multiple choice questions.`,
    `Each correct answer carries +4 marks. Negative marking: -${examData?.negativeMarks || 1} mark for each wrong answer.`,
    `Rough calculations must be carried out on rough sheets only.`
  ], [filteredQuestions.length, examData?.negativeMarks]);

  const handlePopulateSample = async () => {
    setPopulating(true);
    try {
      await api.post(`/api/competitive-exams/${examData.id}/populate-sample`);
      toast.success('Sample NTA questions added successfully!');
      await loadDetails();
    } catch (e) {
      toast.error('Failed to auto-populate questions');
    } finally {
      setPopulating(false);
    }
  };

  const handlePrint = async () => {
    if (filteredQuestions.length === 0) {
      toast.error('No questions in paper to print');
      return;
    }
    await printPaper('a4-preview-paper');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5 overflow-y-auto">
      <div className="bg-white rounded-3xl max-w-6xl w-full max-h-[94vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in zoom-in-95 duration-200">

        {/* Modal Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-indigo-600 via-indigo-700 to-blue-700 text-white flex items-center justify-between gap-4 shrink-0">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-3 py-0.5 rounded-full bg-white/20 text-white text-[10px] font-black uppercase tracking-wider border border-white/25">
                A4 Question Paper Preview (MCQ Format)
              </span>
              <span className="text-xs text-indigo-100 font-bold">Class: {examData.class?.name || '10th Standard'}</span>
            </div>
            <h2 className="text-lg sm:text-xl font-black tracking-tight text-white line-clamp-1">
              {examData.title}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            {/* Column Toggle */}
            <button
              type="button"
              onClick={() => setIsDoubleColumn((v) => !v)}
              className="px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer border border-white/20"
              title="Toggle 1-Column / 2-Column Layout"
            >
              <span>{isDoubleColumn ? '2 Columns' : '1 Column'}</span>
            </button>

            {/* Zoom Controls */}
            <div className="hidden sm:flex items-center bg-white/15 rounded-xl p-0.5 border border-white/20">
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.max(0.5, Number((z - 0.1).toFixed(2))))}
                className="p-1.5 text-white hover:bg-white/20 rounded-lg cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] font-bold px-1.5">{Math.round(zoomLevel * 100)}%</span>
              <button
                type="button"
                onClick={() => setZoomLevel((z) => Math.min(1.2, Number((z + 0.1).toFixed(2))))}
                className="p-1.5 text-white hover:bg-white/20 rounded-lg cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              onClick={handlePrint}
              disabled={filteredQuestions.length === 0}
              className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black flex items-center gap-1.5 transition cursor-pointer shadow-sm disabled:opacity-50"
              title="Print Clean A4 Question Paper"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Download Paper</span>
            </button>
            {!isTeacher && (
              <button
                onClick={() => {
                  onClose();
                  navigate(`/take-competitive-exam/${examData.id}`);
                }}
                className="px-4 py-2 rounded-xl bg-white text-indigo-700 hover:bg-indigo-50 text-xs font-black flex items-center gap-1.5 shadow transition cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-indigo-700" />
                <span className="hidden sm:inline">Launch CBT Exam</span>
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-white/20 text-white transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Paper Metadata Ribbon */}
        <div className="bg-slate-50 px-6 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs font-bold text-slate-600 shrink-0">
          <div className="flex items-center gap-4 sm:gap-6">
            <span>⏱️ Duration: <strong className="text-slate-900">{examData.duration} Mins</strong></span>
            <span>🎯 Total Marks: <strong className="text-indigo-600">{examData.totalMarks}</strong></span>
            <span>📝 Questions: <strong className="text-emerald-600">{questions.length}</strong></span>
            <span>⚖️ Marking: <strong className="text-rose-600">+4 / -{examData.negativeMarks || 1}</strong></span>
          </div>

          {/* Section filter tabs */}
          {sections.length > 1 && (
            <div className="flex items-center gap-1 overflow-x-auto py-1">
              <button
                onClick={() => setActiveSection('ALL')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${activeSection === 'ALL'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-200'
                  }`}
              >
                All Sections ({questions.length})
              </button>
              {sections.map((sec, idx) => (
                <button
                  key={idx}
                  onClick={() => setActiveSection(sec)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${activeSection === sec
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'bg-white text-slate-700 hover:bg-slate-200 border border-slate-200'
                    }`}
                >
                  {sec}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Paper Content / Live A4 MCQ Paper Preview */}
        <div className="p-4 sm:p-6 overflow-auto flex-1 bg-slate-200/70 flex justify-center items-start">
          {loading ? (
            <div className="py-20 text-center w-full">
              <RefreshCw className="w-8 h-8 text-indigo-600 animate-spin mx-auto mb-3" />
              <p className="text-slate-500 font-bold text-sm">Loading complete question paper with KaTeX math rendering...</p>
            </div>
          ) : filteredQuestions.length === 0 ? (
            <div className="py-12 px-6 text-center bg-white rounded-3xl border border-dashed border-slate-300 max-w-xl mx-auto space-y-4 my-auto">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto shadow-xs">
                <FileQuestion className="w-7 h-7" />
              </div>
              <div>
                <h4 className="font-black text-slate-800 text-base sm:text-lg">No Questions in this Exam Paper Yet</h4>
                <p className="text-slate-500 text-xs mt-1 max-w-md mx-auto leading-relaxed">
                  This exam currently has 0 questions. You can auto-fill sample NTA questions, paste text from Word/PDF with Gemini AI, or add questions manually in the Studio.
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                <button
                  disabled={populating}
                  onClick={handlePopulateSample}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white font-extrabold text-xs flex items-center gap-1.5 shadow transition cursor-pointer disabled:opacity-50"
                >
                  {populating ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Sparkles size={14} className="fill-white" />}
                  {populating ? 'Populating Questions...' : '✨ Auto-Fill Sample NTA Questions'}
                </button>
                <button
                  onClick={() => {
                    onClose();
                    navigate(`/competitive-exams/${examData.id}/paste-ai`);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white font-extrabold text-xs flex items-center gap-1.5 shadow transition cursor-pointer"
                >
                  <FileText size={14} /> 📄 Paste Exam Text (AI Parser)
                </button>
                <button
                  onClick={() => {
                    onClose();
                    navigate(`/competitive-question-bank?examId=${examData.id}`);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs flex items-center gap-1.5 shadow transition cursor-pointer"
                >
                  <Plus size={14} /> + Add Questions in Studio
                </button>
              </div>
            </div>
          ) : (
            <div
              style={{
                transform: `scale(${zoomLevel})`,
                transformOrigin: 'top center',
                transition: 'transform 0.15s ease-out',
              }}
              className="shrink-0 mb-10"
            >
              <LiveLatexPreview
                content={formattedPaperContent}
                examName={examData.title || 'COMPETITIVE EXAMINATION'}
                examClass={examData.class?.name || '10th Standard'}
                examSubject={activeSection !== 'ALL' ? activeSection : (examData.subject?.name || 'General')}
                maxMarks={String(examData.totalMarks || 100)}
                time={examData.duration ? `${examData.duration} Mins` : '180 Mins'}
                instructions={paperInstructions}
                logoBase64={schoolLogo}
                isDoubleColumn={isDoubleColumn}
                fontSize="medium"
                questionSpacing="normal"
                showHeader={true}
              />
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-white border-t border-slate-200 flex items-center justify-between shrink-0">
          <p className="text-xs text-slate-500 font-medium">
            Showing <strong className="text-slate-800">{filteredQuestions.length}</strong> of {questions.length} questions
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer"
            >
              Close Preview
            </button>
            <button
              onClick={() => {
                onClose();
                navigate(`/take-competitive-exam/${examData.id}`);
              }}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-extrabold text-xs shadow-md transition cursor-pointer flex items-center gap-1.5"
            >
              <Play className="w-3.5 h-3.5 fill-white" />
              Launch CBT Exam Now
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// QUESTION BANK TAB (SUBJECT-WISE, SEARCH, KATEX, AI PARSER)
// ═══════════════════════════════════════════════════════════════

const normalizeSubject = (chapterName: string = ''): string => {
  const lower = (chapterName || '').toLowerCase();
  if (lower.includes('math')) return 'Mathematics';
  if (lower.includes('phys')) return 'Physics';
  if (lower.includes('chem')) return 'Chemistry';
  if (lower.includes('bio') || lower.includes('botan') || lower.includes('zool')) return 'Biology';
  if (lower.includes('mental') || lower.includes('reason') || lower.includes('arith')) return 'Mental Ability';
  if (!chapterName || lower.includes('general')) return 'General';
  return chapterName.split(':')[0].trim();
};

const QuestionBankTab = ({
  exams,
  selectedExamId,
  setSelectedExamId,
  onOpenAiModal,
  onExamsUpdated,
  presetSubject,
  openBulkImportInitially,
  onConsumeBulkImportFlag,
  navigate
}: any) => {
  const [bankSource, setBankSource] = useState<'MASTER' | 'EXAM'>(selectedExamId ? 'EXAM' : 'MASTER');
  const [questions, setQuestions] = useState<any[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [isAddingQuestion, setIsAddingQuestion] = useState(false);
  const [showAddMasterModal, setShowAddMasterModal] = useState(false);
  const [showMasterAiModal, setShowMasterAiModal] = useState(false);
  const [showExcelBulkModal, setShowExcelBulkModal] = useState(false);
  const [showPickFromBankModal, setShowPickFromBankModal] = useState(false);

  // Subject, Topic, Category & Search Filters
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedSubject, setSelectedSubject] = useState<string>(presetSubject || 'ALL');
  const [selectedTopic, setSelectedTopic] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('ALL');

  useEffect(() => {
    if (presetSubject) {
      setSelectedSubject(presetSubject);
      setSelectedTopic('ALL');
    }
  }, [presetSubject]);

  useEffect(() => {
    if (openBulkImportInitially) {
      setBankSource('MASTER');
      setShowExcelBulkModal(true);
      onConsumeBulkImportFlag?.();
    }
  }, [openBulkImportInitially]);

  const fetchMasterBank = async () => {
    setLoadingQuestions(true);
    try {
      const res = await api.get('/api/master-questions');
      const list = res.data?.data || res.data || [];
      setQuestions(Array.isArray(list) ? list : []);
    } catch (e) {
      toast.error('Failed to load Master Question Bank');
    } finally {
      setLoadingQuestions(false);
    }
  };

  const fetchQuestions = async (examId: string) => {
    if (bankSource === 'MASTER') {
      await fetchMasterBank();
      return;
    }

    if (!examId) {
      setQuestions([]);
      return;
    }

    if (examId === 'ALL') {
      const allQ = exams.flatMap((ex: any) =>
        (ex.questions || []).map((q: any) => ({
          ...q,
          examTitle: ex.title,
          examId: ex.id
        }))
      );
      setQuestions(allQ);
      return;
    }

    setLoadingQuestions(true);
    try {
      const res = await api.get(`/api/competitive-exams/${examId}`);
      setQuestions(res.data?.data?.questions || []);
    } catch (e) {
      console.error('Failed to load questions:', e);
      try {
        const res2 = await api.get(`/api/competitive-exams/${examId}/student`);
        setQuestions(res2.data?.data?.questions || []);
      } catch (err) {
        toast.error('Failed to load questions for selected exam');
      }
    } finally {
      setLoadingQuestions(false);
    }
  };

  useEffect(() => {
    if (bankSource === 'MASTER') {
      fetchMasterBank();
    } else if (selectedExamId) {
      fetchQuestions(selectedExamId);
    } else if (exams.length > 0) {
      setSelectedExamId(exams[0].id);
    } else {
      setQuestions([]);
    }
  }, [bankSource, selectedExamId, exams]);

  const activeExam = exams.find((e: any) => e.id === selectedExamId) || exams[0];

  // Compute subject distribution
  const subjectStats = useMemo(() => {
    const counts: Record<string, number> = {
      'ALL': questions.length,
      'Mathematics': 0,
      'Physics': 0,
      'Chemistry': 0,
      'Biology': 0,
      'General': 0,
    };

    questions.forEach((q: any) => {
      const sub = normalizeSubject(q.subjectName || q.chapterName);
      counts[sub] = (counts[sub] || 0) + 1;
    });

    return counts;
  }, [questions]);

  // Distinct subjects present
  const availableSubjects = useMemo(() => {
    const defaultList = ['ALL', 'Mathematics', 'Physics', 'Chemistry', 'Biology', 'General'];
    const extraSubjects = Object.keys(subjectStats).filter(s => !defaultList.includes(s) && subjectStats[s] > 0);
    return [...defaultList, ...extraSubjects];
  }, [subjectStats]);

  // Topic / Chapter breakdown for the selected Subject
  const topicStats = useMemo(() => {
    const map: Record<string, number> = {};
    questions.forEach((q: any) => {
      const qSub = normalizeSubject(q.subjectName || q.chapterName);
      if (selectedSubject !== 'ALL' && qSub !== selectedSubject) return;
      const rawTopic = (q.topicName || q.chapterName || 'General').trim();
      const topic = rawTopic.includes(':') ? rawTopic.split(':').slice(1).join(':').trim() || rawTopic : rawTopic;
      map[topic] = (map[topic] || 0) + 1;
    });
    return map;
  }, [questions, selectedSubject]);

  // Filtered Questions
  const filteredQuestions = useMemo(() => {
    return questions.filter((q: any) => {
      const qSubject = normalizeSubject(q.subjectName || q.chapterName);
      const matchesSubject = selectedSubject === 'ALL' || qSubject === selectedSubject;
      const rawTopic = (q.topicName || q.chapterName || 'General').trim();
      const qTopic = rawTopic.includes(':') ? rawTopic.split(':').slice(1).join(':').trim() || rawTopic : rawTopic;
      const matchesTopic = selectedTopic === 'ALL' || qTopic === selectedTopic;
      const matchesCategory = bankSource !== 'MASTER' || selectedCategory === 'ALL' || (q.category || 'GENERAL').toUpperCase() === selectedCategory;
      const matchesDifficulty = difficultyFilter === 'ALL' || (q.difficulty || 'MEDIUM').toUpperCase() === difficultyFilter.toUpperCase();
      const qText = (q.questionText || '').toLowerCase();
      const chText = (q.chapterName || '').toLowerCase();
      const subText = (q.subjectName || '').toLowerCase();
      const matchesSearch = !searchQuery.trim() ||
        qText.includes(searchQuery.toLowerCase()) ||
        chText.includes(searchQuery.toLowerCase()) ||
        subText.includes(searchQuery.toLowerCase());

      return matchesSubject && matchesTopic && matchesCategory && matchesDifficulty && matchesSearch;
    });
  }, [questions, selectedSubject, selectedTopic, selectedCategory, bankSource, difficultyFilter, searchQuery]);

  // If authoring mode is active for an exam, render the Dedicated Full Question Studio view
  if (isAddingQuestion && activeExam && bankSource === 'EXAM') {
    return (
      <DedicatedQuestionEditorView
        exam={activeExam}
        onBack={() => setIsAddingQuestion(false)}
        onSaved={(addAnother: boolean) => {
          fetchQuestions(selectedExamId);
          onExamsUpdated();
          if (!addAnother) {
            setIsAddingQuestion(false);
          }
        }}
      />
    );
  }

  const handleDeleteQuestion = async (qId: string) => {
    if (!window.confirm('Are you sure you want to delete this question?')) return;
    try {
      if (bankSource === 'MASTER') {
        await api.delete(`/api/master-questions/${qId}`);
        toast.success('Deleted from Master Question Bank');
        await fetchMasterBank();
      } else {
        await api.delete(`/api/competitive-exams/question/${qId}`);
        toast.success('Removed from Exam');
        await fetchQuestions(selectedExamId);
      }
      onExamsUpdated();
    } catch (e) {
      toast.error('Failed to delete question');
    }
  };

  return (
    <div className="space-y-4">
      {/* Unified Clean Filter & Action Card */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs space-y-4">
        {bankSource === 'EXAM' ? (
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3 pb-3 border-b border-slate-100">
            <div className="flex flex-wrap items-center gap-2.5 flex-1 w-full">
              <button
                type="button"
                onClick={() => setBankSource('MASTER')}
                className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
              >
                ← Master Bank
              </button>
              {exams.length > 0 && (
                <select
                  value={selectedExamId}
                  onChange={e => setSelectedExamId(e.target.value)}
                  className="w-full sm:w-auto min-w-[240px] px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 text-xs outline-none focus:border-indigo-500 focus:bg-white transition"
                >
                  <option value="ALL">All Exams ({exams.reduce((acc, ex) => acc + (ex._count?.questions || ex.questions?.length || 0), 0)})</option>
                  {exams.map((ex: any) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.title} ({ex._count?.questions || ex.questions?.length || 0})
                    </option>
                  ))}
                </select>
              )}
            </div>

            {exams.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                {activeExam && (
                  <button
                    onClick={() => setShowPickFromBankModal(true)}
                    className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                  >
                    <Database size={14} />
                    <span>Pick from Bank</span>
                  </button>
                )}
                <button
                  onClick={() => navigate(activeExam ? `/competitive-exams/${activeExam.id}/paste-ai` : '/competitive-exams/paste-ai')}
                  className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
                >
                  <FileText size={14} />
                  <span>AI Parser</span>
                </button>
                <button
                  onClick={() => setIsAddingQuestion(true)}
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                >
                  <Plus size={14} />
                  <span>Add Question</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Clean Category + Action Bar */
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mr-1.5">Category</span>
              {['ALL', 'JEE', 'NEET', 'NAVODAYA', 'APPSC', 'SSC', 'SCHOOL'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${selectedCategory === cat
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-slate-50 text-slate-600 border border-slate-200/80 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                >
                  {cat === 'ALL' ? 'All' : cat === 'NAVODAYA' ? 'Navodaya' : cat === 'SCHOOL' ? 'School' : cat}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                onClick={() => navigate('/competitive-exams/bulk-import')}
                className="px-3.5 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200/90 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
              >
                <FileSpreadsheet size={14} />
                <span>Bulk Excel</span>
              </button>
              <button
                onClick={() => setShowMasterAiModal(true)}
                className="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/90 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer"
              >
                <FileText size={14} />
                <span>AI Parser</span>
              </button>
              <button
                onClick={() => setShowAddMasterModal(true)}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition cursor-pointer"
              >
                <Plus size={14} />
                <span>Add Question</span>
              </button>
            </div>
          </div>
        )}

        {/* Subject Pills Row */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-indigo-500" /> Subjects
            </span>
            <span className="text-xs font-semibold text-slate-500">
              Showing <strong className="text-slate-800">{filteredQuestions.length}</strong> of {questions.length}
            </span>
          </div>

          <div className="flex overflow-x-auto gap-2 pb-0.5 scrollbar-none">
            {availableSubjects.map((subName) => {
              const count = subjectStats[subName] || 0;
              const isSelected = selectedSubject === subName;

              const subjectColors: Record<string, { active: string; inactive: string }> = {
                'ALL': { active: 'bg-slate-800 text-white shadow-xs', inactive: 'bg-slate-50 text-slate-700 border border-slate-200/80 hover:bg-slate-100' },
                'Mathematics': { active: 'bg-blue-600 text-white shadow-xs', inactive: 'bg-blue-50/70 text-blue-700 border border-blue-200/70 hover:bg-blue-100/70' },
                'Physics': { active: 'bg-purple-600 text-white shadow-xs', inactive: 'bg-purple-50/70 text-purple-700 border border-purple-200/70 hover:bg-purple-100/70' },
                'Chemistry': { active: 'bg-emerald-600 text-white shadow-xs', inactive: 'bg-emerald-50/70 text-emerald-700 border border-emerald-200/70 hover:bg-emerald-100/70' },
                'Biology': { active: 'bg-rose-600 text-white shadow-xs', inactive: 'bg-rose-50/70 text-rose-700 border border-rose-200/70 hover:bg-rose-100/70' },
                'General': { active: 'bg-amber-600 text-white shadow-xs', inactive: 'bg-amber-50/70 text-amber-700 border border-amber-200/70 hover:bg-amber-100/70' },
              };

              const styling = subjectColors[subName] || { active: 'bg-slate-800 text-white', inactive: 'bg-slate-50 text-slate-700 border border-slate-200' };

              return (
                <button
                  key={subName}
                  onClick={() => {
                    setSelectedSubject(subName);
                    setSelectedTopic('ALL');
                  }}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer whitespace-nowrap flex items-center gap-2 shrink-0 ${isSelected ? styling.active : styling.inactive
                    }`}
                >
                  <span>{subName === 'ALL' ? 'All Subjects' : subName}</span>
                  <span className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold leading-none ${isSelected ? 'bg-white/20 text-white' : 'bg-white text-slate-600 border border-slate-200/70'
                    }`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Topic Pills (shown when topics exist) */}
          {Object.keys(topicStats).length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-slate-100 scrollbar-none">
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider shrink-0 flex items-center gap-1 mr-1">
                <FolderOpen className="w-3.5 h-3.5 text-indigo-400" /> Topics
              </span>
              <button
                type="button"
                onClick={() => setSelectedTopic('ALL')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer shrink-0 ${selectedTopic === 'ALL' ? 'bg-slate-800 text-white' : 'bg-slate-50 text-slate-600 border border-slate-200/80 hover:bg-slate-100'
                  }`}
              >
                All Topics
              </button>
              {Object.entries(topicStats).map(([tName, tCount]) => (
                <button
                  key={tName}
                  type="button"
                  onClick={() => setSelectedTopic(tName)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer shrink-0 flex items-center gap-1 ${selectedTopic === tName ? 'bg-indigo-600 text-white' : 'bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100 border border-indigo-200/70'
                    }`}
                >
                  <span>{tName}</span>
                  <span className="opacity-75">({tCount})</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Search & Difficulty Row */}
        <div className="flex flex-col sm:flex-row items-center gap-2.5 pt-1">
          <div className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search questions, formulas, or topics..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-8 py-2.5 rounded-xl bg-slate-50/80 border border-slate-200 text-xs font-semibold text-slate-800 placeholder-slate-400 outline-none focus:border-indigo-500 focus:bg-white transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

          <select
            value={difficultyFilter}
            onChange={e => setDifficultyFilter(e.target.value)}
            className="w-full sm:w-auto px-3.5 py-2.5 rounded-xl bg-slate-50/80 border border-slate-200 text-xs font-bold text-slate-700 outline-none focus:border-indigo-500 focus:bg-white transition cursor-pointer"
          >
            <option value="ALL">All Levels</option>
            <option value="EASY">Easy</option>
            <option value="MEDIUM">Medium</option>
            <option value="HARD">Hard</option>
          </select>
        </div>
      </div>

      {/* Questions List with KaTeX math formula rendering */}
      {loadingQuestions ? (
        <div className="p-16 flex flex-col items-center justify-center bg-white rounded-2xl border border-slate-200/80 shadow-xs">
          <RefreshCw className="w-7 h-7 animate-spin text-indigo-600 mb-2.5" />
          <p className="text-slate-500 font-semibold text-xs">Loading questions...</p>
        </div>
      ) : filteredQuestions.length === 0 ? (
        <div className="p-14 flex flex-col items-center justify-center text-center bg-white rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-center mb-3">
            <FileQuestion size={24} className="text-indigo-500" />
          </div>
          <h4 className="text-sm font-bold text-slate-800">
            {searchQuery || selectedSubject !== 'ALL' || selectedCategory !== 'ALL' || difficultyFilter !== 'ALL'
              ? 'No Questions Matching Selected Filters'
              : 'No Questions in Question Bank Yet'}
          </h4>
          <p className="text-xs text-slate-500 mt-1 max-w-sm leading-relaxed">
            {searchQuery || selectedSubject !== 'ALL' || selectedCategory !== 'ALL' || difficultyFilter !== 'ALL'
              ? 'Try changing the category, subject, or clearing your search query.'
              : 'Use + Add Question, AI Parser, or Bulk Excel above to add questions to your repository.'}
          </p>
          {(searchQuery || selectedSubject !== 'ALL' || selectedCategory !== 'ALL' || difficultyFilter !== 'ALL') && (
            <button
              onClick={() => {
                setSelectedCategory('ALL');
                setSelectedSubject('ALL');
                setSelectedTopic('ALL');
                setSearchQuery('');
                setDifficultyFilter('ALL');
              }}
              className="mt-4 px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredQuestions.map((q: any, idx: number) => {
            let options: string[] = [];
            try {
              options = typeof q.options === 'string' ? JSON.parse(q.options) : (q.options || []);
            } catch (e) {
              options = ['Option A', 'Option B', 'Option C', 'Option D'];
            }

            const qSub = normalizeSubject(q.chapterName);
            const subBadgeColors: Record<string, string> = {
              'Mathematics': 'bg-blue-50 text-blue-700 border-blue-200',
              'Physics': 'bg-purple-50 text-purple-700 border-purple-200',
              'Chemistry': 'bg-emerald-50 text-emerald-700 border-emerald-200',
              'Biology': 'bg-rose-50 text-rose-700 border-rose-200',
              'General': 'bg-amber-50 text-amber-700 border-amber-200',
            };

            return (
              <div
                key={q.id || idx}
                className="bg-white rounded-2xl p-5 shadow-xs border border-slate-200/90 hover:border-indigo-300 transition"
              >
                {/* Header row */}
                <div className="flex justify-between items-start gap-3 mb-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="w-7 h-7 rounded-lg bg-indigo-600 text-white font-black text-xs flex items-center justify-center">
                      Q{idx + 1}
                    </span>
                    <span className={`text-xs font-black px-2.5 py-0.5 rounded-md border ${subBadgeColors[qSub] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                      {qSub}
                    </span>
                    {q.chapterName && q.chapterName !== qSub && (
                      <span className="text-[11px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                        {q.chapterName}
                      </span>
                    )}
                    <span className="text-[11px] font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                      {q.difficulty || 'MEDIUM'}
                    </span>
                    {q.category && (
                      <span className="text-[10px] font-black text-purple-700 bg-purple-50 px-2 py-0.5 rounded border border-purple-200">
                        {q.category}
                      </span>
                    )}
                    {typeof q._count?.examQuestions === 'number' && (
                      <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                        Used in {q._count.examQuestions} Exams
                      </span>
                    )}
                    {q.examTitle && (
                      <span className="text-[10px] font-bold text-slate-400 bg-slate-50 px-2 py-0.5 rounded border border-slate-100">
                        Exam: {q.examTitle}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100">
                      +{q.marks || 4} Marks
                    </span>
                    <button
                      onClick={() => handleDeleteQuestion(q.id)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                      title="Delete Question"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>

                {/* Question Text with KaTeX Rendering */}
                <div className="text-sm font-bold text-slate-900 mb-3 whitespace-pre-wrap leading-relaxed pl-0.5">
                  <LatexRenderer text={q.questionText} />
                </div>

                {/* Image diagram if present */}
                {q.imageUrl && (
                  <div className="mb-3 p-2 bg-slate-50 border border-slate-200 rounded-xl inline-block">
                    <img src={q.imageUrl} alt="Diagram" className="max-h-48 object-contain rounded" />
                  </div>
                )}

                {/* Options 2x2 grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                  {options.map((opt: string, oIdx: number) => {
                    const isCorrect = String(opt).trim() === String(q.correctAnswer).trim() || String.fromCharCode(65 + oIdx) === String(q.correctAnswer).trim();
                    const optLetter = String.fromCharCode(65 + oIdx);

                    return (
                      <div
                        key={oIdx}
                        className={`p-3 rounded-xl border flex items-start gap-2.5 transition ${isCorrect
                          ? 'bg-emerald-50/90 border-emerald-400 text-emerald-950 font-black ring-1 ring-emerald-400 shadow-xs'
                          : 'bg-slate-50/70 border-slate-200 text-slate-700 font-medium'
                          }`}
                      >
                        <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 ${isCorrect ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'
                          }`}>
                          {optLetter}
                        </span>
                        <div className="flex-1 leading-snug">
                          <LatexRenderer text={opt} />
                        </div>
                        {isCorrect && (
                          <span className="text-[10px] uppercase font-black text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full shrink-0 flex items-center gap-0.5">
                            <Check size={11} className="text-emerald-700" /> Correct
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Single Question to Master Bank Modal */}
      {showAddMasterModal && (
        <AddMasterQuestionModal
          onClose={() => setShowAddMasterModal(false)}
          onSaved={() => {
            setShowAddMasterModal(false);
            fetchMasterBank();
            onExamsUpdated();
          }}
        />
      )}

      {/* AI Text Parser for Master Bank Modal */}
      {showMasterAiModal && (
        <MasterAiParserModal
          onClose={() => setShowMasterAiModal(false)}
          onSaved={() => {
            setShowMasterAiModal(false);
            fetchMasterBank();
            onExamsUpdated();
          }}
        />
      )}

      {/* Excel / CSV Bulk Import Modal */}
      {showExcelBulkModal && (
        <ExcelBulkImportModal
          onClose={() => setShowExcelBulkModal(false)}
          onSaved={() => {
            setShowExcelBulkModal(false);
            fetchMasterBank();
            onExamsUpdated();
          }}
        />
      )}

      {/* Pick from Master Bank Modal */}
      {showPickFromBankModal && activeExam && (
        <PickFromMasterBankModal
          exam={activeExam}
          onClose={() => setShowPickFromBankModal(false)}
          onImported={() => {
            setShowPickFromBankModal(false);
            fetchQuestions(selectedExamId);
            onExamsUpdated();
          }}
        />
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// MASTER BANK MODALS (ADD, AI PARSE, PICK INTO EXAM)
// ═══════════════════════════════════════════════════════════════

const AddMasterQuestionModal: React.FC<{ onClose: () => void; onSaved: () => void }> = ({ onClose, onSaved }) => {
  const [rawInput, setRawInput] = useState('');
  const [category, setCategory] = useState('JEE');
  const [subjectName, setSubjectName] = useState('Mathematics');
  const [chapterName, setChapterName] = useState('General');
  const [difficulty, setDifficulty] = useState('MEDIUM');
  const [saving, setSaving] = useState(false);

  const parsed = useMemo(() => parseSingleRawQuestionAndOptions(rawInput), [rawInput]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsed.questionText.trim()) {
      toast.error('Please enter or paste a question with options');
      return;
    }
    setSaving(true);
    try {
      const correctOpt = parsed.options[parsed.correctAnswerIndex] || parsed.options[0] || 'A';
      await api.post('/api/master-questions', {
        category,
        subjectName,
        chapterName: chapterName.trim() || subjectName,
        difficulty,
        marks: 4,
        negativeMarks: 0,
        questionText: parsed.questionText,
        options: parsed.options,
        correctAnswer: correctOpt,
      });
      toast.success('Question saved permanently to Master Bank!');
      onSaved();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save question');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
        <div className="p-5 bg-gradient-to-r from-indigo-600 to-blue-700 text-white flex justify-between items-center">
          <div>
            <h3 className="text-lg font-black flex items-center gap-2">
              <Database className="w-5 h-5" /> Add Question to Central Master Bank
            </h3>
            <p className="text-xs text-indigo-100 mt-0.5">Saved permanently in PostgreSQL — reusable across any exam</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-full cursor-pointer">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-6 space-y-4 overflow-y-auto flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-black text-slate-500 uppercase mb-1">Category</label>
              <select value={category} onChange={e => setCategory(e.target.value)} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800">
                {['JEE', 'NEET', 'NAVODAYA', 'APPSC', 'SSC', 'SCHOOL', 'GENERAL'].map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-black text-slate-500 uppercase mb-1">Subject</label>
              <select value={subjectName} onChange={e => setSubjectName(e.target.value)} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800">
                {['Mathematics', 'Physics', 'Chemistry', 'Biology', 'Mental Ability', 'English', 'General'].map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-black text-slate-500 uppercase mb-1">Difficulty</label>
              <select value={difficulty} onChange={e => setDifficulty(e.target.value)} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800">
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-black text-slate-500 uppercase mb-1">Chapter / Topic</label>
            <input type="text" value={chapterName} onChange={e => setChapterName(e.target.value)} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800" placeholder="e.g. Quadratic Equations" />
          </div>

          <div>
            <label className="block text-[11px] font-black text-slate-500 uppercase mb-1">Paste Question + Options + Answer Key *</label>
            <textarea
              rows={7}
              value={rawInput}
              onChange={e => setRawInput(e.target.value)}
              className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-mono text-slate-800 focus:bg-white focus:border-indigo-500 outline-none"
              placeholder={"1. If $x^2 - 5x + 6 = 0$, find the roots.\n(A) 2, 3\n(B) 1, 6\n(C) -2, -3\n(D) 3, 4\nAns: A"}
              required
            />
          </div>

          {parsed.questionText && (
            <div className="p-4 rounded-2xl bg-indigo-50/50 border border-indigo-200 space-y-2">
              <div className="text-[11px] font-black text-indigo-700 uppercase">Live KaTeX Preview</div>
              <div className="text-sm font-bold text-slate-900"><LatexRenderer text={parsed.questionText} /></div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                {parsed.options.map((opt, i) => (
                  <div key={i} className={`p-2 rounded-xl border ${i === parsed.correctAnswerIndex ? 'bg-emerald-50 border-emerald-400 font-bold text-emerald-900' : 'bg-white border-slate-200'}`}>
                    <strong>({String.fromCharCode(65 + i)})</strong> <LatexRenderer text={opt || '-'} />
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
            <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer">Cancel</button>
            <button type="submit" disabled={saving} className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black cursor-pointer disabled:opacity-50">
              {saving ? 'Saving...' : 'Save to Master Bank'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const MasterAiParserModal: React.FC<{ onClose: () => void; onSaved: () => void }> = ({ onClose, onSaved }) => {
  const [rawText, setRawText] = useState('');
  const [category, setCategory] = useState('JEE');
  const [subjectName, setSubjectName] = useState('Mathematics');
  const [chapterName, setChapterName] = useState('General');
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [parsedQuestions, setParsedQuestions] = useState<any[]>([]);

  const handleParse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawText.trim()) return;
    setParsing(true);
    try {
      const res = await api.post('/api/master-questions/ai-parse-text', {
        rawText,
        defaultMarks: 4,
        chapterName: `${subjectName}: ${chapterName}`,
      });
      setParsedQuestions(res.data?.questions || []);
      toast.success(`Extracted ${res.data?.questions?.length || 0} questions!`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to parse text');
    } finally {
      setParsing(false);
    }
  };

  const handleSaveAll = async () => {
    if (parsedQuestions.length === 0) return;
    setSaving(true);
    try {
      await api.post('/api/master-questions/bulk', {
        questions: parsedQuestions,
        category,
        subjectName,
      });
      toast.success(`Saved ${parsedQuestions.length} questions permanently to DB!`);
      onSaved();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save questions');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
        <div className="p-5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex justify-between items-center">
          <div>
            <h3 className="text-lg font-black">AI Smart Text Parser → Master Question Bank</h3>
            <p className="text-xs text-emerald-100 mt-0.5">Paste multiple questions and save them permanently to PostgreSQL</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-full cursor-pointer"><X size={20} /></button>
        </div>

        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {parsedQuestions.length === 0 ? (
            <form onSubmit={handleParse} className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <select value={category} onChange={e => setCategory(e.target.value)} className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800">
                  {['JEE', 'NEET', 'NAVODAYA', 'APPSC', 'SSC', 'SCHOOL', 'GENERAL'].map(c => <option key={c} value={c}>{c}</option>)}
                </select>
                <select value={subjectName} onChange={e => setSubjectName(e.target.value)} className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800">
                  {['Mathematics', 'Physics', 'Chemistry', 'Biology', 'Mental Ability', 'English', 'General'].map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <input type="text" value={chapterName} onChange={e => setChapterName(e.target.value)} placeholder="Chapter" className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800" />
              </div>
              <textarea
                rows={9}
                value={rawText}
                onChange={e => setRawText(e.target.value)}
                className="w-full p-3.5 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-mono text-slate-800"
                placeholder="Paste 10-50 MCQ questions here..."
                required
              />
              <div className="flex justify-end gap-2">
                <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer">Cancel</button>
                <button type="submit" disabled={parsing} className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer disabled:opacity-50">
                  {parsing ? 'Parsing with Gemini AI...' : '⚡ Parse Questions'}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-3">
              <div className="flex justify-between items-center bg-emerald-50 p-3 rounded-xl border border-emerald-200">
                <span className="text-xs font-black text-emerald-800">{parsedQuestions.length} Questions Ready to Save</span>
                <button onClick={() => setParsedQuestions([])} className="text-xs font-bold text-emerald-700 underline cursor-pointer">Back</button>
              </div>
              {parsedQuestions.map((q, i) => (
                <div key={i} className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                  <div className="font-bold text-slate-900">Q{i + 1}. <LatexRenderer text={q.questionText} /></div>
                </div>
              ))}
              <div className="flex justify-end gap-2 pt-2">
                <button onClick={onClose} className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer">Cancel</button>
                <button onClick={handleSaveAll} disabled={saving} className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer disabled:opacity-50">
                  {saving ? 'Saving to DB...' : `Save All (${parsedQuestions.length}) to Master Bank`}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const PickFromMasterBankModal: React.FC<{ exam: any; onClose: () => void; onImported: () => void }> = ({ exam, onClose, onImported }) => {
  const [bankList, setBankList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    api.get('/api/master-questions')
      .then(res => setBankList(res.data?.data || res.data || []))
      .catch(() => toast.error('Failed to load Master Question Bank'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return bankList;
    const q = search.toLowerCase();
    return bankList.filter(item =>
      (item.questionText || '').toLowerCase().includes(q) ||
      (item.chapterName || '').toLowerCase().includes(q) ||
      (item.subjectName || '').toLowerCase().includes(q) ||
      (item.category || '').toLowerCase().includes(q)
    );
  }, [bankList, search]);

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const handleImport = async () => {
    if (selectedIds.length === 0) return;
    setImporting(true);
    try {
      await api.post(`/api/competitive-exams/${exam.id}/import-from-bank`, { masterQuestionIds: selectedIds });
      toast.success(`Imported ${selectedIds.length} questions into ${exam.title}!`);
      onImported();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to import questions');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
        <div className="p-5 bg-gradient-to-r from-amber-500 to-orange-500 text-white flex justify-between items-center">
          <div>
            <h3 className="text-lg font-black">Pick Questions from Central Master Bank</h3>
            <p className="text-xs text-amber-100 mt-0.5">Target Exam: {exam.title}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-full cursor-pointer"><X size={20} /></button>
        </div>

        <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between gap-3">
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search by question, subject, chapter, category..."
            className="flex-1 px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-indigo-500"
          />
          <button
            type="button"
            onClick={() => setSelectedIds(filtered.map(q => q.id))}
            className="px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-indigo-600 cursor-pointer"
          >
            Select All ({filtered.length})
          </button>
        </div>

        <div className="p-4 overflow-y-auto flex-1 space-y-2.5 bg-slate-50">
          {loading ? (
            <div className="py-12 text-center text-xs font-bold text-slate-500">Loading Master Question Bank...</div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-xs font-bold text-slate-500">No questions found in Master Bank.</div>
          ) : (
            filtered.map((q) => {
              const checked = selectedIds.includes(q.id);
              return (
                <div
                  key={q.id}
                  onClick={() => toggleSelect(q.id)}
                  className={`p-4 rounded-2xl border cursor-pointer transition flex items-start gap-3 ${checked ? 'bg-indigo-50 border-indigo-400' : 'bg-white border-slate-200 hover:border-indigo-300'
                    }`}
                >
                  <input type="checkbox" checked={checked} readOnly className="mt-1 w-4 h-4 text-indigo-600 rounded" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] font-black px-2 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200">{q.category || 'GENERAL'}</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200">{q.subjectName || q.chapterName}</span>
                      <span className="text-[10px] font-bold text-slate-500">{q.difficulty}</span>
                    </div>
                    <div className="text-xs font-bold text-slate-800 line-clamp-2"><LatexRenderer text={q.questionText} /></div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="p-4 bg-white border-t border-slate-200 flex justify-between items-center">
          <span className="text-xs font-bold text-slate-600">Selected: <strong className="text-indigo-600">{selectedIds.length}</strong> questions</span>
          <div className="flex gap-2">
            <button onClick={onClose} className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer">Cancel</button>
            <button
              onClick={handleImport}
              disabled={importing || selectedIds.length === 0}
              className="px-6 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black cursor-pointer disabled:opacity-50"
            >
              {importing ? 'Importing...' : `Import (${selectedIds.length}) to Exam`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const SubjectWiseQuestionBankTab = QuestionBankTab;

// ═══════════════════════════════════════════════════════════════
// DEDICATED QUESTION STUDIO & UNIFIED OPTIONS EDITOR
// ═══════════════════════════════════════════════════════════════

export const parseSingleRawQuestionAndOptions = (raw: string) => {
  if (!raw || !raw.trim()) {
    return {
      questionText: '',
      options: ['', '', '', ''],
      correctAnswerIndex: 0,
      detectedAnswerKey: '',
    };
  }

  const lines = raw.split('\n');
  const qTextLines: string[] = [];
  const letterMap: Record<string, string> = {};
  let currentOptKey = '';
  let detectedAnsLetter = '';

  const optRegex = /^\s*(?:\(?([A-Da-d])\)?[\.\:\-\)]|\bOption\s+([A-Da-d])[\.\:\-\)]?)\s*(.*)$/i;
  const ansRegex = /^\s*(?:Ans(?:wer)?|Key|Correct(?:\s*Answer)?)\s*[:=\-]?\s*\(?([A-Da-d1-4])\)?/i;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      if (!currentOptKey) qTextLines.push('');
      continue;
    }

    const ansMatch = trimmed.match(ansRegex);
    if (ansMatch) {
      detectedAnsLetter = ansMatch[1].toUpperCase();
      continue;
    }

    const optMatch = trimmed.match(optRegex);
    if (optMatch) {
      const letter = (optMatch[1] || optMatch[2]).toUpperCase();
      currentOptKey = letter;
      letterMap[currentOptKey] = optMatch[3] || '';
    } else if (currentOptKey) {
      letterMap[currentOptKey] += ' ' + trimmed;
    } else {
      qTextLines.push(trimmed);
    }
  }

  let questionText = qTextLines.join('\n').trim();
  questionText = questionText.replace(/^(?:Q(?:uestion)?\s*\d+[\.\:\-\)]|\d+[\.\:\-\)])\s*/i, '');

  const options = [
    (letterMap['A'] || '').trim(),
    (letterMap['B'] || '').trim(),
    (letterMap['C'] || '').trim(),
    (letterMap['D'] || '').trim(),
  ];

  let correctAnswerIndex = 0;
  if (detectedAnsLetter) {
    if (['A', '1'].includes(detectedAnsLetter)) correctAnswerIndex = 0;
    else if (['B', '2'].includes(detectedAnsLetter)) correctAnswerIndex = 1;
    else if (['C', '3'].includes(detectedAnsLetter)) correctAnswerIndex = 2;
    else if (['D', '4'].includes(detectedAnsLetter)) correctAnswerIndex = 3;
  }

  return { questionText, options, correctAnswerIndex, detectedAnswerKey: detectedAnsLetter };
};

const DedicatedQuestionEditorView = SingleRawBoxQuestionStudio;

// ═══════════════════════════════════════════════════════════════
// DASHBOARD OVERVIEW TAB
// ═══════════════════════════════════════════════════════════════

const DashboardOverviewTab = ({ exams, totalQuestions, totalSubmissions, onOpenCreate, onPreviewPaper, navigate }: any) => {
  return (
    <div className="space-y-6">
      {/* Quick Launch Hero */}
      <div className="bg-white rounded-3xl p-6 md:p-8 border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-center gap-6">
        <div>
          <h2 className="text-xl font-black text-slate-900">Eduracle CBT Simulator & School Online Exams</h2>
          <p className="text-sm text-slate-500 mt-1 max-w-xl">
            Conduct authentic School Grand Tests, SSC Board, and IIT-JEE / NEET Foundation objective exams online with automated timers, negative marks deduction, and live leaderboards.
          </p>
          <div className="flex flex-wrap items-center gap-3 mt-4">
            <button
              onClick={onOpenCreate}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs flex items-center gap-2 shadow-md transition cursor-pointer"
            >
              <Plus size={16} /> + Create School Online Exam
            </button>
            {exams.length > 0 && (
              <button
                onClick={() => navigate(`/take-competitive-exam/${exams[0].id}`)}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-extrabold text-xs flex items-center gap-2 shadow-md transition cursor-pointer"
              >
                <Play size={16} className="fill-white" /> Launch CBT Simulator
              </button>
            )}
          </div>
        </div>

        <div className="w-full md:w-auto p-4 rounded-2xl bg-slate-50 border border-slate-100 grid grid-cols-2 gap-4 text-center">
          <div>
            <div className="text-2xl font-black text-indigo-600">{exams.length}</div>
            <div className="text-[11px] font-bold text-slate-500 uppercase">Scheduled Exams</div>
          </div>
          <div>
            <div className="text-2xl font-black text-emerald-600">{totalQuestions}</div>
            <div className="text-[11px] font-bold text-slate-500 uppercase">Total MCQs</div>
          </div>
        </div>
      </div>

      {/* Live Available Exams Grid */}
      <div className="space-y-4">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-lg font-black text-slate-900">Active Online Exams & Papers ({exams.length})</h3>
            <p className="text-xs text-slate-500 font-medium">Click "Launch CBT Exam" to start the computer-based test or "View Paper" to preview questions</p>
          </div>
          {exams.length > 0 && (
            <button
              onClick={onOpenCreate}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow flex items-center gap-1.5 cursor-pointer"
            >
              <Plus size={14} /> New Exam
            </button>
          )}
        </div>

        {exams.length === 0 ? (
          <div className="p-10 text-center bg-white rounded-3xl border border-slate-200 shadow-sm">
            <Award className="w-12 h-12 text-indigo-500 mx-auto mb-3" />
            <h4 className="text-lg font-black text-slate-800">No School Online Exams Created Yet</h4>
            <p className="text-slate-500 text-xs mt-1 max-w-md mx-auto">
              Create an authentic online examination for your school classes. Configure custom subjects, add question blueprints, and launch live computer-based tests.
            </p>
            <div className="flex items-center justify-center gap-3 mt-4">
              <button
                onClick={onOpenCreate}
                className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs rounded-xl shadow-md cursor-pointer inline-flex items-center gap-2 transition hover:scale-105"
              >
                <Plus className="w-4 h-4" /> + Create First School Exam
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {exams.map((exam: any) => {
              const qCount = exam._count?.questions || exam.questions?.length || 0;
              const isNeet = (exam.title || '').toUpperCase().includes('NEET');

              return (
                <div key={exam.id} className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between hover:shadow-md transition">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className={`text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full border ${isNeet ? 'bg-emerald-100 text-emerald-800 border-emerald-200' : 'bg-indigo-100 text-indigo-800 border-indigo-200'
                        }`}>
                        {isNeet ? 'NEET UG PATTERN (+4, -1)' : 'JEE MAINS PATTERN (+4, -1)'}
                      </span>
                      <span className="text-xs font-extrabold text-emerald-600 flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span> Active
                      </span>
                    </div>
                    <h4 className="text-base font-black text-slate-900">{exam.title}</h4>
                    <div className="flex items-center gap-4 text-xs font-bold text-slate-500 my-3">
                      <span>⏱️ {exam.duration}m</span>
                      <span>🎯 {exam.totalMarks} Marks</span>
                      <span>📝 {qCount} Questions</span>
                      <span className="text-rose-600">Neg: -{exam.negativeMarks || 1}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100">
                    <button
                      onClick={() => navigate(`/competitive-exams/${exam.id}/paper`)}
                      className="py-2.5 px-3 rounded-xl bg-white hover:bg-indigo-50 border border-slate-200 hover:border-indigo-200 text-slate-800 hover:text-indigo-700 font-black text-xs flex items-center justify-center gap-1.5 shadow-xs transition cursor-pointer"
                    >
                      <Eye className="w-4 h-4 text-indigo-600" /> View Paper
                    </button>
                    <button
                      onClick={() => navigate(`/take-competitive-exam/${exam.id}`)}
                      className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs flex items-center justify-center gap-1.5 shadow transition cursor-pointer"
                    >
                      <Play className="w-4 h-4 fill-white" /> Launch CBT Exam
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Feature Pillars */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm">
          <div className="w-10 h-10 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4">
            <Zap className="w-5 h-5" />
          </div>
          <h3 className="text-base font-black text-slate-800">CBT Live Engine</h3>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Full-screen proctored environment preventing tab switches, multi-tab access, with real-time countdown clock and NTA 5-color status palette.
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm">
          <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4">
            <Sparkles className="w-5 h-5" />
          </div>
          <h3 className="text-base font-black text-slate-800">AI Question Synthesizer</h3>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            AI-powered automated MCQ generator with LaTeX math formulas, negative marks, and difficulty tiering (Easy, Medium, Hard).
          </p>
        </div>

        <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-sm">
          <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4">
            <Award className="w-5 h-5" />
          </div>
          <h3 className="text-base font-black text-slate-800">Instant Automated Ranking</h3>
          <p className="text-xs text-slate-500 mt-1 leading-relaxed">
            Zero teacher evaluation burden. Immediate scoring with negative deduction (+4, -1), tie-breaker time analytics, and PDF leaderboard export.
          </p>
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// RESULTS & RANKS TAB (PER-EXAM & ALL-EXAM DETAILED SCORECARDS)
// ═══════════════════════════════════════════════════════════════

const ResultsAndRanksTab = ({ exams, navigate }: any) => {
  const [searchParams] = useSearchParams();
  const initialExamParam = searchParams.get('examId') || 'ALL';
  const [selectedExamId, setSelectedExamId] = useState<string>(initialExamParam);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const p = searchParams.get('examId');
    if (p) setSelectedExamId(p);
  }, [searchParams]);

  // Extract all submissions across all exams or selected exam
  const allSubmissions = useMemo(() => {
    const list: any[] = [];
    exams.forEach((ex: any) => {
      if (selectedExamId !== 'ALL' && ex.id !== selectedExamId) return;
      (ex.submissions || []).forEach((sub: any) => {
        list.push({
          ...sub,
          examId: ex.id,
          examTitle: ex.title,
          examTotalMarks: ex.totalMarks || 300,
          examDuration: ex.duration || 180,
          studentName: sub.student?.user?.name || 'Student',
          studentPhoto: sub.student?.user?.photoUrl,
          studentRollNo: sub.student?.rollNo || '-',
          studentClass: sub.student?.class ? `${sub.student.class.name} ${sub.student.class.section ? `(${sub.student.class.section})` : ''}` : '-',
        });
      });
    });

    // Sort by marksObtained descending, then time taken ascending (official tie-breaker)
    return list.sort((a, b) => {
      if (b.marksObtained !== a.marksObtained) {
        return (b.marksObtained || 0) - (a.marksObtained || 0);
      }
      return (a.totalTimeTaken || 0) - (b.totalTimeTaken || 0);
    });
  }, [exams, selectedExamId]);

  const filteredSubmissions = useMemo(() => {
    if (!searchQuery.trim()) return allSubmissions;
    const q = searchQuery.toLowerCase();
    return allSubmissions.filter((sub: any) =>
      sub.studentName.toLowerCase().includes(q) ||
      sub.studentRollNo.toLowerCase().includes(q) ||
      sub.examTitle.toLowerCase().includes(q) ||
      sub.studentClass.toLowerCase().includes(q)
    );
  }, [allSubmissions, searchQuery]);

  // Statistics
  const totalSubmissionsCount = allSubmissions.length;
  const highestScore = totalSubmissionsCount > 0 ? Math.max(...allSubmissions.map(s => s.marksObtained || 0)) : 0;
  const averageScore = totalSubmissionsCount > 0 ? Math.round(allSubmissions.reduce((acc, s) => acc + (s.marksObtained || 0), 0) / totalSubmissionsCount) : 0;
  const topStudent = totalSubmissionsCount > 0 ? allSubmissions[0]?.studentName : '-';

  const formatTime = (secs: number) => {
    if (!secs) return '0m';
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
  };

  const getRankBadge = (index: number) => {
    if (index === 0) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-100 text-amber-800 font-black text-xs border border-amber-300 shadow-xs shrink-0">
          <Trophy className="w-3.5 h-3.5 text-amber-600 fill-amber-500" /> #1 Rank
        </span>
      );
    }
    if (index === 1) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-200 text-slate-800 font-black text-xs border border-slate-300 shadow-xs shrink-0">
          <Award className="w-3.5 h-3.5 text-slate-600" /> #2 Rank
        </span>
      );
    }
    if (index === 2) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-700/10 text-amber-900 font-black text-xs border border-amber-600/30 shadow-xs shrink-0">
          <Award className="w-3.5 h-3.5 text-amber-700" /> #3 Rank
        </span>
      );
    }
    return (
      <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600 font-bold text-xs border border-slate-200 shrink-0">
        #{index + 1}
      </span>
    );
  };

  return (
    <div className="space-y-5">
      {/* Unified Pastel KPI + Filter Header */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3.5">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="rounded-xl px-4 py-3 bg-gradient-to-r from-[#5B3DF5] to-[#7B3DF5] text-white shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Award className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <div className="text-xl sm:text-2xl font-black leading-tight">{totalSubmissionsCount}</div>
              <div className="text-[11px] font-semibold text-indigo-100 truncate">Total Submissions</div>
            </div>
          </div>

          <div className="rounded-xl px-4 py-3 bg-[#EAFAEE] border border-[#CBEFD6] flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#D1F4DC] text-[#16A34A] flex items-center justify-center shrink-0">
              <Trophy className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">{highestScore}</div>
              <div className="text-[11px] font-bold text-[#16A34A] truncate">Top: {topStudent}</div>
            </div>
          </div>

          <div className="rounded-xl px-4 py-3 bg-[#EAF3FF] border border-[#D4E6FF] flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#D7E8FF] text-[#2563EB] flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">{averageScore}</div>
              <div className="text-[11px] font-semibold text-slate-600 truncate">Average Score</div>
            </div>
          </div>

          <div className="rounded-xl px-4 py-3 bg-[#FFF4E5] border border-[#FDE2BA] flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFE7C4] text-[#D97706] flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">{exams.length}</div>
              <div className="text-[11px] font-semibold text-slate-600 truncate">Active Exams</div>
            </div>
          </div>
        </div>

        {/* Single-Line Filter & Search Bar */}
        <div className="flex flex-col sm:flex-row justify-between items-center gap-2.5 pt-0.5">
          <select
            value={selectedExamId}
            onChange={e => setSelectedExamId(e.target.value)}
            className="w-full sm:max-w-md px-3.5 py-2.5 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl font-bold text-slate-800 text-xs outline-none focus:border-[#5B3DF5] cursor-pointer transition"
          >
            <option value="ALL">All Exams ({exams.reduce((acc, ex) => acc + (ex._count?.submissions || ex.submissions?.length || 0), 0)} Submissions)</option>
            {exams.map((ex: any) => {
              const subCount = ex._count?.submissions || ex.submissions?.length || 0;
              return (
                <option key={ex.id} value={ex.id}>
                  {ex.title} ({subCount} Submissions)
                </option>
              );
            })}
          </select>

          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search student, roll no, class..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800 placeholder-slate-400 outline-none focus:border-[#5B3DF5] transition"
            />
          </div>
        </div>
      </div>

      {/* Results List */}
      {filteredSubmissions.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200/90 shadow-xs space-y-4">
          <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-500 flex items-center justify-center mx-auto shadow-xs">
            <Award className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-black text-slate-800">
              {searchQuery ? 'No Submissions Matching Search' : 'No Test Submissions Yet'}
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto mt-1 leading-relaxed">
              {searchQuery
                ? 'Try a different student name or roll number.'
                : 'Students who submit their CBT online tests will appear here instantly with marks, ranks, and full scorecards.'}
            </p>
          </div>
          {exams.length > 0 && (
            <div className="pt-2">
              <button
                onClick={() => navigate(`/take-competitive-exam/${exams[0].id}`)}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white font-black text-xs shadow-md transition cursor-pointer inline-flex items-center gap-2"
              >
                <Play className="w-3.5 h-3.5 fill-white" /> Launch CBT Exam Test
              </button>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-xs">
          <div className="px-6 py-4 bg-slate-50 border-b border-slate-200/90 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-black text-slate-800 uppercase tracking-wider">
                Exam Submissions & Ranks
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-indigo-100 text-indigo-700">
                {filteredSubmissions.length} Records
              </span>
            </div>
            {selectedExamId !== 'ALL' && (
              <button
                onClick={() => navigate(`/competitive-exam-leaderboard/${selectedExamId}`)}
                className="text-xs font-black text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
              >
                <Trophy size={14} className="text-amber-500" /> View Full Leaderboard
              </button>
            )}
          </div>

          <div className="divide-y divide-slate-100">
            {filteredSubmissions.map((sub: any, idx: number) => {
              const pct = sub.examTotalMarks > 0 ? Math.round(((sub.marksObtained || 0) / sub.examTotalMarks) * 100) : 0;
              const isPassing = pct >= 40;

              return (
                <div
                  key={sub.id || idx}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 hover:bg-slate-50/80 transition"
                >
                  {/* Left: Rank & Student Profile */}
                  <div className="flex items-center gap-3.5 min-w-0">
                    {getRankBadge(idx)}

                    <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white font-black text-sm flex items-center justify-center shrink-0 shadow-xs overflow-hidden">
                      {sub.studentPhoto ? (
                        <img src={sub.studentPhoto} alt={sub.studentName} className="w-full h-full object-cover" />
                      ) : (
                        sub.studentName.charAt(0).toUpperCase()
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="font-black text-slate-900 text-sm sm:text-base truncate">
                          {sub.studentName}
                        </h4>
                        <span className="px-2 py-0.2 rounded-md bg-slate-100 text-slate-600 font-bold text-[10px]">
                          Roll: {sub.studentRollNo}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-slate-500 font-medium mt-0.5">
                        <span className="font-bold text-slate-700">Class: {sub.studentClass}</span>
                        <span>•</span>
                        <span className="text-indigo-600 font-bold truncate">{sub.examTitle}</span>
                      </div>
                    </div>
                  </div>

                  {/* Middle: Score, Time & Percentage */}
                  <div className="flex items-center gap-4 sm:gap-6 w-full lg:w-auto justify-between lg:justify-end">
                    <div className="text-center sm:text-right">
                      <div className="text-[10px] text-slate-400 font-bold uppercase">Marks Obtained</div>
                      <div className="text-base sm:text-lg font-black text-slate-900">
                        <span className={sub.marksObtained >= 0 ? 'text-emerald-600' : 'text-rose-600'}>
                          {sub.marksObtained}
                        </span>
                        <span className="text-xs text-slate-400 font-bold"> / {sub.examTotalMarks}</span>
                      </div>
                      <div className="flex items-center gap-1.5 justify-center sm:justify-end mt-0.5">
                        <span className={`px-1.5 py-0.2 rounded text-[10px] font-black ${isPassing ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-700'
                          }`}>
                          {pct}%
                        </span>
                        <span className="text-[10px] text-slate-400 font-semibold">
                          ⏱️ {formatTime(sub.totalTimeTaken)}
                        </span>
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={() => navigate(`/competitive-exam-result/${sub.examId}?submissionId=${sub.id}`)}
                        className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs shadow-xs transition cursor-pointer flex items-center gap-1.5"
                      >
                        <Award size={14} />
                        <span>View Scorecard</span>
                      </button>
                      <button
                        onClick={() => navigate(`/competitive-exam-leaderboard/${sub.examId}`)}
                        className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-600 transition cursor-pointer"
                        title="View Exam Leaderboard"
                      >
                        <Trophy size={15} className="text-amber-500" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// ACTIVE STUDENTS TAB (PARTICIPATING STUDENTS DIRECTORY)
// ═══════════════════════════════════════════════════════════════

const ActiveStudentsTab = ({ exams, navigate }: any) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClass, setSelectedClass] = useState<string>('ALL');

  // Compute Active Students across all exams
  const studentMap = useMemo(() => {
    const map = new Map<string, any>();
    exams.forEach((ex: any) => {
      (ex.submissions || []).forEach((sub: any) => {
        const student = sub.student;
        if (!student) return;
        const sId = student.id || sub.studentId;
        if (!map.has(sId)) {
          map.set(sId, {
            id: sId,
            name: student.user?.name || 'Student',
            photoUrl: student.user?.photoUrl,
            rollNo: student.rollNo || '-',
            className: student.class ? `${student.class.name} ${student.class.section ? `(${student.class.section})` : ''}` : '-',
            rawClassName: student.class?.name || '',
            attempts: 1,
            bestScore: sub.marksObtained || 0,
            latestDate: sub.submittedAt || sub.createdAt,
            latestExam: ex.title,
            examId: ex.id,
            submissionId: sub.id,
          });
        } else {
          const item = map.get(sId);
          item.attempts += 1;
          if ((sub.marksObtained || 0) > item.bestScore) {
            item.bestScore = sub.marksObtained || 0;
          }
          const subDt = sub.submittedAt || sub.createdAt;
          if (subDt && (!item.latestDate || new Date(subDt) > new Date(item.latestDate))) {
            item.latestDate = subDt;
            item.latestExam = ex.title;
            item.examId = ex.id;
            item.submissionId = sub.id;
          }
        }
      });
    });
    return Array.from(map.values()).sort((a, b) => b.attempts - a.attempts);
  }, [exams]);

  const classesList = useMemo(() => {
    const set = new Set<string>();
    studentMap.forEach(s => {
      if (s.rawClassName) set.add(s.rawClassName);
    });
    return Array.from(set);
  }, [studentMap]);

  const filteredStudents = useMemo(() => {
    return studentMap.filter((st: any) => {
      const matchSearch = !searchQuery.trim() ||
        st.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        st.rollNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        st.latestExam.toLowerCase().includes(searchQuery.toLowerCase());
      const matchClass = selectedClass === 'ALL' || st.rawClassName === selectedClass;
      return matchSearch && matchClass;
    });
  }, [studentMap, searchQuery, selectedClass]);

  const totalAttempts = studentMap.reduce((acc, s) => acc + s.attempts, 0);

  return (
    <div className="space-y-5">
      {/* Unified Pastel KPI + Search Header */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3.5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl px-4 py-3 bg-gradient-to-r from-[#5B3DF5] to-[#7B3DF5] text-white shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <Users className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-black leading-tight">{studentMap.length}</div>
              <div className="text-[11px] font-semibold text-indigo-100">Active Test Takers</div>
            </div>
          </div>

          <div className="rounded-xl px-4 py-3 bg-[#EAF3FF] border border-[#D4E6FF] flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#D7E8FF] text-[#2563EB] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">{totalAttempts}</div>
              <div className="text-[11px] font-semibold text-slate-600">Total Exam Attempts</div>
            </div>
          </div>

          <div className="rounded-xl px-4 py-3 bg-[#EAFAEE] border border-[#CBEFD6] flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#D1F4DC] text-[#16A34A] flex items-center justify-center shrink-0">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">{classesList.length}</div>
              <div className="text-[11px] font-bold text-[#16A34A]">Classes Engaged</div>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row justify-between items-center gap-2.5 pt-0.5">
          <div className="relative w-full sm:max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search student name, roll number, or exam..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-800 placeholder-slate-400 outline-none focus:border-[#5B3DF5] transition"
            />
          </div>

          {classesList.length > 0 && (
            <select
              value={selectedClass}
              onChange={e => setSelectedClass(e.target.value)}
              className="w-full sm:w-52 px-3.5 py-2.5 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl font-bold text-slate-800 text-xs outline-none focus:border-[#5B3DF5] cursor-pointer"
            >
              <option value="ALL">All Classes ({studentMap.length})</option>
              {classesList.map(c => (
                <option key={c} value={c}>Class: {c}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Students Directory Grid */}
      {filteredStudents.length === 0 ? (
        <div className="p-12 text-center bg-white rounded-3xl border border-slate-200/90 shadow-xs space-y-3">
          <div className="w-16 h-16 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center mx-auto shadow-xs">
            <Users className="w-8 h-8" />
          </div>
          <h3 className="text-base sm:text-lg font-black text-slate-800">
            {searchQuery ? 'No Students Found' : 'No Active Students Yet'}
          </h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
            Students who attempt any online competitive exam will appear here with their total test attempts and best scores.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredStudents.map((st: any) => (
            <div
              key={st.id}
              className="bg-white p-5 rounded-3xl border border-slate-200/90 hover:border-indigo-300 shadow-xs hover:shadow-md transition flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white font-black text-base flex items-center justify-center shrink-0 shadow-xs overflow-hidden">
                    {st.photoUrl ? (
                      <img src={st.photoUrl} alt={st.name} className="w-full h-full object-cover" />
                    ) : (
                      st.name.charAt(0).toUpperCase()
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="font-black text-slate-900 text-sm sm:text-base truncate">{st.name}</h4>
                    <p className="text-xs font-bold text-slate-500">Roll: {st.rollNo} • {st.className}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 p-3 bg-slate-50 rounded-2xl border border-slate-100 text-center mb-3">
                  <div>
                    <div className="text-[10px] text-slate-400 font-bold uppercase">Attempts</div>
                    <div className="text-sm font-black text-indigo-600">{st.attempts} Exams</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 font-bold uppercase">Best Score</div>
                    <div className="text-sm font-black text-emerald-600">{st.bestScore} Marks</div>
                  </div>
                </div>

                <div className="text-[11px] text-slate-500 font-medium">
                  <span className="font-bold text-slate-700">Latest Test:</span> {st.latestExam}
                </div>
              </div>

              <div className="pt-3 mt-3 border-t border-slate-100 flex items-center gap-2">
                <button
                  onClick={() => navigate(`/competitive-exam-result/${st.examId}?submissionId=${st.submissionId}`)}
                  className="w-full py-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-black text-xs border border-indigo-200 transition cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Award size={14} className="text-amber-500" />
                  <span>View Latest Scorecard</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// ONLINE EXAM ANSWER KEYS TAB (CONNECTED TO EXAM QUESTIONS & KEYS)
// ═══════════════════════════════════════════════════════════════

const OnlineAnswerKeysTab = ({ exams, navigate, onRefresh }: { exams: any[]; navigate: any; onRefresh?: () => void }) => {
  const [selectedExamId, setSelectedExamId] = useState<string>(exams[0]?.id || '');
  const [detailedExam, setDetailedExam] = useState<any>(null);
  const [showExplanations, setShowExplanations] = useState<boolean>(false);
  const [keySearchQuery, setKeySearchQuery] = useState<string>('');
  const [keySubjectFilter, setKeySubjectFilter] = useState<string>('ALL');
  const [togglingKey, setTogglingKey] = useState(false);
  const [togglingResults, setTogglingResults] = useState(false);
  const [reEvaluating, setReEvaluating] = useState(false);
  const [printingMode, setPrintingMode] = useState<'KEY_ONLY' | 'FULL_QA' | null>(null);
  const [schoolProfile, setSchoolProfile] = useState<{ schoolName: string; logoUrl: string }>({
    schoolName: SCHOOL_SHORT_NAME,
    logoUrl: '/logo.png?v=1',
  });
  const [editingKeyQ, setEditingKeyQ] = useState<any>(null);
  const [editCorrectAnswer, setEditCorrectAnswer] = useState('');
  const [editMarks, setEditMarks] = useState<number>(4);
  const [editExplanation, setEditExplanation] = useState('');
  const [savingKeyQ, setSavingKeyQ] = useState(false);

  useEffect(() => {
    if (!selectedExamId && exams.length > 0) {
      setSelectedExamId(exams[0].id);
    }
  }, [exams, selectedExamId]);

  const fetchDetailedExam = async (examId: string) => {
    if (!examId) return;
    try {
      const res = await api.get(`/api/competitive-exams/${examId}`);
      const d = res.data?.data || res.data;
      if (d && Array.isArray(d.questions)) {
        setDetailedExam(d);
      }
    } catch {
      // Non-blocking fallback to summary exam questions
    }
  };

  useEffect(() => {
    const targetId = selectedExamId || exams[0]?.id;
    setKeySubjectFilter('ALL');
    setKeySearchQuery('');
    if (targetId) {
      fetchDetailedExam(targetId);
    }
  }, [selectedExamId, exams]);

  useEffect(() => {
    api.get('/api/settings/school-profile')
      .then((res) => {
        const sData = res.data?.data || res.data;
        if (sData) {
          setSchoolProfile({
            schoolName: sData.schoolName || sData.name || SCHOOL_SHORT_NAME,
            logoUrl: sData.logoUrl || '/logo.png?v=1',
          });
        }
      })
      .catch(() => {
        // Fallback to default school profile
      });
  }, []);

  const summaryExam = useMemo(
    () => exams.find((e: any) => e.id === selectedExamId) || exams[0] || null,
    [exams, selectedExamId]
  );

  const activeExam = useMemo(() => {
    if (!summaryExam) return null;
    if (detailedExam && detailedExam.id === summaryExam.id) {
      return { ...summaryExam, ...detailedExam };
    }
    return summaryExam;
  }, [summaryExam, detailedExam]);

  const isKeyPublished = activeExam ? activeExam.answerKeyPublished !== false : true;
  const isResultsPublished = activeExam ? activeExam.resultsPublished === true : false;

  const handleToggleResultsPublish = async () => {
    if (!activeExam) return;
    setTogglingResults(true);
    try {
      await api.put(`/api/competitive-exams/${activeExam.id}`, {
        resultsPublished: !isResultsPublished,
      });
      toast.success(!isResultsPublished ? 'Results published to students!' : 'Results withheld from students!');
      if (onRefresh) onRefresh();
    } catch {
      toast.error('Failed to update result visibility');
    } finally {
      setTogglingResults(false);
    }
  };

  const handleToggleAnswerKeyPublish = async () => {
    if (!activeExam) return;
    setTogglingKey(true);
    try {
      await api.put(`/api/competitive-exams/${activeExam.id}`, {
        answerKeyPublished: !isKeyPublished,
      });
      toast.success(!isKeyPublished ? 'Answer Key published to students!' : 'Answer Key hidden from students!');
      if (onRefresh) onRefresh();
    } catch {
      toast.error('Failed to update Answer Key visibility');
    } finally {
      setTogglingKey(false);
    }
  };

  const handleReEvaluateSubmissions = async () => {
    if (!activeExam) return;
    if (!window.confirm(`Re-evaluate all existing student submissions for "${activeExam.title}" using the current answer keys & marks?`)) {
      return;
    }
    setReEvaluating(true);
    try {
      const res = await api.post(`/api/competitive-exams/${activeExam.id}/re-evaluate`);
      toast.success(res.data?.message || 'All submissions re-evaluated successfully!');
      if (onRefresh) onRefresh();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to re-evaluate submissions');
    } finally {
      setReEvaluating(false);
    }
  };

  const openEditKeyModal = (q: any) => {
    setEditingKeyQ(q);
    setEditCorrectAnswer(String(q.correctAnswer || ''));
    setEditMarks(Number(q.marks || activeExam?.marksPerQuestion || 4));
    setEditExplanation(String(q.explanation || ''));
  };

  const handleSaveKeyQuestion = async () => {
    if (!editingKeyQ) return;
    if (!editCorrectAnswer.trim()) {
      toast.error('Correct answer cannot be empty');
      return;
    }
    setSavingKeyQ(true);
    try {
      await api.put(`/api/competitive-exams/question/${editingKeyQ.id}`, {
        correctAnswer: editCorrectAnswer.trim(),
        marks: Number(editMarks) || 4,
        explanation: editExplanation.trim(),
      });
      toast.success('Answer key updated! Click "Re-evaluate Submissions" to recalculate student scores.');
      setEditingKeyQ(null);
      if (activeExam?.id) fetchDetailedExam(activeExam.id);
      if (onRefresh) onRefresh();
    } catch {
      toast.error('Failed to save answer key change');
    } finally {
      setSavingKeyQ(false);
    }
  };

  const questions: any[] = activeExam?.questions || [];

  const normalizeKeySubjectLabel = (q: any): string => {
    const raw = String(
      q?.masterSubjectName || q?.subjectName || q?.subject?.name || q?.chapterName || activeExam?.subject?.name || 'General'
    ).trim();
    const head = raw.includes(':') ? raw.split(':')[0].trim() : raw;
    const lower = head.toLowerCase();
    if (lower.includes('math')) return 'Mathematics';
    if (lower.includes('phys')) return 'Physics';
    if (lower.includes('chem')) return 'Chemistry';
    if (lower.includes('bio') || lower.includes('botan') || lower.includes('zool')) return 'Biology';
    if (lower.includes('eng')) return 'English';
    if (lower.includes('soc') || lower.includes('hist') || lower.includes('geog') || lower.includes('civ')) return 'Social Studies';
    return head || 'General';
  };

  const resolveAnswerLetter = (q: any) => {
    let opts: string[] = [];
    try {
      opts = typeof q.options === 'string' ? JSON.parse(q.options) : (q.options || []);
    } catch { }
    const rawAns = String(q.correctAnswer || '').trim();
    const qType = String(q.questionType || 'MCQ').toUpperCase();
    if (qType === 'INTEGER' || qType === 'NUMERIC') return rawAns || '0';
    if (qType === 'MCQ_MULTI' && /^[A-D](?:\s*,\s*[A-D])+$/i.test(rawAns)) {
      return rawAns.replace(/\s+/g, '').toUpperCase();
    }
    const ansIdx = opts.findIndex((o) => String(o).trim() === rawAns);
    if (ansIdx >= 0) return String.fromCharCode(65 + ansIdx);
    return rawAns || 'A';
  };

  const numberedQuestions = useMemo(
    () =>
      questions.map((q: any, idx: number) => ({
        ...q,
        qNo: idx + 1,
        ansKeyDisplay: resolveAnswerLetter(q),
        subjectLabel: normalizeKeySubjectLabel(q),
      })),
    [questions, activeExam]
  );

  // Build 3 balanced vertical columns (~25 rows per column for 75 Qs; subject-grouped when 3 subjects fit neatly)
  const keyColumns = useMemo(() => {
    if (numberedQuestions.length === 0) return [];

    const subjectOrder: string[] = [];
    const bySubject: Record<string, any[]> = {};
    numberedQuestions.forEach((item) => {
      if (!bySubject[item.subjectLabel]) {
        bySubject[item.subjectLabel] = [];
        subjectOrder.push(item.subjectLabel);
      }
      bySubject[item.subjectLabel].push(item);
    });

    const maxSubCount = Math.max(...subjectOrder.map((s) => bySubject[s].length), 0);
    if (subjectOrder.length === 3 && maxSubCount <= 32) {
      return subjectOrder.map((subj) => {
        const items = bySubject[subj];
        return {
          title: subj,
          rangeLabel: `Q${items[0].qNo}–Q${items[items.length - 1].qNo} (${items.length})`,
          items,
          showInlineSubjects: false,
        };
      });
    }

    const colCount = 3;
    const perCol = Math.max(1, Math.ceil(numberedQuestions.length / colCount));
    const cols: Array<{ title: string; rangeLabel: string; items: any[]; showInlineSubjects: boolean }> = [];
    for (let c = 0; c < colCount; c++) {
      const slice = numberedQuestions.slice(c * perCol, (c + 1) * perCol);
      if (slice.length === 0) continue;
      const sliceSubjects = Array.from(new Set(slice.map((x) => x.subjectLabel)));
      cols.push({
        title: sliceSubjects.length === 1 ? sliceSubjects[0] : sliceSubjects.join(' / '),
        rangeLabel: `Q${slice[0].qNo}–Q${slice[slice.length - 1].qNo}`,
        items: slice,
        showInlineSubjects: sliceSubjects.length > 1,
      });
    }
    return cols;
  }, [numberedQuestions]);

  const explanationsAvailableCount = useMemo(
    () => numberedQuestions.filter((q) => Boolean(q.explanation && String(q.explanation).trim())).length,
    [numberedQuestions]
  );

  const keySubjectBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    const order: string[] = [];
    numberedQuestions.forEach((q) => {
      if (!counts[q.subjectLabel]) {
        counts[q.subjectLabel] = 0;
        order.push(q.subjectLabel);
      }
      counts[q.subjectLabel] += 1;
    });
    return order.map((name) => ({ name, count: counts[name] }));
  }, [numberedQuestions]);

  const filteredKeyQuestions = useMemo(() => {
    const qLower = keySearchQuery.trim().toLowerCase();
    return numberedQuestions.filter((q) => {
      if (keySubjectFilter !== 'ALL' && q.subjectLabel !== keySubjectFilter) return false;
      if (qLower) {
        const hay = `${q.qNo} ${q.subjectLabel} ${q.questionText || ''} ${q.correctAnswer || ''} ${q.chapterName || ''}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });
  }, [numberedQuestions, keySubjectFilter, keySearchQuery]);

  const solutionsCoveragePct = numberedQuestions.length > 0
    ? Math.round((explanationsAvailableCount / numberedQuestions.length) * 100)
    : 0;
  const submissionsRecordedCount = Number(activeExam?._count?.submissions ?? activeExam?.submissions?.length ?? 0);

  const handlePrintAnswerKey = async (mode: 'KEY_ONLY' | 'FULL_QA') => {
    if (!activeExam || questions.length === 0) {
      toast.error('No questions in selected exam');
      return;
    }
    const targetId = mode === 'KEY_ONLY' ? 'answer-key-compact-sheet' : 'answer-key-full-sheet';
    const sourceEl = document.getElementById(targetId);
    if (!sourceEl) {
      toast.error('Answer key preview not ready for printing');
      return;
    }

    setPrintingMode(mode);
    const iframe = document.createElement('iframe');
    iframe.style.cssText =
      'position:fixed;top:0;left:-10000px;width:210mm;height:100vh;border:0;opacity:1;pointer-events:none;z-index:-9999;';
    document.body.appendChild(iframe);

    try {
      const doc = iframe.contentDocument!;
      const win = iframe.contentWindow!;
      const inlineStyles = Array.from(document.querySelectorAll('style'))
        .map((n) => n.outerHTML)
        .join('\n');
      const stylesheetLinks = Array.from(
        document.querySelectorAll('link[rel="stylesheet"]')
      ) as HTMLLinkElement[];

      const isCompact = mode === 'KEY_ONLY';
      const titleSuffix = isCompact
        ? 'Official Answer Key (Single-Page A4)'
        : showExplanations
          ? 'Answer Key & Detailed Solutions'
          : 'Questions & Official Answer Key';

      doc.open();
      doc.write(`<!doctype html><html><head><meta charset="utf-8"><title>${activeExam.title || 'Answer Key'} - ${titleSuffix}</title>${inlineStyles}
<meta id="ak-print-style-anchor" />
<style>
  @page { size: A4 portrait; margin: ${isCompact ? '8mm 10mm' : '11mm 12mm'}; }
  html, body {
    margin: 0 !important;
    padding: 0 !important;
    background: #ffffff !important;
    color: #0f172a !important;
    width: 100% !important;
    height: auto !important;
    overflow: visible !important;
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
    font-family: 'Plus Jakarta Sans', system-ui, sans-serif;
  }
  #${targetId} {
    display: block !important;
    width: 100% !important;
    background: #ffffff !important;
    border: none !important;
    box-shadow: none !important;
    padding: 0 !important;
    visibility: visible !important;
    opacity: 1 !important;
  }
  .ak-print-only {
    display: block !important;
  }
  .ak-3col-grid {
    display: grid !important;
    grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
    gap: 10px !important;
    align-items: start !important;
  }
  .ak-col-card {
    border: 1.5px solid #334155 !important;
    border-radius: 6px !important;
    overflow: hidden !important;
    break-inside: avoid !important;
    page-break-inside: avoid !important;
    background: #ffffff !important;
  }
  .ak-compact-table {
    width: 100% !important;
    border-collapse: collapse !important;
    font-size: 10.5px !important;
  }
  .ak-compact-table th {
    padding: 3px 6px !important;
    font-size: 9.5px !important;
    background: #f1f5f9 !important;
    color: #1e293b !important;
    border-bottom: 1px solid #94a3b8 !important;
  }
  .ak-compact-table td {
    padding: 2.5px 6px !important;
    line-height: 1.25 !important;
    border-bottom: 1px solid #e2e8f0 !important;
  }
  .ak-compact-table tr:nth-child(even) td {
    background: #f8fafc !important;
  }
  .ak-no-print,
  button {
    display: none !important;
  }
  .ak-question-row {
    break-inside: avoid !important;
    page-break-inside: avoid !important;
    background: #ffffff !important;
    border: 1px solid #cbd5e1 !important;
  }
  @media print {
    .ak-print-only {
      display: block !important;
    }
    .ak-3col-grid {
      display: grid !important;
      grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
    }
  }
  .katex, .katex * {
    visibility: visible !important;
    opacity: 1 !important;
  }
  .katex .hide-tail { overflow: hidden !important; }
  .katex svg { overflow: hidden !important; }
  .katex-display { overflow: visible !important; }
</style></head><body>${sourceEl.outerHTML}</body></html>`);
      doc.close();

      const waitWithTimeout = (promise: Promise<unknown>, ms: number) =>
        Promise.race([promise, new Promise<void>((resolve) => setTimeout(resolve, ms))]);

      const anchorEl = doc.getElementById('ak-print-style-anchor');
      const fallbackInjections: Array<() => void> = [];
      const linkPromises = stylesheetLinks.map(
        (srcLink) =>
          new Promise<void>((resolve) => {
            const href = srcLink.href || srcLink.getAttribute('href');
            if (!href) {
              resolve();
              return;
            }
            const clonedLink = doc.createElement('link');
            clonedLink.rel = 'stylesheet';
            if (srcLink.crossOrigin) clonedLink.crossOrigin = srcLink.crossOrigin;
            if (srcLink.media) clonedLink.media = srcLink.media;

            let settled = false;
            const finish = () => {
              if (!settled) {
                settled = true;
                resolve();
              }
            };
            const injectFallback = () => {
              if (!clonedLink.sheet) {
                try {
                  if (srcLink.sheet?.cssRules) {
                    const style = doc.createElement('style');
                    style.textContent = Array.from(srcLink.sheet.cssRules)
                      .map((r) => r.cssText)
                      .join('\n');
                    if (anchorEl?.parentNode) anchorEl.parentNode.insertBefore(style, anchorEl);
                    else doc.head.appendChild(style);
                  }
                } catch {
                  // Cross-origin stylesheet fallback skipped
                }
              }
            };
            fallbackInjections.push(injectFallback);

            clonedLink.onload = finish;
            clonedLink.onerror = () => {
              injectFallback();
              finish();
            };
            clonedLink.href = href;

            if (anchorEl?.parentNode) anchorEl.parentNode.insertBefore(clonedLink, anchorEl);
            else doc.head.appendChild(clonedLink);

            if (clonedLink.sheet) finish();
          })
      );

      await waitWithTimeout(Promise.all(linkPromises), 6000);
      fallbackInjections.forEach((fn) => fn());

      const imgPromises = Array.from(doc.querySelectorAll('img')).map(
        (img) =>
          new Promise<void>((resolve) => {
            if (img.complete) {
              if (typeof img.decode === 'function') img.decode().then(resolve).catch(resolve);
              else resolve();
              return;
            }
            img.addEventListener('load', () => resolve(), { once: true });
            img.addEventListener('error', () => resolve(), { once: true });
          })
      );
      await waitWithTimeout(Promise.all(imgPromises), 4000);

      if (doc.fonts) {
        try {
          await waitWithTimeout(doc.fonts.ready, 3000);
        } catch {
          // fonts ready fallback
        }
      }

      await waitWithTimeout(
        new Promise<void>((resolve) => {
          win.requestAnimationFrame(() => win.requestAnimationFrame(() => resolve()));
        }),
        250
      );

      win.focus();
      win.print();
    } catch (err) {
      console.error('Answer key print error:', err);
      toast.error('Failed to prepare printable Answer Key sheet');
    } finally {
      setPrintingMode(null);
      setTimeout(() => {
        iframe.remove();
      }, 2500);
    }
  };

  const handleExportAnswerKeyExcel = () => {
    if (!activeExam || numberedQuestions.length === 0) {
      toast.error('No questions in selected exam');
      return;
    }
    const rows = numberedQuestions.map((q: any) => ({
      'Q.No': q.qNo,
      'Subject': q.subjectLabel,
      'Chapter / Topic': q.chapterName || 'General',
      'Question': q.questionText || '',
      'Correct Option / Key': q.ansKeyDisplay,
      'Correct Answer Text': q.correctAnswer || '',
      ...(showExplanations ? { 'Explanation / Solution': q.explanation || '' } : {}),
      'Marks': q.marks || activeExam.marksPerQuestion || 4,
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Answer_Key');
    XLSX.writeFile(wb, `${(activeExam.title || 'Exam').replace(/\s+/g, '_')}_AnswerKey.xlsx`);
    toast.success('Official Answer Key exported to Excel!');
  };

  return (
    <div className="space-y-5">
      {/* 1. CLEAN SINGLE-CARD HEADER TOOLBAR */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3.5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-amber-50 text-[#D97706] border border-amber-200/80 flex items-center justify-center shrink-0">
              <KeyRound size={20} />
            </div>
            <select
              value={activeExam?.id || ''}
              onChange={(e) => setSelectedExamId(e.target.value)}
              className="w-full lg:max-w-lg px-4 py-2.5 rounded-xl bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 focus:border-[#5B3DF5] text-sm font-extrabold text-slate-900 outline-none cursor-pointer transition"
            >
              {exams.length === 0 ? (
                <option value="">No Online Exams Available</option>
              ) : (
                exams.map((ex: any) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.title} ({ex._count?.questions || ex.questions?.length || 0} Questions)
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {activeExam && (
              <>
                <button
                  type="button"
                  onClick={handleToggleResultsPublish}
                  disabled={togglingResults}
                  title="Publish or withhold student scorecards"
                  className={`px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition disabled:opacity-60 ${isResultsPublished
                    ? 'bg-[#EAFAEE] hover:bg-emerald-100 text-[#15803D] border-[#CBEFD6]'
                    : 'bg-[#FFF4E5] hover:bg-amber-100 text-[#D97706] border-[#FDE2BA]'
                    }`}
                >
                  <span className={`w-2 h-2 rounded-full ${isResultsPublished ? 'bg-[#16A34A]' : 'bg-[#D97706]'}`} />
                  <span>{isResultsPublished ? 'Results Published' : 'Publish Results'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleToggleAnswerKeyPublish}
                  disabled={togglingKey}
                  className={`px-3 py-2 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition disabled:opacity-60 ${isKeyPublished
                    ? 'bg-[#EAFAEE] hover:bg-emerald-100 text-[#15803D] border-[#CBEFD6]'
                    : 'bg-[#FFF4E5] hover:bg-amber-100 text-[#D97706] border-[#FDE2BA]'
                    }`}
                >
                  <span className={`w-2 h-2 rounded-full ${isKeyPublished ? 'bg-[#16A34A]' : 'bg-[#D97706]'}`} />
                  <span>{isKeyPublished ? 'Published' : 'Hidden'}</span>
                </button>
                <button
                  type="button"
                  onClick={handleReEvaluateSubmissions}
                  disabled={reEvaluating || questions.length === 0}
                  className="px-3 py-2 rounded-xl bg-[#F3EEFF] hover:bg-[#E7DDFE] text-[#5B3DF5] border border-[#DDD4FE] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition disabled:opacity-60"
                >
                  <RefreshCw size={13} className={reEvaluating ? 'animate-spin' : ''} />
                  <span>{reEvaluating ? 'Re-evaluating...' : 'Re-evaluate'}</span>
                </button>
              </>
            )}

            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 cursor-pointer select-none transition">
              <input
                type="checkbox"
                checked={showExplanations}
                onChange={(e) => setShowExplanations(e.target.checked)}
                className="w-3.5 h-3.5 text-[#5B3DF5] rounded border-slate-300"
              />
              <span className="text-xs font-bold text-slate-700">Explanations</span>
            </label>

            <button
              type="button"
              onClick={() => handlePrintAnswerKey('KEY_ONLY')}
              disabled={questions.length === 0 || printingMode !== null}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-xs cursor-pointer transition disabled:opacity-50"
            >
              <Printer size={14} /> {printingMode === 'KEY_ONLY' ? 'Printing...' : 'Print Key (1-Page A4)'}
            </button>

            <button
              type="button"
              onClick={() => handlePrintAnswerKey('FULL_QA')}
              disabled={questions.length === 0 || printingMode !== null}
              className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition disabled:opacity-50"
            >
              <Printer size={14} />{' '}
              {printingMode === 'FULL_QA' ? 'Printing...' : showExplanations ? 'Print Q&A + Solutions' : 'Print Q&A'}
            </button>

            <button
              type="button"
              onClick={handleExportAnswerKeyExcel}
              disabled={questions.length === 0}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#5B3DF5] to-[#7B3DF5] hover:opacity-95 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-xs cursor-pointer transition disabled:opacity-50"
            >
              <Download size={14} /> Export .xlsx
            </button>
          </div>
        </div>
      </div>

      {/* 2. CLEAN, ELEGANT EXECUTIVE KPI CARDS */}
      {activeExam && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex items-center justify-between gap-3 hover:border-indigo-200 transition">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Questions</p>
              <p className="text-2xl sm:text-3xl font-black text-slate-900 tabular-nums mt-0.5">{numberedQuestions.length}</p>
              <p className="text-xs font-semibold text-slate-500 mt-1 truncate">
                {keySubjectBreakdown.map((s) => `${s.name} (${s.count})`).join(' · ') || 'No subjects'}
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[#F3EEFF] text-[#5B3DF5] flex items-center justify-center shrink-0">
              <FileQuestion size={22} />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex items-center justify-between gap-3 hover:border-emerald-200 transition">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Total Marks</p>
              <p className="text-2xl sm:text-3xl font-black text-slate-900 tabular-nums mt-0.5">{activeExam.totalMarks || 0}</p>
              <p className="text-xs font-semibold text-emerald-700 mt-1">
                +{activeExam.marksPerQuestion || 4} Correct · -{Number(activeExam.negativeMarks ?? 0)} Negative
              </p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[#EAFAEE] text-[#16A34A] flex items-center justify-center shrink-0">
              <Award size={22} />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex items-center justify-between gap-3 hover:border-blue-200 transition">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Solutions</p>
              <p className="text-2xl sm:text-3xl font-black text-slate-900 tabular-nums mt-0.5">
                {explanationsAvailableCount}
                <span className="text-sm font-bold text-slate-400">/{numberedQuestions.length}</span>
              </p>
              <p className="text-xs font-semibold text-blue-600 mt-1">{solutionsCoveragePct}% Detailed Solutions</p>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-[#EAF3FF] text-[#2563EB] flex items-center justify-center shrink-0">
              <Sparkles size={22} />
            </div>
          </div>

          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex items-center justify-between gap-3 hover:border-amber-200 transition">
            <div className="min-w-0">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">Key Status</p>
              <p className={`text-2xl font-black mt-0.5 ${isKeyPublished ? 'text-[#16A34A]' : 'text-[#D97706]'}`}>
                {isKeyPublished ? 'Published' : 'Hidden'}
              </p>
              <p className="text-xs font-semibold text-slate-500 mt-1">{submissionsRecordedCount} Student Attempts</p>
            </div>
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${isKeyPublished ? 'bg-[#EAFAEE] text-[#16A34A]' : 'bg-[#FFF4E5] text-[#D97706]'}`}>
              <Eye size={22} />
            </div>
          </div>
        </div>
      )}

      {/* 3. ANSWER KEY CONTENT WORKSPACE */}
      {!activeExam || questions.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-[#FFF4E5] text-[#D97706] flex items-center justify-center mx-auto">
            <KeyRound size={26} />
          </div>
          <h3 className="text-base font-black text-slate-900">No Questions in Selected Exam</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Add questions to this online exam from the Master Question Bank to generate its official answer key automatically.
          </p>
          {activeExam && (
            <button
              type="button"
              onClick={() => navigate(`/competitive-exams/question-bank?examId=${activeExam.id}`)}
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#5B3DF5] to-[#7B3DF5] text-white text-xs font-extrabold cursor-pointer"
            >
              Add Questions to This Exam
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* HIDDEN PRINT-ONLY SINGLE-PAGE A4 3-COLUMN ANSWER KEY SHEET (Not shown on screen) */}
          <div className="hidden" aria-hidden="true">
            <div
              id="answer-key-compact-sheet"
              className="bg-white space-y-3"
            >
              {/* Institutional Compact A4 Header */}
              <div className="border-b-2 border-slate-900 pb-2.5 mb-2.5">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <img
                      src={schoolProfile.logoUrl || '/logo.png?v=1'}
                      alt="School Logo"
                      className="w-10 h-10 rounded-lg object-contain border border-slate-200 p-0.5 bg-white"
                      onError={(e) => { (e.currentTarget as any).style.display = 'none'; }}
                    />
                    <div>
                      <p className="text-[9px] font-black uppercase tracking-widest text-indigo-700 leading-none">
                        Official Answer Key
                      </p>
                      <h1 className="text-base font-black uppercase text-slate-900 leading-tight mt-0.5">
                        {schoolProfile.schoolName}
                      </h1>
                      <p className="text-[11px] font-bold text-slate-700">{activeExam.title}</p>
                    </div>
                  </div>
                  <div className="text-right text-[10px] font-bold text-slate-700 space-y-0.5 leading-tight">
                    <p>
                      Pattern: {activeExam.pattern || 'CUSTOM'} &bull; Questions: {numberedQuestions.length}
                    </p>
                    <p>
                      Total Marks: {activeExam.totalMarks || 0} &bull; Scheme: +{activeExam.marksPerQuestion || 4} / -{Number(activeExam.negativeMarks ?? 0)}
                    </p>
                    <p>
                      Date: {activeExam.startTime ? new Date(activeExam.startTime).toLocaleDateString() : new Date().toLocaleDateString()}
                    </p>
                  </div>
                </div>
              </div>

              <div className="ak-3col-grid grid grid-cols-3 gap-3 items-start">
                {keyColumns.map((col, colIdx) => {
                  let lastInlineSub = '';
                  return (
                    <div
                      key={colIdx}
                      className="ak-col-card rounded-lg border border-slate-400 bg-white overflow-hidden"
                    >
                      <div className="px-2.5 py-1 bg-indigo-50 border-b border-slate-400 flex items-center justify-between gap-1.5">
                        <span className="text-[10.5px] font-black uppercase tracking-wide text-indigo-950 truncate">
                          {col.title}
                        </span>
                        <span className="text-[9.5px] font-bold text-indigo-700 whitespace-nowrap shrink-0">
                          {col.rangeLabel}
                        </span>
                      </div>
                      <table className="ak-compact-table w-full border-collapse text-xs">
                        <thead>
                          <tr className="bg-slate-100 border-b border-slate-300 text-slate-700">
                            <th className="py-1 px-2.5 text-left font-black w-1/2">Q.No</th>
                            <th className="py-1 px-2.5 text-center font-black w-1/2">Key</th>
                          </tr>
                        </thead>
                        <tbody>
                          {col.items.map((item: any) => {
                            const showDivider = col.showInlineSubjects && item.subjectLabel !== lastInlineSub;
                            lastInlineSub = item.subjectLabel;
                            return (
                              <React.Fragment key={item.id || item.qNo}>
                                {showDivider && (
                                  <tr className="bg-indigo-50/70 border-y border-indigo-200">
                                    <td
                                      colSpan={2}
                                      className="py-0.5 px-2 text-[9px] font-black uppercase tracking-wider text-indigo-800 text-center"
                                    >
                                      {item.subjectLabel}
                                    </td>
                                  </tr>
                                )}
                                <tr className="border-b border-slate-200 odd:bg-white even:bg-slate-50/70">
                                  <td className="py-1 px-2.5 font-extrabold text-slate-800 tabular-nums">
                                    Q{item.qNo}
                                  </td>
                                  <td className="py-1 px-2.5 text-center font-black text-emerald-800">
                                    <LatexRenderer text={item.ansKeyDisplay} />
                                  </td>
                                </tr>
                              </React.Fragment>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 mt-2 border-t border-slate-300">
                <div className="flex items-center justify-between text-[10px] font-bold text-slate-600">
                  <span>{schoolProfile.schoolName} &bull; Official Examination Answer Key</span>
                  <span>Controller of Examinations / Principal Sign</span>
                </div>
              </div>
            </div>
          </div>

          {/* CLEAN QUESTIONS & ANSWER KEYS WORKSPACE */}
          <div
            id="answer-key-full-sheet"
            className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-4"
          >
            {/* Print-Only Institutional Full Q&A Header */}
            <div className="ak-print-only hidden border-b-2 border-indigo-700 pb-3 mb-3">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <img
                    src={schoolProfile.logoUrl || '/logo.png?v=1'}
                    alt="School Logo"
                    className="w-11 h-11 rounded-xl object-contain border border-slate-200 p-1 bg-white"
                    onError={(e) => { (e.currentTarget as any).style.display = 'none'; }}
                  />
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-indigo-700">
                      {showExplanations ? 'Official Questions, Answer Key & Explanations' : 'Official Questions & Answer Key'}
                    </p>
                    <h1 className="text-lg font-black uppercase text-slate-900 leading-tight">
                      {schoolProfile.schoolName}
                    </h1>
                    <p className="text-xs font-bold text-slate-700 mt-0.5">{activeExam.title}</p>
                  </div>
                </div>
                <div className="text-right text-[11px] font-bold text-slate-700 space-y-0.5">
                  <p>Questions: {numberedQuestions.length} &bull; Total Marks: {activeExam.totalMarks || 0}</p>
                  <p>Scheme: +{activeExam.marksPerQuestion || 4} / -{Number(activeExam.negativeMarks ?? 0)}</p>
                </div>
              </div>
            </div>

            <div className="ak-no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setKeySubjectFilter('ALL')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition ${keySubjectFilter === 'ALL'
                    ? 'bg-[#5B3DF5] text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                >
                  All ({numberedQuestions.length})
                </button>
                {keySubjectBreakdown.map((sub) => (
                  <button
                    key={sub.name}
                    type="button"
                    onClick={() => setKeySubjectFilter(sub.name)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-extrabold cursor-pointer transition ${keySubjectFilter === sub.name
                      ? 'bg-[#5B3DF5] text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                  >
                    {sub.name} ({sub.count})
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-64">
                <Search size={14} className="text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={keySearchQuery}
                  onChange={(e) => setKeySearchQuery(e.target.value)}
                  placeholder="Search question or key..."
                  className="w-full pl-8 pr-3 py-2 rounded-xl bg-slate-50 focus:bg-white border border-slate-200 focus:border-[#5B3DF5] text-xs font-semibold text-slate-800 outline-none"
                />
              </div>
            </div>

            {filteredKeyQuestions.length === 0 ? (
              <div className="p-8 rounded-2xl bg-slate-50 border border-slate-200 text-center text-xs font-bold text-slate-500">
                No questions match your search or selected subject.
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredKeyQuestions.map((q: any) => {
                  const showLetterTag = q.ansKeyDisplay && q.ansKeyDisplay !== String(q.correctAnswer || '').trim();
                  return (
                    <div key={q.id || q.qNo} className="ak-question-row p-4 rounded-xl bg-[#F8FAFD] border border-slate-200/70 flex flex-col gap-2">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <span className="px-2.5 py-1 rounded-lg bg-[#5B3DF5] text-white font-black text-xs shrink-0 tabular-nums">
                            Q{q.qNo}
                          </span>
                          <div className="text-xs sm:text-sm font-bold text-slate-900 leading-snug min-w-0 flex-1">
                            <LatexRenderer text={q.questionText} />
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <div className="px-3.5 py-1.5 rounded-xl bg-[#EAFAEE] border border-[#CBEFD6] text-xs font-black text-[#15803D] flex items-center gap-1.5">
                            {showLetterTag && (
                              <span className="px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-black">
                                {q.ansKeyDisplay}
                              </span>
                            )}
                            <span>
                              Ans: <LatexRenderer text={q.correctAnswer} />
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => openEditKeyModal(q)}
                            className="ak-no-print px-3 py-1.5 rounded-xl bg-white hover:bg-[#EFEAFE] border border-slate-200 hover:border-[#DDD4FE] text-slate-700 hover:text-[#5B3DF5] text-xs font-bold flex items-center gap-1 cursor-pointer transition"
                            title="Edit answer key or explanation"
                          >
                            <Edit size={13} /> Edit
                          </button>
                        </div>
                      </div>
                      {showExplanations && q.explanation && (
                        <div className="pl-11 text-xs text-slate-700 bg-white border border-indigo-100 rounded-lg p-2.5 font-medium leading-relaxed">
                          <span className="font-extrabold text-indigo-700">Solution: </span>
                          <LatexRenderer text={q.explanation} />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Inline Answer Key & Marks Editor Modal */}
      {editingKeyQ && (
        <div className="fixed inset-0 bg-slate-200/75 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-lg w-full shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-base font-black text-slate-900">Edit Official Answer Key</h3>
                <p className="text-xs font-semibold text-slate-500">Type: {editingKeyQ.questionType || 'MCQ'}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingKeyQ(null)}
                className="p-2 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 max-h-28 overflow-y-auto">
                <LatexRenderer text={editingKeyQ.questionText} />
              </div>

              {(() => {
                let opts: string[] = [];
                try {
                  opts = typeof editingKeyQ.options === 'string' ? JSON.parse(editingKeyQ.options) : (editingKeyQ.options || []);
                } catch { }
                if (opts.length === 0) return null;
                return (
                  <div className="space-y-1.5">
                    <span className="text-[11px] font-bold text-slate-500 block">Quick Pick Option (or type custom / multi-correct like A,C below)</span>
                    <div className="flex flex-wrap gap-2">
                      {opts.map((opt, idx) => {
                        const letter = String.fromCharCode(65 + idx);
                        const isPicked = editCorrectAnswer.trim() === opt.trim() || editCorrectAnswer.trim().toUpperCase() === letter;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setEditCorrectAnswer(editingKeyQ.questionType === 'MCQ_MULTI' ? (editCorrectAnswer ? `${editCorrectAnswer},${letter}` : letter) : opt)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-extrabold border cursor-pointer transition ${isPicked ? 'bg-[#EAFAEE] border-[#86EFAC] text-[#15803D]' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                              }`}
                          >
                            ({letter}) {opt.slice(0, 24)}{opt.length > 24 ? '...' : ''}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Correct Answer *</label>
                  <input
                    type="text"
                    value={editCorrectAnswer}
                    onChange={(e) => setEditCorrectAnswer(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-black text-slate-900 outline-none focus:border-[#5B3DF5]"
                    placeholder="Option text, A, A,C or numeric value"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">Marks</label>
                  <input
                    type="number"
                    step={0.5}
                    value={editMarks}
                    onChange={(e) => setEditMarks(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-black text-slate-900 outline-none focus:border-[#5B3DF5]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-600 mb-1">Solution / Explanation</label>
                <textarea
                  rows={2}
                  value={editExplanation}
                  onChange={(e) => setEditExplanation(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 outline-none focus:border-[#5B3DF5]"
                  placeholder="Optional step-by-step explanation..."
                />
              </div>
            </div>
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingKeyQ(null)}
                className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveKeyQuestion}
                disabled={savingKeyQ}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#5B3DF5] to-[#7B3DF5] text-white text-xs font-extrabold cursor-pointer disabled:opacity-60"
              >
                {savingKeyQ ? 'Saving...' : 'Save Key'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// DEDICATED STUDENT PORTAL (UNIFIED PASTEL LIGHT THEME)
// ═══════════════════════════════════════════════════════════════

const StudentCompetitivePortal = ({ navigate }: { navigate: any }) => {
  const [exams, setExams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'ALL' | 'AVAILABLE' | 'COMPLETED'>('ALL');
  const [nowMs, setNowMs] = useState<number>(Date.now());

  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  const fetchStudentExams = () => {
    setLoading(true);
    api.get('/api/competitive-exams/student')
      .then(res => setExams(extractExams(res.data)))
      .catch(() => {
        toast.error('Failed to load your exams');
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchStudentExams();
  }, []);

  const availableCount = exams.filter((e) => !e.submission).length;
  const completedCount = exams.filter((e) => !!e.submission).length;
  const bestScore = completedCount > 0 ? Math.max(...exams.filter((e) => e.submission).map((e) => Number(e.submission.marksObtained) || 0)) : 0;

  const visibleExams = exams.filter((ex) => {
    if (filter === 'AVAILABLE') return !ex.submission;
    if (filter === 'COMPLETED') return !!ex.submission;
    return true;
  });

  if (loading) {
    return (
      <div className="min-h-screen p-8 flex flex-col items-center justify-center bg-[#F4F7FC]">
        <RefreshCw className="w-10 h-10 animate-spin text-[#5B3DF5] mb-3" />
        <p className="text-slate-600 font-bold text-sm">Loading Your Online Examinations...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F7FC] flex flex-col">
      <PageHeader
        title="Online Examination Portal"
        icon={<GraduationCap className="w-5 h-5" />}
        action={
          <button
            onClick={fetchStudentExams}
            className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
          >
            <RefreshCw size={14} /> Refresh
          </button>
        }
      />

      <div className="p-4 md:p-6 w-full space-y-5 flex-1">
        {/* Pastel Student KPI Summary Ribbon */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3.5">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="rounded-xl px-4 py-3 bg-gradient-to-r from-[#5B3DF5] to-[#7B3DF5] text-white shadow-sm flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-black leading-tight tabular-nums">{exams.length}</div>
                <div className="text-[11px] font-semibold text-indigo-100">Assigned Tests</div>
              </div>
            </div>

            <div className="rounded-xl px-4 py-3 bg-[#EAF3FF] border border-[#D4E6FF] flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#D7E8FF] text-[#2563EB] flex items-center justify-center shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-black text-slate-900 leading-tight tabular-nums">{availableCount}</div>
                <div className="text-[11px] font-bold text-[#2563EB]">Available Now</div>
              </div>
            </div>

            <div className="rounded-xl px-4 py-3 bg-[#EAFAEE] border border-[#CBEFD6] flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#D1F4DC] text-[#16A34A] flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-black text-slate-900 leading-tight tabular-nums">{completedCount}</div>
                <div className="text-[11px] font-bold text-[#16A34A]">Completed</div>
              </div>
            </div>

            <div className="rounded-xl px-4 py-3 bg-[#FFF4E5] border border-[#FDE2BA] flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#FFE7C4] text-[#D97706] flex items-center justify-center shrink-0">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xl sm:text-2xl font-black text-slate-900 leading-tight tabular-nums">{bestScore}</div>
                <div className="text-[11px] font-bold text-[#D97706]">Best Score</div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex p-1 rounded-xl bg-[#F4F7FC] border border-slate-200/80 gap-1">
              {[
                { key: 'ALL', label: `All Exams (${exams.length})` },
                { key: 'AVAILABLE', label: `Available (${availableCount})` },
                { key: 'COMPLETED', label: `Completed (${completedCount})` },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setFilter(t.key as any)}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${filter === t.key
                    ? 'bg-gradient-to-r from-[#5B3DF5] to-[#7B3DF5] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                    }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {visibleExams.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center space-y-3 shadow-[0_2px_10px_rgba(15,23,42,0.03)]">
            <div className="w-16 h-16 rounded-2xl bg-[#F3EEFF] text-[#5B3DF5] flex items-center justify-center mx-auto">
              <GraduationCap className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-black text-slate-900">No Exams Found</h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Published CBT online tests assigned to your class will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {visibleExams.map((exam: any) => {
              const hasSubmitted = !!exam.submission;
              const isResumable = !!exam.hasActiveSession && !hasSubmitted;
              const canRetake = exam.allowRetake !== false;
              const scheduleWin = getExamScheduleWindow(exam, nowMs);
              const isBlockedBySchedule = !isResumable && (scheduleWin.status === 'UPCOMING' || scheduleWin.status === 'ENDED');

              return (
                <div key={exam.id} className="bg-white p-6 rounded-2xl border border-slate-200/80 shadow-[0_2px_10px_rgba(15,23,42,0.03)] hover:shadow-md transition flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-3 gap-2">
                      <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#F3EEFF] text-[#5B3DF5] border border-[#DDD4FE]">
                        {exam.subject?.name || 'Online CBT'}
                      </span>
                      {hasSubmitted ? (
                        <span className="px-2.5 py-1 rounded-full bg-[#EAFAEE] text-[#16A34A] border border-[#CBEFD6] text-[11px] font-black flex items-center gap-1">
                          <CheckCircle2 size={13} /> Scored: {exam.submission.marksObtained} / {exam.totalMarks}
                        </span>
                      ) : isResumable ? (
                        <span className="px-2.5 py-1 rounded-full bg-[#FFF4E5] text-[#D97706] border border-[#FDE2BA] text-[11px] font-black flex items-center gap-1 animate-pulse">
                          <Clock size={13} /> In Progress (Resume)
                        </span>
                      ) : scheduleWin.status === 'UPCOMING' ? (
                        <span className="px-2.5 py-1 rounded-full bg-[#FFF4E5] text-[#D97706] border border-[#FDE2BA] text-[11px] font-black flex items-center gap-1">
                          <Calendar size={13} /> {scheduleWin.label}
                        </span>
                      ) : scheduleWin.status === 'ENDED' ? (
                        <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-[11px] font-black flex items-center gap-1">
                          <Clock size={13} /> Exam Closed
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full bg-[#EAF3FF] text-[#2563EB] border border-[#D4E6FF] text-[11px] font-black flex items-center gap-1">
                          <Radio size={13} /> {scheduleWin.label}
                        </span>
                      )}
                    </div>

                    <h3 className="text-lg font-black text-slate-900">{exam.title}</h3>

                    <div className="grid grid-cols-4 gap-2 my-4 p-3 rounded-xl bg-[#F8FAFD] border border-slate-200/70 text-center text-xs">
                      <div>
                        <span className="text-[10px] text-slate-400 font-bold uppercase">Questions</span>
                        <p className="font-black text-slate-900">{exam.questionsCount || 0}</p>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 font-bold uppercase">Duration</span>
                        <p className="font-black text-slate-900">{exam.duration}m</p>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 font-bold uppercase">Total Marks</span>
                        <p className="font-black text-[#5B3DF5]">{exam.totalMarks}</p>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 font-bold uppercase">Negative</span>
                        <p className={`font-black ${Number(exam.negativeMarks) > 0 ? 'text-[#E11D48]' : 'text-[#16A34A]'}`}>
                          {Number(exam.negativeMarks) > 0 ? `-${exam.negativeMarks}` : '0'}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-2">
                    {hasSubmitted ? (
                      <>
                        {exam.resultsPublished === true && (
                          <button
                            onClick={() => navigate(`/competitive-exam-result/${exam.id}?submissionId=${exam.submission.id}`)}
                            className="flex-1 py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#5B3DF5] to-[#7B3DF5] hover:opacity-95 text-white font-extrabold text-xs shadow-sm transition flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Award size={15} /> View Scorecard
                          </button>
                        )}
                        <button
                          onClick={() => navigate(`/competitive-exam-leaderboard/${exam.id}`)}
                          className="py-2.5 px-3.5 rounded-xl bg-[#FFF4E5] hover:bg-[#FFE9CC] text-[#D97706] border border-[#FDE2BA] font-extrabold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Trophy size={14} /> Ranks
                        </button>
                        {canRetake && !isBlockedBySchedule && (
                          <button
                            onClick={() => navigate(`/take-competitive-exam/${exam.id}`)}
                            className="py-2.5 px-3.5 rounded-xl bg-[#EAF3FF] hover:bg-[#DCEAFE] text-[#2563EB] border border-[#D4E6FF] font-extrabold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Play size={13} /> Retake
                          </button>
                        )}
                      </>
                    ) : isBlockedBySchedule ? (
                      <button
                        disabled
                        className="w-full py-3 rounded-xl bg-slate-100 text-slate-500 border border-slate-200 font-black text-xs flex items-center justify-center gap-2 cursor-not-allowed"
                      >
                        <Clock size={14} /> {scheduleWin.status === 'UPCOMING' ? `Scheduled: ${scheduleWin.label}` : 'Exam Submission Window Closed'}
                      </button>
                    ) : (
                      <button
                        onClick={() => navigate(`/take-competitive-exam/${exam.id}`)}
                        className="w-full py-3 rounded-xl bg-gradient-to-r from-[#5B3DF5] to-[#7B3DF5] hover:opacity-95 text-white font-black text-xs shadow-sm transition flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Play size={15} className="fill-white" /> {isResumable ? 'Resume Active CBT Exam' : 'Start CBT Online Exam'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// AI QUESTION GENERATOR MODAL
// ═══════════════════════════════════════════════════════════════

const AiQuestionGeneratorModal = ({ exam, onClose, onGenerated }: any) => {
  const [chapter, setChapter] = useState('Kinematics & Laws of Motion');
  const [difficulty, setDifficulty] = useState('MEDIUM');
  const [count, setCount] = useState(5);
  const [loading, setLoading] = useState(false);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post(`/api/competitive-exams/${exam.id}/generate-ai`, {
        prompt: `Create high-quality competitive multiple choice questions for ${chapter}`,
        chapterName: chapter,
        difficulty: difficulty,
        count: count
      });
      toast.success(`Generated ${count} AI questions successfully!`);
      onGenerated();
    } catch (err: any) {
      toast.error('AI generation error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200">
        <div className="bg-gradient-to-r from-indigo-900 to-purple-900 text-white p-6 flex justify-between items-center">
          <div>
            <h3 className="text-lg font-black flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-300" /> AI Question Generator
            </h3>
            <p className="text-xs text-indigo-200 mt-0.5">{exam.title}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full cursor-pointer">
            <XCircle size={22} />
          </button>
        </div>

        <form onSubmit={handleGenerate} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Chapter / Topic</label>
            <input
              type="text"
              value={chapter}
              onChange={e => setChapter(e.target.value)}
              className="w-full border border-slate-200 rounded-xl p-3 text-sm font-bold text-slate-800 outline-none focus:border-indigo-500"
              placeholder="e.g. Chemical Bonding, Newton's Laws"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Difficulty</label>
              <select
                value={difficulty}
                onChange={e => setDifficulty(e.target.value)}
                className="w-full border border-slate-200 rounded-xl p-2.5 text-sm font-semibold bg-white outline-none focus:border-indigo-500"
              >
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium (JEE Level)</option>
                <option value="HARD">Hard (Advanced)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase mb-1">Number of Questions</label>
              <select
                value={count}
                onChange={e => setCount(Number(e.target.value))}
                className="w-full border border-slate-200 rounded-xl p-2.5 text-sm font-semibold bg-white outline-none focus:border-indigo-500"
              >
                <option value={3}>3 Questions</option>
                <option value={5}>5 Questions</option>
                <option value={10}>10 Questions</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 rounded-xl font-extrabold text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 shadow-md transition cursor-pointer disabled:opacity-50 flex items-center gap-2"
            >
              {loading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" /> Synthesizing...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-amber-300" /> Generate Questions
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// DEDICATED AI TEXT PARSER VIEW (FULL PAGE EXAM DIGITIZER)
// ═══════════════════════════════════════════════════════════════

const DedicatedAiParserView = ({ exam, onBack, onParsedAndAdded }: any) => {
  const [rawText, setRawText] = useState('');
  const [chapterHint, setChapterHint] = useState(exam?.subject?.name || 'General');
  const [defaultMarks, setDefaultMarks] = useState(4);
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [parsedQuestions, setParsedQuestions] = useState<any[]>([]);

  const handleParseText = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rawText.trim()) {
      toast.error('Please paste your exam questions text');
      return;
    }

    setParsing(true);
    try {
      const res = await api.post(`/api/competitive-exams/${exam.id}/ai-parse-text`, {
        rawText,
        defaultMarks: Number(defaultMarks) || 4,
        chapterName: chapterHint,
        previewOnly: true,
      });

      const extracted = res.data?.questions || [];
      if (extracted.length === 0) {
        toast.error('No questions detected. Please verify your text format.');
      } else {
        setParsedQuestions(extracted);
        toast.success(`Successfully extracted ${extracted.length} questions!`);
      }
    } catch (err: any) {
      console.error('AI text parse error:', err);
      toast.error(err.response?.data?.message || 'Failed to parse text questions.');
    } finally {
      setParsing(false);
    }
  };

  const handleSaveToExam = async () => {
    if (parsedQuestions.length === 0) return;
    setSaving(true);
    try {
      await api.post(`/api/competitive-exams/${exam.id}/bulk-add-questions`, {
        questions: parsedQuestions,
      });
      toast.success(`Successfully added ${parsedQuestions.length} questions to exam!`);
      onParsedAndAdded();
    } catch (err: any) {
      console.error('Bulk save error:', err);
      toast.error(err.response?.data?.message || 'Failed to save questions to exam.');
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveParsedQuestion = (indexToRemove: number) => {
    setParsedQuestions(prev => prev.filter((_, idx) => idx !== indexToRemove));
  };

  const handleOptionChange = (qIndex: number, newCorrectAnswer: string) => {
    setParsedQuestions(prev => prev.map((q, idx) => idx === qIndex ? { ...q, correctAnswer: newCorrectAnswer } : q));
  };

  return (
    <div className="space-y-6 animate-fadeIn pb-12">
      {/* Top Header Navigation */}
      <div className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition flex items-center gap-2 font-bold text-xs cursor-pointer shadow-xs"
            title="Return to Question Bank"
          >
            <ArrowLeft size={16} /> Back to Question Bank
          </button>
          <div>
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <FileText className="w-5 h-5 text-emerald-600" />
              <span>Smart Exam Text Parser & Digitizer</span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold">
                {exam?.title}
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Paste full exam papers from Word, PDF, or text notes • Automatic KaTeX formulas & 4 options extraction
            </p>
          </div>
        </div>

        {parsedQuestions.length > 0 && (
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setParsedQuestions([])}
              className="px-4 py-2.5 rounded-xl font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition text-xs cursor-pointer"
            >
              Paste Different Text
            </button>
            <button
              onClick={handleSaveToExam}
              disabled={saving}
              className="px-6 py-2.5 rounded-xl font-black text-white bg-emerald-600 hover:bg-emerald-700 shadow-md transition cursor-pointer disabled:opacity-50 flex items-center gap-2 text-xs"
            >
              {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 size={16} />}
              Confirm & Save All ({parsedQuestions.length}) Questions
            </button>
          </div>
        )}
      </div>

      {parsedQuestions.length === 0 ? (
        /* Large Full-Page Input Form */
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
          <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-5 text-xs text-emerald-900">
            <p className="font-black flex items-center gap-2 text-emerald-800 text-sm mb-1.5">
              💡 How it works:
            </p>
            <p className="leading-relaxed">
              Paste raw exam questions from Word, PDF, or text notes. The AI engine automatically recognizes math equations ($LaTeX$), organizes 4 options (A, B, C, D), and detects answer keys in seconds.
            </p>
          </div>

          <form onSubmit={handleParseText} className="space-y-6">
            <div>
              <label className="block text-xs font-black text-slate-900 uppercase mb-2 flex items-center justify-between">
                <span>Paste Exam Questions Text Here *</span>
                <span className="text-[11px] text-slate-400 font-bold">Supports 20+ Questions & Math Formulas with $...$</span>
              </label>
              <textarea
                value={rawText}
                onChange={e => setRawText(e.target.value)}
                rows={14}
                className="w-full border border-slate-200 rounded-2xl p-4 text-xs sm:text-sm font-mono text-slate-800 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 bg-slate-50 focus:bg-white transition leading-relaxed shadow-xs"
                placeholder={`Example format:\n\n1. A particle starts from rest and moves with acceleration a = 4 m/s². What is its velocity after 5 seconds?\n(A) 20 m/s\n(B) 25 m/s\n(C) 15 m/s\n(D) 10 m/s\nAns: A\n\n2. If $f(x) = x^2 + 2x$, what is the derivative $f'(x)$?\nA) $2x + 2$\nB) $x^2$\nC) $2x$\nD) $x + 2$\nCorrect: A`}
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
                  Subject / Chapter Section Hint
                </label>
                <input
                  type="text"
                  value={chapterHint}
                  onChange={e => setChapterHint(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl p-3 text-xs sm:text-sm font-bold text-slate-800 outline-none focus:border-emerald-500 bg-slate-50 focus:bg-white"
                  placeholder="e.g. Mathematics / Calculus or Physics"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase mb-1.5">
                  Default Marks per Question
                </label>
                <input
                  type="number"
                  value={defaultMarks}
                  onChange={e => setDefaultMarks(Number(e.target.value))}
                  className="w-full border border-slate-200 rounded-xl p-3 text-xs sm:text-sm font-bold text-slate-800 outline-none focus:border-emerald-500 bg-white"
                  min={1}
                  max={20}
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={onBack}
                className="px-5 py-3 rounded-xl font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 transition cursor-pointer text-xs"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={parsing || !rawText.trim()}
                className="px-8 py-3 rounded-xl font-black text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 shadow-md transition cursor-pointer disabled:opacity-50 flex items-center gap-2 text-xs hover:scale-105"
              >
                {parsing ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" /> AI Digitizing Questions...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-amber-300" /> Parse Questions with AI
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      ) : (
        /* Parsed Questions Full Review Area */
        <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl">
            <div>
              <h4 className="text-sm font-black text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                Review & Confirm: {parsedQuestions.length} Questions Extracted
              </h4>
              <p className="text-xs text-emerald-700 mt-0.5">
                Review questions and options below. You can customize the correct answer or remove questions before importing into Question Bank.
              </p>
            </div>
            <button
              onClick={() => setParsedQuestions([])}
              className="px-3.5 py-1.5 rounded-xl border border-emerald-300 text-emerald-800 hover:bg-emerald-100 text-xs font-bold transition cursor-pointer"
            >
              Paste Different Text
            </button>
          </div>

          <div className="space-y-4">
            {parsedQuestions.map((q, idx) => {
              const opts: string[] = Array.isArray(q.options) ? q.options : ['A', 'B', 'C', 'D'];
              return (
                <div key={idx} className="bg-slate-50 border border-slate-200 rounded-2xl p-5 hover:border-emerald-300 transition relative">
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-xl bg-slate-900 text-white font-black text-xs flex items-center justify-center shrink-0">
                        #{idx + 1}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-700 font-bold text-[10px] uppercase">
                        {q.chapterName || 'General'}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-bold text-[10px]">
                        +{q.marks || 4} Marks
                      </span>
                    </div>
                    <button
                      onClick={() => handleRemoveParsedQuestion(idx)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                      title="Remove this question"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>

                  <div className="text-sm font-bold text-slate-800 leading-relaxed mb-3">
                    <LatexRenderer text={q.questionText} />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    {opts.map((opt, oIdx) => {
                      const optLabel = String.fromCharCode(65 + oIdx);
                      const isCorrect = q.correctAnswer === opt;
                      return (
                        <div
                          key={oIdx}
                          className={`p-2.5 rounded-xl border flex items-start gap-2 ${isCorrect
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-950 font-bold'
                            : 'bg-white border-slate-200 text-slate-700'
                            }`}
                        >
                          <span className={`w-5 h-5 rounded-md text-[10px] font-black flex items-center justify-center shrink-0 ${isCorrect ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-600'
                            }`}>
                            {optLabel}
                          </span>
                          <div className="flex-1">
                            <LatexRenderer text={opt} />
                          </div>
                          {isCorrect && (
                            <span className="text-[10px] font-black uppercase text-emerald-700 flex items-center gap-0.5 shrink-0">
                              <Check size={12} /> Correct
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-200 flex items-center justify-between text-xs">
                    <span className="text-slate-500 font-semibold">Change Correct Answer:</span>
                    <select
                      value={q.correctAnswer}
                      onChange={e => handleOptionChange(idx, e.target.value)}
                      className="p-1.5 bg-white border border-slate-300 rounded-lg font-bold text-slate-800 text-xs outline-none focus:border-emerald-500"
                    >
                      {opts.map((opt, oIdx) => (
                        <option key={oIdx} value={opt}>
                          Option ({String.fromCharCode(65 + oIdx)}): {opt.length > 30 ? opt.substring(0, 30) + '...' : opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl flex justify-between items-center">
            <button
              onClick={() => setParsedQuestions([])}
              className="px-4 py-2.5 rounded-xl font-bold text-slate-600 hover:bg-slate-200 transition text-xs cursor-pointer"
            >
              Cancel & Start Over
            </button>
            <button
              onClick={handleSaveToExam}
              disabled={saving}
              className="px-8 py-3 rounded-xl font-black text-white bg-emerald-600 hover:bg-emerald-700 shadow-md transition cursor-pointer disabled:opacity-50 flex items-center gap-2 text-xs"
            >
              {saving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <CheckCircle2 size={16} />}
              Confirm & Save All ({parsedQuestions.length}) Questions
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// EXCEL / CSV BULK QUESTION IMPORT MODAL
// ═══════════════════════════════════════════════════════════════

const ExcelBulkImportModal: React.FC<{ onClose: () => void; onSaved: () => void }> = ({ onClose, onSaved }) => {
  const [rows, setRows] = useState<any[]>([]);
  const [fileName, setFileName] = useState('');
  const [saving, setSaving] = useState(false);

  const handleDownloadSample = () => {
    const sample = [
      {
        Category: 'JEE',
        Subject: 'Mathematics',
        Topic: 'Quadratic Equations',
        Question: 'If $x^2 - 5x + 6 = 0$, what are the roots?',
        'Option A': '2, 3',
        'Option B': '1, 6',
        'Option C': '-2, -3',
        'Option D': '3, 4',
        'Correct Answer': 'A',
        Difficulty: 'EASY',
        Explanation: 'Factoring gives $(x-2)(x-3)=0$.'
      },
      {
        Category: 'NEET',
        Subject: 'Biology',
        Topic: 'Cell Biology',
        Question: 'Which organelle is known as the powerhouse of the cell?',
        'Option A': 'Ribosome',
        'Option B': 'Mitochondria',
        'Option C': 'Golgi Body',
        'Option D': 'Nucleus',
        'Correct Answer': 'B',
        Difficulty: 'EASY',
        Explanation: 'Mitochondria produces ATP through cellular respiration.'
      }
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Questions');
    XLSX.writeFile(wb, 'Online_Exam_Question_Bank_Template.xlsx');
    toast.success('Sample Excel template downloaded!');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const jsonRows: any[] = XLSX.utils.sheet_to_json(ws);
        const mapped = jsonRows.map((r) => {
          const opts = [
            String(r['Option A'] ?? r.optionA ?? '').trim(),
            String(r['Option B'] ?? r.optionB ?? '').trim(),
            String(r['Option C'] ?? r.optionC ?? '').trim(),
            String(r['Option D'] ?? r.optionD ?? '').trim(),
          ];
          const rawAns = String(r['Correct Answer'] ?? r.correctAnswer ?? 'A').trim();
          let correctAnswer = rawAns;
          const idxMap: Record<string, number> = { A: 0, B: 1, C: 2, D: 3 };
          if (idxMap[rawAns.toUpperCase()] !== undefined && opts[idxMap[rawAns.toUpperCase()]]) {
            correctAnswer = opts[idxMap[rawAns.toUpperCase()]];
          }
          return {
            category: String(r.Category ?? r.category ?? 'GENERAL').toUpperCase(),
            subjectName: String(r.Subject ?? r.subjectName ?? 'General').trim(),
            topicName: String(r.Topic ?? r.topicName ?? 'General').trim(),
            chapterName: `${String(r.Subject ?? r.subjectName ?? 'General').trim()}: ${String(r.Topic ?? r.topicName ?? 'General').trim()}`,
            questionText: String(r.Question ?? r.questionText ?? '').trim(),
            options: opts,
            correctAnswer,
            difficulty: String(r.Difficulty ?? r.difficulty ?? 'MEDIUM').toUpperCase(),
            marks: 4,
            negativeMarks: 0,
            explanation: String(r.Explanation ?? r.explanation ?? '').trim() || null,
          };
        }).filter((q) => q.questionText);
        setRows(mapped);
        if (mapped.length === 0) toast.error('No valid questions found in file');
        else toast.success(`Loaded ${mapped.length} questions from Excel!`);
      } catch (err) {
        toast.error('Failed to read Excel/CSV file');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleSaveAll = async () => {
    if (rows.length === 0) return;
    setSaving(true);
    try {
      await api.post('/api/master-questions/bulk', { questions: rows });
      toast.success(`Imported ${rows.length} questions permanently to Question Bank!`);
      onSaved();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Bulk import failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
        <div className="p-5 bg-gradient-to-r from-amber-500 to-orange-500 text-white flex justify-between items-center">
          <div>
            <h3 className="text-lg font-black flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5" /> Bulk Import Questions (Excel / CSV)
            </h3>
            <p className="text-xs text-amber-100 mt-0.5">Upload 100–1000+ Subject & Topic-wise MCQs directly into PostgreSQL</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-full cursor-pointer"><X size={20} /></button>
        </div>

        <div className="p-6 space-y-5 overflow-y-auto flex-1">
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-black text-amber-900">Step 1: Download Sample Excel Template</p>
              <p className="text-[11px] text-amber-700 mt-0.5">Columns: Category, Subject, Topic, Question, Option A-D, Correct Answer, Difficulty, Explanation (Marks & Negative Marks are configured when creating an Exam)</p>
            </div>
            <button
              type="button"
              onClick={handleDownloadSample}
              className="px-4 py-2 rounded-xl bg-white hover:bg-amber-100 text-amber-800 border border-amber-300 text-xs font-black flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Download size={14} /> Download Template (.xlsx)
            </button>
          </div>

          <div>
            <label className="block text-xs font-black text-slate-700 uppercase mb-2">Step 2: Upload Filled Excel / CSV File</label>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleFileChange}
              className="w-full p-4 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer hover:border-indigo-400"
            />
            {fileName && <p className="text-xs text-indigo-600 font-bold mt-1.5">Selected: {fileName} ({rows.length} questions)</p>}
          </div>

          {rows.length > 0 && (
            <div className="space-y-2 max-h-60 overflow-y-auto border border-slate-200 rounded-2xl p-3 bg-slate-50">
              {rows.slice(0, 15).map((r, i) => (
                <div key={i} className="p-2.5 bg-white rounded-xl border border-slate-200 text-xs flex items-center justify-between gap-2">
                  <div className="truncate font-bold text-slate-800">
                    <span className="text-indigo-600 mr-1.5">#{i + 1}</span>
                    [{r.subjectName} / {r.topicName}] {r.questionText}
                  </div>
                  <span className="text-[10px] font-black px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 shrink-0">{r.difficulty}</span>
                </div>
              ))}
              {rows.length > 15 && <p className="text-center text-[11px] font-bold text-slate-500">...and {rows.length - 15} more questions</p>}
            </div>
          )}
        </div>

        <div className="p-4 bg-white border-t border-slate-200 flex justify-end gap-2">
          <button onClick={onClose} className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold cursor-pointer">Cancel</button>
          <button
            onClick={handleSaveAll}
            disabled={saving || rows.length === 0}
            className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black cursor-pointer disabled:opacity-50"
          >
            {saving ? 'Importing...' : `Import (${rows.length}) Questions to DB`}
          </button>
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// ONLINE EXAM REPORTS & ANALYTICS TAB
// ═══════════════════════════════════════════════════════════════

const OnlineExamReportsTab: React.FC<{ exams: any[]; masterQuestionCount: number; navigate: any }> = ({
  exams,
  masterQuestionCount,
  navigate,
}) => {
  const [itemAnalysisExam, setItemAnalysisExam] = useState<any>(null);
  const [itemAnalysisData, setItemAnalysisData] = useState<any>(null);
  const [loadingItemAnalysis, setLoadingItemAnalysis] = useState(false);

  const handleOpenItemAnalysis = async (row: any) => {
    setItemAnalysisExam(row);
    setItemAnalysisData(null);
    setLoadingItemAnalysis(true);
    try {
      const res = await api.get(`/api/competitive-exams/${row.id}/item-analysis`);
      setItemAnalysisData(res.data?.data || null);
    } catch {
      toast.error('Failed to load question-wise item analysis');
      setItemAnalysisExam(null);
    } finally {
      setLoadingItemAnalysis(false);
    }
  };
  const reportRows = useMemo(() => {
    return exams.map((ex: any) => {
      const subs: any[] = ex.submissions || [];
      const count = subs.length;
      const totalMarks = ex.totalMarks || 100;
      const passMarks = ex.passMarks || Math.round(totalMarks * 0.35);
      const passed = subs.filter((s: any) => (s.marksObtained || 0) >= passMarks).length;
      const avg = count > 0 ? Math.round(subs.reduce((a: number, s: any) => a + (s.marksObtained || 0), 0) / count) : 0;
      const highest = count > 0 ? Math.max(...subs.map((s: any) => s.marksObtained || 0)) : 0;
      const passRate = count > 0 ? Math.round((passed / count) * 100) : 0;
      return {
        id: ex.id,
        title: ex.title,
        className: ex.class?.name || 'All',
        questionsCount: ex._count?.questions || ex.questions?.length || 0,
        attempts: count,
        passed,
        passRate,
        avgScore: avg,
        highestScore: highest,
        totalMarks,
      };
    });
  }, [exams]);

  const handleExportExcel = () => {
    if (reportRows.length === 0) {
      toast.error('No exam data to export');
      return;
    }
    const ws = XLSX.utils.json_to_sheet(reportRows.map((r) => ({
      'Exam Title': r.title,
      'Class': r.className,
      'Questions': r.questionsCount,
      'Total Attempts': r.attempts,
      'Passed': r.passed,
      'Pass Rate %': `${r.passRate}%`,
      'Average Score': `${r.avgScore} / ${r.totalMarks}`,
      'Highest Score': `${r.highestScore} / ${r.totalMarks}`,
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Exam_Reports');
    XLSX.writeFile(wb, `Online_Exam_Reports_${new Date().toISOString().split('T')[0]}.xlsx`);
    toast.success('Report exported to Excel!');
  };

  const totalReportAttempts = reportRows.reduce((a, r) => a + r.attempts, 0);
  const avgReportPassRate = reportRows.length > 0 ? Math.round(reportRows.reduce((a, r) => a + r.passRate, 0) / reportRows.length) : 0;

  return (
    <div className="space-y-5">
      {/* Unified Pastel Reports Header */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3.5">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-xl px-4 py-3 bg-gradient-to-r from-[#5B3DF5] to-[#7B3DF5] text-white shadow-sm flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
              <FileBarChart2 className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-black leading-tight">{reportRows.length}</div>
              <div className="text-[11px] font-semibold text-indigo-100">Total Exam Reports</div>
            </div>
          </div>

          <div className="rounded-xl px-4 py-3 bg-[#EAF3FF] border border-[#D4E6FF] flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#D7E8FF] text-[#2563EB] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">{totalReportAttempts}</div>
              <div className="text-[11px] font-semibold text-slate-600">Total Submissions</div>
            </div>
          </div>

          <div className="rounded-xl px-4 py-3 bg-[#EAFAEE] border border-[#CBEFD6] flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#D1F4DC] text-[#16A34A] flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">{avgReportPassRate}%</div>
              <div className="text-[11px] font-bold text-[#16A34A]">Average Pass Rate</div>
            </div>
          </div>

          <div className="rounded-xl px-4 py-3 bg-[#FFF4E5] border border-[#FDE2BA] flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFE7C4] text-[#D97706] flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">{masterQuestionCount}</div>
              <div className="text-[11px] font-semibold text-slate-600">Question Bank Coverage</div>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-0.5">
          <div>
            <h2 className="text-sm sm:text-base font-black text-slate-900">Performance Reports & Analytics</h2>
            <p className="text-xs text-slate-500">
              Exam-wise pass percentage, average & highest scores
            </p>
          </div>
          <button
            onClick={handleExportExcel}
            className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#5B3DF5] to-[#7B3DF5] hover:opacity-95 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer transition shrink-0"
          >
            <Download size={15} /> Export Report (.xlsx)
          </button>
        </div>
      </div>

      <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
        {reportRows.length === 0 ? (
          <div className="p-12 text-center text-xs font-bold text-slate-500">
            No exams created yet. Create an exam and collect student submissions to view analytics reports.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-black uppercase text-[10.5px] tracking-wider">
                  <th className="py-3.5 px-5">Exam Title</th>
                  <th className="py-3.5 px-4 text-center">Class</th>
                  <th className="py-3.5 px-4 text-center">Questions</th>
                  <th className="py-3.5 px-4 text-center">Attempts</th>
                  <th className="py-3.5 px-4 text-center">Pass Rate</th>
                  <th className="py-3.5 px-4 text-center">Avg Score</th>
                  <th className="py-3.5 px-4 text-center">Highest</th>
                  <th className="py-3.5 px-4 text-right">Analytics &amp; Ranks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reportRows.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="py-3.5 px-5 font-black text-slate-900">{r.title}</td>
                    <td className="py-3.5 px-4 text-center font-bold text-slate-600">{r.className}</td>
                    <td className="py-3.5 px-4 text-center font-bold text-indigo-600">{r.questionsCount}</td>
                    <td className="py-3.5 px-4 text-center font-bold text-slate-800">{r.attempts}</td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-black">
                        {r.passRate}%
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center font-bold text-slate-700">{r.avgScore} / {r.totalMarks}</td>
                    <td className="py-3.5 px-4 text-center font-black text-amber-600">{r.highestScore}</td>
                    <td className="py-3.5 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => handleOpenItemAnalysis(r)}
                          className="px-3 py-1.5 rounded-lg bg-[#EAF3FF] hover:bg-[#DCEAFE] text-[#2563EB] font-bold text-xs cursor-pointer"
                        >
                          Item Analysis
                        </button>
                        <button
                          onClick={() => navigate(`/competitive-exam-leaderboard/${r.id}`)}
                          className="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs cursor-pointer"
                        >
                          View Ranks →
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Question-Wise Item Analysis Modal */}
      {itemAnalysisExam && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-4xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-base font-black text-slate-900">Question-Wise Item Analysis</h3>
                <p className="text-xs font-semibold text-slate-500">
                  {itemAnalysisExam.title} • {itemAnalysisData?.exam?.totalSubmissions ?? itemAnalysisExam.attempts} Submission(s) • Avg Accuracy: {itemAnalysisData?.exam?.avgAccuracyPct ?? 0}%
                </p>
              </div>
              <button
                type="button"
                onClick={() => setItemAnalysisExam(null)}
                className="p-2 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-3 bg-[#F8FAFC]">
              {loadingItemAnalysis ? (
                <div className="py-16 text-center text-xs font-bold text-slate-500">
                  Computing question-level accuracy &amp; distractor distribution...
                </div>
              ) : !itemAnalysisData?.items?.length ? (
                <div className="py-16 text-center text-xs font-bold text-slate-500">
                  No question items found for this exam.
                </div>
              ) : (
                itemAnalysisData.items.map((it: any) => (
                  <div key={it.id} className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3 shadow-2xs">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-[#5B3DF5] to-[#7B3DF5] text-white font-black text-xs">
                          Q{it.questionNumber}
                        </span>
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-black uppercase">
                          {it.questionType}
                        </span>
                        {it.chapterName && (
                          <span className="px-2 py-0.5 rounded-md bg-[#EAF3FF] text-[#2563EB] text-[10px] font-bold">
                            {it.chapterName}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] font-black">
                        <span className={`px-2.5 py-1 rounded-lg border ${it.accuracyPct >= 70
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : it.accuracyPct >= 40
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}>
                          Accuracy: {it.accuracyPct}%
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                          Error: {it.errorRatePct}%
                        </span>
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">
                          Avg Time: {it.avgTimeSeconds}s
                        </span>
                      </div>
                    </div>

                    <div className="text-xs font-bold text-slate-900 leading-relaxed">
                      <LatexRenderer text={it.questionText} />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 text-[11px] font-bold">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">Correct: {it.correctCount}</span>
                        {it.partialCount > 0 && <span className="text-amber-700 bg-amber-50 px-2 py-0.5 rounded">Partial: {it.partialCount}</span>}
                        <span className="text-rose-700 bg-rose-50 px-2 py-0.5 rounded">Wrong: {it.incorrectCount}</span>
                        <span className="text-slate-600 bg-slate-100 px-2 py-0.5 rounded">Skipped: {it.skippedCount}</span>
                      </div>

                      {Array.isArray(it.optionDistribution) && it.optionDistribution.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-slate-400 uppercase text-[10px] font-black">Responses:</span>
                          {it.optionDistribution.map((od: any) => (
                            <span key={od.option} className="px-2 py-0.5 rounded bg-slate-50 border border-slate-200 text-slate-700 font-bold">
                              {od.option}: {od.percentage}% ({od.count})
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="px-6 py-4 bg-white border-t border-slate-200 flex justify-end shrink-0">
              <button
                type="button"
                onClick={() => setItemAnalysisExam(null)}
                className="px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// EDIT COMPETITIVE EXAM MODAL (LIGHT THEME)
// ═══════════════════════════════════════════════════════════════

const EditCompetitiveExamModal = ({ exam, onClose, onSaved }: { exam: any; onClose: () => void; onSaved: () => void }) => {
  const toLocalDateTimeInput = (dt?: string | Date | null) => {
    if (!dt) return '';
    const d = new Date(dt);
    if (isNaN(d.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  };

  const [title, setTitle] = useState(exam?.title || '');
  const [duration, setDuration] = useState<number>(Number(exam?.duration) || 120);
  const [totalMarks, setTotalMarks] = useState<number>(Number(exam?.totalMarks) || 100);
  const [passMarks, setPassMarks] = useState<number>(Number(exam?.passMarks) || 35);
  const [marksPerQuestion, setMarksPerQuestion] = useState<number>(Number(exam?.marksPerQuestion) || 4);
  const [negativeMarks, setNegativeMarks] = useState<number>(Number(exam?.negativeMarks) || 0);
  const [startTime, setStartTime] = useState(toLocalDateTimeInput(exam?.startTime));
  const [endTime, setEndTime] = useState(toLocalDateTimeInput(exam?.endTime));
  const [isPublished, setIsPublished] = useState(exam?.isPublished !== false);
  const [allowRetake, setAllowRetake] = useState(exam?.allowRetake !== false);
  const [shuffleQuestions, setShuffleQuestions] = useState(Boolean(exam?.shuffleQuestions));
  const [resultsPublished, setResultsPublished] = useState(exam?.resultsPublished === true);
  const [answerKeyPublished, setAnswerKeyPublished] = useState(exam?.answerKeyPublished !== false);
  const [strictLockMode, setStrictLockMode] = useState(Boolean(exam?.strictLockMode));
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error('Exam title is required');
      return;
    }
    setSaving(true);
    try {
      await api.put(`/api/competitive-exams/${exam.id}`, {
        title: title.trim(),
        duration: Number(duration) || 120,
        totalMarks: Number(totalMarks) || 100,
        passMarks: Number(passMarks) || 0,
        marksPerQuestion: Number(marksPerQuestion) || 4,
        negativeMarks: Number(negativeMarks) || 0,
        startTime: startTime ? new Date(startTime).toISOString() : undefined,
        endTime: endTime ? new Date(endTime).toISOString() : undefined,
        isPublished,
        allowRetake,
        shuffleQuestions,
        resultsPublished,
        answerKeyPublished,
        strictLockMode,
      });
      toast.success('Exam settings updated successfully!');
      onSaved();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update exam settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[200] bg-slate-200/75 backdrop-blur-xs flex items-center justify-center p-3 md:p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-[#5B3DF5] to-[#7B3DF5] text-white flex justify-between items-center shrink-0">
          <div>
            <h3 className="text-base md:text-lg font-black flex items-center gap-2">
              <Edit className="w-5 h-5" /> Edit Online Exam Settings
            </h3>
            <p className="text-xs text-indigo-100 mt-0.5 truncate max-w-md">{exam?.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 hover:bg-white/20 rounded-full transition text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSave} className="p-5 md:p-6 space-y-4 overflow-y-auto flex-1 custom-scrollbar">
          <div>
            <label className="block text-xs font-extrabold text-slate-700 mb-1">Exam Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-[#5B3DF5] text-sm font-bold text-slate-900 outline-none"
              required
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Duration (Mins)</label>
              <input
                type="number"
                min={5}
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white text-sm font-bold text-slate-900 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Total Marks</label>
              <input
                type="number"
                min={1}
                value={totalMarks}
                onChange={(e) => setTotalMarks(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white text-sm font-bold text-slate-900 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Pass Marks</label>
              <input
                type="number"
                min={0}
                value={passMarks}
                onChange={(e) => setPassMarks(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white text-sm font-bold text-slate-900 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Marks / Question</label>
              <input
                type="number"
                min={0.5}
                step={0.5}
                value={marksPerQuestion}
                onChange={(e) => setMarksPerQuestion(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white text-sm font-bold text-slate-900 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Negative Marks</label>
              <input
                type="number"
                min={0}
                step={0.25}
                value={negativeMarks}
                onChange={(e) => setNegativeMarks(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white text-sm font-bold text-slate-900 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">Start Date &amp; Time</label>
              <input
                type="datetime-local"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white text-xs font-bold text-slate-900 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-1">End Date &amp; Time</label>
              <input
                type="datetime-local"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 focus:bg-white text-xs font-bold text-slate-900 outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
            {[
              { label: 'Published (Live for Students)', val: isPublished, set: setIsPublished },
              { label: 'Allow Retakes', val: allowRetake, set: setAllowRetake },
              { label: 'Shuffle Question Order', val: shuffleQuestions, set: setShuffleQuestions },
              { label: 'Results Published (Visible to Students)', val: resultsPublished, set: setResultsPublished },
              { label: 'Publish Official Answer Key', val: answerKeyPublished, set: setAnswerKeyPublished },
              { label: 'Strict Lock Mode (Freeze on Tab Switch)', val: strictLockMode, set: setStrictLockMode },
            ].map((toggle) => (
              <label
                key={toggle.label}
                className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer hover:border-indigo-300"
              >
                <span className="text-xs font-bold text-slate-700">{toggle.label}</span>
                <input
                  type="checkbox"
                  checked={toggle.val}
                  onChange={(e) => toggle.set(e.target.checked)}
                  className="w-4 h-4 text-[#5B3DF5] rounded focus:ring-[#5B3DF5]"
                />
              </label>
            ))}
          </div>

          <div className="pt-4 border-t border-slate-100 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 text-xs font-bold hover:bg-slate-50 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#5B3DF5] to-[#7B3DF5] hover:opacity-95 text-white text-xs font-black shadow-sm cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// UI REUSABLE HELPERS
// ═══════════════════════════════════════════════════════════════

const TabButton = ({ active, onClick, icon, label }: any) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-2 px-5 py-2.5 rounded-xl font-extrabold text-xs transition-all whitespace-nowrap cursor-pointer ${active
      ? 'bg-indigo-600 text-white shadow-md'
      : 'bg-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-800'
      }`}
  >
    {icon} {label}
  </button>
);

// ═══════════════════════════════════════════════════════════════
// IMPORT QUESTIONS FROM SAVED OFFLINE PAPERS MODAL
// ═══════════════════════════════════════════════════════════════

const ImportSavedPaperModal = ({ exam, onClose, onImported }: { exam: any; onClose: () => void; onImported: () => void }) => {
  const [papers, setPapers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [importingId, setImportingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    setLoading(true);
    api.get('/api/generated-papers')
      .then((res) => setPapers(Array.isArray(res.data) ? res.data : (res.data?.data || [])))
      .catch(() => toast.error('Failed to load saved papers'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = papers.filter((p) => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return true;
    return (
      String(p.examName || '').toLowerCase().includes(q) ||
      String(p.examSubject || '').toLowerCase().includes(q) ||
      String(p.examClass || '').toLowerCase().includes(q)
    );
  });

  const handleImport = async (paperId: string) => {
    setImportingId(paperId);
    try {
      const res = await api.post(`/api/competitive-exams/${exam.id}/import-saved-paper`, { paperId });
      toast.success(res.data?.message || 'Questions imported into exam!');
      onImported();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to import questions from saved paper');
    } finally {
      setImportingId(null);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border border-slate-200 max-w-2xl w-full max-h-[82vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#EAF3FF] text-[#2563EB] border border-[#D4E6FF] flex items-center justify-center">
              <FolderOpen size={18} />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900">Import from Saved Offline Papers</h3>
              <p className="text-xs font-semibold text-slate-500">Target Exam: {exam.title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-white border border-slate-200 text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-4 border-b border-slate-100 bg-white shrink-0">
          <div className="relative">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search saved papers by name, subject, or class..."
              className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-[#5B3DF5]"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-[#F8FAFC]">
          {loading ? (
            <div className="py-12 text-center text-xs font-bold text-slate-500">Loading saved papers...</div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-xs font-bold text-slate-500">
              No saved question papers found. Create and save one in MCQ Paper Generator first.
            </div>
          ) : (
            filtered.map((paper) => (
              <div key={paper.id} className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    <span className="px-2 py-0.5 rounded-md bg-[#EFEAFE] text-[#5B3DF5] text-[10px] font-black">
                      {paper.examSubject || 'General'}
                    </span>
                    {paper.examClass && (
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold">
                        {paper.examClass}
                      </span>
                    )}
                    {String(paper.content || '').startsWith('<!--MCQ_DATA_V2-->') && (
                      <span className="px-2 py-0.5 rounded-md bg-[#EAFAEE] text-[#15803D] text-[10px] font-extrabold">
                        MCQ Structured
                      </span>
                    )}
                  </div>
                  <h4 className="text-sm font-black text-slate-900 truncate">{paper.examName}</h4>
                  <p className="text-[11px] text-slate-500 font-semibold mt-0.5">
                    Date: {paper.examDate || '-'} • Time: {paper.time || '-'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleImport(paper.id)}
                  disabled={importingId !== null}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#5B3DF5] to-[#7B3DF5] hover:opacity-95 text-white text-xs font-extrabold shrink-0 cursor-pointer disabled:opacity-60"
                >
                  {importingId === paper.id ? 'Importing...' : 'Import Questions'}
                </button>
              </div>
            ))
          )}
        </div>

        <div className="px-6 py-4 bg-white border-t border-slate-200 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-extrabold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

type StatCardColor =
  | 'blue'
  | 'emerald'
  | 'purple'
  | 'amber'
  | 'indigo'
  | 'rose'
  | 'cyan'
  | 'violet'
  | 'teal'
  | 'orange'
  | 'pink'
  | 'slate';

interface StatCardProps {
  title: string;
  value: number | string;
  color: StatCardColor;
  icon: React.ReactNode;
  subtitle?: string;
  badgeText?: string;
  active?: boolean;
  onClick?: () => void;
}

const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  color,
  icon,
  active,
  onClick,
}) => {
  const cardThemeMap: Record<StatCardColor, string> = {
    indigo: 'bg-gradient-to-br from-white via-indigo-50/40 to-indigo-100/70 border-indigo-200/80 hover:border-indigo-400',
    blue: 'bg-gradient-to-br from-white via-blue-50/40 to-blue-100/70 border-blue-200/80 hover:border-blue-400',
    emerald: 'bg-gradient-to-br from-white via-emerald-50/40 to-emerald-100/70 border-emerald-200/80 hover:border-emerald-400',
    cyan: 'bg-gradient-to-br from-white via-cyan-50/40 to-cyan-100/70 border-cyan-200/80 hover:border-cyan-400',
    purple: 'bg-gradient-to-br from-white via-purple-50/40 to-purple-100/70 border-purple-200/80 hover:border-purple-400',
    amber: 'bg-gradient-to-br from-white via-amber-50/40 to-amber-100/70 border-amber-200/80 hover:border-amber-400',
    violet: 'bg-gradient-to-br from-white via-violet-50/40 to-violet-100/70 border-violet-200/80 hover:border-violet-400',
    teal: 'bg-gradient-to-br from-white via-teal-50/40 to-teal-100/70 border-teal-200/80 hover:border-teal-400',
    orange: 'bg-gradient-to-br from-white via-orange-50/40 to-orange-100/70 border-orange-200/80 hover:border-orange-400',
    pink: 'bg-gradient-to-br from-white via-pink-50/40 to-pink-100/70 border-pink-200/80 hover:border-pink-400',
    rose: 'bg-gradient-to-br from-white via-rose-50/40 to-rose-100/70 border-rose-200/80 hover:border-rose-400',
    slate: 'bg-gradient-to-br from-white via-sky-50/40 to-sky-100/70 border-sky-200/80 hover:border-sky-400',
  };

  const iconThemeMap: Record<StatCardColor, string> = {
    indigo: 'bg-indigo-100/80 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white',
    blue: 'bg-blue-100/80 text-blue-600 group-hover:bg-blue-600 group-hover:text-white',
    emerald: 'bg-emerald-100/80 text-emerald-600 group-hover:bg-emerald-600 group-hover:text-white',
    cyan: 'bg-cyan-100/80 text-cyan-600 group-hover:bg-cyan-600 group-hover:text-white',
    purple: 'bg-purple-100/80 text-purple-600 group-hover:bg-purple-600 group-hover:text-white',
    amber: 'bg-amber-100/80 text-amber-600 group-hover:bg-amber-600 group-hover:text-white',
    violet: 'bg-violet-100/80 text-violet-600 group-hover:bg-violet-600 group-hover:text-white',
    teal: 'bg-teal-100/80 text-teal-600 group-hover:bg-teal-600 group-hover:text-white',
    orange: 'bg-orange-100/80 text-orange-600 group-hover:bg-orange-600 group-hover:text-white',
    pink: 'bg-pink-100/80 text-pink-600 group-hover:bg-pink-600 group-hover:text-white',
    rose: 'bg-rose-100/80 text-rose-600 group-hover:bg-rose-600 group-hover:text-white',
    slate: 'bg-sky-100/80 text-sky-600 group-hover:bg-sky-600 group-hover:text-white',
  };

  return (
    <button
      type="button"
      onClick={onClick}
      className={`p-5 rounded-2xl border text-left transition-all duration-200 cursor-pointer relative overflow-hidden group w-full flex flex-col justify-between gap-4 shadow-2xs hover:shadow-md hover:-translate-y-0.5 ${cardThemeMap[color]
        } ${active ? 'ring-2 ring-indigo-500/30 shadow-md' : ''}`}
    >
      <div className="flex items-center justify-between w-full">
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors duration-200 ${iconThemeMap[color]}`}>
          {icon}
        </div>
        <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-slate-700 group-hover:translate-x-0.5 transition-all" />
      </div>

      <div className="w-full">
        <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
          {title}
        </div>
        <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-1 tracking-tight truncate">
          {value}
        </div>
      </div>
    </button>
  );
};

export default CompetitiveExamsPage;
