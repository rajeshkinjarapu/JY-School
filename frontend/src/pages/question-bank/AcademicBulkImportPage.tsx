import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Wand2, FileText, Save, Trash2, Sparkles, Loader2, ClipboardList, Upload, Settings2, Download } from 'lucide-react';
import api from '../../api/axios';
import { useAuth } from '../../hooks/useAuth';
import { PageHeader } from '../../components/UI/PageHeader';
import { QuestionBankNav } from '../../components/UI/QuestionBankNav';
import { QUESTION_TYPES, QUESTION_TYPE_OPTIONS, DIFFICULTIES } from './AcademicQuestionForm';
import { parseContentToQuestionItems, type QuestionItem } from './questionBlockCodec';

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

// Chapter is the only tagging level we collect on import — questions are never given a topic here.
const parseQuestionItem = (item: QuestionItem, defaults: { examType: string; difficulty: string; chapter: string | null }): ParsedQuestion => {
  const type = KIND_TO_TYPE[item.kind] || 'SA_4M';
  const marks = Number(item.marks) || DEFAULT_MARKS[type] || 2;
  const q: ParsedQuestion = {
    id: item.id,
    type,
    marks,
    difficulty: defaults.difficulty,
    examType: defaults.examType,
    chapter: defaults.chapter,
    topic: null,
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

// Spreadsheet rows -> plain text for the shared parser.
// One row = one question: column A is the question, any numeric cell is treated as marks,
// and the remaining cells become options (A, B, C, D ...).
const SHEET_HEADER_RE = /^(s\.?\s*no\.?|no\.?|q\.?\s*no\.?|question|questions|ప్రశ్న)$/i;

const sheetRowsToText = (rows: unknown[][]): string =>
  rows
    .map((row) => {
      const cells = (row || []).map((c) => String(c ?? '').trim());
      const question = cells[0];
      if (!question || SHEET_HEADER_RE.test(question)) return '';
      let marks = '';
      const options: string[] = [];
      cells.slice(1).forEach((cell) => {
        if (!cell) return;
        if (!marks && /^\d{1,3}$/.test(cell)) {
          marks = cell;
          return;
        }
        options.push(cell);
      });
      const head = marks ? `${question} [MARKS:${marks}]` : question;
      return [head, ...options.map((o, i) => `(${String.fromCharCode(65 + i)}) ${o}`)].join('\n');
    })
    .filter(Boolean)
    .join('\n\n');

// Ready-made samples so teachers can see the exact layout the importer expects.
const SAMPLE_SHEET_ROWS: (string | number)[][] = [
  ['Question', 'Marks', 'Option A', 'Option B', 'Option C', 'Option D'],
  ['What is the capital of India?', 1, 'Mumbai', 'New Delhi', 'Kolkata', 'Chennai'],
  ['Which gas do plants absorb during photosynthesis?', 1, 'Oxygen', 'Carbon dioxide', 'Nitrogen', 'Hydrogen'],
  ['Explain the water cycle with a diagram.', 5],
];

const SAMPLE_PARAGRAPHS: string[][] = [
  ['1. What is the capital of India? [MARKS:1]', '(A) Mumbai', '(B) New Delhi', '(C) Kolkata', '(D) Chennai'],
  ['2. Define photosynthesis. [MARKS:2]'],
  ['3. The process of ____ is used by plants to make food. [MARKS:1]'],
  [
    '4. Assertion (A): Water is a compound.',
    'Reason (R): It is made of hydrogen and oxygen.',
    '(A) Both A and R are true and R is the correct explanation of A.',
    '(B) Both A and R are true but R is not the correct explanation of A.',
    '(C) A is true but R is false.',
    '(D) A is false but R is true.',
  ],
  ["5. Explain Newton's laws of motion. [MARKS:8]", '[OR]', 'Explain the laws of thermodynamics. [MARKS:8]'],
];

const saveBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
};

const downloadSampleExcel = async () => {
  const XLSX: any = await import('xlsx');
  const sheet = XLSX.utils.aoa_to_sheet(SAMPLE_SHEET_ROWS);
  sheet['!cols'] = [{ wch: 55 }, { wch: 8 }, { wch: 18 }, { wch: 18 }, { wch: 18 }, { wch: 18 }];
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, 'Questions');
  const out = XLSX.write(book, { bookType: 'xlsx', type: 'array' });
  saveBlob(new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'question-import-sample.xlsx');
};

const escapeXml = (value: string) => value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Word import runs through mammoth's HTML output: <br> is a line inside a question and
// </p> ends the question, which is exactly the layout the shared parser expects.
const htmlToText = (html: string): string =>
  html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<tr[^>]*>/gi, '')
    .replace(/<\/(td|th)>\s*<\/(tr)>/gi, '')
    .replace(/<\/(td|th)>/gi, ' | ')
    .replace(/<\/(p|h[1-6]|li)>/gi, '\n\n')
    .replace(/<\/(tr|table|ul|ol)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/ \|\s*(?=\n)/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

// A .docx is just a zip of XML parts — this writes the smallest one Word and the importer both accept.
const downloadSampleWord = async () => {
  const jszip: any = await import('jszip');
  const JSZip = jszip.default ?? jszip;
  const zip = new JSZip();
  const body = SAMPLE_PARAGRAPHS.map(
    (lines) =>
      '<w:p>'
      + lines
        .map((line, i) => `${i > 0 ? '<w:r><w:br/></w:r>' : ''}<w:r><w:t xml:space="preserve">${escapeXml(line)}</w:t></w:r>`)
        .join('')
      + '</w:p>'
  ).join('');
  zip.file(
    '[Content_Types].xml',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
      + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
      + '<Default Extension="xml" ContentType="application/xml"/>'
      + '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
      + '</Types>'
  );
  zip.folder('_rels')!.file(
    '.rels',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
      + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>'
      + '</Relationships>'
  );
  zip.folder('word')!.file(
    'document.xml',
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'
      + body
      + '<w:sectPr/></w:body></w:document>'
  );
  const blob = await zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  });
  saveBlob(blob, 'question-import-sample.docx');
};

const inputCls = 'w-full border border-slate-200 rounded-xl px-3.5 py-2.5 bg-slate-50/70 text-sm font-medium text-slate-800 placeholder:text-slate-400 outline-none focus:bg-white focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition-all';
const labelCls = 'block text-[11px] font-bold text-slate-500 uppercase tracking-wide mb-1.5';

const AcademicBulkImportPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';
  const [classes, setClasses] = useState<ClassObj[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [tab, setTab] = useState<'paste' | 'ai' | 'file'>('paste');

  // Shared defaults
  const [classNameSel, setClassNameSel] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [examType, setExamType] = useState('SA_1');
  const [examTypeCustom, setExamTypeCustom] = useState('');
  const [difficulty, setDifficulty] = useState('MEDIUM');
  const [chapter, setChapter] = useState('');

  // Paste tab
  const [rawText, setRawText] = useState('');

  // Upload tab
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState('');
  const [fileText, setFileText] = useState('');
  const [fileBusy, setFileBusy] = useState(false);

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

  // Every source (paste / upload / AI) funnels into the same review-queue mapper.
  const applyParsedText = (text: string) => {
    const items = parseContentToQuestionItems(text, 'DESCRIPTIVE', '1');
    const mapped = items
      .map((it) => parseQuestionItem(it, { examType: resolvedExamType, difficulty, chapter: chapter || null }))
      .filter((q) => q.questionText.trim().length > 0);
    setParsed(mapped);
    return mapped.length;
  };

  const handleParse = () => {
    if (!rawText.trim()) return;
    applyParsedText(rawText);
  };

  const handleFilePick = async (file?: File | null) => {
    if (!file) return;
    const ext = (file.name.split('.').pop() || '').toLowerCase();
    if (!['docx', 'xlsx', 'xls', 'csv'].includes(ext)) {
      alert('Unsupported file type. Please use Word (.docx) or Excel (.xlsx, .xls, .csv).');
      return;
    }
    setFileBusy(true);
    setFileName(file.name);
    try {
      let text = '';
      if (ext === 'docx') {
        const mammoth: any = await import('mammoth');
        const { value } = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() });
        text = htmlToText(value || '');
      } else {
        const XLSX: any = await import('xlsx');
        const wb = XLSX.read(await file.arrayBuffer(), { type: 'array' });
        const rows: unknown[][] = wb.SheetNames.flatMap((n: string) =>
          XLSX.utils.sheet_to_json(wb.Sheets[n], { header: 1, blankrows: false }) as unknown[][]
        );
        text = sheetRowsToText(rows);
      }
      if (!text.trim()) {
        alert('Nothing readable was found in this file.');
        return;
      }
      setFileText(text);
      applyParsedText(text);
    } catch (e: any) {
      alert('Failed to read the file: ' + (e?.message ?? e));
    } finally {
      setFileBusy(false);
    }
  };

  const handleAIGenerate = async () => {
    if (!aiTopic.trim() && !chapter.trim()) {
      alert('Enter a topic or chapter');
      return;
    }
    setAiGenerating(true);
    try {
      const className = classNameSel.trim() || undefined;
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

  // Resolve the manually typed subject name to a subjectId for each target class.
  // Reuses an existing subject when the name matches; otherwise creates one (admins only).
  const handleSave = async () => {
    if (!selectedClass) {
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
      const name = subjectName.trim();
      const targetClassIds = selectedClass.ids;
      const subjectIdByClass: Record<string, string> = {};

      for (const cid of targetClassIds) {
        const match = subjects.find(
          (s) => (s.name || '').trim().toLowerCase() === name.toLowerCase() && (!s.classId || s.classId === cid)
        );
        if (match) {
          subjectIdByClass[cid] = match.id;
          continue;
        }
        if (!isAdmin) {
          alert(`Subject "${name}" was not found for ${selectedClass.name}. Pick an existing subject, or ask an admin to create it.`);
          setSaving(false);
          return;
        }
        const res: any = await api.post('/api/subjects', { name, classId: cid });
        const created = res.data?.data ?? res.data;
        if (!created?.id) throw new Error(`Failed to create subject "${name}"`);
        subjectIdByClass[cid] = created.id as string;
        setSubjects((prev) => [...prev, { id: created.id, name: created.name || name, classId: cid }]);
      }

      const payload = targetClassIds.flatMap((cid) =>
        parsed.map((q) => ({
          ...q,
          classId: cid,
          subjectId: subjectIdByClass[cid],
          examType: resolvedExamType,
          chapter: q.chapter || chapter || null,
          topic: q.topic || null,
        }))
      );

      await api.post('/api/academic-question-bank/questions/bulk', { questions: payload });
      alert(
        targetClassIds.length > 1
          ? `${parsed.length} questions saved to ${targetClassIds.length} sections (${payload.length} total).`
          : `${parsed.length} questions saved successfully!`
      );
      navigate('/question-bank/academic');
    } catch (e: any) {
      alert('Bulk save failed: ' + (e?.response?.data?.message ?? e.message));
    } finally {
      setSaving(false);
    }
  };

  const totalMarks = useMemo(() => parsed.reduce((s, q) => s + (Number(q.marks) || 0), 0), [parsed]);

  // Classes are stored per-section (e.g. "3rd A", "3rd B"). Show one entry per class name
  // and keep every section's id so the import can be saved to all of them.
  const classOptions = useMemo(() => {
    const map = new Map<string, { name: string; ids: string[] }>();
    classes.forEach((c) => {
      const name = (c.name || '').trim();
      if (!name) return;
      const key = name.toLowerCase();
      const found = map.get(key);
      if (found) found.ids.push(c.id);
      else map.set(key, { name, ids: [c.id] });
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
  }, [classes]);

  const selectedClass = useMemo(
    () => classOptions.find((c) => c.name.toLowerCase() === classNameSel.trim().toLowerCase()) || null,
    [classOptions, classNameSel]
  );

  return (
    <div className="h-full bg-slate-50 flex flex-col overflow-hidden">
      <PageHeader
        title="Bulk Import Questions"
        icon={<Upload className="w-5 h-5" />}
        action={
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden sm:flex items-center gap-4 px-4 py-1.5 rounded-xl bg-white/10 border border-white/20 backdrop-blur-sm">
              <div className="text-center">
                <div className="text-base font-black text-white leading-none">{parsed.length}</div>
                <div className="text-[9px] font-bold text-white/70 uppercase tracking-wider">Questions</div>
              </div>
              <div className="w-px h-7 bg-white/20" />
              <div className="text-center">
                <div className="text-base font-black text-white leading-none">{totalMarks}</div>
                <div className="text-[9px] font-bold text-white/70 uppercase tracking-wider">Marks</div>
              </div>
            </div>
            <button
              onClick={handleSave}
              disabled={saving || parsed.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-indigo-800 hover:bg-indigo-50 text-sm font-bold shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {saving ? 'Saving...' : 'Save All'}
            </button>
          </div>
        }
      />

      <QuestionBankNav />

      <div className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden w-full max-w-[1600px] mx-auto px-3 sm:px-6 py-4">
        <div className="lg:h-full lg:min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* LEFT PANEL — Configuration + Source */}
          <div className="lg:col-span-7 lg:h-full lg:min-h-0 lg:overflow-y-auto space-y-4 lg:pr-1">
            {/* Setup details */}
            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm">
              <header className="flex items-center gap-3 px-4 sm:px-5 py-3 border-b border-slate-100">
                <span className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <Settings2 className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm font-black text-slate-800">Setup Details</h2>
                  <p className="text-[11px] text-slate-400">Applied to every question you import</p>
                </div>
              </header>

              <div className="p-4 sm:p-5 space-y-5">
                {/* Target */}
                <div>
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Target</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className={labelCls}>Class <span className="text-rose-500">*</span></label>
                      <select className={inputCls} value={classNameSel} onChange={(e) => setClassNameSel(e.target.value)}>
                        <option value="">Select class</option>
                        {classOptions.map((c) => <option key={c.name} value={c.name}>{c.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>Subject <span className="text-rose-500">*</span></label>
                      <input
                        className={inputCls}
                        value={subjectName}
                        onChange={(e) => setSubjectName(e.target.value)}
                        placeholder="Type subject name (e.g. BIOLOGY)"
                      />
                      <p className="text-[10px] text-slate-400 mt-1">
                        {isAdmin
                          ? 'New subject is created automatically for every section.'
                          : 'Type an existing subject name.'}
                      </p>
                    </div>
                    <div className="sm:col-span-2">
                      <label className={labelCls}>Chapter</label>
                      <input className={inputCls} value={chapter} onChange={(e) => setChapter(e.target.value)} placeholder="e.g. Respiration" />
                    </div>
                  </div>
                </div>

                {/* Exam settings */}
                <div className="pt-4 border-t border-slate-100">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Exam Settings</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className={labelCls}>Difficulty</label>
                      <select className={inputCls} value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
                        {DIFFICULTIES.map((d) => (
                          <option key={d} value={d}>{d.charAt(0) + d.slice(1).toLowerCase()}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={labelCls}>Exam Type</label>
                      <select className={inputCls} value={examType} onChange={(e) => setExamType(e.target.value)}>
                        {EXAM_TEMPLATES.map((t) => (
                          <option key={t} value={t}>{t.replace('_', ' ')}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  {examType === 'CUSTOM' && (
                    <div className="mt-3.5">
                      <label className={labelCls}>Custom Exam Type</label>
                      <input
                        className={inputCls}
                        value={examTypeCustom}
                        onChange={(e) => setExamTypeCustom(e.target.value)}
                        placeholder="e.g. QUARTERLY, HALF_YEARLY, PRE-FINAL"
                      />
                    </div>
                  )}
                </div>
              </div>
            </section>

            {/* Source — Paste text or AI generate */}
            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm">
              <header className="flex items-center gap-3 px-4 sm:px-5 py-3 border-b border-slate-100">
                <span className="w-8 h-8 rounded-lg bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-sm font-black text-slate-800">Add Questions</h2>
                  <p className="text-[11px] text-slate-400">Paste text, upload a file, or generate with AI</p>
                </div>
              </header>
              <div className="p-3 sm:p-4">
                <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 mb-4">
                  <button
                    onClick={() => setTab('paste')}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${tab === 'paste' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                  >
                    <FileText className="w-4 h-4" /> Paste Text
                  </button>
                  <button
                    onClick={() => setTab('file')}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${tab === 'file' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                  >
                    <Upload className="w-4 h-4" /> Upload File
                  </button>
                  <button
                    onClick={() => setTab('ai')}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all cursor-pointer ${tab === 'ai' ? 'bg-white text-violet-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                  >
                    <Sparkles className="w-4 h-4" /> AI Generate
                  </button>
                </div>

                {tab === 'paste' && (
                  <div className="space-y-3">
                    <textarea
                      rows={11}
                      className={inputCls + ' font-mono text-[13px] leading-relaxed resize-y'}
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
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <p className="text-[11px] text-slate-500 sm:max-w-[65%]">
                        Supports MCQ, Assertion-Reason, Match (pipe table), Fill-blanks, OR-choice and Descriptive. Marks via <code className="font-bold">[MARKS:x]</code>.
                      </p>
                      <button onClick={handleParse} className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold shadow-sm transition-all cursor-pointer shrink-0">
                        <FileText className="w-4 h-4" /> Parse &amp; Review
                      </button>
                    </div>
                  </div>
                )}

                {tab === 'file' && (
                  <div className="space-y-3">
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => { e.preventDefault(); handleFilePick(e.dataTransfer.files?.[0]); }}
                      className="border-2 border-dashed border-slate-300 rounded-xl bg-slate-50/70 hover:border-emerald-400 hover:bg-emerald-50/40 transition-all cursor-pointer px-4 py-7 text-center"
                    >
                      <div className="w-11 h-11 rounded-xl bg-white border border-slate-200 flex items-center justify-center mx-auto mb-3">
                        {fileBusy ? <Loader2 className="w-5 h-5 text-emerald-600 animate-spin" /> : <Upload className="w-5 h-5 text-emerald-600" />}
                      </div>
                      <p className="text-sm font-bold text-slate-700">
                        {fileBusy ? 'Reading file...' : fileName || 'Click to choose, or drag & drop a file'}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1">Word (.docx) · Excel (.xlsx, .xls, .csv)</p>
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".docx,.xlsx,.xls,.csv"
                      className="hidden"
                      onChange={(e) => {
                        handleFilePick(e.target.files?.[0]);
                        e.target.value = '';
                      }}
                    />

                    <div className="rounded-xl bg-slate-50 border border-slate-200 px-3.5 py-3 text-[11px] text-slate-600 leading-relaxed space-y-1.5">
                      <p><span className="font-bold text-slate-700">Excel / CSV:</span> each row is one question — column A is the question, a numeric cell becomes marks, and the remaining cells become options (A, B, C, D).</p>
                      <p><span className="font-bold text-slate-700">Word (.docx):</span> one question per paragraph — press <b>Shift+Enter</b> for lines inside a question (options, Reason, [OR]) and <b>Enter</b> between questions. Same markers as Paste Text (<code className="font-bold">[MARKS:x]</code>, (A)-(D), [OR]).</p>
                      <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-slate-200 mt-2.5">
                        <span className="font-bold text-slate-700">Not sure about the format? Download a sample:</span>
                        <button
                          onClick={downloadSampleExcel}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-emerald-200 bg-white text-emerald-700 font-bold hover:bg-emerald-50 transition-all cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" /> Excel sample
                        </button>
                        <button
                          onClick={downloadSampleWord}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-blue-200 bg-white text-blue-700 font-bold hover:bg-blue-50 transition-all cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" /> Word sample
                        </button>
                      </div>
                    </div>

                    {fileText && (
                      <div className="space-y-3">
                        <textarea
                          rows={7}
                          className={inputCls + ' font-mono text-[13px] leading-relaxed resize-y'}
                          value={fileText}
                          onChange={(e) => setFileText(e.target.value)}
                          placeholder="Extracted text appears here"
                        />
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                          <p className="text-[11px] text-slate-500">Text read from the file — fix it if needed, then parse again.</p>
                          <button onClick={() => applyParsedText(fileText)} className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm transition-all cursor-pointer shrink-0">
                            <FileText className="w-4 h-4" /> Parse &amp; Review
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {tab === 'ai' && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className={labelCls}>Topic / Prompt <span className="text-rose-500">*</span></label>
                        <textarea rows={4} className={inputCls + ' resize-none'} value={aiTopic} onChange={(e) => setAiTopic(e.target.value)} placeholder="e.g. Newton's laws of motion, force and acceleration" />
                      </div>
                      <div className="space-y-3">
                        <div>
                          <label className={labelCls}>Question Type</label>
                          <select className={inputCls} value={aiType} onChange={(e) => setAiType(e.target.value)}>
                            {QUESTION_TYPE_OPTIONS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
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
                    <p className="text-[11px] text-slate-500">Generated questions are appended to the review queue — edit or remove any before saving.</p>
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* RIGHT PANEL — Review queue */}
          <div className="lg:col-span-5 lg:h-full lg:min-h-0">
            <section className="bg-white rounded-2xl border border-slate-200 shadow-sm h-full flex flex-col overflow-hidden">
              <header className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3 border-b border-indigo-100 bg-gradient-to-r from-indigo-50 to-violet-50 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center shrink-0">
                    <ClipboardList className="w-4 h-4" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-sm font-black text-slate-800">Review Queue</h2>
                    <p className="text-[11px] text-slate-500 truncate">Edit or remove before saving</p>
                  </div>
                </div>
                {parsed.length > 0 && (
                  <button onClick={() => setParsed([])} className="text-xs font-bold text-slate-500 hover:text-rose-600 cursor-pointer shrink-0">Clear All</button>
                )}
              </header>

              <div className="flex-1 min-h-0 overflow-y-auto">
                {parsed.length === 0 ? (
                  <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center p-8">
                    <div className="w-14 h-14 rounded-2xl bg-slate-100 flex items-center justify-center mb-3">
                      <ClipboardList className="w-7 h-7 text-slate-300" />
                    </div>
                    <p className="text-sm font-bold text-slate-500">No questions yet</p>
                    <p className="text-xs text-slate-400 mt-1 max-w-[240px]">Paste text, upload a Word/Excel file, or use <b>AI Generate</b>.</p>
                  </div>
                ) : (
                  <ul className="divide-y divide-slate-100">
                    {parsed.map((q, idx) => (
                      <li key={q.id} className="p-3.5 hover:bg-slate-50/70 transition-colors">
                        <div className="flex items-start gap-3">
                          <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-500 text-[11px] font-black flex items-center justify-center shrink-0 mt-0.5">{idx + 1}</span>
                          <div className="flex-1 min-w-0 space-y-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">{typeLabel(q.type)}</span>
                              <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">{q.marks}M</span>
                              {q.difficulty && <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-600">{q.difficulty}</span>}
                              {q.tags?.includes('ai') && <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-violet-50 text-violet-700 border border-violet-200">AI</span>}
                            </div>
                            <textarea
                              rows={2}
                              className="w-full border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm bg-white focus:outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 resize-none transition-all"
                              value={q.questionText}
                              onChange={(e) => updateParsed(q.id, { questionText: e.target.value })}
                            />
                            <div className="flex items-center gap-2">
                              <input
                                type="number"
                                min={1}
                                value={q.marks}
                                onChange={(e) => updateParsed(q.id, { marks: Math.max(1, Number(e.target.value) || 1) })}
                                className="w-16 border border-slate-200 rounded-lg px-2 py-1 text-xs font-bold bg-white text-center focus:outline-none focus:border-indigo-400 transition-all"
                                title="Marks"
                              />
                              <select
                                value={q.type}
                                onChange={(e) => updateParsed(q.id, { type: e.target.value })}
                                className="flex-1 min-w-0 border border-slate-200 rounded-lg px-2 py-1 text-xs font-medium bg-white focus:outline-none focus:border-indigo-400 transition-all"
                              >
                                {QUESTION_TYPE_OPTIONS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                              </select>
                            </div>
                          </div>
                          <button onClick={() => removeParsed(q.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 shrink-0 cursor-pointer transition-colors" title="Remove">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {parsed.length > 0 && (
                <footer className="px-4 sm:px-5 py-3 border-t border-slate-100 bg-slate-50 flex items-center justify-between shrink-0">
                  <span className="text-xs text-slate-600 font-semibold">{parsed.length} questions · {totalMarks} marks</span>
                  <button
                    onClick={handleSave}
                    disabled={saving}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white text-xs font-bold shadow-sm hover:shadow-md disabled:opacity-50 cursor-pointer transition-all"
                  >
                    {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    {saving ? 'Saving...' : 'Save All'}
                  </button>
                </footer>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export { AcademicBulkImportPage };
export default AcademicBulkImportPage;
