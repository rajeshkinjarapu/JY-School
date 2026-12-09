import React, { useMemo, useState } from 'react';
import { X, Wand2, FileText, Save, Trash2, Sparkles, Loader2 } from 'lucide-react';
import api from '../../api/axios';
import { QUESTION_TYPES, EXAM_TYPES, DIFFICULTIES } from './AcademicQuestionForm';
import { parseContentToQuestionItems, type QuestionItem } from './questionBlockCodec';

interface ClassObj { id: string; name: string; section: string; }
interface Subject { id: string; name: string; }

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

interface Props {
  open: boolean;
  onClose: () => void;
  classes: ClassObj[];
  subjects: Subject[];
  onSaved: () => void;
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

export const AcademicBulkImportModal: React.FC<Props> = ({ open, onClose, classes, subjects, onSaved }) => {
  const [tab, setTab] = useState<'paste' | 'ai'>('paste');

  // Shared defaults
  const [classId, setClassId] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [examType, setExamType] = useState('CUSTOM');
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

  const inputCls = 'w-full border-2 border-gray-100 rounded-xl px-3 py-2 bg-gray-50 text-sm font-medium focus:bg-white outline-none focus:border-indigo-300 transition-all';
  const labelCls = 'block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wide';

  const handleParse = () => {
    if (!rawText.trim()) return;
    const items = parseContentToQuestionItems(rawText, 'DESCRIPTIVE', '1');
    const mapped = items.map((it) =>
      parseQuestionItem(it, { examType, difficulty, chapter: chapter || null, topic: topic || null }),
    ).filter((q) => q.questionText.trim().length > 0);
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
      const subjectName = subjects.find((s) => s.id === subjectId)?.name;
      const res: any = await api.post('/api/academic-question-bank/questions/generate', {
        topic: aiTopic.trim() || undefined,
        subject: subjectName,
        chapter: chapter.trim() || undefined,
        class: className,
        type: aiType,
        count: aiCount,
        difficulty,
        marks: DEFAULT_MARKS[aiType],
        examType,
      });
      const data = res.data?.data ?? res.data;
      const questions: any[] = data?.questions || [];
      setParsed(
        questions.map((q, i) => ({
          id: `ai-${Date.now()}-${i}`,
          type: q.type || aiType,
          marks: Number(q.marks) || DEFAULT_MARKS[q.type || aiType] || 2,
          difficulty: q.difficulty || difficulty,
          examType: q.examType || examType,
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
        })),
      );
      setTab('paste'); // switch to review (parsed list)
    } catch (e: any) {
      alert('AI generation failed: ' + (e?.response?.data?.message ?? e.message));
    } finally {
      setAiGenerating(false);
    }
  };

  const removeParsed = (id: string) => setParsed((prev) => prev.filter((p) => p.id !== id));

  const handleSave = async () => {
    if (!classId || !subjectId) {
      alert('Select Class and Subject');
      return;
    }
    if (parsed.length === 0) {
      alert('No questions to save');
      return;
    }
    setSaving(true);
    try {
      const payload = parsed.map((q) => ({
        ...q,
        classId,
        subjectId,
        chapter: q.chapter || chapter || null,
        topic: q.topic || topic || null,
      }));
      await api.post('/api/academic-question-bank/questions/bulk', { questions: payload });
      alert(`${parsed.length} questions saved successfully!`);
      setParsed([]);
      setRawText('');
      setAiTopic('');
      onSaved();
      onClose();
    } catch (e: any) {
      alert('Bulk save failed: ' + (e?.response?.data?.message ?? e.message));
    } finally {
      setSaving(false);
    }
  };

  const totalMarks = useMemo(() => parsed.reduce((s, q) => s + (Number(q.marks) || 0), 0), [parsed]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b">
          <div>
            <h2 className="text-lg font-extrabold text-slate-800">Bulk Add Questions</h2>
            <p className="text-xs text-slate-500 mt-0.5">Paste multiple questions at once or generate them with AI</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100 cursor-pointer">
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b">
          <button
            onClick={() => setTab('paste')}
            className={`flex-1 py-3 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer ${tab === 'paste' ? 'text-indigo-600 border-b-2 border-indigo-600 bg-indigo-50/50' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            <FileText className="w-4 h-4" /> Paste Text
          </button>
          <button
            onClick={() => setTab('ai')}
            className={`flex-1 py-3 text-sm font-bold flex items-center justify-center gap-2 cursor-pointer ${tab === 'ai' ? 'text-violet-600 border-b-2 border-violet-600 bg-violet-50/50' : 'text-slate-500 hover:bg-slate-50'}`}
          >
            <Sparkles className="w-4 h-4" /> AI Generate
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Shared defaults */}
          <div className="bg-gradient-to-r from-indigo-50 to-violet-50 rounded-2xl p-4 border border-indigo-100">
            <p className="text-xs font-bold text-indigo-700 mb-3 uppercase tracking-wide">Defaults (applied to all questions)</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <div>
                <label className={labelCls}>Class *</label>
                <select className={inputCls} value={classId} onChange={(e) => setClassId(e.target.value)}>
                  <option value="">Select</option>
                  {classes.map((c) => <option key={c.id} value={c.id}>{c.name} {c.section}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>Subject *</label>
                <select className={inputCls} value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
                  <option value="">Select</option>
                  {subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>Exam Type</label>
                <select className={inputCls} value={examType} onChange={(e) => setExamType(e.target.value)}>
                  {EXAM_TYPES.map((e) => <option key={e} value={e}>{e.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>Difficulty</label>
                <select className={inputCls} value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                  {DIFFICULTIES.map((d) => <option key={d.value} value={d.value}>{d.label}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>Chapter</label>
                <input className={inputCls} value={chapter} onChange={(e) => setChapter(e.target.value)} placeholder="e.g. Chapter 5" />
              </div>
              <div>
                <label className={labelCls}>Topic</label>
                <input className={inputCls} value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. Photosynthesis" />
              </div>
            </div>
          </div>

          {/* Paste tab */}
          {tab === 'paste' && (
            <div className="space-y-4">
              <div>
                <label className={labelCls}>Paste Questions (separate each question with a blank line)</label>
                <textarea
                  rows={10}
                  className={inputCls}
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
                <div className="flex items-center justify-between mt-2">
                  <p className="text-[11px] text-slate-500">Supports MCQ, Assertion-Reason, Match (pipe table), Fill-blanks, OR-choice, Descriptive. Marks via [MARKS:x].</p>
                  <button onClick={handleParse} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700 cursor-pointer">
                    <FileText className="w-4 h-4" /> Parse & Review
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* AI tab */}
          {tab === 'ai' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Topic / Prompt *</label>
                  <textarea rows={3} className={inputCls} value={aiTopic} onChange={(e) => setAiTopic(e.target.value)} placeholder="e.g. Newton's laws of motion, force and acceleration" />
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
              <button onClick={handleAIGenerate} disabled={aiGenerating} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-sm font-bold shadow-md hover:shadow-lg disabled:opacity-60 cursor-pointer">
                {aiGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
                {aiGenerating ? 'Generating...' : 'Generate Questions with AI'}
              </button>
              <p className="text-[11px] text-slate-500">Uses Gemini API. Output is reviewed before saving — edit or remove any question below.</p>
            </div>
          )}

          {/* Parsed review list */}
          {parsed.length > 0 && (
            <div className="border-2 border-indigo-100 rounded-2xl overflow-hidden">
              <div className="px-4 py-3 bg-indigo-50 flex items-center justify-between">
                <span className="text-sm font-bold text-indigo-700">Review ({parsed.length} questions · {totalMarks} marks)</span>
                <button onClick={() => setParsed([])} className="text-xs font-bold text-slate-500 hover:text-rose-600 cursor-pointer">Clear All</button>
              </div>
              <div className="max-h-[40vh] overflow-y-auto divide-y divide-gray-100">
                {parsed.map((q, idx) => (
                  <div key={q.id} className="p-3 hover:bg-slate-50 flex items-start gap-3">
                    <span className="text-xs font-bold text-slate-400 mt-0.5 w-6 shrink-0">{idx + 1}.</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">{typeLabel(q.type)}</span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">{q.marks}M</span>
                        {q.difficulty && <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-600">{q.difficulty}</span>}
                        {q.tags?.includes('ai') && <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-violet-50 text-violet-700 border border-violet-200">AI</span>}
                      </div>
                      <textarea
                        rows={2}
                        className="w-full border border-gray-200 rounded-lg px-2 py-1.5 text-sm bg-white focus:outline-none focus:border-indigo-300 resize-none"
                        value={q.questionText}
                        onChange={(e) => setParsed((prev) => prev.map((p) => (p.id === q.id ? { ...p, questionText: e.target.value } : p)))}
                      />
                    </div>
                    <button onClick={() => removeParsed(q.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 shrink-0 cursor-pointer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t bg-gray-50 flex items-center justify-between">
          <span className="text-xs text-slate-500">{parsed.length > 0 ? `${parsed.length} questions ready` : 'Parse or generate to review'}</span>
          <div className="flex items-center gap-2">
            <button onClick={onClose} className="px-4 py-2 rounded-xl border-2 border-gray-200 text-slate-600 text-sm font-bold hover:bg-white cursor-pointer">
              Cancel
            </button>
            <button onClick={handleSave} disabled={saving || parsed.length === 0} className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-sm font-bold shadow-md hover:shadow-lg disabled:opacity-50 cursor-pointer">
              <Save className="w-4 h-4" /> {saving ? 'Saving...' : `Save ${parsed.length} Questions`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AcademicBulkImportModal;
