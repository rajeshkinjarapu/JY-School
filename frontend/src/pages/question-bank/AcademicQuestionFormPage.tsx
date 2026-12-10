import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Save,
  FilePlus2,
  ClipboardList,
  ListChecks,
  Lightbulb,
  Tags as TagsIcon,
  Eye,
  Plus,
  Trash2,
  CheckCircle2,
} from 'lucide-react';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';
import { useAuth } from '../../hooks/useAuth';
import { QUESTION_TYPES, QUESTION_TYPE_OPTIONS, EXAM_TYPES, DIFFICULTIES } from './AcademicQuestionForm';
import { MathText } from '../../components/MathText';

const ADD_SUBJECT = '__ADD_SUBJECT__';
const LEGACY_TYPE_MAP: Record<string, string> = { SA_1M: 'SA_4M', SA_3M: 'SA_4M', SA_5M: 'SA_4M' };

interface ClassObj {
  id: string;
  name: string;
  section: string;
}
interface Subject {
  id: string;
  name: string;
  classId?: string;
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
  matchRows: [
    { left: '', right: '' },
    { left: '', right: '' },
  ],
  passageText: '',
  tags: '',
});

const inputCls =
  'w-full border border-slate-200 rounded-lg px-3 py-2 bg-white text-sm font-medium text-slate-800 focus:outline-none focus:border-blue-400 focus:ring-2 focus:ring-blue-100 transition-all';
const labelCls = 'block text-[11px] font-bold text-slate-500 uppercase tracking-wide mb-1';

const Section: React.FC<{ icon: React.ReactNode; title: string; step: number; children: React.ReactNode }> = ({
  icon,
  title,
  step,
  children,
}) => (
  <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
    <div className="flex items-center gap-2.5 px-5 py-3 border-b border-slate-100 bg-slate-50/60">
      <div className="w-8 h-8 rounded-lg bg-blue-900 text-white flex items-center justify-center shrink-0">
        {icon}
      </div>
      <h2 className="text-sm font-black text-slate-800">
        <span className="text-slate-400 mr-1.5">Step {step}</span>
        {title}
      </h2>
    </div>
    <div className="p-5 space-y-4">{children}</div>
  </div>
);

export const AcademicQuestionFormPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);

  const { user } = useAuth();
  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';

  const [form, setForm] = useState<any>(emptyForm());
  const [classes, setClasses] = useState<ClassObj[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const setField = (key: string, value: any) => setForm((f: any) => ({ ...f, [key]: value }));

  const onTypeChange = (type: string) => {
    // A type change must never overwrite marks — the user decides marks.
    setForm((f: any) => ({ ...f, type }));
  };

  // Classes are shown without their section (10th, 9th, ...) — one entry per class name.
  const classOptions = useMemo(() => {
    const seen = new Set<string>();
    const out: { id: string; name: string }[] = [];
    classes.forEach((c) => {
      const name = (c.name || '').trim();
      if (!name || seen.has(name)) return;
      seen.add(name);
      out.push({ id: c.id, name });
    });
    return out;
  }, [classes]);

  // Keep the select matched even if the loaded question points at another section of the same class.
  const classValue = useMemo(() => {
    if (!form.classId) return '';
    if (classOptions.some((c) => c.id === form.classId)) return form.classId;
    const current = classes.find((c) => c.id === form.classId);
    const rep = current ? classOptions.find((c) => c.name === (current.name || '').trim()) : undefined;
    return rep?.id ?? form.classId;
  }, [classOptions, classes, form.classId]);

  const handleSubjectSelect = async (value: string) => {
    if (value !== ADD_SUBJECT) {
      setField('subjectId', value);
      return;
    }
    if (!form.classId) {
      alert('Please select a class first.');
      return;
    }
    const entered = (window.prompt('Enter new subject name (e.g. ENGLISH)') || '').trim();
    if (!entered) return;
    const existing = subjects.find(
      (s) => s.classId === form.classId && (s.name || '').trim().toUpperCase() === entered.toUpperCase(),
    );
    if (existing) {
      setField('subjectId', existing.id);
      return;
    }
    try {
      const res: any = await api.post('/api/subjects', { name: entered, classId: form.classId });
      const created = res.data?.data ?? res.data;
      if (!created?.id) throw new Error('Failed to create subject');
      setSubjects((prev) => [...prev, { id: created.id, name: created.name ?? entered, classId: form.classId }]);
      setField('subjectId', created.id);
    } catch (e: any) {
      alert('Failed to add subject: ' + (e?.response?.data?.message ?? e.message));
    }
  };

  // Load classes + subjects once
  useEffect(() => {
    (async () => {
      try {
        const [cRes, sRes] = await Promise.all([api.get('/api/classes?limit=5000'), api.get('/api/subjects?limit=5000')]);
        setClasses(((cRes.data as any)?.data ?? cRes.data ?? []) as ClassObj[]);
        setSubjects(((sRes.data as any)?.data ?? sRes.data ?? []) as Subject[]);
      } catch (e) {
        console.error(e);
      }
    })();
  }, []);

  // Load existing question when editing
  const loadQuestion = useCallback(async (qid: string) => {
    setLoading(true);
    try {
      const res: any = await api.get(`/api/academic-question-bank/questions/${qid}`);
      const q = res.data?.data ?? res.data;
      if (!q) return;
      setForm({
        ...emptyForm(q.type || 'MCQ'),
        ...q,
        type: LEGACY_TYPE_MAP[q.type] ?? (q.type || 'MCQ'),
        academicYear: q.academicYear ?? '',
        chapter: q.chapter ?? '',
        topic: q.topic ?? '',
        imageUrl: q.imageUrl ?? '',
        tags: q.tags ?? '',
        options: q.optionsJson ? JSON.parse(q.optionsJson) : ['', '', '', ''],
        matchRows: q.matchRowsJson
          ? JSON.parse(q.matchRowsJson)
          : [
              { left: '', right: '' },
              { left: '', right: '' },
            ],
      });
    } catch (e: any) {
      alert('Failed to load question: ' + (e?.response?.data?.message ?? e.message));
      navigate('/question-bank/academic');
    } finally {
      setLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    if (id) loadQuestion(id);
  }, [id, loadQuestion]);

  const classSubjects = useMemo(() => {
    const list = form.classId ? subjects.filter((s) => s.classId === form.classId) : subjects;
    const seen = new Set<string>();
    return list.filter((s) => {
      const k = (s.name || '').trim().toUpperCase();
      if (!k || seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }, [subjects, form.classId]);

  const validate = () => {
    const errs: string[] = [];
    if (!form.classId) errs.push('Class is required');
    if (!form.subjectId) errs.push('Subject is required');
    if (!form.questionText.trim()) errs.push('Question text is required');
    setErrors(errs);
    return errs.length === 0;
  };

  const buildPayload = () => {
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
      tags: form.tags || '',
    };
    if (form.type === 'MCQ') {
      payload.optionsJson = JSON.stringify(form.options.map((o: string) => o.trim()).filter(Boolean));
      payload.correctAnswer = form.correctAnswer || null;
    } else if (form.type === 'ASSERTION_REASON') {
      payload.assertion = form.assertion || null;
      payload.reason = form.reason || null;
      payload.correctAnswer = form.correctAnswer || null;
    } else if (form.type === 'MATCH') {
      payload.matchRowsJson = JSON.stringify(form.matchRows.filter((r: any) => r.left || r.right));
    } else if (form.type === 'PASSAGE' || form.type === 'CASE_STUDY') {
      payload.passageText = form.passageText || null;
      payload.correctAnswer = form.correctAnswer || null;
    } else {
      payload.correctAnswer = form.correctAnswer || null;
    }
    return payload;
  };

  const save = async (force = false) => {
    if (!validate()) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setSaving(true);
    try {
      const payload = { ...buildPayload(), ...(force ? { force: true } : {}) };
      if (isEdit) {
        await api.put(`/api/academic-question-bank/questions/${id}`, payload);
      } else {
        await api.post('/api/academic-question-bank/questions', payload);
      }
      navigate('/question-bank/academic');
    } catch (e: any) {
      const status = e?.response?.status;
      const msg = e?.response?.data?.message ?? e.message;
      if (status === 409 && !force) {
        if (confirm(`${msg}\n\nAdd this question anyway?`)) {
          await save(true);
        }
        return;
      }
      alert('Failed to save: ' + msg);
    } finally {
      setSaving(false);
    }
  };

  const typeLabel = QUESTION_TYPES.find((t) => t.value === form.type)?.label ?? form.type;
  // Non-empty options in order — matches exactly what gets saved, so A/B/C/D letters stay correct.
  const optionList = (form.options as string[]).map((o) => o.trim()).filter(Boolean);
  const showOptions = form.type === 'MCQ';
  const showMatch = form.type === 'MATCH';
  const showTrueFalse = form.type === 'TRUE_FALSE';
  const showAssertion = form.type === 'ASSERTION_REASON';
  const showPassage = form.type === 'PASSAGE' || form.type === 'CASE_STUDY';
  const showModelAnswer = !showOptions && !showMatch && !showTrueFalse && !showAssertion;

  return (
    <div className="min-h-full bg-[#F4F7FC] pb-16">
      <PageHeader
        title={isEdit ? 'Edit Question' : 'Add New Question'}
        icon={<FilePlus2 className="w-5 h-5" />}
        action={
          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/question-bank/academic')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/10 text-white hover:bg-white/20 text-sm font-bold transition-all cursor-pointer border border-white/20"
            >
              <ArrowLeft className="w-4 h-4" /> Back
            </button>
            <button
              onClick={() => save(false)}
              disabled={saving || loading}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-blue-900 hover:bg-blue-50 text-sm font-bold shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              <Save className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Question'}
            </button>
          </div>
        }
      />

      <div className="w-full max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8 pt-6">
        {errors.length > 0 && (
          <div className="mb-4 bg-rose-50 border border-rose-200 rounded-xl px-4 py-3">
            <p className="text-sm font-bold text-rose-700 mb-1">Please fix the following:</p>
            <ul className="list-disc list-inside text-xs font-medium text-rose-600 space-y-0.5">
              {errors.map((er, i) => (
                <li key={i}>{er}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          {/* Main form */}
          <div className="xl:col-span-2 space-y-4">
            {loading ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-400 font-medium">
                Loading question...
              </div>
            ) : (
              <>
                {/* Step 1 - Basic details */}
                <Section icon={<ClipboardList className="w-4 h-4" />} title="Basic Details" step={1}>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className={labelCls}>Class *</label>
                      <select
                        className={inputCls}
                        value={classValue}
                        onChange={(e) => {
                          setField('classId', e.target.value);
                          setField('subjectId', '');
                        }}
                      >
                        <option value="">Select Class</option>
                        {classOptions.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>Subject *</label>
                      <select
                        className={inputCls}
                        value={form.subjectId}
                        onChange={(e) => handleSubjectSelect(e.target.value)}
                      >
                        <option value="">Select Subject</option>
                        {classSubjects.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.name}
                          </option>
                        ))}
                        {isAdmin && <option value={ADD_SUBJECT}>+ Add new subject…</option>}
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>Question Type *</label>
                      <select className={inputCls} value={form.type} onChange={(e) => onTypeChange(e.target.value)}>
                        {QUESTION_TYPE_OPTIONS.map((t) => (
                          <option key={t.value} value={t.value}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    <div>
                      <label className={labelCls}>Exam Type</label>
                      <select className={inputCls} value={form.examType} onChange={(e) => setField('examType', e.target.value)}>
                        {EXAM_TYPES.map((e) => (
                          <option key={e} value={e}>
                            {e.replace('_', ' ')}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>Difficulty</label>
                      <select className={inputCls} value={form.difficulty} onChange={(e) => setField('difficulty', e.target.value)}>
                        {DIFFICULTIES.map((d) => (
                          <option key={d} value={d}>
                            {d}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>Marks</label>
                      <input
                        type="number"
                        min="0"
                        step="0.5"
                        className={inputCls}
                        value={form.marks}
                        onChange={(e) => setField('marks', e.target.value)}
                      />
                    </div>
                    <div>
                      <label className={labelCls}>Academic Year</label>
                      <input
                        className={inputCls}
                        value={form.academicYear}
                        onChange={(e) => setField('academicYear', e.target.value)}
                        placeholder="2026-2027"
                      />
                    </div>
                  </div>
                </Section>

                {/* Step 2 - Question content */}
                <Section icon={<ListChecks className="w-4 h-4" />} title="Question Content" step={2}>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className={labelCls}>Chapter</label>
                      <input className={inputCls} value={form.chapter} onChange={(e) => setField('chapter', e.target.value)} />
                    </div>
                    <div>
                      <label className={labelCls}>Topic</label>
                      <input className={inputCls} value={form.topic} onChange={(e) => setField('topic', e.target.value)} />
                    </div>
                    <div>
                      <label className={labelCls}>Image / Diagram URL</label>
                      <input
                        className={inputCls}
                        value={form.imageUrl}
                        onChange={(e) => setField('imageUrl', e.target.value)}
                        placeholder="https://..."
                      />
                    </div>
                  </div>

                  {showPassage && (
                    <div>
                      <label className={labelCls}>Passage / Case Study Text</label>
                      <textarea
                        rows={4}
                        className={inputCls}
                        value={form.passageText}
                        onChange={(e) => setField('passageText', e.target.value)}
                        placeholder="Enter the passage or case study text..."
                      />
                    </div>
                  )}

                  {showAssertion && (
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
                    <textarea
                      rows={4}
                      className={inputCls}
                      value={form.questionText}
                      onChange={(e) => setField('questionText', e.target.value)}
                      placeholder="Enter the question text... Use $...$ for equations."
                    />
                    {form.questionText.trim() && (
                      <div className="mt-2 rounded-lg border border-blue-100 bg-blue-50/40 px-3 py-2">
                        <p className="text-[10px] font-bold text-blue-500 uppercase tracking-wide mb-1">Live Preview</p>
                        <div className="text-sm text-slate-800 leading-relaxed">
                          <MathText text={form.questionText} />
                        </div>
                      </div>
                    )}
                  </div>

                  {form.imageUrl && (
                    <div>
                      <img src={form.imageUrl} alt="diagram" className="rounded-lg border max-h-48" />
                    </div>
                  )}
                </Section>

                {/* Step 3 - Answer options */}
                <Section icon={<CheckCircle2 className="w-4 h-4" />} title="Answer & Options" step={3}>
                  {showOptions && (
                    <div className="space-y-3">
                      <div>
                        <label className={labelCls}>Options — one per line</label>
                        <textarea
                          rows={5}
                          className={inputCls}
                          value={(form.options as string[]).join('\n')}
                          onChange={(e) => setField('options', e.target.value.split('\n'))}
                          placeholder={'Option A\nOption B\nOption C\nOption D'}
                        />
                        <p className="text-[11px] text-slate-400 mt-1">
                          Type each option on its own line — they are labelled A, B, C, D … automatically.
                        </p>
                      </div>
                      <div className="max-w-xs">
                        <label className={labelCls}>Correct Answer</label>
                        <select className={inputCls} value={form.correctAnswer} onChange={(e) => setField('correctAnswer', e.target.value)}>
                          <option value="">Select correct option</option>
                          {optionList.map((_: string, i: number) => (
                            <option key={i} value={String.fromCharCode(65 + i)}>
                              {String.fromCharCode(65 + i)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}

                  {showTrueFalse && (
                    <div className="max-w-xs">
                      <label className={labelCls}>Correct Answer</label>
                      <select className={inputCls} value={form.correctAnswer} onChange={(e) => setField('correctAnswer', e.target.value)}>
                        <option value="">Select answer</option>
                        <option value="True">True</option>
                        <option value="False">False</option>
                      </select>
                    </div>
                  )}

                  {showMatch && (
                    <div className="space-y-3">
                      <label className={labelCls}>Match the Following (Left → Right)</label>
                      {form.matchRows.map((row: any, i: number) => (
                        <div key={i} className="grid grid-cols-[1fr_1fr_auto] gap-2 items-center">
                          <input
                            className={inputCls}
                            value={row.left}
                            onChange={(e) => {
                              const rows = [...form.matchRows];
                              rows[i] = { ...rows[i], left: e.target.value };
                              setField('matchRows', rows);
                            }}
                            placeholder="Left item"
                          />
                          <input
                            className={inputCls}
                            value={row.right}
                            onChange={(e) => {
                              const rows = [...form.matchRows];
                              rows[i] = { ...rows[i], right: e.target.value };
                              setField('matchRows', rows);
                            }}
                            placeholder="Right item"
                          />
                          {form.matchRows.length > 2 && (
                            <button
                              type="button"
                              onClick={() => setField('matchRows', form.matchRows.filter((_: any, idx: number) => idx !== i))}
                              className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => setField('matchRows', [...form.matchRows, { left: '', right: '' }])}
                        className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:text-blue-900 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Row
                      </button>
                    </div>
                  )}

                  {showAssertion && (
                    <div className="max-w-xs">
                      <label className={labelCls}>Correct Answer (A / B / C / D)</label>
                      <input
                        className={inputCls}
                        value={form.correctAnswer}
                        onChange={(e) => setField('correctAnswer', e.target.value.toUpperCase())}
                        placeholder="A, B, C, or D"
                      />
                    </div>
                  )}

                  {showModelAnswer && (
                    <div>
                      <label className={labelCls}>Model Answer</label>
                      <textarea rows={2} className={inputCls} value={form.correctAnswer} onChange={(e) => setField('correctAnswer', e.target.value)} />
                    </div>
                  )}
                </Section>

                {/* Step 4 - Organization */}
                <Section icon={<TagsIcon className="w-4 h-4" />} title="Organization" step={4}>
                  <div>
                    <label className={labelCls}>Tags (comma-separated)</label>
                    <input
                      className={inputCls}
                      value={form.tags}
                      onChange={(e) => setField('tags', e.target.value)}
                      placeholder="algebra, quadratic, exercise-3.2"
                    />
                  </div>
                </Section>

                <div className="flex items-center justify-end gap-3 pb-2">
                  <button
                    onClick={() => navigate('/question-bank/academic')}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 font-bold text-sm hover:bg-slate-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => save(false)}
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-b from-blue-900 to-indigo-900 text-white font-bold text-sm shadow-md hover:from-blue-800 disabled:opacity-50 cursor-pointer"
                  >
                    <Save className="w-4 h-4" /> {saving ? 'Saving...' : isEdit ? 'Update Question' : 'Save Question'}
                  </button>
                </div>
              </>
            )}
          </div>

          {/* Live preview sidebar */}
          <div className="xl:col-span-1">
            <div className="xl:sticky xl:top-4 space-y-4">
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="flex items-center gap-2 px-4 py-3 border-b border-slate-100 bg-slate-50/60">
                  <Eye className="w-4 h-4 text-blue-800" />
                  <h2 className="text-sm font-black text-slate-800">Live Preview</h2>
                </div>
                <div className="p-4 space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                      {typeLabel}
                    </span>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                      {form.marks} Marks
                    </span>
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-600">
                      {form.difficulty}
                    </span>
                  </div>

                  {form.passageText && (
                    <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                      <p className="text-[10px] font-bold text-slate-500 uppercase mb-1">Passage</p>
                      <p className="text-xs text-slate-700 whitespace-pre-wrap">{form.passageText}</p>
                    </div>
                  )}

                  {form.assertion && (
                    <p className="text-xs text-slate-700">
                      <span className="font-bold">A:</span> {form.assertion}
                    </p>
                  )}
                  {form.reason && (
                    <p className="text-xs text-slate-700">
                      <span className="font-bold">R:</span> {form.reason}
                    </p>
                  )}

                  <div className="rounded-lg bg-blue-50/50 border border-blue-100 p-3">
                    <p className="text-[10px] font-bold text-blue-500 uppercase mb-1">Question</p>
                    <div className="text-sm text-slate-800 leading-relaxed">
                      {form.questionText ? <MathText text={form.questionText} /> : <span className="text-slate-400">Question text appears here...</span>}
                    </div>
                  </div>

                  {showOptions && form.options.some((o: string) => o.trim()) && (
                    <div className="space-y-1.5">
                      {form.options.map((opt: string, i: number) =>
                        opt.trim() ? (
                          <div
                            key={i}
                            className={`px-2.5 py-1.5 rounded-lg border text-xs ${
                              form.correctAnswer === String.fromCharCode(65 + i)
                                ? 'bg-emerald-50 border-emerald-300 font-semibold text-emerald-800'
                                : 'bg-white border-slate-200 text-slate-700'
                            }`}
                          >
                            <span className="font-bold mr-1.5">{String.fromCharCode(65 + i)}.</span>
                            {opt}
                          </div>
                        ) : null,
                      )}
                    </div>
                  )}

                  {showMatch && form.matchRows.some((r: any) => r.left || r.right) && (
                    <div className="rounded-lg border border-slate-100 divide-y divide-slate-100">
                      {form.matchRows.map((r: any, i: number) =>
                        r.left || r.right ? (
                          <div key={i} className="grid grid-cols-2 gap-2 text-xs px-2.5 py-1.5">
                            <span className="text-slate-700">{r.left}</span>
                            <span className="text-slate-500">→ {r.right}</span>
                          </div>
                        ) : null,
                      )}
                    </div>
                  )}

                  {form.correctAnswer && !showOptions && (
                    <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs">
                      <span className="font-bold text-emerald-700">Answer: </span>
                      <span className="text-slate-700">{form.correctAnswer}</span>
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-blue-900 rounded-2xl p-4 text-white">
                <p className="text-xs font-bold mb-1 flex items-center gap-1.5">
                  <Lightbulb className="w-3.5 h-3.5 text-amber-400" /> Tip
                </p>
                <p className="text-[11px] text-blue-100 leading-relaxed">
                  Use <span className="font-mono bg-white/10 px-1 rounded">$x^2$</span> style LaTeX for equations. Telugu and
                  English text are both supported.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AcademicQuestionFormPage;
