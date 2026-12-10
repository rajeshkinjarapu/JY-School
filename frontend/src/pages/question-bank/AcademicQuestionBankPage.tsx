import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Filter, Trash2, Pencil, BookOpen, ChevronLeft, ChevronRight, X, Layers, FileText, Upload, Eye, Printer } from 'lucide-react';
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

export const AcademicQuestionBankPage: React.FC = () => {
  const [questions, setQuestions] = useState<AcademicQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const limit = 20;

  const [classes, setClasses] = useState<ClassObj[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [stats, setStats] = useState({ total: 0, byType: {} as Record<string, number>, byExam: {} as Record<string, number> });

  const [classId, setClassId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [type, setType] = useState('');
  const [examType, setExamType] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [chapter, setChapter] = useState('');
  const [search, setSearch] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AcademicQuestion | null>(null);
  const [preview, setPreview] = useState<AcademicQuestion | null>(null);
  const [showSamplePaper, setShowSamplePaper] = useState(false);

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
  }, [classId, subjectId, type, examType, difficulty, chapter, search, page]);

  const fetchStats = useCallback(async () => {
    try {
      const res: any = await api.get('/api/academic-question-bank/questions/stats');
      const data = res.data;
      setStats({ total: data.total, byType: data.byType, byExam: data.byExamType });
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
      alert('Failed to save: ' + (e?.response?.data?.message ?? e.message));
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
    setClassId(''); setSubjectId(''); setType(''); setExamType(''); setDifficulty(''); setChapter(''); setSearch(''); setPage(1);
  };

  const handlePrintSamplePaper = () => {
    const el = document.getElementById('academic-sample-paper-a4');
    if (!el) return;
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);
    const doc = iframe.contentWindow?.document;
    if (!doc) return;
    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map((s) => s.outerHTML)
      .join('\n');
    doc.open();
    doc.write(`<!doctype html><html><head><title>Sample Academic Question Paper</title>${styles}<style>@page{size:A4 portrait;margin:12mm;}body{background:#fff!important;margin:0;padding:0;}</style></head><body>${el.innerHTML}</body></html>`);
    doc.close();
    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => document.body.removeChild(iframe), 1000);
    }, 350);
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
            <button
              type="button"
              onClick={() => setShowSamplePaper(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-400 text-slate-900 hover:bg-amber-300 text-sm font-black shadow-sm transition-all cursor-pointer"
            >
              <Eye className="w-4 h-4" /> Sample Paper
            </button>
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
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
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
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100">
          <div className="flex items-center gap-2 mb-4">
            <Filter className="w-4 h-4 text-indigo-600" />
            <h3 className="font-bold text-slate-700 text-sm">Filters</h3>
            <button onClick={resetFilters} className="ml-auto text-xs font-bold text-slate-500 hover:text-rose-600 cursor-pointer">Reset</button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3">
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
            <input className={inputCls} placeholder="Chapter..." value={chapter} onChange={(e) => { setChapter(e.target.value); setPage(1); }} />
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
      {/* Sample Academic Paper A4 Preview Modal */}
      {showSamplePaper && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4">
          <div className="bg-white rounded-3xl max-w-5xl w-full max-h-[94vh] overflow-hidden shadow-2xl border border-indigo-100 flex flex-col">
            <div className="bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] px-6 py-4 text-white flex items-center justify-between shrink-0">
              <div>
                <h3 className="font-black text-base sm:text-lg flex items-center gap-2">
                  <FileText className="w-5 h-5" /> Sample Academic Question Paper (A4 Preview)
                </h3>
                <p className="text-[11px] text-indigo-100 font-semibold mt-0.5">
                  Full State Board / Academic layout with MCQs, 2M, 4M, 8M, Match &amp; Fill-in-the-Blanks
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrintSamplePaper}
                  className="px-3.5 py-2 rounded-xl bg-white text-[#5B21B6] hover:bg-indigo-50 text-xs font-black flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> Print A4
                </button>
                <button
                  type="button"
                  onClick={() => setShowSamplePaper(false)}
                  className="p-2 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto bg-slate-100 p-4 sm:p-6 flex justify-center">
              <div
                id="academic-sample-paper-a4"
                className="bg-white w-full max-w-[210mm] border border-slate-300 shadow-lg p-7 sm:p-9 text-slate-900 space-y-5"
                style={{ fontFamily: "'Times New Roman', Georgia, serif" }}
              >
                {/* Paper Header */}
                <div className="border-b-2 border-slate-900 pb-3 text-center space-y-1">
                  <h1 className="text-xl font-black uppercase tracking-wide">SRI VENKATESWARA JY SCHOOL</h1>
                  <p className="text-xs font-bold uppercase tracking-widest text-slate-700">
                    SUMMATIVE ASSESSMENT – MODEL QUESTION PAPER
                  </p>
                  <div className="flex flex-wrap items-center justify-between text-xs font-bold pt-2 border-t border-slate-300 mt-2">
                    <span>CLASS: 10th Class</span>
                    <span>SUBJECT: Mathematics &amp; Physical Science</span>
                    <span>TIME: 2 Hrs 30 Mins</span>
                    <span>MAX. MARKS: 50</span>
                  </div>
                </div>

                {/* General Instructions */}
                <div className="bg-slate-50 border border-slate-300 rounded px-3.5 py-2 text-[11px] space-y-0.5">
                  <p className="font-bold uppercase tracking-wider">General Instructions:</p>
                  <p>1. All questions are compulsory unless internal choice is specified.</p>
                  <p>2. Neatness and step-by-step calculations carry due weightage.</p>
                </div>

                {/* SECTION - A */}
                <div className="space-y-2.5">
                  <h2 className="text-center font-black uppercase underline tracking-wider text-sm">SECTION - A</h2>
                  <div className="flex justify-between items-baseline text-xs font-bold">
                    <span>I. Choose the correct answer from the given options.</span>
                    <span>5 × 1 = 5 Marks</span>
                  </div>
                  <div className="ml-5 space-y-2 text-xs">
                    <div>
                      <p className="font-semibold">
                        1. If the quadratic equation <MathText text="$ax^2 + bx + c = 0$" /> has equal real roots, then <MathText text="$b^2 - 4ac$" /> is:
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pl-4 pt-1 text-[11px]">
                        <span>(A) Greater than 0</span>
                        <span>(B) Equal to 0</span>
                        <span>(C) Less than 0</span>
                        <span>(D) Equal to 1</span>
                      </div>
                    </div>
                    <div>
                      <p className="font-semibold">
                        2. What is the SI unit of electrical resistance?
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pl-4 pt-1 text-[11px]">
                        <span>(A) Volt</span>
                        <span>(B) Ampere</span>
                        <span>(C) Ohm</span>
                        <span>(D) Watt</span>
                      </div>
                    </div>
                    <div>
                      <p className="font-semibold">
                        3. The value of <MathText text="$\sin^2 30^\circ + \cos^2 30^\circ$" /> is equal to:
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pl-4 pt-1 text-[11px]">
                        <span>(A) 0</span>
                        <span>(B) 1/2</span>
                        <span>(C) 1</span>
                        <span>(D) 2</span>
                      </div>
                    </div>
                    <div>
                      <p className="font-semibold">
                        4. Which gas is released during photosynthesis in green plants?
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pl-4 pt-1 text-[11px]">
                        <span>(A) Carbon dioxide</span>
                        <span>(B) Nitrogen</span>
                        <span>(C) Oxygen</span>
                        <span>(D) Hydrogen</span>
                      </div>
                    </div>
                    <div>
                      <p className="font-semibold">
                        5. A solution turns red litmus blue. Its pH value is likely to be:
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pl-4 pt-1 text-[11px]">
                        <span>(A) 1</span>
                        <span>(B) 4</span>
                        <span>(C) 5</span>
                        <span>(D) 10</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* SECTION - B */}
                <div className="space-y-2">
                  <h2 className="text-center font-black uppercase underline tracking-wider text-sm">SECTION - B</h2>
                  <div className="flex justify-between items-baseline text-xs font-bold">
                    <span>II. Answer the following Very Short Answer questions in 2–3 sentences.</span>
                    <span>3 × 2 = 6 Marks</span>
                  </div>
                  <div className="ml-5 space-y-1.5 text-xs">
                    <p>6. Find the HCF and LCM of <MathText text="$12$" /> and <MathText text="$18$" /> using prime factorization.</p>
                    <p>7. Why should a magnesium ribbon be cleaned with sandpaper before burning in air?</p>
                    <p>8. Write any two differences between aerobic and anaerobic respiration.</p>
                  </div>
                </div>

                {/* SECTION - C */}
                <div className="space-y-2">
                  <h2 className="text-center font-black uppercase underline tracking-wider text-sm">SECTION - C</h2>
                  <div className="flex justify-between items-baseline text-xs font-bold">
                    <span>III. Answer the following Short Answer questions.</span>
                    <span>3 × 4 = 12 Marks</span>
                  </div>
                  <div className="ml-5 space-y-1.5 text-xs">
                    <p>9. Find the sum of the first <MathText text="$20$" /> terms of the Arithmetic Progression: <MathText text="$3, 7, 11, 15, \dots$" /></p>
                    <p>10. An object <MathText text="$4\text{ cm}$" /> tall is placed at <MathText text="$15\text{ cm}$" /> in front of a concave mirror of focal length <MathText text="$10\text{ cm}$" />. Find the position and nature of the image.</p>
                    <p>11. Draw a neat labelled diagram of a Neuron and label Dendrite, Cell Body, Axon, and Nerve Ending.</p>
                  </div>
                </div>

                {/* SECTION - D */}
                <div className="space-y-2">
                  <h2 className="text-center font-black uppercase underline tracking-wider text-sm">SECTION - D</h2>
                  <div className="flex justify-between items-baseline text-xs font-bold">
                    <span>IV. Answer the following Long Answer questions.</span>
                    <span>2 × 8 = 16 Marks</span>
                  </div>
                  <div className="ml-5 space-y-2 text-xs">
                    <div>
                      <p>12. (a) State and prove the Basic Proportionality Theorem (Thales Theorem).</p>
                      <p className="text-center font-bold italic my-0.5">(OR)</p>
                      <p className="pl-4">(b) Derive the expression for equivalent resistance when three resistors <MathText text="$R_1, R_2, R_3$" /> are connected in series and parallel.</p>
                    </div>
                    <p>13. Describe the internal structure of the human heart and explain double circulation.</p>
                  </div>
                </div>

                {/* SECTION - E */}
                <div className="space-y-2">
                  <h2 className="text-center font-black uppercase underline tracking-wider text-sm">SECTION - E</h2>
                  <div className="flex justify-between items-baseline text-xs font-bold">
                    <span>V. Match the Following &amp; Fill in the Blanks.</span>
                    <span>11 Marks</span>
                  </div>
                  <div className="ml-5 space-y-2 text-xs">
                    <p>14. Fill in the blanks: The coordinates of origin are __________, and Mitochondria synthesizes energy as __________. (2M)</p>
                    <p>15. Match Column A with Column B (4M): (i) Vinegar → Citric/Acetic Acid, (ii) Tamarind → Tartaric Acid, (iii) Lemon → Citric Acid, (iv) Curd → Lactic Acid.</p>
                    <p>16. Case Study (5M): Explain why the clear sky appears blue to an observer on Earth using Rayleigh scattering.</p>
                  </div>
                </div>

                <div className="border-t border-slate-400 pt-2 text-center text-[10px] font-bold tracking-widest uppercase text-slate-600">
                  *** ALL THE BEST ***
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AcademicQuestionBankPage;
