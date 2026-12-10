import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search, Filter, Trash2, Pencil, BookOpen, ChevronLeft, ChevronRight, X,
  ListChecks, FileText, Clock, Loader2,
} from 'lucide-react';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';
import { QuestionBankNav } from '../../components/UI/QuestionBankNav';
import { useAuth } from '../../hooks/useAuth';
import { QUESTION_TYPES, QUESTION_TYPE_OPTIONS, EXAM_TYPES, DIFFICULTIES } from './AcademicQuestionForm';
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

const diffAccent: Record<string, string> = {
  EASY: 'border-l-emerald-400',
  MEDIUM: 'border-l-amber-400',
  HARD: 'border-l-rose-400',
};

const statusColor: Record<string, string> = {
  PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
  APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  REJECTED: 'bg-rose-50 text-rose-700 border-rose-200',
};

const safeParse = <T,>(value: string | null | undefined, fallback: T): T => {
  if (!value) return fallback;
  try { return JSON.parse(value) as T; } catch { return fallback; }
};

export const AcademicQuestionBankPage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';

  const [questions, setQuestions] = useState<AcademicQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const limit = 20;

  const [classes, setClasses] = useState<ClassObj[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [stats, setStats] = useState({ total: 0, byType: {} as Record<string, number>, byExam: {} as Record<string, number>, byStatus: {} as Record<string, number> });

  const [classFilter, setClassFilter] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [type, setType] = useState('');
  const [examType, setExamType] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [chapter, setChapter] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [academicYear, setAcademicYear] = useState('');

  const [preview, setPreview] = useState<AcademicQuestion | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);

  const [searchParams] = useSearchParams();
  useEffect(() => {
    const subjParam = searchParams.get('subjectId');
    if (subjParam) setSubjectId(subjParam);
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

  // Classes are stored per-section (3rd-A, 3rd-B). Show one entry per class name — sections stay hidden.
  const classNames = useMemo(() => {
    const seen = new Set<string>();
    return classes.reduce<string[]>((out, c) => {
      const name = (c.name || '').trim();
      const key = name.toLowerCase();
      if (!name || seen.has(key)) return out;
      seen.add(key);
      out.push(name);
      return out;
    }, []);
  }, [classes]);

  const fetchQuestions = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (classFilter) params.set('className', classFilter);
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
  }, [classFilter, subjectId, type, examType, difficulty, chapter, search, status, academicYear, page]);

  const fetchStats = useCallback(async () => {
    try {
      const res: any = await api.get('/api/academic-question-bank/questions/stats');
      const data = res.data;
      setStats({ total: data.total, byType: data.byType, byExam: data.byExamType, byStatus: data.byStatus });
    } catch (e) { console.error(e); }
  }, []);

  useEffect(() => { fetchClassesSubjects(); fetchStats(); }, [fetchClassesSubjects, fetchStats]);
  useEffect(() => { fetchQuestions(); }, [fetchQuestions]);

  // Clear selection whenever the visible list changes
  useEffect(() => {
    setSelected(new Set());
  }, [page, classFilter, subjectId, type, examType, difficulty, chapter, search, status, academicYear]);

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this question?')) return;
    try {
      await api.delete(`/api/academic-question-bank/questions/${id}`);
      setSelected((prev) => { const n = new Set(prev); n.delete(id); return n; });
      if (preview?.id === id) setPreview(null);
      fetchQuestions();
      fetchStats();
    } catch (e: any) {
      alert('Delete failed: ' + (e?.response?.data?.message ?? e.message));
    }
  };

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const pageIds = questions.map((q) => q.id);
  const allSelected = pageIds.length > 0 && pageIds.every((id) => selected.has(id));

  const toggleAll = () => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allSelected) pageIds.forEach((id) => next.delete(id));
      else pageIds.forEach((id) => next.add(id));
      return next;
    });
  };

  const handleBulkDelete = async () => {
    if (selected.size === 0) return;
    if (!confirm(`Delete ${selected.size} selected question(s)? This cannot be undone.`)) return;
    setBulkDeleting(true);
    try {
      await Promise.all(Array.from(selected).map((qid) => api.delete(`/api/academic-question-bank/questions/${qid}`)));
      setSelected(new Set());
      setPreview(null);
      fetchQuestions();
      fetchStats();
    } catch (e: any) {
      alert('Bulk delete failed: ' + (e?.response?.data?.message ?? e.message));
      fetchQuestions();
    } finally {
      setBulkDeleting(false);
    }
  };

  const resetFilters = () => {
    setClassFilter(''); setSubjectId(''); setType(''); setExamType(''); setDifficulty(''); setChapter(''); setSearch(''); setStatus(''); setAcademicYear(''); setPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(total / limit));
  const inputCls = 'w-full border border-slate-200 rounded-xl px-3 py-2 bg-slate-50/70 text-sm font-medium text-slate-700 outline-none focus:bg-white focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition-all';
  const filterLabelCls = 'block text-[11px] font-bold text-slate-500 uppercase tracking-wide mb-1';

  const statCards = [
    { label: 'Total Questions', value: stats.total, icon: <BookOpen className="w-4 h-4" />, tone: 'bg-indigo-50 text-indigo-600', num: 'text-indigo-700' },
    { label: 'MCQ', value: stats.byType?.MCQ ?? 0, icon: <ListChecks className="w-4 h-4" />, tone: 'bg-sky-50 text-sky-600', num: 'text-sky-700' },
    { label: 'Short / Long Answer', value: (stats.byType?.SA_4M ?? 0) + (stats.byType?.LA_8M ?? 0) + (stats.byType?.VSA_2M ?? 0), icon: <FileText className="w-4 h-4" />, tone: 'bg-amber-50 text-amber-600', num: 'text-amber-600' },
    { label: 'Pending Review', value: stats.byStatus?.PENDING ?? 0, icon: <Clock className="w-4 h-4" />, tone: 'bg-rose-50 text-rose-600', num: 'text-rose-600' },
  ];

  return (
    <div className="h-full bg-slate-50 flex flex-col overflow-hidden">
      <PageHeader
        title="Academic Question Bank"
        icon={<BookOpen className="w-5 h-5" />}
      />
      <QuestionBankNav />

      <div className="flex-1 min-h-0 w-full max-w-[1600px] mx-auto px-3 sm:px-5 py-3 flex flex-col gap-3">

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 shrink-0">
          {statCards.map((s) => (
            <div key={s.label} className="bg-white rounded-xl px-3.5 py-2.5 shadow-sm border border-slate-200 flex items-center gap-3">
              <span className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${s.tone}`}>{s.icon}</span>
              <div className="min-w-0">
                <p className={`text-xl font-black leading-none ${s.num}`}>{s.value}</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide truncate mt-0.5">{s.label}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Two-column layout — filters (left) + questions (right) */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[300px_minmax(0,1fr)] gap-3 overflow-y-auto lg:overflow-hidden">

          {/* Left — Filter panel */}
          <aside className="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col overflow-hidden">
            <div className="flex items-center gap-2 px-3.5 py-2.5 border-b border-slate-100 bg-slate-50/70 shrink-0">
              <Filter className="w-4 h-4 text-indigo-600" />
              <h3 className="font-bold text-slate-700 text-sm">Filters</h3>
              <button onClick={resetFilters} className="ml-auto text-xs font-bold text-slate-500 hover:text-rose-600 cursor-pointer">Reset</button>
            </div>
            <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3">
              <div>
                <label className={filterLabelCls}>Search</label>
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input className={`${inputCls} pl-9`} placeholder="Search questions..." value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
                </div>
              </div>
              <div>
                <label className={filterLabelCls}>Class</label>
                <select className={inputCls} value={classFilter} onChange={(e) => { setClassFilter(e.target.value); setPage(1); }}>
                  <option value="">All Classes</option>
                  {classNames.map((name) => <option key={name} value={name}>{name}</option>)}
                </select>
              </div>
              <div>
                <label className={filterLabelCls}>Subject</label>
                <select className={inputCls} value={subjectId} onChange={(e) => { setSubjectId(e.target.value); setPage(1); }}>
                  <option value="">All Subjects</option>
                  {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className={filterLabelCls}>Question Type</label>
                <select className={inputCls} value={type} onChange={(e) => { setType(e.target.value); setPage(1); }}>
                  <option value="">All Types</option>
                  {QUESTION_TYPE_OPTIONS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              <div>
                <label className={filterLabelCls}>Exam Type</label>
                <select className={inputCls} value={examType} onChange={(e) => { setExamType(e.target.value); setPage(1); }}>
                  <option value="">All Exam Types</option>
                  {EXAM_TYPES.map((e) => <option key={e} value={e}>{e.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div>
                <label className={filterLabelCls}>Difficulty</label>
                <select className={inputCls} value={difficulty} onChange={(e) => { setDifficulty(e.target.value); setPage(1); }}>
                  <option value="">All Difficulties</option>
                  {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className={filterLabelCls}>Status</label>
                <select className={inputCls} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
                  <option value="">All Statuses</option>
                  <option value="APPROVED">Approved</option>
                  <option value="PENDING">Pending</option>
                  <option value="REJECTED">Rejected</option>
                </select>
              </div>
              <div>
                <label className={filterLabelCls}>Chapter</label>
                <input className={inputCls} placeholder="e.g. Respiration" value={chapter} onChange={(e) => { setChapter(e.target.value); setPage(1); }} />
              </div>
              <div>
                <label className={filterLabelCls}>Academic Year</label>
                <input className={inputCls} placeholder="e.g. 2026-2027" value={academicYear} onChange={(e) => { setAcademicYear(e.target.value); setPage(1); }} />
              </div>
            </div>
          </aside>

          {/* Right — Questions list */}
          <section className="bg-white rounded-xl shadow-sm border border-slate-200 flex flex-col overflow-hidden min-h-0">
          <div className="px-3.5 py-2.5 border-b border-slate-100 bg-slate-50/70 flex items-center flex-wrap gap-2 shrink-0">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input type="checkbox" className="w-4 h-4 accent-indigo-600 cursor-pointer" checked={allSelected} onChange={toggleAll} disabled={questions.length === 0} />
              <span className="text-xs font-bold text-slate-600">Select all</span>
            </label>
            <span className="w-px h-4 bg-slate-200" />
            <h3 className="font-bold text-slate-700 text-sm">Questions <span className="text-slate-400">({total})</span></h3>

            {selected.size > 0 ? (
              <div className="ml-auto flex items-center gap-2">
                <span className="text-xs font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2.5 py-1 rounded-lg">{selected.size} selected</span>
                {isAdmin && (
                  <button
                    onClick={handleBulkDelete}
                    disabled={bulkDeleting}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
                  >
                    {bulkDeleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                    Delete Selected
                  </button>
                )}
                <button onClick={() => setSelected(new Set())} className="text-xs font-bold text-slate-500 hover:text-slate-700 cursor-pointer">Clear</button>
              </div>
            ) : (
              <span className="ml-auto text-xs font-medium text-slate-500">Page {page} of {totalPages}</span>
            )}
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto">
            {loading ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-2">
                <Loader2 className="w-6 h-6 animate-spin" />
                <span className="text-sm">Loading questions...</span>
              </div>
            ) : questions.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-6">
                <BookOpen className="w-12 h-12 text-slate-300 mb-3" />
                <p className="text-slate-500 font-bold">No questions found</p>
                <p className="text-slate-400 text-sm mt-1">Try changing filters, or click "Add Question" to create one.</p>
              </div>
            ) : (
              questions.map((q, idx) => {
                const isSel = selected.has(q.id);
                const opts = q.type === 'MCQ' ? safeParse<string[]>(q.optionsJson, []) : [];
                return (
                  <div
                    key={q.id}
                    className={`group relative border-l-4 border-b border-slate-100 transition-colors ${diffAccent[q.difficulty] ?? 'border-l-slate-200'} ${isSel ? 'bg-indigo-50/70' : 'hover:bg-slate-50'}`}
                  >
                    <div className="flex items-start gap-3 px-3.5 py-3">
                      <input
                        type="checkbox"
                        className="w-4 h-4 mt-1 accent-indigo-600 cursor-pointer shrink-0"
                        checked={isSel}
                        onChange={() => toggleSelect(q.id)}
                      />
                      <span className="hidden sm:flex w-8 h-8 rounded-lg bg-slate-100 text-slate-500 text-xs font-black items-center justify-center shrink-0 mt-0.5">
                        {(page - 1) * limit + idx + 1}
                      </span>

                      <div className="flex-1 min-w-0 cursor-pointer" onClick={() => setPreview(q)}>
                        <div className="flex flex-wrap items-center gap-1.5 mb-2">
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">{typeLabel(q.type)}</span>
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">{q.marks}M</span>
                          {q.difficulty && <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${diffColor[q.difficulty]}`}>{q.difficulty}</span>}
                          {q.examType && <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-600">{q.examType.replace('_', ' ')}</span>}
                          {q.status && q.status !== 'APPROVED' && (
                            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${statusColor[q.status] ?? 'bg-slate-100 text-slate-600 border-slate-200'}`}>{q.status}</span>
                          )}
                          {q.academicYear && <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">{q.academicYear}</span>}
                        </div>

                        <p className="text-[15px] leading-relaxed font-semibold text-slate-800"><MathText text={q.questionText} /></p>

                        {opts.length > 0 && (
                          <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                            {opts.map((o, i) => (
                              <div
                                key={i}
                                className={`flex items-start gap-2 text-xs rounded-lg px-2.5 py-1.5 border ${
                                  q.correctAnswer === String.fromCharCode(65 + i)
                                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                                    : 'bg-slate-50 border-slate-200 text-slate-600'
                                }`}
                              >
                                <span className="font-bold shrink-0">{String.fromCharCode(65 + i)}.</span>
                                <span className="line-clamp-2">{o}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-[11px] font-medium text-slate-500">
                          {q.chapter && <span>Ch: {q.chapter}</span>}
                          {q.topic && <span className="text-slate-400">· {q.topic}</span>}
                          {q.subject?.name && <span className="text-slate-400">· {q.subject.name}</span>}
                          {q.class && <span className="text-slate-400">· {q.class.name}</span>}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <Link
                          to={`/question-bank/academic/edit/${q.id}`}
                          title="Edit question"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-indigo-700 hover:border-indigo-300 hover:bg-indigo-50 text-xs font-bold transition-all"
                        >
                          <Pencil className="w-3.5 h-3.5" /> <span className="hidden lg:inline">Edit</span>
                        </Link>
                        {isAdmin && (
                          <button
                            onClick={() => handleDelete(q.id)}
                            title="Delete question"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-rose-600 hover:border-rose-300 hover:bg-rose-50 text-xs font-bold transition-all cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> <span className="hidden lg:inline">Delete</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-3.5 py-2.5 border-t border-slate-100 bg-slate-50/70 shrink-0">
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-sm font-medium disabled:opacity-40 hover:bg-slate-50 cursor-pointer">
                <ChevronLeft className="w-4 h-4" /> Prev
              </button>
              <span className="text-sm font-bold text-slate-600">Page {page} / {totalPages}</span>
              <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-sm font-medium disabled:opacity-40 hover:bg-slate-50 cursor-pointer">
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
          </section>
        </div>
      </div>

      {/* Preview Modal */}
      {preview && (
        <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4 print:hidden" onClick={() => setPreview(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-6 py-4 border-b bg-gradient-to-r from-indigo-900 via-blue-800 to-indigo-900">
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
                  {safeParse<string[]>(preview.optionsJson, []).map((opt: string, i: number) => (
                    <div key={i} className={`p-2.5 rounded-lg border text-sm ${preview.correctAnswer === String.fromCharCode(65 + i) ? 'bg-emerald-50 border-emerald-300 font-semibold' : 'bg-white border-gray-200'}`}>
                      <span className="font-bold mr-2">{String.fromCharCode(65 + i)}.</span><MathText text={opt} />
                    </div>
                  ))}
                </div>
              )}
              {preview.matchRowsJson && (
                <div className="bg-white rounded-xl p-3 border">
                  <p className="text-xs font-bold text-slate-500 uppercase mb-2">Match Pairs</p>
                  {safeParse<{ left: string; right: string }[]>(preview.matchRowsJson, []).map((r, i) => (
                    <div key={i} className="grid grid-cols-2 gap-2 text-sm py-1 border-b last:border-0">
                      <span>{r.left}</span><span className="text-slate-500">→ {r.right}</span>
                    </div>
                  ))}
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
            <div className="flex items-center justify-end gap-2 px-6 py-3 border-t bg-slate-50">
              <Link
                to={`/question-bank/academic/edit/${preview.id}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:text-indigo-700 hover:border-indigo-300 text-sm font-bold transition-all"
              >
                <Pencil className="w-4 h-4" /> Edit
              </Link>
              {isAdmin && (
                <button
                  onClick={() => handleDelete(preview.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 hover:text-rose-600 hover:border-rose-300 text-sm font-bold transition-all cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" /> Delete
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AcademicQuestionBankPage;
