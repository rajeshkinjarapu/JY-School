import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Wand2, FileText, Save, Trash2, Sparkles, Loader2, ClipboardList, Sheet, Download, ChevronDown, Check } from 'lucide-react';
import * as XLSX from 'xlsx';
import api from '../../api/axios';
import { useAuth } from '../../hooks/useAuth';
import { QuestionBankNav } from '../../components/UI/QuestionBankNav';
import { QUESTION_TYPES, EXAM_TYPES, DIFFICULTIES } from './AcademicQuestionForm';
import { parseContentToQuestionItems, type QuestionItem } from './questionBlockCodec';
import { MathText } from '../../components/MathText';

interface ClassObj { id: string; name: string; section: string; }
interface Subject { id: string; name: string; classId?: string; }

interface ParsedQuestion {
  id: string;
  type: string;
  marks: number;
  difficulty: string;
  examType: string;
  chapter: string | null;
  topic: string | null;
  questionText: string;
  optionsJson: string | null;
  correctAnswer: string | null;
  assertion: string | null;
  reason: string | null;
  matchRowsJson: string | null;
  passageText: string | null;
  solution: string | null;
  tags: string;
}

const DEFAULT_MARKS: Record<string, number> = {
  MCQ: 1, VSA_2M: 2, SA_4M: 4, LA_8M: 8, ASSERTION_REASON: 1,
  MATCH: 4, FILL_BLANKS: 1, PASSAGE: 4, DIAGRAM: 4, DESCRIPTIVE: 2,
};

const KIND_TO_TYPE: Record<string, string> = {
  MCQ: 'MCQ',
  ASSERTION_REASON: 'ASSERTION_REASON',
  FILL_BLANKS: 'FILL_BLANKS',
  DESCRIPTIVE: 'SA_4M',
  CHOICE_OR: 'LA_8M',
  MATCH: 'MATCH',
  DIAGRAM: 'DIAGRAM',
};

const EXAM_TEMPLATES = ['SA_1', 'FA_1', 'SA_2', 'FA_2', 'UNIT', 'STATE_BOARD', 'MODEL', 'CUSTOM'];

const parseQuestionItem = (item: QuestionItem, defaults: { examType: string; difficulty: string; chapter: string | null; topic: string | null }): ParsedQuestion => {
  const type = KIND_TO_TYPE[item.kind] || 'SA_4M';
  const marks = Number(item.marks) || DEFAULT_MARKS[type] || 2;
  const q: ParsedQuestion = {
    id: item.id,
    type,
    marks,
    difficulty: defaults.difficulty,
    examType: defaults.examType,
    chapter: defaults.chapter,
    topic: defaults.topic,
    questionText: item.text || '',
    optionsJson: null,
    correctAnswer: null,
    assertion: null,
    reason: null,
    matchRowsJson: null,
    passageText: null,
    solution: null,
    tags: 'bulk-import',
  };
  if (item.kind === 'MCQ') {
    const opts = [item.optionA, item.optionB, item.optionC, item.optionD].map((o) => o || '');
    q.optionsJson = JSON.stringify(opts);
  }
  if (item.kind === 'ASSERTION_REASON') {
    q.assertion = item.assertion || null;
    q.reason = item.reason || null;
  }
  if (item.kind === 'MATCH' && item.matchRows) {
    q.matchRowsJson = JSON.stringify(item.matchRows);
  }
  return q;
};

const typeLabel = (t: string) => QUESTION_TYPES.find((q) => q.value === t)?.label ?? t;

const inputCls = 'w-full border-2 border-gray-100 rounded-xl px-3 py-2 bg-gray-50 text-sm font-medium focus:bg-white outline-none focus:border-indigo-300 transition-all';
const labelCls = 'block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wide';

const AcademicBulkImportPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';
  const [classes, setClasses] = useState<ClassObj[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [tab, setTab] = useState<'paste' | 'ai'>('paste');

  // Shared defaults
  const [classId, setClassId] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [examType, setExamType] = useState('SA_1');
  const [examTypeCustom, setExamTypeCustom] = useState('');
  const [difficulty, setDifficulty] = useState('MEDIUM');
  const [chapter, setChapter] = useState('');
  const [topic, setTopic] = useState('');

  // Paste tab
  const [rawText, setRawText] = useState('');

  // AI tab
  const [aiTopic, setAiTopic] = useState('');
  const [aiType, setAiType] = useState('MCQ');
  const [aiCount, setAiCount] = useState(10);
  const [aiGenerating, setAiGenerating] = useState(false);

  const [parsed, setParsed] = useState<ParsedQuestion[]>([]);
  const [saving, setSaving] = useState(false);

  const resolvedExamType = examType === 'CUSTOM' && examTypeCustom.trim() ? examTypeCustom.trim().toUpperCase() : examType;

  useEffect(() => {
    (async () => {
      try {
        const [cRes, sRes] = await Promise.all([api.get('/api/classes'), api.get('/api/subjects')]);
        setClasses(cRes.data?.data ?? cRes.data ?? []);
        setSubjects(sRes.data?.data ?? sRes.data ?? []);
      } catch (e) {
        console.error('Failed to load classes/subjects', e);
      }
    })();
  }, []);

  const handleParse = () => {
    if (!rawText.trim()) return;
    const items = parseContentToQuestionItems(rawText, 'DESCRIPTIVE', '1');
    const mapped = items
      .map((it) => parseQuestionItem(it, { examType: resolvedExamType, difficulty, chapter: chapter || null, topic: topic || null }))
      .filter((q) => q.questionText.trim().length > 0);
    setParsed(mapped);
  };

  const handleAIGenerate = async () => {
    if (!aiTopic.trim() && !chapter.trim()) {
      alert('Enter a topic or chapter');
      return;
    }
    setAiGenerating(true);
    try {
      const className = classes.find((c) => c.id === classId)?.name;
      const subjectLabel = subjectName.trim();
      const res: any = await api.post('/api/academic-question-bank/questions/generate', {
        topic: aiTopic.trim() || undefined,
        subject: subjectLabel || undefined,
        chapter: chapter.trim() || undefined,
        class: className,
        type: aiType,
        count: aiCount,
        difficulty,
        marks: DEFAULT_MARKS[aiType],
        examType: resolvedExamType,
      });
      const data = res.data?.data ?? res.data;
      const questions: any[] = data?.questions || [];
      const generated = questions.map((q, i) => ({
        id: `ai-${Date.now()}-${i}`,
        type: q.type || aiType,
        marks: Number(q.marks) || DEFAULT_MARKS[q.type || aiType] || 2,
        difficulty: q.difficulty || difficulty,
        examType: q.examType || resolvedExamType,
        chapter: q.chapter || chapter || null,
        topic: q.topic || aiTopic || null,
        questionText: q.questionText || '',
        optionsJson: q.optionsJson || null,
        correctAnswer: q.correctAnswer || null,
        assertion: q.assertion || null,
        reason: q.reason || null,
        matchRowsJson: q.matchRowsJson || null,
        passageText: q.passageText || null,
        solution: q.solution || null,
        tags: 'ai-generated',
      }));
      setParsed((prev) => [...prev, ...generated]);
    } catch (e: any) {
      alert('AI generation failed: ' + (e?.response?.data?.message ?? e.message));
    } finally {
      setAiGenerating(false);
    }
  };

  const removeParsed = (id: string) => setParsed((prev) => prev.filter((p) => p.id !== id));
  const updateParsed = (id: string, patch: Partial<ParsedQuestion>) =>
    setParsed((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));

  // Resolve the manually typed subject name to a subjectId for the selected class.
  // Reuses an existing subject when the name matches; otherwise creates one (admins only).
  const resolveSubjectId = async (): Promise<string | null> => {
    const name = subjectName.trim();
    if (!name) return null;
    const match = subjects.find(
      (s) => (s.name || '').trim().toLowerCase() === name.toLowerCase() && (!s.classId || s.classId === classId)
    );
    if (match) return match.id;

    if (!isAdmin) {
      alert(`Subject "${name}" was not found for this class. Pick an existing subject, or ask an admin to create it.`);
      return null;
    }
    const res: any = await api.post('/api/subjects', { name, classId });
    const created = res.data?.data ?? res.data;
    if (created?.id) {
      setSubjects((prev) => [...prev, { id: created.id, name: created.name || name, classId }]);
      return created.id as string;
    }
    return null;
  };

  const handleSave = async () => {
    if (!classId) {
      alert('Select a Class');
      return;
    }
    if (!subjectName.trim()) {
      alert('Enter a Subject');
      return;
    }
    if (parsed.length === 0) {
      alert('No questions to save');
      return;
    }
    setSaving(true);
    try {
      const subjectId = await resolveSubjectId();
      if (!subjectId) return;
      const payload = parsed.map((q) => ({
        ...q,
        classId,
        subjectId,
        examType: resolvedExamType,
        chapter: q.chapter || chapter || null,
        topic: q.topic || topic || null,
      }));
      await api.post('/api/academic-question-bank/questions/bulk', { questions: payload });
      alert(`${parsed.length} questions saved successfully!`);
      navigate('/question-bank/academic');
    } catch (e: any) {
      alert('Bulk save failed: ' + (e?.response?.data?.message ?? e.message));
    } finally {
      setSaving(false);
    }
  };

  const totalMarks = useMemo(() => parsed.reduce((s, q) => s + (Number(q.marks) || 0), 0), [parsed]);

  return (
    <div className="min-h-full bg-slate-50 flex flex-col">
      {/* Top bar */}
      <div className="sticky top-0 z-30 bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-[1700px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={() => navigate('/question-bank/academic')} className="p-2 rounded-xl hover:bg-slate-100 cursor-pointer shrink-0">
              <ArrowLeft className="w-5 h-5 text-slate-600" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg font-extrabold text-slate-800 truncate">Bulk Import Questions</h1>
              <p className="text-xs text-slate-500">Paste multiple questions or generate with AI — review before saving</p>
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-3 px-4 py-2 rounded-xl bg-indigo-50 border border-indigo-100">
              <div className="text-center">
                <div className="text-lg font-extrabold text-indigo-700 leading-none">{parsed.length}</div>
                <div className="text-[10px] font-bold text-indigo-500 uppercase">Questions</div>
              </div>
              <div className="w-px h-8 bg-indigo-200" />
              <div className="text-center">
                <div className="text-lg font-extrabold text-indigo-700 leading-none">{totalMarks}</div>
                <div className="text-[10px] font-bold text-indigo-500 uppercase">Marks</div>
              </div>
            </div>
            <button
              onClick={handleSave}
              disabled={saving || parsed.length === 0}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-sm font-bold shadow-md hover:shadow-lg disabled:opacity-50 cursor-pointer"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {saving ? 'Saving...' : `Save ${parsed.length} Questions`}
            </button>
          </div>
        </div>
      </div>

      <QuestionBankNav />

      <div className="flex-1 w-full max-w-[1700px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* LEFT PANEL — Config + Input */}
          <div className="lg:col-span-7 space-y-5">
            {/* Defaults */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
              <div className="flex items-center gap-2 mb-4">
                <ClipboardList className="w-4 h-4 text-indigo-600" />
                <h2 className="text-sm font-extrabold text-slate-800 uppercase tracking-wide">Defaults (applied to all questions)</h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div className="col-span-1">
                  <label className={labelCls}>Class *</label>
                  <select className={inputCls} value={classId} onChange={(e) => setClassId(e.target.value)}>
                    <option value="">Select</option>
                    {classes.map((c) => <option key={c.id} value={c.id}>{c.name} {c.section}</option>)}
                  </select>
                </div>
                <div className="col-span-1">
                  <label className={labelCls}>Subject *</label>
                  <input
                    className={inputCls}
                    value={subjectName}
                    onChange={(e) => setSubjectName(e.target.value)}
                    placeholder="e.g. BIOLOGY"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    {isAdmin
                      ? 'Type any subject — a new one is created for the selected class if needed.'
                      : 'Type an existing subject for the selected class.'}
                  </p>
                </div>
                <div className="col-span-1">
                  <label className={labelCls}>Difficulty</label>
                  <select className={inputCls} value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                    {DIFFICULTIES.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
                  </select>
                </div>
                <div className="col-span-1">
                  <label className={labelCls}>Chapter</label>
                  <input className={inputCls} value={chapter} onChange={(e) => setChapter(e.target.value)} placeholder="e.g. Chapter 5" />
                </div>
                <div className="col-span-1">
                  <label className={labelCls}>Topic</label>
                  <input className={inputCls} value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. Photosynthesis" />
                </div>
              </div>
            </div>

            {/* Exam Type — Template + free text */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
              <div className="flex items-center gap-2 mb-3">
                <FileText className="w-4 h-4 text-indigo-600" />
                <h2 className="text-sm font-extrabold text-slate-800 uppercase tracking-wide">Exam Type</h2>
              </div>
              <div className="flex flex-wrap gap-2 mb-3">
                {EXAM_TEMPLATES.map((t) => (
                  <button
                    key={t}
                    onClick={() => { setExamType(t); }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border-2 cursor-pointer transition-all ${
                      examType === t
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow'
                        : 'bg-white text-slate-600 border-gray-200 hover:border-indigo-300'
                    }`}
                  >
                    {t.replace('_', ' ')}
                  </button>
                ))}
              </div>
              {examType === 'CUSTOM' ? (
                <div>
                  <label className={labelCls}>Custom Exam Type (free text)</label>
                  <input
                    className={inputCls}
                    value={examTypeCustom}
                    onChange={(e) => setExamTypeCustom(e.target.value)}
                    placeholder="e.g. QUARTERLY, HALF_YEARLY, PRE-FINAL"
                  />
                </div>
              ) : (
                <p className="text-xs text-slate-500">Current: <span className="font-bold text-indigo-600">{resolvedExamType}</span> — pick a template above or choose CUSTOM to type your own.</p>
              )}
            </div>

            {/* Tabs: Paste / AI */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
              <div className="flex border-b border-gray-100">
                <button
                  onClick={() => setTab('paste')}
                  className={`flex-1 py-3 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer ${tab === 'paste' ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50/40' : 'text-slate-500 hover:bg-slate-50'}`}
                >
                  <FileText className="w-4 h-4" /> Paste Text
                </button>
                <button
                  onClick={() => setTab('ai')}
                  className={`flex-1 py-3 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer ${tab === 'ai' ? 'text-violet-600 border-b-2 border-violet-600 bg-violet-50/40' : 'text-slate-500 hover:bg-slate-50'}`}
                >
                  <Sparkles className="w-4 h-4" /> AI Generate
                </button>
              </div>

              <div className="p-5">
                {tab === 'paste' && (
                  <div className="space-y-3">
                    <textarea
                      rows={14}
                      className={inputCls + ' font-mono text-[13px] leading-relaxed'}
                      value={rawText}
                      onChange={(e) => setRawText(e.target.value)}
                      placeholder={`1. What is the capital of India? [MARKS:1]
(A) Mumbai
(B) New Delhi
(C) Kolkata
(D) Chennai

2. Define photosynthesis. [MARKS:2]

3. Assertion (A): Water is a compound.
Reason (R): It is made of H and O.
(A) Both true, R explains A
(B) Both true, R not explanation
(C) A true R false
(D) A false R true`}
                    />
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] text-slate-500 max-w-[70%]">Supports MCQ, Assertion-Reason, Match (pipe table), Fill-blanks, OR-choice, Descriptive. Marks via [MARKS:x].</p>
                      <button onClick={handleParse} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700 cursor-pointer shadow-md">
                        <FileText className="w-4 h-4" /> Parse & Review
                      </button>
                    </div>
                  </div>
                )}

                {tab === 'ai' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className={labelCls}>Topic / Prompt *</label>
                        <textarea rows={4} className={inputCls} value={aiTopic} onChange={(e) => setAiTopic(e.target.value)} placeholder="e.g. Newton's laws of motion, force and acceleration" />
                      </div>
                      <div className="space-y-3">
                        <div>
                          <label className={labelCls}>Question Type</label>
                          <select className={inputCls} value={aiType} onChange={(e) => setAiType(e.target.value)}>
                            {QUESTION_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                          </select>
                        </div>
                        <div>
                          <label className={labelCls}>Number of Questions (max 50)</label>
                          <input type="number" min={1} max={50} className={inputCls} value={aiCount} onChange={(e) => setAiCount(Math.min(50, Math.max(1, Number(e.target.value) || 1)))} />
                        </div>
                      </div>
                    </div>
                    <button onClick={handleAIGenerate} disabled={aiGenerating} className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-sm font-bold shadow-md hover:shadow-lg disabled:opacity-60 cursor-pointer">
                      {aiGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                      {aiGenerating ? 'Generating...' : 'Generate Questions with AI'}
                    </button>
                    <p className="text-[11px] text-slate-500">Uses Gemini API. Output is appended to the review list — edit or remove any question.</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT PANEL — Live review list */}
          <div className="lg:col-span-5">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden lg:sticky lg:top-[88px]">
              <div className="px-5 py-4 bg-gradient-to-r from-indigo-50 to-violet-50 border-b border-indigo-100 flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-extrabold text-slate-800">Review Questions</h2>
                  <p className="text-[11px] text-slate-500">Edit or remove before saving. Added questions stay here until save.</p>
                </div>
                {parsed.length > 0 && (
                  <button onClick={() => setParsed([])} className="text-xs font-bold text-slate-500 hover:text-rose-600 cursor-pointer">Clear All</button>
                )}
              </div>
              <div className="max-h-[calc(100vh-220px)] overflow-y-auto">
                {parsed.length === 0 ? (
                  <div className="p-10 text-center">
                    <ClipboardList className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                    <p className="text-sm text-slate-400 font-medium">No questions yet.</p>
                    <p className="text-xs text-slate-400 mt-1">Paste text and click <b>Parse & Review</b> or use <b>AI Generate</b>.</p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {parsed.map((q, idx) => (
                      <div key={q.id} className="p-4 hover:bg-slate-50/60 flex items-start gap-3">
                        <span className="text-xs font-bold text-slate-400 mt-1 w-6 shrink-0">{idx + 1}.</span>
                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">{typeLabel(q.type)}</span>
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">{q.marks}M</span>
                            {q.difficulty && <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600">{q.difficulty}</span>}
                            {q.tags?.includes('ai') && <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-violet-50 text-violet-700 border border-violet-200">AI</span>}
                          </div>
                          <textarea
                            rows={2}
                            className="w-full border border-gray-200 rounded-lg px-2.5 py-1.5 text-sm bg-white focus:outline-none focus:border-indigo-300 resize-none"
                            value={q.questionText}
                            onChange={(e) => updateParsed(q.id, { questionText: e.target.value })}
                          />
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min={1}
                              value={q.marks}
                              onChange={(e) => updateParsed(q.id, { marks: Math.max(1, Number(e.target.value) || 1) })}
                              className="w-16 border border-gray-200 rounded-lg px-2 py-1 text-xs font-bold bg-white focus:outline-none focus:border-indigo-300"
                              title="Marks"
                            />
                            <select
                              value={q.type}
                              onChange={(e) => updateParsed(q.id, { type: e.target.value })}
                              className="border border-gray-200 rounded-lg px-2 py-1 text-xs font-medium bg-white focus:outline-none focus:border-indigo-300"
                            >
                              {QUESTION_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                            </select>
                          </div>
                        </div>
                        <button onClick={() => removeParsed(q.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 shrink-0 cursor-pointer">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {parsed.length > 0 && (
                <div className="px-5 py-3 border-t bg-slate-50 flex items-center justify-between">
                  <span className="text-xs text-slate-600 font-medium">{parsed.length} questions · {totalMarks} marks</span>
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-bold shadow hover:shadow-md disabled:opacity-50 cursor-pointer"
                  >
                    {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    {saving ? 'Saving...' : 'Save All'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export { AcademicBulkImportPage };
export default AcademicBulkImportPage;
