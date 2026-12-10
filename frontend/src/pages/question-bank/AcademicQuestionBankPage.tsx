import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Plus, Search, Filter, Trash2, Pencil, BookOpen, ChevronLeft, ChevronRight, X, Layers, FileText, Upload, LayoutDashboard, ShieldCheck, BarChart3 } from 'lucide-react';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';
import { AcademicQuestionForm, QUESTION_TYPES, EXAM_TYPES, DIFFICULTIES } from './AcademicQuestionForm';
import { MathText } from '../../components/MathText';

interface ClassObj { id: string; name: string; section: string; }
interface Subject { id: string; name: string; classId?: string; }
interface AcademicQuestion {
  id: string;
  classId: string;
  subjectId: string;
  type: string;
  examType: string;
  difficulty: string;
  marks: number;
  chapter: string | null;
  topic: string | null;
  questionText: string;
  imageUrl: string | null;
  optionsJson: string | null;
  correctAnswer: string | null;
  assertion: string | null;
  reason: string | null;
  matchRowsJson: string | null;
  passageText: string | null;
  solution: string | null;
  tags: string;
  academicYear: string | null;
  status: string;
  subject?: { name: string };
  class?: { name: string; section: string };
  createdBy?: { name: string; role: string };
  createdAt: string;
}

const typeLabel = (t: string) => QUESTION_TYPES.find((q) => q.value === t)?.label ?? t;

const diffColor: Record<string, string> = {
  EASY: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  MEDIUM: 'bg-amber-50 text-amber-700 border-amber-200',
  HARD: 'bg-rose-50 text-rose-700 border-rose-200',
};

const statusColor: Record<string, string> = {
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
};

export const AcademicQuestionBankPage: React.FC = () => {
  const [questions, setQuestions] = useState<AcademicQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const limit = 20;

  const [classes, setClasses] = useState<ClassObj[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [stats, setStats] = useState({ total: 0, byType: {} as Record<string, number>, byExam: {} as Record<string, number>, byStatus: {} as Record<string, number> });

  const [classId, setClassId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [type, setType] = useState('');
  const [examType, setExamType] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [chapter, setChapter] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [academicYear, setAcademicYear] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AcademicQuestion | null>(null);
  const [preview, setPreview] = useState<AcademicQuestion | null>(null);

  const [searchParams] = useSearchParams();
  useEffect(() => {
    const addParam = searchParams.get('add');
    const subjParam = searchParams.get('subjectId');
    if (subjParam) setSubjectId(subjParam);
    if (addParam === '1') setFormOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fetchClassesSubjects = useCallback(async () => {
    try {
      const [cRes, sRes] = await Promise.all([
        api.get('/api/classes?limit=5000'),
        api.get('/api/subjects?limit=5000'),
      ]);
      setClasses((cRes.data as any) ?? cRes.data ?? []);
      const rawSubjects = (sRes.data?.data ?? sRes.data ?? []) as Subject[];
      // Dedupe subjects by name (subjects are per-class, so dropdown had duplicates)
      const seen = new Set<string>();
      const deduped = rawSubjects.filter((s) => {
        const k = (s.name || '').trim().toUpperCase();
        if (!k || seen.has(k)) return false;
        seen.add(k);
        return true;
      });
      setSubjects(deduped);
    } catch (e) {
      console.error(e);
    }
  }, []);

  const fetchQuestions = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (classId) params.set('classId', classId);
      if (subjectId) params.set('subjectId', subjectId);
      if (type) params.set('type', type);
      if (examType) params.set('examType', examType);
      if (difficulty) params.set('difficulty', difficulty);
      if (chapter) params.set('chapter', chapter);
      if (search) params.set('search', search);
      if (status) params.set('status', status);
      if (academicYear) params.set('academicYear', academicYear);
      params.set('page', String(page));
      params.set('limit', String(limit));

      const res: any = await api.get(`/api/academic-question-bank/questions?${params.toString()}`);
      const data = res.data;
      const list: AcademicQuestion[] = Array.isArray(data) ? data : (data?.data ?? []);
      setQuestions(list);
      const meta = (data as any)?.meta ?? (list as any)?.meta;
      setTotal(meta?.total ?? list.length);
    } catch (e: any) {
      console.error(e);
      alert('Failed to load questions: ' + (e?.response?.data?.message ?? e.message));
    } finally {
      setLoading(false);
    }
  }, [classId, subjectId, type, examType, difficulty, chapter, search, status, academicYear, page]);

  const fetchStats = useCallback(async () => {
    try {
      const res: any = await api.get('/api/academic-question-bank/questions/stats');
      const data = res.data;
      setStats({ total: data.total, byType: data.byType, byExam: data.byExamType, byStatus: data.byStatus });
    } catch (e) { console.error(e); }
  }, []);

  useEffect(() => { fetchClassesSubjects(); fetchStats(); }, [fetchClassesSubjects, fetchStats]);
  useEffect(() => { fetchQuestions(); }, [fetchQuestions]);

  const handleSave = async (payload: any) => {
    try {
      if (editing) {
        await api.put(`/api/academic-question-bank/questions/${editing.id}`, payload);
      } else {
        await api.post('/api/academic-question-bank/questions', payload);
      }
      setFormOpen(false);
      setEditing(null);
      fetchQuestions();
      fetchStats();
    } catch (e: any) {
      const status = e?.response?.status;
      const msg = e?.response?.data?.message ?? e.message;
      if (status === 409 && !payload.force) {
        if (confirm(`${msg}\n\nAdd this question anyway?`)) {
          await handleSave({ ...payload, force: true });
        }
        return;
      }
      alert('Failed to save: ' + msg);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this question?')) return;
    try {
      await api.delete(`/api/academic-question-bank/questions/${id}`);
      fetchQuestions();
      fetchStats();
    } catch (e: any) {
      alert('Delete failed: ' + (e?.response?.data?.message ?? e.message));
    }
  };

  const resetFilters = () => {
    setClassId(''); setSubjectId(''); setType(''); setExamType(''); setDifficulty(''); setChapter(''); setSearch(''); setStatus(''); setAcademicYear(''); setPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const inputCls = 'w-full border-2 border-gray-100 rounded-xl px-3 py-2 bg-gray-50 text-sm font-medium focus:bg-white outline-none focus:border-indigo-300 transition-all';

  return (
    <div className="min-h-screen bg-[#F4F7FC] pb-12">
      <PageHeader
        title="Academic Question Bank"
        icon={<BookOpen className="w-5 h-5" />}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Link to="/question-bank/academic/dashboard" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 text-white hover:bg-white/20 text-sm font-bold transition-all cursor-pointer border border-white/20">
              <LayoutDashboard className="w-4 h-4" /> Dashboard
            </Link>
            <Link to="/question-bank/academic/review" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 text-white hover:bg-white/20 text-sm font-bold transition-all cursor-pointer border border-white/20">
              <ShieldCheck className="w-4 h-4" /> Review
            </Link>
            <Link to="/question-bank/academic/reports" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 text-white hover:bg-white/20 text-sm font-bold transition-all cursor-pointer border border-white/20">
              <BarChart3 className="w-4 h-4" /> Reports
            </Link>
            <Link to="/question-bank/academic/papers" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 text-white hover:bg-white/20 text-sm font-bold transition-all cursor-pointer border border-white/20">
              <FileText className="w-4 h-4" /> Saved Papers
            </Link>
            <Link to="/question-bank/academic/builder" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 text-white hover:bg-white/20 text-sm font-bold transition-all cursor-pointer border border-white/20">
              <Layers className="w-4 h-4" /> Paper Builder
            </Link>
            <Link to="/question-bank/academic/bulk-import" className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 text-white hover:bg-white/20 text-sm font-bold transition-all cursor-pointer border border-white/20">
              <Upload className="w-4 h-4" /> Bulk Import
            </Link>
            <button onClick={() => { setEditing(null); setFormOpen(true); }} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-indigo-700 hover:bg-indigo-50 text-sm font-bold shadow-md transition-all cursor-pointer">
              <Plus className="w-4 h-4" /> Add Question
            </button>
          </div>
        }
      />

      <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 pt-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
            <p className="text-xs font-bold text-slate-500 uppercase">Total Questions</p>
            <p className="text-2xl font-extrabold text-indigo-700 mt-1">{stats.total}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
            <p className="text-xs font-bold text-slate-500 uppercase">MCQ</p>
            <p className="text-2xl font-extrabold text-sky-700 mt-1">{stats.byType?.MCQ ?? 0}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
            <p className="text-xs font-bold text-slate-500 uppercase">Short/Long Answer</p>
            <p className="text-2xl font-extrabold text-amber-600 mt-1">{(stats.byType?.SA_4M ?? 0) + (stats.byType?.LA_8M ?? 0) + (stats.byType?.VSA_2M ?? 0)}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
            <p className="text-xs font-bold text-slate-500 uppercase">State Board</p>
            <p className="text-2xl font-extrabold text-emerald-700 mt-1">{stats.byExam?.STATE_BOARD ?? 0}</p>
          </div>
          <div className="bg-white rounded-2xl p-4 shadow-sm border border-gray-100">
            <p className="text-xs font-bold text-slate-500 uppercase">Pending Review</p>
            <p className="text-2xl font-extrabold text-amber-600 mt-1">{stats.byStatus?.PENDING ?? 0}</p>
          </div>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 mb-4">
            <Filter className="w-4 h-4 text-indigo-600" />
            <h3 className="font-bold text-slate-700 text-sm">Filters</h3>
            <button onClick={resetFilters} className="ml-auto text-xs font-bold text-slate-500 hover:text-rose-600 cursor-pointer">Reset</button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            <select className={inputCls} value={classId} onChange={(e) => { setClassId(e.target.value); setPage(1); }}>
              <option value="">All Classes</option>
              {classes.map((c) => <option key={c.id} value={c.id}>{c.name} {c.section}</option>)}
            </select>
            <select className={inputCls} value={subjectId} onChange={(e) => { setSubjectId(e.target.value); setPage(1); }}>
              <option value="">All Subjects</option>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <select className={inputCls} value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}>
              <option value="">All Types</option>
              {QUESTION_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
            </select>
            <select className={inputCls} value={examType} onChange={(e) => { setExamType(e.target.value); setPage(1); }}>
              <option value="">All Exam Types</option>
              {EXAM_TYPES.map((e) => <option key={e} value={e}>{e.replace('_', ' ')}</option>)}
            </select>
            <select className={inputCls} value={difficulty} onChange={(e) => { setDifficulty(e.target.value); setPage(1); }}>
              <option value="">All Difficulties</option>
              {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
            <select className={inputCls} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">All Statuses</option>
              <option value="APPROVED">Approved</option>
              <option value="PENDING">Pending</option>
              <option value="REJECTED">Rejected</option>
            </select>
            <input className={inputCls} placeholder="Chapter..." value={chapter} onChange={(e) => { setChapter(e.target.value); setPage(1); }} />
            <input className={inputCls} placeholder="Academic Year..." value={academicYear} onChange={(e) => { setAcademicYear(e.target.value); setPage(1); }} />
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input className={`${inputCls} pl-9`} placeholder="Search..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
            </div>
          </div>
        </div>

        {/* Questions list */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-5 py-3 border-b bg-gray-50 flex items-center justify-between">
            <h3 className="font-bold text-slate-700 text-sm">Questions ({total})</h3>
            <span className="text-xs text-slate-500">Page {page} of {totalPages}</span>
          </div>

          {loading ? (
            <div className="p-12 text-center text-slate-400">Loading questions...</div>
          ) : questions.length === 0 ? (
            <div className="p-12 text-center">
              <BookOpen className="w-12 h-12 mx-auto text-slate-300 mb-3" />
              <p className="text-slate-500 font-medium">No questions found</p>
              <p className="text-slate-400 text-sm mt-1">Click "Add Question" to create your first question</p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {questions.map((q) => (
                <div key={q.id} className="p-4 hover:bg-indigo-50/30 transition-colors cursor-pointer" onClick={() => setPreview(q)}>
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1.5">
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">{typeLabel(q.type)}</span>
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-600">{q.examType?.replace('_', ' ')}</span>
                        {q.difficulty && <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${diffColor[q.difficulty]}`}>{q.difficulty}</span>}
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">{q.marks}M</span>
                        {q.status && q.status !== 'APPROVED' && (
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${statusColor[q.status] ?? 'bg-slate-100 text-slate-600 border-slate-200'}`}>{q.status}</span>
                        )}
                        {q.academicYear && <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">{q.academicYear}</span>}
                        {q.chapter && <span className="text-[10px] text-slate-500 font-medium">Ch: {q.chapter}</span>}
                        {q.subject?.name && <span className="text-[10px] text-slate-500 font-medium">· {q.subject.name}</span>}
                        {q.class && <span className="text-[10px] text-slate-500 font-medium">· {q.class.name} {q.class.section}</span>}
                      </div>
                      <p className="text-sm text-slate-800 font-medium line-clamp-2"><MathText text={q.questionText} /></p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button onClick={() => { setEditing(q); setFormOpen(true); }} className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 cursor-pointer" title="Edit">
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDelete(q.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer" title="Delete">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-5 py-3 border-t bg-gray-50">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-sm font-medium disabled:opacity-40 hover:bg-white cursor-pointer">
                <ChevronLeft className="w-4 h-4" /> Prev
              </button>
              <span className="text-sm font-bold text-slate-600">Page {page} / {totalPages}</span>
              <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-sm font-medium disabled:opacity-40 hover:bg-white cursor-pointer">
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      <AcademicQuestionForm
        open={formOpen}
        onClose={() => { setFormOpen(false); setEditing(null); }}
        onSubmit={handleSave}
        initial={editing}
        classes={classes}
        subjects={subjects}
      />

      {/* Preview Modal */}
      {preview && (
        <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4 print:hidden" onClick={() => setPreview(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b bg-gradient-to-r from-indigo-700 to-blue-600">
              <h2 className="text-white font-extrabold text-lg">Question Preview</h2>
              <button onClick={() => setPreview(null)} className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10 cursor-pointer"><X className="w-5 h-5" /></button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              <div className="flex flex-wrap gap-2">
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">{typeLabel(preview.type)}</span>
                <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">{preview.marks} Marks</span>
                {preview.examType && <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-600">{preview.examType.replace('_', ' ')}</span>}
                {preview.difficulty && <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${diffColor[preview.difficulty]}`}>{preview.difficulty}</span>}
              </div>
              {preview.passageText && (
                <div className="bg-slate-50 rounded-xl p-4 border">
                  <p className="text-xs font-bold text-slate-500 uppercase mb-2">Passage</p>
                  <p className="text-sm text-slate-700 whitespace-pre-wrap">{preview.passageText}</p>
                </div>
              )}
              {preview.assertion && (
                <div className="bg-slate-50 rounded-xl p-3 border text-sm"><span className="font-bold">Assertion (A):</span> {preview.assertion}</div>
              )}
              {preview.reason && (
                <div className="bg-slate-50 rounded-xl p-3 border text-sm"><span className="font-bold">Reason (R):</span> {preview.reason}</div>
              )}
              <div className="bg-indigo-50/50 rounded-xl p-4 border border-indigo-100">
                <p className="text-sm font-bold text-slate-700 mb-2">Question</p>
                <p className="text-slate-800 whitespace-pre-wrap"><MathText text={preview.questionText} /></p>
              </div>
              {preview.optionsJson && (
                <div className="space-y-1.5">
                  {JSON.parse(preview.optionsJson).map((opt: string, i: number) => (
                    <div key={i} className={`p-2.5 rounded-lg border text-sm ${preview.correctAnswer === String.fromCharCode(65 + i) ? 'bg-emerald-50 border-emerald-300 font-semibold' : 'bg-white border-gray-200'}`}>
                      <span className="font-bold mr-2">{String.fromCharCode(65 + i)}.</span><MathText text={opt} />
                    </div>
                  ))}
                </div>
              )}
              {preview.matchRowsJson && (
                <div className="bg-white rounded-xl p-3 border">
                  <p className="text-xs font-bold text-slate-500 uppercase mb-2">Match Pairs</p>
                  {JSON.parse(preview.matchRowsJson).map((r: any, i: number) => (
                    <div key={i} className="grid grid-cols-2 gap-2 text-sm py-1 border-b last:border-0">
                      <span>{r.left}</span><span className="text-slate-500">→ {r.right}</span>
                    </div>
                  ))}
                </div>
              )}
              {preview.correctAnswer && preview.type !== 'MCQ' && (
                <div className="bg-emerald-50 rounded-xl p-3 border border-emerald-200 text-sm">
                  <span className="font-bold text-emerald-700">Answer: </span>
                  <span className="text-slate-700">{preview.correctAnswer}</span>
                </div>
              )}
              {preview.solution && (
                <div className="bg-blue-50 rounded-xl p-3 border border-blue-200 text-sm">
                  <span className="font-bold text-blue-700">Solution: </span>
                  <span className="text-slate-700 whitespace-pre-wrap">{preview.solution}</span>
                </div>
              )}
              {preview.imageUrl && <img src={preview.imageUrl} alt="question" className="rounded-xl border max-h-64" />}
              {preview.tags && (
                <div className="flex flex-wrap gap-1.5 pt-2">
                  {preview.tags.split(',').filter(Boolean).map((t, i) => (
                    <span key={i} className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">{t.trim()}</span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AcademicQuestionBankPage;
