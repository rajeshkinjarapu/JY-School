import React, { useState, useEffect } from 'react';
import { X, Save } from 'lucide-react';
import { MathText } from '../../components/MathText';

// A question type is only a category — it never decides marks. The user always sets "Marks".
export const QUESTION_TYPES = [
  { value: 'MCQ', label: 'MCQ' },
  { value: 'TRUE_FALSE', label: 'True / False' },
  { value: 'FILL_BLANKS', label: 'Fill in the Blanks' },
  { value: 'MATCH', label: 'Match the Following' },
  { value: 'ONE_WORD', label: 'One Word Answer' },
  { value: 'VSA_2M', label: 'Very Short Answer' },
  { value: 'SA_4M', label: 'Short Answer' },
  { value: 'LA_8M', label: 'Long Answer' },
  { value: 'ESSAY', label: 'Essay' },
  { value: 'ASSERTION_REASON', label: 'Assertion & Reason' },
  { value: 'PASSAGE', label: 'Passage Based' },
  { value: 'CASE_STUDY', label: 'Case Study' },
  { value: 'DIAGRAM', label: 'Diagram Based' },
  { value: 'DESCRIPTIVE', label: 'Descriptive' },
  { value: 'CUSTOM', label: 'Custom Type' },
  // Legacy mark-tied variants: kept only so older questions still resolve a label (hidden from pickers).
  { value: 'SA_1M', label: 'Short Answer' },
  { value: 'SA_3M', label: 'Short Answer' },
  { value: 'SA_5M', label: 'Short Answer' },
];

const LEGACY_TYPE_VALUES = ['SA_1M', 'SA_3M', 'SA_5M'];
export const QUESTION_TYPE_OPTIONS = QUESTION_TYPES.filter((t) => !LEGACY_TYPE_VALUES.includes(t.value));

export const EXAM_TYPES = ['SA_1', 'FA_1', 'SA_2', 'FA_2', 'UNIT', 'STATE_BOARD', 'MODEL', 'CUSTOM'];
export const DIFFICULTIES = ['EASY', 'MEDIUM', 'HARD'];

interface AcademicQuestionFormProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (payload: any) => Promise<void>;
  initial?: any;
  classes: { id: string; name: string; section: string }[];
  subjects: { id: string; name: string; classId?: string }[];
}

const emptyForm = (type = 'MCQ') => ({
  classId: '',
  subjectId: '',
  type,
  examType: 'CUSTOM',
  academicYear: '',
  difficulty: 'MEDIUM',
  marks: 1,
  chapter: '',
  topic: '',
  questionText: '',
  imageUrl: '',
  options: ['', '', '', ''],
  correctAnswer: '',
  assertion: '',
  reason: '',
  matchRows: [{ left: '', right: '' }],
  passageText: '',
  solution: '',
  tags: '',
});

export const AcademicQuestionForm: React.FC<AcademicQuestionFormProps> = ({ open, onClose, onSubmit, initial, classes, subjects }) => {
  const [form, setForm] = useState<any>(emptyForm());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) {
      if (initial) {
        setForm({
          ...emptyForm(initial.type || 'MCQ'),
          ...initial,
          options: initial.optionsJson ? JSON.parse(initial.optionsJson) : ['', '', '', ''],
          matchRows: initial.matchRowsJson ? JSON.parse(initial.matchRowsJson) : [{ left: '', right: '' }],
        });
      } else {
        setForm(emptyForm('MCQ'));
      }
    }
  }, [open, initial]);

  if (!open) return null;

  const setField = (key: string, value: any) => setForm((f: any) => ({ ...f, [key]: value }));

  const onTypeChange = (type: string) => {
    // Changing the type must never touch marks — the user decides marks.
    setForm((f: any) => ({ ...f, type }));
  };

  const handleSubmit = async () => {
    if (!form.classId || !form.subjectId || !form.questionText.trim()) {
      alert('Class, Subject and Question Text are required');
      return;
    }
    setSaving(true);
    try {
      const payload: any = {
        classId: form.classId,
        subjectId: form.subjectId,
        type: form.type,
        examType: form.examType,
        academicYear: form.academicYear || null,
        difficulty: form.difficulty,
        marks: Number(form.marks),
        chapter: form.chapter || null,
        topic: form.topic || null,
        questionText: form.questionText,
        imageUrl: form.imageUrl || null,
        solution: form.solution || null,
        tags: form.tags,
      };
      if (form.type === 'MCQ') {
        payload.optionsJson = JSON.stringify(form.options.filter(Boolean));
        payload.correctAnswer = form.correctAnswer || null;
      } else if (form.type === 'ASSERTION_REASON') {
        payload.assertion = form.assertion || null;
        payload.reason = form.reason || null;
        payload.correctAnswer = form.correctAnswer || null;
      } else if (form.type === 'MATCH') {
        payload.matchRowsJson = JSON.stringify(form.matchRows.filter((r: any) => r.left || r.right));
      } else if (form.type === 'PASSAGE') {
        payload.passageText = form.passageText || null;
      } else {
        payload.correctAnswer = form.correctAnswer || null;
      }
      await onSubmit(payload);
    } finally {
      setSaving(false);
    }
  };

  const inputCls = 'w-full border-2 border-gray-100 rounded-xl px-3.5 py-2.5 bg-gray-50 text-sm font-medium focus:bg-white outline-none focus:border-indigo-300 transition-all';
  const labelCls = 'block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wide';

  return (
    <div className="fixed inset-0 z-[100] bg-black/50 flex items-center justify-center p-4 print:hidden">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[92vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b bg-gradient-to-r from-indigo-700 to-blue-600">
          <h2 className="text-white font-extrabold text-lg">{initial ? 'Edit Question' : 'Add New Question'}</h2>
          <button onClick={onClose} className="text-white/80 hover:text-white p-1 rounded-lg hover:bg-white/10 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Class *</label>
              <select className={inputCls} value={form.classId} onChange={(e) => setField('classId', e.target.value)}>
                <option value="">Select Class</option>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name} {c.section}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Subject *</label>
              <select className={inputCls} value={form.subjectId} onChange={(e) => setField('subjectId', e.target.value)}>
                <option value="">Select Subject</option>
                {(() => {
                  // Filter subjects by selected class to avoid duplicates and mismatched classId
                  const forClass = form.classId ? subjects.filter((s) => s.classId === form.classId) : subjects;
                  // Dedupe by name
                  const seen = new Set<string>();
                  return forClass.filter((s) => {
                    const k = (s.name || '').trim().toUpperCase();
                    if (!k || seen.has(k)) return false;
                    seen.add(k);
                    return true;
                  });
                })().map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Question Type *</label>
              <select className={inputCls} value={form.type} onChange={(e) => onTypeChange(e.target.value)}>
                {QUESTION_TYPE_OPTIONS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className={labelCls}>Exam Type</label>
              <select className={inputCls} value={form.examType} onChange={(e) => setField('examType', e.target.value)}>
                {EXAM_TYPES.map((e) => <option key={e} value={e}>{e.replace('_', ' ')}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Difficulty</label>
              <select className={inputCls} value={form.difficulty} onChange={(e) => setField('difficulty', e.target.value)}>
                {DIFFICULTIES.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className={labelCls}>Marks</label>
              <input type="number" min="0" step="0.5" className={inputCls} value={form.marks} onChange={(e) => setField('marks', e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Image URL</label>
              <input className={inputCls} value={form.imageUrl} onChange={(e) => setField('imageUrl', e.target.value)} placeholder="https://..." />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Academic Year</label>
              <input className={inputCls} value={form.academicYear} onChange={(e) => setField('academicYear', e.target.value)} placeholder="e.g. 2026-2027" />
            </div>
            <div>
              <label className={labelCls}>Chapter</label>
              <input className={inputCls} value={form.chapter} onChange={(e) => setField('chapter', e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Topic</label>
              <input className={inputCls} value={form.topic} onChange={(e) => setField('topic', e.target.value)} />
            </div>
          </div>

          {(form.type === 'PASSAGE' || form.type === 'CASE_STUDY') && (
            <div>
              <label className={labelCls}>Passage / Case Study Text</label>
              <textarea rows={4} className={inputCls} value={form.passageText} onChange={(e) => setField('passageText', e.target.value)} placeholder="Enter the passage here..." />
            </div>
          )}

          {(form.type === 'ASSERTION_REASON') && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Assertion (A)</label>
                <textarea rows={3} className={inputCls} value={form.assertion} onChange={(e) => setField('assertion', e.target.value)} />
              </div>
              <div>
                <label className={labelCls}>Reason (R)</label>
                <textarea rows={3} className={inputCls} value={form.reason} onChange={(e) => setField('reason', e.target.value)} />
              </div>
            </div>
          )}

          <div>
            <label className={labelCls}>Question Text * (Telugu / English / LaTeX supported)</label>
            <textarea rows={3} className={inputCls} value={form.questionText} onChange={(e) => setField('questionText', e.target.value)} placeholder="Enter the question text... Use $...$ for equations." />
            {form.questionText.trim() && (
              <div className="mt-2 rounded-xl border border-indigo-100 bg-indigo-50/40 px-3 py-2">
                <p className="text-[10px] font-bold text-indigo-500 uppercase tracking-wide mb-1">Live Preview</p>
                <div className="text-sm text-slate-800 leading-relaxed">
                  <MathText text={form.questionText} />
                </div>
              </div>
            )}
          </div>

          {form.type === 'MCQ' && (
            <div className="space-y-2">
              <label className={labelCls}>Options</label>
              {form.options.map((opt: string, i: number) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="w-6 text-center font-bold text-indigo-700">{String.fromCharCode(65 + i)}</span>
                  <input
                    className={inputCls}
                    value={opt}
                    onChange={(e) => {
                      const opts = [...form.options];
                      opts[i] = e.target.value;
                      setField('options', opts);
                    }}
                    placeholder={`Option ${String.fromCharCode(65 + i)}`}
                  />
                </div>
              ))}
              <div>
                <label className={labelCls}>Correct Answer</label>
                <select className={inputCls} value={form.correctAnswer} onChange={(e) => setField('correctAnswer', e.target.value)}>
                  <option value="">Select correct option</option>
                  {['A', 'B', 'C', 'D'].map((l) => <option key={l} value={l}>{l}</option>)}
                </select>
              </div>
            </div>
          )}

          {form.type === 'MATCH' && (
            <div className="space-y-2">
              <label className={labelCls}>Match Rows (Left → Right)</label>
              {form.matchRows.map((row: any, i: number) => (
                <div key={i} className="grid grid-cols-2 gap-2">
                  <input className={inputCls} value={row.left} onChange={(e) => {
                    const rows = [...form.matchRows];
                    rows[i] = { ...rows[i], left: e.target.value };
                    setField('matchRows', rows);
                  }} placeholder="Left item" />
                  <input className={inputCls} value={row.right} onChange={(e) => {
                    const rows = [...form.matchRows];
                    rows[i] = { ...rows[i], right: e.target.value };
                    setField('matchRows', rows);
                  }} placeholder="Right item" />
                </div>
              ))}
              <button type="button" onClick={() => setField('matchRows', [...form.matchRows, { left: '', right: '' }])} className="text-xs font-bold text-indigo-600 hover:text-indigo-800 cursor-pointer">+ Add Row</button>
            </div>
          )}

          {form.type === 'TRUE_FALSE' && (
            <div>
              <label className={labelCls}>Correct Answer</label>
              <select className={inputCls} value={form.correctAnswer} onChange={(e) => setField('correctAnswer', e.target.value)}>
                <option value="">Select answer</option>
                <option value="True">True</option>
                <option value="False">False</option>
              </select>
            </div>
          )}

          {form.type !== 'MCQ' && form.type !== 'MATCH' && form.type !== 'ASSERTION_REASON' && form.type !== 'TRUE_FALSE' && (
            <div>
              <label className={labelCls}>Answer / Model Answer</label>
              <textarea rows={2} className={inputCls} value={form.correctAnswer} onChange={(e) => setField('correctAnswer', e.target.value)} />
            </div>
          )}

          {form.type === 'ASSERTION_REASON' && (
            <div>
              <label className={labelCls}>Correct Answer (A / B / C / D)</label>
              <input className={inputCls} value={form.correctAnswer} onChange={(e) => setField('correctAnswer', e.target.value.toUpperCase())} placeholder="A, B, C, or D" />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Solution / Explanation</label>
              <textarea rows={2} className={inputCls} value={form.solution} onChange={(e) => setField('solution', e.target.value)} />
            </div>
            <div>
              <label className={labelCls}>Tags (comma-separated)</label>
              <input className={inputCls} value={form.tags} onChange={(e) => setField('tags', e.target.value)} placeholder="algebra, quadratic, ..." />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t bg-gray-50">
          <button onClick={onClose} className="px-4 py-2 rounded-xl border-2 border-gray-200 text-slate-600 font-bold text-sm hover:bg-gray-100 cursor-pointer">Cancel</button>
          <button onClick={handleSubmit} disabled={saving} className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 text-white font-bold text-sm shadow-md hover:shadow-lg disabled:opacity-50 cursor-pointer">
            <Save className="w-4 h-4" />
            {saving ? 'Saving...' : (initial ? 'Update Question' : 'Save Question')}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AcademicQuestionForm;
