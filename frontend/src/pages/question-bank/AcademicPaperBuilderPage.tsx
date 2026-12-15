import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Trash2,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Save,
  Eye,
  Search,
  X,
  Check,
  FileText,
  Layers,
  ListChecks,
  Settings2,
  Wand2,
  Upload,
  RefreshCw,
  Building2,
  LayoutTemplate,
} from 'lucide-react';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';
import { QuestionBankNav } from '../../components/UI/QuestionBankNav';
import { AcademicPaperPreview, type AcademicPreviewSection } from './AcademicPaperPreview';
import { SECTION_TYPE_META, type SectionTypeId } from './academicPaperPresets';
import { EXAM_TYPES } from './AcademicQuestionForm';
import { getClassOrderIndex } from '../../utils/sortClasses';
import { SCHOOL_NAME, getSchoolBranding } from '../../config/branding';
import { BoardSlotEditorCard } from './BoardSlotEditorCard';
import {
  type AcademicPaperTemplateItem,
  type BlueprintSection,
  type BlueprintSlot,
  computeSectionMarks,
  computeTemplateMarks,
  formatSlotRange,
} from './blueprintTypes';
import {
  createStarterSlotContent,
  extractQuestionIntoSlotContent,
  type PaperMetaPayload,
  type SlotContent,
} from './boardSlotTypes';

interface ClassObj { id: string; name: string; section: string; }
interface Subject { id: string; name: string; classId?: string; }
interface AcademicQuestion {
  id: string;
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
}

interface BuilderSection {
  id: string;
  name: string;
  type: string;
  marksPerQuestion: number;
  totalQuestions: number;
  attemptCount: number | null;
  layout: '1-col' | '2-col';
  numberingMode: 'restart' | 'continue';
  instructions: string;
  questions: AcademicQuestion[];
}

// Question type labels intentionally carry NO marks hint — the user decides marks per question.
const SECTION_TYPE_OPTIONS: { value: string; label: string }[] = [
  { value: 'MCQ', label: 'MCQ' },
  { value: 'ASSERTION_REASON', label: 'Assertion & Reason' },
  { value: 'FILL_BLANKS', label: 'Fill in the Blanks' },
  { value: 'VSA_2M', label: 'Very Short Answer' },
  { value: 'SA_4M', label: 'Short Answer' },
  { value: 'LA_8M', label: 'Long Answer' },
  { value: 'MATCH', label: 'Match the Following' },
  { value: 'PASSAGE', label: 'Passage / Case Study' },
  { value: 'DIAGRAM', label: 'Diagram Based' },
  { value: 'DESCRIPTIVE', label: 'Descriptive' },
  { value: 'MIXED', label: 'Mixed / Custom' },
];

const ADD_CUSTOM_TYPE = '__ADD_CUSTOM_TYPE__';
const CUSTOM_TYPES_KEY = 'jy_academic_custom_section_types';
const ADD_CHAPTER = '__ADD_CHAPTER__';
const CUSTOM_CHAPTERS_KEY = 'jy_academic_custom_chapters';

const sectionDefaults = (type: string) => {
  const meta = SECTION_TYPE_META[type as SectionTypeId];
  if (meta) {
    return {
      marks: Number(meta.defaultMarks) || 1,
      count: Number(meta.defaultCount) || 1,
      layout: meta.defaultLayout,
      instructions: meta.defaultInstructions,
    };
  }
  const fallbackMarks: Record<string, number> = { PASSAGE: 4, DIAGRAM: 4, DESCRIPTIVE: 2 };
  return {
    marks: fallbackMarks[type] ?? 1,
    count: 5,
    layout: '1-col' as const,
    instructions: 'Answer the following questions as directed.',
  };
};

const uid = () => Math.random().toString(36).slice(2, 10);

export const AcademicPaperBuilderPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editingId = searchParams.get('id') || '';
  const templateIdParam = searchParams.get('templateId') || '';

  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [appliedTemplate, setAppliedTemplate] = useState<any | null>(null);
  const [matchingTemplates, setMatchingTemplates] = useState<AcademicPaperTemplateItem[]>([]);
  const [slotContents, setSlotContents] = useState<Record<string, SlotContent>>({});
  const [activeBoardSectionId, setActiveBoardSectionId] = useState('');
  const [activeSlotId, setActiveSlotId] = useState('');
  const [expandedSlots, setExpandedSlots] = useState<Record<string, boolean>>({});

  const [meta, setMeta] = useState(() => {
    const b = getSchoolBranding();
    let savedBrand: any = {};
    try {
      const raw = localStorage.getItem('jy_academic_paper_branding');
      if (raw) savedBrand = JSON.parse(raw);
    } catch {}
    return {
      title: '',
      classId: '',
      subjectId: '',
      examType: 'CUSTOM',
      totalMarks: 80,
      duration: 180,
      instructions:
        'All questions are compulsory unless internal choice is mentioned.\nMarks allotted to each question/section are indicated on the right.\nDraw neat and labelled diagrams wherever necessary.',
      schoolName: savedBrand.schoolName || b.schoolName,
      schoolSubtitle: savedBrand.schoolSubtitle || b.tagline,
      schoolAddress: savedBrand.schoolAddress || b.address,
      logoUrl: savedBrand.logoUrl || b.logoUrl || '',
    };
  });

  const [sections, setSections] = useState<BuilderSection[]>([]);
  const [activeSectionId, setActiveSectionId] = useState('');

  const [classes, setClasses] = useState<ClassObj[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);

  // Classes are stored per-section (3rd-A, 3rd-B). Show one entry per class name — sections stay hidden.
  const classGroups = useMemo(() => {
    const map = new Map<string, { name: string; ids: string[] }>();
    classes.forEach((c) => {
      const name = (c.name || '').trim();
      if (!name) return;
      const key = name.toLowerCase();
      const g = map.get(key);
      if (g) g.ids.push(c.id);
      else map.set(key, { name, ids: [c.id] });
    });
    return Array.from(map.values()).sort((a, b) => getClassOrderIndex(a.name) - getClassOrderIndex(b.name));
  }, [classes]);

  const selectedClassGroup = useMemo(
    () => classGroups.find((g) => g.ids.includes(meta.classId)) || null,
    [classGroups, meta.classId],
  );
  const selectedClassLabel = selectedClassGroup?.name || '';

  // Subjects for the selected class name (deduped; sections hidden).
  const subjectOptions = useMemo(() => {
    const ids = new Set(selectedClassGroup?.ids || []);
    const seen = new Set<string>();
    return subjects.reduce<Subject[]>((out, s) => {
      const name = (s.name || '').trim();
      const key = name.toLowerCase();
      if (!name || seen.has(key)) return out;
      if (ids.size && s.classId && !ids.has(s.classId)) return out;
      seen.add(key);
      out.push(s);
      return out;
    }, []);
  }, [subjects, selectedClassGroup]);

  const selectedSubjectName = useMemo(
    () => (subjectOptions.find((s) => s.id === meta.subjectId)?.name || '').trim(),
    [subjectOptions, meta.subjectId],
  );

  const [bankQuestions, setBankQuestions] = useState<AcademicQuestion[]>([]);
  const [bankLoading, setBankLoading] = useState(false);
  const [bankTotal, setBankTotal] = useState(0);
  const [pickFilters, setPickFilters] = useState({ type: '', chapter: '', difficulty: '', search: '' });

  // User-defined question types (persisted locally) so a school can add its own.
  const [customTypes, setCustomTypes] = useState<{ value: string; label: string }[]>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_TYPES_KEY);
      const arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch {
      return [];
    }
  });

  const typeOptions = useMemo(() => [...SECTION_TYPE_OPTIONS, ...customTypes], [customTypes]);
  const typeLabel = useCallback(
    (t: string) => typeOptions.find((s) => s.value === t)?.label ?? t,
    [typeOptions],
  );

  // Chapters: existing ones come from the bank; the user can also add their own (persisted locally per class+subject).
  const [bankChapters, setBankChapters] = useState<string[]>([]);
  const [customChapters, setCustomChapters] = useState<Record<string, string[]>>(() => {
    try {
      const raw = localStorage.getItem(CUSTOM_CHAPTERS_KEY);
      const obj = raw ? JSON.parse(raw) : {};
      return obj && typeof obj === 'object' ? obj : {};
    } catch {
      return {};
    }
  });
  const chapterKey = `${selectedClassLabel}|${selectedSubjectName}`;

  const chapterOptions = useMemo(() => {
    const set = new Set<string>();
    bankChapters.forEach((c) => c && set.add(c));
    (customChapters[chapterKey] || []).forEach((c) => c && set.add(c));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [bankChapters, customChapters, chapterKey]);

  const handleChapterSelect = (value: string) => {
    if (value !== ADD_CHAPTER) {
      setPickFilters((p) => ({ ...p, chapter: value }));
      return;
    }
    const entered = (window.prompt('Enter a new chapter name (e.g. "Chapter 5 - Light")') || '').trim();
    if (!entered) return;
    setCustomChapters((prev) => {
      const cur = prev[chapterKey] || [];
      if (cur.includes(entered)) return prev;
      const next = { ...prev, [chapterKey]: [...cur, entered] };
      try {
        localStorage.setItem(CUSTOM_CHAPTERS_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
    setPickFilters((p) => ({ ...p, chapter: entered }));
  };

  const inputCls = 'w-full border-2 border-gray-100 rounded-xl px-3 py-2 bg-gray-50 text-sm font-medium focus:bg-white outline-none focus:border-indigo-300 transition-all';
  const labelCls = 'block text-xs font-bold text-slate-600 mb-1.5 uppercase tracking-wide';

  const activeSection = sections.find((s) => s.id === activeSectionId) || null;

  const loadClassesSubjects = useCallback(async () => {
    try {
      const [cRes, sRes] = await Promise.all([
        api.get('/api/classes?limit=5000'),
        api.get('/api/subjects?limit=5000'),
      ]);
      const cData = (cRes.data as any)?.data ?? cRes.data ?? [];
      const sData = (sRes.data as any)?.data ?? sRes.data ?? [];
      setClasses(Array.isArray(cData) ? cData : []);
      setSubjects(Array.isArray(sData) ? sData : []);
    } catch (e) {
      console.error(e);
    }
  }, []);

  const loadPaper = useCallback(async (id: string) => {
    try {
      const res: any = await api.get(`/api/academic-question-bank/papers/${id}`);
      const paper = res.data?.data ?? res.data;
      if (!paper) return;
      setMeta((prev) => ({
        ...prev,
        title: paper.title || '',
        classId: paper.classId || '',
        subjectId: paper.subjectId || '',
        examType: paper.examType || 'CUSTOM',
        totalMarks: paper.totalMarks ?? 80,
        duration: paper.duration ?? 180,
        instructions: paper.instructions || '',
      }));
      const loaded: BuilderSection[] = (paper.sections || []).map((sec: any) => ({
        id: sec.id || uid(),
        name: sec.name || 'SECTION',
        type: sec.type || 'MIXED',
        marksPerQuestion: Number(sec.marksPerQuestion) || 0,
        totalQuestions: Number(sec.totalQuestions) || (sec.questions?.length ?? 0),
        attemptCount: sec.attemptCount ? Number(sec.attemptCount) : null,
        layout: sec.layout === '2-col' ? '2-col' : '1-col',
        numberingMode: sec.numberingMode === 'restart' ? 'restart' : 'continue',
        instructions: sec.instructions || '',
        questions: sec.questions || [],
      }));
      setSections(loaded);
      setActiveSectionId(loaded[0]?.id || '');

      if (paper.paperMetaJson) {
        try {
          const parsedMeta = JSON.parse(paper.paperMetaJson) as PaperMetaPayload;
          if (parsedMeta && Array.isArray(parsedMeta.templateSections) && parsedMeta.templateSections.length > 0) {
            setAppliedTemplate({
              id: paper.templateId || 'saved',
              name: parsedMeta.headerConfig?.examHeading || paper.title,
              totalMarks: paper.totalMarks,
              durationLabel: parsedMeta.headerConfig?.timeDisplay || `${paper.duration} Min`,
              headerConfig: parsedMeta.headerConfig || {},
              sections: parsedMeta.templateSections,
            });
            setSlotContents(parsedMeta.slotContents || {});
            const firstSec = parsedMeta.templateSections[0];
            setActiveBoardSectionId(firstSec?.id || '');
            const firstSlot = firstSec?.slots?.[0];
            if (firstSlot) {
              setActiveSlotId(firstSlot.id);
              setExpandedSlots({ [firstSlot.id]: true });
            }
          }
        } catch {}
      }
    } catch (e: any) {
      alert('Failed to load paper: ' + (e?.response?.data?.message ?? e.message));
    }
  }, []);

  const loadBank = useCallback(async () => {
    if (!selectedClassLabel) {
      setBankQuestions([]);
      setBankTotal(0);
      return;
    }
    setBankLoading(true);
    try {
      const params = new URLSearchParams();
      // Filter by class/subject NAME so questions from every section are included (sections are hidden).
      params.set('className', selectedClassLabel);
      if (selectedSubjectName) params.set('subjectName', selectedSubjectName);
      if (pickFilters.type) params.set('type', pickFilters.type);
      if (pickFilters.chapter) params.set('chapter', pickFilters.chapter);
      if (pickFilters.difficulty) params.set('difficulty', pickFilters.difficulty);
      if (pickFilters.search) params.set('search', pickFilters.search);
      params.set('page', '1');
      params.set('limit', '100');

      const res: any = await api.get(`/api/academic-question-bank/questions?${params.toString()}`);
      const body = res.data;
      const list: AcademicQuestion[] = Array.isArray(body) ? body : (body?.data ?? []);
      setBankQuestions(list);
      setBankTotal(body?.pagination?.total ?? list.length);
    } catch (e: any) {
      alert('Failed to load questions: ' + (e?.response?.data?.message ?? e.message));
    } finally {
      setBankLoading(false);
    }
  }, [selectedClassLabel, selectedSubjectName, pickFilters]);

  const applyBlueprintTemplate = useCallback((tpl: any, skipMetaClassOverwrite = false) => {
    setAppliedTemplate(tpl);
    setMeta((prev) => ({
      ...prev,
      title: tpl.headerConfig?.examHeading || tpl.name || prev.title,
      examType: tpl.examType || prev.examType,
      totalMarks: Number(tpl.totalMarks) || prev.totalMarks,
      duration: Number(tpl.durationMinutes) || prev.duration,
      instructions: tpl.instructions || prev.instructions,
      ...(skipMetaClassOverwrite ? {} : {}),
    }));
    const bpSections: BlueprintSection[] = Array.isArray(tpl.sections) ? tpl.sections : [];
    const tplSections: BuilderSection[] = bpSections.map((sec: any, sIdx: number) => {
      const slots: any[] = Array.isArray(sec.slots) ? sec.slots : [];
      const qTotal = slots.reduce((sum, sl) => sum + Math.max(1, (Number(sl.qEnd) || 1) - (Number(sl.qStart) || 1) + 1), 0);
      const firstSlot = slots[0];
      const secMarks = slots.reduce((sum, sl) => sum + (Number(sl.totalMarks) || 0), 0) || Number(sec.totalMarks) || 0;
      const avgMarks = qTotal > 0 ? Number((secMarks / qTotal).toFixed(2)) : 1;
      const slotSummary = slots
        .map((sl) => `Q.${sl.qStart}${sl.qEnd && sl.qEnd !== sl.qStart ? `-${sl.qEnd}` : ''}: ${sl.title} (${sl.marksLabel || `${sl.totalMarks}M`})`)
        .join(' | ');
      return {
        id: sec.id || uid(),
        name: sec.name || `SECTION - ${String.fromCharCode(65 + sIdx)}`,
        type: firstSlot?.questionTypeFilter || 'MIXED',
        marksPerQuestion: avgMarks,
        totalQuestions: qTotal || 1,
        attemptCount: null,
        layout: '1-col',
        numberingMode: sIdx === 0 ? 'restart' : 'continue',
        instructions: [sec.subtitle, sec.sectionNote, slotSummary].filter(Boolean).join(' — '),
        questions: [],
      };
    });
    if (tplSections.length > 0) {
      setSections(tplSections);
      setActiveSectionId(tplSections[0].id);
    }
    const initSlots: Record<string, SlotContent> = {};
    bpSections.forEach((sec) => {
      (sec.slots || []).forEach((sl) => {
        initSlots[sl.id] = createStarterSlotContent(sl);
      });
    });
    setSlotContents(initSlots);
    const firstSec = bpSections[0];
    setActiveBoardSectionId(firstSec?.id || '');
    const firstSlot = firstSec?.slots?.[0];
    if (firstSlot) {
      setActiveSlotId(firstSlot.id);
      setExpandedSlots({ [firstSlot.id]: true });
    }
  }, []);

  useEffect(() => { loadClassesSubjects(); }, [loadClassesSubjects]);
  useEffect(() => { if (editingId) loadPaper(editingId); }, [editingId, loadPaper]);
  useEffect(() => {
    if (!templateIdParam || editingId) return;
    let cancelled = false;
    (async () => {
      try {
        const res: any = await api.get(`/api/academic-question-bank/templates/${templateIdParam}`);
        const tpl = res.data?.data ?? res.data;
        if (!tpl || cancelled) return;
        applyBlueprintTemplate(tpl);
      } catch (e) {
        console.error('Failed to load blueprint template:', e);
      }
    })();
    return () => { cancelled = true; };
  }, [templateIdParam, editingId, applyBlueprintTemplate]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const params = new URLSearchParams();
        if (selectedClassLabel) params.set('className', selectedClassLabel);
        if (selectedSubjectName) params.set('subjectName', selectedSubjectName);
        if (selectedClassLabel || selectedSubjectName) params.set('matchForPaper', 'true');
        const res: any = await api.get(`/api/academic-question-bank/templates?${params.toString()}`);
        const list = res.data?.data ?? res.data ?? [];
        if (!cancelled) setMatchingTemplates(Array.isArray(list) ? list : []);
      } catch {
        if (!cancelled) setMatchingTemplates([]);
      }
    })();
    return () => { cancelled = true; };
  }, [selectedClassLabel, selectedSubjectName]);

  useEffect(() => {
    if (!appliedTemplate || editingId || classGroups.length === 0) return;
    setMeta((prev) => {
      if (prev.classId) return prev;
      const tplCls = String(appliedTemplate.className || '').trim().toLowerCase();
      const matchedClass = classGroups.find((g) => g.name.trim().toLowerCase() === tplCls);
      if (!matchedClass) return prev;
      const clsIds = new Set(matchedClass.ids);
      const tplSub = String(appliedTemplate.subjectName || '').trim().toLowerCase();
      const matchedSub = subjects.find(
        (s) => s.name?.trim().toLowerCase() === tplSub && (!s.classId || clsIds.has(s.classId)),
      );
      return {
        ...prev,
        classId: matchedClass.ids[0] || '',
        subjectId: matchedSub?.id || '',
      };
    });
  }, [appliedTemplate, editingId, classGroups, subjects]);

  useEffect(() => { if (step === 3) loadBank(); }, [step, loadBank]);

  // Load distinct chapters for the selected class + subject (used by the Chapter dropdown).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!selectedClassLabel) {
        setBankChapters([]);
        return;
      }
      try {
        const params = new URLSearchParams();
        params.set('className', selectedClassLabel);
        if (selectedSubjectName) params.set('subjectName', selectedSubjectName);
        const res: any = await api.get(`/api/academic-question-bank/questions/meta?${params.toString()}`);
        const payload = res.data?.data ?? res.data ?? {};
        const list = Array.isArray(payload.chapters) ? payload.chapters.filter(Boolean) : [];
        if (!cancelled) setBankChapters(list);
      } catch {
        if (!cancelled) setBankChapters([]);
      }
    })();
    return () => { cancelled = true; };
  }, [selectedClassLabel, selectedSubjectName]);

  const usedQuestionIds = useMemo(() => {
    const set = new Set<string>();
    sections.forEach((s) => s.questions.forEach((q) => set.add(q.id)));
    return set;
  }, [sections]);

  const isBlueprintMode = Boolean(appliedTemplate?.sections?.length);
  const blueprintSections: BlueprintSection[] = useMemo(
    () => (Array.isArray(appliedTemplate?.sections) ? appliedTemplate.sections : []),
    [appliedTemplate],
  );
  const activeBoardSection = useMemo(
    () => blueprintSections.find((s) => s.id === activeBoardSectionId) || blueprintSections[0] || null,
    [blueprintSections, activeBoardSectionId],
  );
  const activeSlot: BlueprintSlot | null = useMemo(() => {
    for (const s of blueprintSections) {
      const found = (s.slots || []).find((sl) => sl.id === activeSlotId);
      if (found) return found;
    }
    return activeBoardSection?.slots?.[0] || null;
  }, [blueprintSections, activeSlotId, activeBoardSection]);

  const pickQuestionIntoActiveSlot = (q: AcademicQuestion) => {
    if (!activeSlot) return;
    setSlotContents((prev) => ({
      ...prev,
      [activeSlot.id]: extractQuestionIntoSlotContent(q, activeSlot, prev[activeSlot.id]),
    }));
    setExpandedSlots((prev) => ({ ...prev, [activeSlot.id]: true }));
    if (activeBoardSection) {
      addQuestionToSection(activeBoardSection.id, q);
    }
  };

  const sectionMarks = (sec: BuilderSection) => sec.questions.reduce((sum, q) => sum + (Number(q.marks) || 0), 0);
  const actualTotal = isBlueprintMode
    ? computeTemplateMarks(blueprintSections)
    : sections.reduce((sum, s) => sum + sectionMarks(s), 0);

  // ---- section ops ----
  const addSection = () => {
    const d = sectionDefaults('MCQ');
    const idx = sections.length;
    const sec: BuilderSection = {
      id: uid(),
      name: `SECTION - ${String.fromCharCode(65 + idx)}`,
      type: 'MCQ',
      marksPerQuestion: d.marks,
      totalQuestions: d.count,
      attemptCount: null,
      layout: d.layout,
      numberingMode: 'continue',
      instructions: d.instructions,
      questions: [],
    };
    setSections((prev) => [...prev, sec]);
    setActiveSectionId(sec.id);
  };

  const updateSection = (id: string, patch: Partial<BuilderSection>) => {
    setSections((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  };

  // Changing the type keeps the type only — marks per question stay exactly as the user set them.
  const changeSectionType = (id: string, type: string) => {
    const d = sectionDefaults(type);
    updateSection(id, { type, instructions: d.instructions });
  };

  const handleTypeSelect = (id: string, value: string) => {
    if (value !== ADD_CUSTOM_TYPE) {
      changeSectionType(id, value);
      return;
    }
    const entered = (window.prompt('Enter a new question type name (e.g. "Word Problem", "Map Based")') || '').trim();
    if (!entered) return;
    const slug = entered.toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 24);
    const newValue = `CUSTOM_${slug || 'TYPE'}_${uid()}`;
    const newType = { value: newValue, label: entered };
    setCustomTypes((prev) => {
      const next = [...prev, newType];
      try {
        localStorage.setItem(CUSTOM_TYPES_KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
    changeSectionType(id, newValue);
  };

  const removeSection = (id: string) => {
    setSections((prev) => prev.filter((s) => s.id !== id));
    if (activeSectionId === id) setActiveSectionId('');
  };

  const moveSection = (id: string, dir: -1 | 1) => {
    setSections((prev) => {
      const idx = prev.findIndex((s) => s.id === id);
      const next = idx + dir;
      if (idx < 0 || next < 0 || next >= prev.length) return prev;
      const copy = [...prev];
      [copy[idx], copy[next]] = [copy[next], copy[idx]];
      return copy;
    });
  };

  // ---- question picking ----
  const addQuestionToSection = (sectionId: string, q: AcademicQuestion) => {
    setSections((prev) =>
      prev.map((s) => (s.id === sectionId && !s.questions.some((x) => x.id === q.id) ? { ...s, questions: [...s.questions, q] } : s)),
    );
  };

  const removeQuestionFromSection = (sectionId: string, qid: string) => {
    setSections((prev) => prev.map((s) => (s.id === sectionId ? { ...s, questions: s.questions.filter((q) => q.id !== qid) } : s)));
  };

  const moveQuestion = (sectionId: string, qid: string, dir: -1 | 1) => {
    setSections((prev) =>
      prev.map((s) => {
        if (s.id !== sectionId) return s;
        const idx = s.questions.findIndex((q) => q.id === qid);
        const next = idx + dir;
        if (idx < 0 || next < 0 || next >= s.questions.length) return s;
        const copy = [...s.questions];
        [copy[idx], copy[next]] = [copy[next], copy[idx]];
        return { ...s, questions: copy };
      }),
    );
  };

  const autoFillSection = (sec: BuilderSection) => {
    const need = Math.max(0, (Number(sec.totalQuestions) || 0) - sec.questions.length);
    if (need === 0) return;
    const existing = new Set(sec.questions.map((q) => q.id));
    const pool = bankQuestions.filter((q) => (sec.type === 'MIXED' || q.type === sec.type) && !existing.has(q.id));
    const picked = pool.slice(0, need);
    if (picked.length === 0) {
      alert('No matching questions available with current filters.');
      return;
    }
    updateSection(sec.id, { questions: [...sec.questions, ...picked] });
  };

  // ---- save ----
  const handleSave = async () => {
    if (!meta.title || !meta.classId) {
      alert('Title and Class are required');
      setStep(1);
      return;
    }
    if (sections.length === 0) {
      alert('Add at least one section');
      setStep(2);
      return;
    }
    setSaving(true);
    try {
      localStorage.setItem(
        'jy_academic_paper_branding',
        JSON.stringify({
          schoolName: meta.schoolName,
          schoolSubtitle: meta.schoolSubtitle,
          schoolAddress: meta.schoolAddress,
          logoUrl: meta.logoUrl,
        })
      );
      const payload = {
        title: meta.title,
        classId: meta.classId,
        subjectId: meta.subjectId || null,
        examType: meta.examType,
        totalMarks: Number(meta.totalMarks),
        duration: Number(meta.duration),
        instructions: meta.instructions,
        templateId: appliedTemplate?.id && appliedTemplate.id !== 'saved' ? appliedTemplate.id : undefined,
        paperMeta: isBlueprintMode
          ? {
              headerConfig: appliedTemplate.headerConfig,
              templateSections: blueprintSections,
              slotContents,
            }
          : undefined,
        sections: sections.map((s) => ({
          id: s.id,
          name: s.name,
          type: s.type,
          marksPerQuestion: Number(s.marksPerQuestion),
          totalQuestions: Number(s.totalQuestions),
          attemptCount: s.attemptCount || undefined,
          instructions: s.instructions,
          layout: s.layout,
          numberingMode: s.numberingMode,
          marksMode: 'none',
          questionIds: s.questions.map((q) => q.id),
        })),
      };

      let paperId = editingId;
      if (editingId) {
        await api.put(`/api/academic-question-bank/papers/${editingId}`, payload);
      } else {
        const res: any = await api.post('/api/academic-question-bank/papers', payload);
        paperId = (res.data?.data ?? res.data)?.id;
      }
      if (paperId) navigate(`/question-bank/academic/papers/${paperId}`);
      else navigate('/question-bank/academic');
    } catch (e: any) {
      alert('Save failed: ' + (e?.response?.data?.message ?? e.message));
    } finally {
      setSaving(false);
    }
  };

  const previewSections: AcademicPreviewSection[] = useMemo(
    () =>
      sections.map((s) => ({
        id: s.id,
        name: s.name,
        type: s.type,
        marksPerQuestion: Number(s.marksPerQuestion),
        attemptCount: s.attemptCount,
        totalQuestions: Number(s.totalQuestions),
        layout: s.layout,
        numberingMode: s.numberingMode,
        instructions: s.instructions,
        questions: s.questions,
      })),
    [sections],
  );

  const steps = [
    { n: 1, label: 'Paper Details', icon: FileText },
    { n: 2, label: 'Sections', icon: Layers },
    { n: 3, label: 'Pick Questions', icon: ListChecks },
    { n: 4, label: 'Preview & Save', icon: Eye },
  ];

  return (
    <div className="min-h-full bg-[#F4F7FC] flex flex-col">
      <PageHeader
        title={editingId ? 'Edit Academic Paper' : 'Academic Paper Builder'}
        icon={<Layers className="w-5 h-5" />}
      />
      <QuestionBankNav />

      {/* Stepper */}
      <div className="w-full max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8 pt-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-1.5 flex items-stretch gap-1 overflow-x-auto">
          {steps.map((s, i) => {
            const Icon = s.icon;
            const isActive = step === s.n;
            const isDone = step > s.n;
            return (
              <React.Fragment key={s.n}>
                <button
                  onClick={() => setStep(s.n)}
                  className={`flex-1 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition-all cursor-pointer ${
                    isActive ? 'bg-indigo-600 text-white shadow' : isDone ? 'bg-emerald-50 text-emerald-700' : 'text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  <span className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${isActive ? 'bg-white/20' : isDone ? 'bg-emerald-100' : 'bg-slate-100'}`}>
                    {isDone ? <Check className="w-3.5 h-3.5" /> : <Icon className="w-3.5 h-3.5" />}
                  </span>
                  <span className="hidden sm:inline">{s.label}</span>
                </button>
                {i < steps.length - 1 && <div className="self-center w-4 sm:w-6 h-0.5 bg-slate-200 shrink-0" />}
              </React.Fragment>
            );
          })}
        </div>
      </div>

      <div className="w-full max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8 py-4">
        {/* STEP 1 — Paper details */}
        {step === 1 && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-5">
            {appliedTemplate && (
              <div className="rounded-xl bg-indigo-50 border border-indigo-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <LayoutTemplate className="w-4 h-4 text-indigo-600 shrink-0" />
                  <div className="text-xs">
                    <span className="font-extrabold text-indigo-900">Active Blueprint: {appliedTemplate.name}</span>
                    <span className="text-indigo-700 ml-2">
                      ({appliedTemplate.totalMarks}M · {appliedTemplate.durationLabel} · {(appliedTemplate.sections || []).length} Sections)
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/question-bank/academic/templates')}
                  className="text-xs font-bold text-indigo-700 hover:text-indigo-900 underline cursor-pointer"
                >
                  Change Template
                </button>
              </div>
            )}
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Settings2 className="w-4 h-4 text-indigo-600" />
                <h3 className="font-bold text-slate-700">Paper Details</h3>
              </div>
              {!appliedTemplate && !editingId && (
                <button
                  type="button"
                  onClick={() => navigate('/question-bank/academic/templates')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold cursor-pointer"
                >
                  <LayoutTemplate className="w-3.5 h-3.5" /> Choose Class/Subject Blueprint
                </button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className={labelCls}>Paper Title *</label>
                <input className={inputCls} value={meta.title} onChange={(e) => setMeta({ ...meta, title: e.target.value })} placeholder="e.g. Summative Assessment - I" />
              </div>
              <div>
                <label className={labelCls}>Class *</label>
                <select
                  className={inputCls}
                  value={selectedClassLabel}
                  onChange={(e) => {
                    const g = classGroups.find((x) => x.name === e.target.value);
                    setMeta({ ...meta, classId: g?.ids[0] || '', subjectId: '' });
                  }}
                >
                  <option value="">Select Class</option>
                  {classGroups.map((g) => <option key={g.name} value={g.name}>{g.name}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>Subject</label>
                <select className={inputCls} value={meta.subjectId} onChange={(e) => setMeta({ ...meta, subjectId: e.target.value })}>
                  <option value="">Select Subject</option>
                  {subjectOptions.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>Exam Type</label>
                <select className={inputCls} value={meta.examType} onChange={(e) => setMeta({ ...meta, examType: e.target.value })}>
                  {EXAM_TYPES.map((e) => <option key={e} value={e}>{e.replace('_', ' ')}</option>)}
                </select>
              </div>
              <div>
                <label className={labelCls}>Total Marks</label>
                <input type="number" min="0" className={inputCls} value={meta.totalMarks} onChange={(e) => setMeta({ ...meta, totalMarks: Number(e.target.value) })} />
              </div>
              <div>
                <label className={labelCls}>Duration (minutes)</label>
                <input type="number" min="0" className={inputCls} value={meta.duration} onChange={(e) => setMeta({ ...meta, duration: Number(e.target.value) })} />
              </div>
              <div className="sm:col-span-2">
                <label className={labelCls}>Instructions (one per line)</label>
                <textarea rows={4} className={inputCls} value={meta.instructions} onChange={(e) => setMeta({ ...meta, instructions: e.target.value })} />
              </div>
            </div>

            {/* Quick Class & Subject Blueprint Picker */}
            {!editingId && matchingTemplates.length > 0 && (
              <div className="pt-4 border-t border-gray-100 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-700 flex items-center gap-1.5">
                    <LayoutTemplate className="w-3.5 h-3.5" />
                    Available Blueprints {selectedClassLabel ? `for ${selectedClassLabel}` : ''}{selectedSubjectName ? ` · ${selectedSubjectName}` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate('/question-bank/academic/templates')}
                    className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                  >
                    Open Blueprint Studio →
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {matchingTemplates.slice(0, 6).map((tpl) => {
                    const isSelected = appliedTemplate?.id === tpl.id;
                    return (
                      <button
                        key={tpl.id}
                        type="button"
                        onClick={() => applyBlueprintTemplate(tpl, true)}
                        className={`text-left p-3 rounded-xl border-2 transition-all cursor-pointer ${
                          isSelected
                            ? 'border-indigo-600 bg-indigo-50/80 shadow-xs'
                            : 'border-slate-200 hover:border-indigo-300 bg-slate-50/50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-white border border-slate-200 text-slate-700">
                            {tpl.className} · {tpl.subjectName}
                          </span>
                          <span className="text-xs font-black text-indigo-700">{tpl.totalMarks}M</span>
                        </div>
                        <div className="text-xs font-bold text-slate-800 mt-1.5 line-clamp-1">{tpl.name}</div>
                        <div className="text-[10.5px] text-slate-500 mt-0.5">
                          {(tpl.sections || []).length} Sections · {tpl.durationLabel}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* School Heading & Logo Branding Card */}
            <div className="pt-5 border-t border-gray-100 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-indigo-600" />
                  <h4 className="font-bold text-slate-700 text-sm">School Heading Details &amp; Logo</h4>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res: any = await api.get('/api/settings');
                      const g = res.data?.data || res.data || {};
                      setMeta((prev) => ({
                        ...prev,
                        schoolName: g.schoolName || prev.schoolName,
                        schoolSubtitle: g.schoolSubtitle || prev.schoolSubtitle,
                        schoolAddress: g.schoolAddress || g.address || prev.schoolAddress,
                        logoUrl: g.logoUrl || prev.logoUrl,
                      }));
                    } catch {}
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Sync from School Settings
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>School Name</label>
                  <input
                    className={inputCls}
                    value={meta.schoolName}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMeta((prev) => {
                        const next = { ...prev, schoolName: val };
                        localStorage.setItem('jy_academic_paper_branding', JSON.stringify({ schoolName: next.schoolName, schoolSubtitle: next.schoolSubtitle, schoolAddress: next.schoolAddress, logoUrl: next.logoUrl }));
                        return next;
                      });
                    }}
                    placeholder={SCHOOL_NAME}
                  />
                </div>
                <div>
                  <label className={labelCls}>Subheading / Tagline</label>
                  <input
                    className={inputCls}
                    value={meta.schoolSubtitle}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMeta((prev) => {
                        const next = { ...prev, schoolSubtitle: val };
                        localStorage.setItem('jy_academic_paper_branding', JSON.stringify({ schoolName: next.schoolName, schoolSubtitle: next.schoolSubtitle, schoolAddress: next.schoolAddress, logoUrl: next.logoUrl }));
                        return next;
                      });
                    }}
                    placeholder="(IIT-JEE / NEET Foundation – Olympiads)"
                  />
                </div>
                <div>
                  <label className={labelCls}>Campus Address</label>
                  <input
                    className={inputCls}
                    value={meta.schoolAddress}
                    onChange={(e) => {
                      const val = e.target.value;
                      setMeta((prev) => {
                        const next = { ...prev, schoolAddress: val };
                        localStorage.setItem('jy_academic_paper_branding', JSON.stringify({ schoolName: next.schoolName, schoolSubtitle: next.schoolSubtitle, schoolAddress: next.schoolAddress, logoUrl: next.logoUrl }));
                        return next;
                      });
                    }}
                    placeholder="School Address"
                  />
                </div>
                <div>
                  <label className={labelCls}>School Logo (Upload or URL)</label>
                  <div className="flex items-center gap-2.5">
                    {meta.logoUrl && (
                      <img src={meta.logoUrl} alt="Logo" className="w-10 h-10 rounded-xl border border-gray-200 object-contain bg-white p-0.5 shrink-0" />
                    )}
                    <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold cursor-pointer shrink-0">
                      <Upload className="w-3.5 h-3.5" /> Upload Logo
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => {
                            const dataUrl = String(reader.result || '');
                            setMeta((prev) => {
                              const next = { ...prev, logoUrl: dataUrl };
                              localStorage.setItem('jy_academic_paper_branding', JSON.stringify({ schoolName: next.schoolName, schoolSubtitle: next.schoolSubtitle, schoolAddress: next.schoolAddress, logoUrl: next.logoUrl }));
                              return next;
                            });
                          };
                          reader.readAsDataURL(file);
                        }}
                      />
                    </label>
                    <input
                      className={inputCls}
                      value={meta.logoUrl.startsWith('data:') ? '(Uploaded Image)' : meta.logoUrl}
                      onChange={(e) => {
                        const val = e.target.value;
                        setMeta((prev) => {
                          const next = { ...prev, logoUrl: val };
                          localStorage.setItem('jy_academic_paper_branding', JSON.stringify({ schoolName: next.schoolName, schoolSubtitle: next.schoolSubtitle, schoolAddress: next.schoolAddress, logoUrl: next.logoUrl }));
                          return next;
                        });
                      }}
                      placeholder="https://... or upload logo"
                    />
                    {meta.logoUrl && (
                      <button
                        type="button"
                        onClick={() => setMeta((prev) => {
                          const next = { ...prev, logoUrl: '' };
                          localStorage.setItem('jy_academic_paper_branding', JSON.stringify({ schoolName: next.schoolName, schoolSubtitle: next.schoolSubtitle, schoolAddress: next.schoolAddress, logoUrl: '' }));
                          return next;
                        })}
                        className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer shrink-0"
                        title="Clear Logo"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* STEP 2 — Sections */}
        {step === 2 && isBlueprintMode && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-indigo-200 p-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
              <div>
                <h3 className="font-extrabold text-slate-800 text-sm">
                  Blueprint Structure: {appliedTemplate?.name}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  All sections and exact question slots below are pre-configured from your selected Class & Subject template. Fill content in Step 3!
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Switch from Blueprint Template to manual custom sections?')) {
                    setAppliedTemplate(null);
                  }
                }}
                className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold cursor-pointer"
              >
                Switch to Manual Sections
              </button>
            </div>

            {blueprintSections.map((sec) => (
              <div key={sec.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                <div className="px-4 py-3 bg-indigo-50/70 border-b border-indigo-100 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-extrabold text-sm text-indigo-950">
                      {sec.name} {sec.subtitle ? `— ${sec.subtitle}` : ''}
                    </div>
                    {sec.sectionNote && <div className="text-xs italic text-indigo-700 mt-0.5">{sec.sectionNote}</div>}
                  </div>
                  <span className="px-3 py-1 rounded-full bg-indigo-600 text-white text-xs font-extrabold">
                    {computeSectionMarks(sec)} Marks
                  </span>
                </div>
                <div className="divide-y divide-slate-100">
                  {(sec.slots || []).map((sl) => (
                    <div key={sl.id} className="px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-extrabold shrink-0">
                          {formatSlotRange(sl)}
                        </span>
                        <span className="font-bold text-slate-800 truncate">{sl.title}</span>
                      </div>
                      <span className="font-extrabold text-slate-700 shrink-0">{sl.marksLabel || `${sl.totalMarks}M`}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {step === 2 && !isBlueprintMode && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-700">Sections ({sections.length})</h3>
              <button onClick={addSection} className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-bold shadow hover:bg-indigo-700 cursor-pointer">
                <Plus className="w-4 h-4" /> Add Section
              </button>
            </div>

            {sections.length === 0 && (
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-12 text-center">
                <Layers className="w-12 h-12 mx-auto text-slate-300 mb-3" />
                <p className="text-slate-500 font-medium">No sections yet</p>
                <p className="text-slate-400 text-sm mt-1">Add sections like SECTION-A (MCQs), SECTION-B (2 Marks)...</p>
              </div>
            )}

            <div className="space-y-4">
              {sections.map((sec, idx) => (
                <div key={sec.id} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4">
                  <div className="flex flex-wrap items-center gap-3 mb-3">
                    <input
                      className="border-2 border-gray-100 rounded-xl px-3 py-1.5 bg-gray-50 text-sm font-bold text-slate-800 focus:bg-white outline-none focus:border-indigo-300 w-48"
                      value={sec.name}
                      onChange={(e) => updateSection(sec.id, { name: e.target.value })}
                    />
                    <select
                      className="border-2 border-gray-100 rounded-xl px-3 py-1.5 bg-gray-50 text-sm font-medium focus:bg-white outline-none focus:border-indigo-300"
                      value={sec.type}
                      onChange={(e) => handleTypeSelect(sec.id, e.target.value)}
                    >
                      {typeOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                      <option value={ADD_CUSTOM_TYPE}>+ Add new question type…</option>
                    </select>
                    <span className="text-xs font-bold text-slate-500">{sec.questions.length} selected · {sectionMarks(sec)}M</span>
                    <div className="flex items-center gap-1 ml-auto">
                      <button onClick={() => moveSection(sec.id, -1)} disabled={idx === 0} className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 disabled:opacity-30 cursor-pointer" title="Move up"><ChevronUp className="w-4 h-4" /></button>
                      <button onClick={() => moveSection(sec.id, 1)} disabled={idx === sections.length - 1} className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 disabled:opacity-30 cursor-pointer" title="Move down"><ChevronDown className="w-4 h-4" /></button>
                      <button onClick={() => removeSection(sec.id)} className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer" title="Delete section"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className={labelCls}>Marks / Question</label>
                      <input type="number" min="0" step="0.5" className={inputCls} value={sec.marksPerQuestion} onChange={(e) => updateSection(sec.id, { marksPerQuestion: Number(e.target.value) })} />
                    </div>
                    <div>
                      <label className={labelCls}>Planned Count</label>
                      <input type="number" min="0" className={inputCls} value={sec.totalQuestions} onChange={(e) => updateSection(sec.id, { totalQuestions: Number(e.target.value) })} />
                    </div>
                    <div>
                      <label className={labelCls}>Attempt Any (optional)</label>
                      <input type="number" min="0" className={inputCls} value={sec.attemptCount ?? ''} onChange={(e) => updateSection(sec.id, { attemptCount: e.target.value ? Number(e.target.value) : null })} placeholder="All" />
                    </div>
                    <div>
                      <label className={labelCls}>Layout</label>
                      <select className={inputCls} value={sec.layout} onChange={(e) => updateSection(sec.id, { layout: e.target.value as '1-col' | '2-col' })}>
                        <option value="1-col">1 Column</option>
                        <option value="2-col">2 Columns</option>
                      </select>
                    </div>
                  </div>

                  <div className="mt-3">
                    <label className={labelCls}>Section Instructions</label>
                    <input className={inputCls} value={sec.instructions} onChange={(e) => updateSection(sec.id, { instructions: e.target.value })} placeholder="Note: Answer all questions..." />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* STEP 3 — Pick questions */}
        {step === 3 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left: bank */}
            <div className="space-y-4">
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Search className="w-4 h-4 text-indigo-600" />
                  <h3 className="font-bold text-slate-700 text-sm">Question Bank</h3>
                  <span className="ml-auto text-xs text-slate-500">{bankTotal} available</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <select className={inputCls} value={pickFilters.type} onChange={(e) => setPickFilters({ ...pickFilters, type: e.target.value })}>
                    <option value="">All Types</option>
                    {typeOptions.filter((o) => o.value !== 'MIXED').map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                  </select>
                  <select className={inputCls} value={pickFilters.chapter} onChange={(e) => handleChapterSelect(e.target.value)}>
                    <option value="">All Chapters</option>
                    {chapterOptions.map((c) => <option key={c} value={c}>{c}</option>)}
                    <option value={ADD_CHAPTER}>+ Add new chapter…</option>
                  </select>
                  <select className={inputCls} value={pickFilters.difficulty} onChange={(e) => setPickFilters({ ...pickFilters, difficulty: e.target.value })}>
                    <option value="">All Levels</option>
                    <option value="EASY">Easy</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HARD">Hard</option>
                  </select>
                  <input className={inputCls} placeholder="Search..." value={pickFilters.search} onChange={(e) => setPickFilters({ ...pickFilters, search: e.target.value })} />
                </div>
              </div>

              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden max-h-[60vh] overflow-y-auto">
                {bankLoading ? (
                  <div className="p-10 text-center text-slate-400">Loading questions...</div>
                ) : bankQuestions.length === 0 ? (
                  <div className="p-10 text-center text-slate-400 text-sm">
                    {meta.classId ? 'No questions found. Add questions in the Question Bank first.' : 'Select a class in Step 1 to load questions.'}
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {bankQuestions.map((q) => {
                      const used = usedQuestionIds.has(q.id);
                      return (
                        <div key={q.id} className="p-3 hover:bg-indigo-50/30 flex items-start gap-3">
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 mb-1">
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">{typeLabel(q.type)}</span>
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">{q.marks}M</span>
                              {q.chapter && <span className="text-[10px] text-slate-500">Ch: {q.chapter}</span>}
                            </div>
                            <p className="text-sm text-slate-800 line-clamp-2">{q.questionText}</p>
                          </div>
                          <div className="shrink-0 flex flex-col items-end gap-1">
                            {used && !isBlueprintMode ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600"><Check className="w-3.5 h-3.5" /> Added</span>
                            ) : (
                              <button
                                onClick={() => {
                                  if (isBlueprintMode) pickQuestionIntoActiveSlot(q);
                                  else if (activeSection) addQuestionToSection(activeSection.id, q);
                                }}
                                disabled={isBlueprintMode ? !activeSlot : !activeSection}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-bold hover:bg-indigo-700 disabled:opacity-40 cursor-pointer"
                              >
                                <Plus className="w-3.5 h-3.5" /> {isBlueprintMode && activeSlot ? `Fill ${formatSlotRange(activeSlot)}` : 'Add'}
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

            {/* Right: selected per section OR Blueprint Slot Studio */}
            {isBlueprintMode ? (
              <div className="space-y-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-2 flex flex-wrap items-center gap-1.5 shadow-xs">
                  {blueprintSections.map((bSec) => {
                    const isSecActive = (activeBoardSection?.id || '') === bSec.id;
                    return (
                      <button
                        key={bSec.id}
                        type="button"
                        onClick={() => {
                          setActiveBoardSectionId(bSec.id);
                          const firstSl = bSec.slots?.[0];
                          if (firstSl) {
                            setActiveSlotId(firstSl.id);
                            setExpandedSlots((prev) => ({ ...prev, [firstSl.id]: true }));
                          }
                        }}
                        className={`px-3 py-2 rounded-xl text-xs font-extrabold cursor-pointer transition-all ${
                          isSecActive
                            ? 'bg-indigo-600 text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100'
                        }`}
                      >
                        {bSec.name} ({computeSectionMarks(bSec)}M)
                      </button>
                    );
                  })}
                </div>

                {activeBoardSection && (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                      <div className="text-xs font-bold text-slate-600">
                        {activeBoardSection.subtitle || activeBoardSection.name} · {(activeBoardSection.slots || []).length} Slots
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const next: Record<string, boolean> = { ...expandedSlots };
                            (activeBoardSection.slots || []).forEach((s) => { next[s.id] = true; });
                            setExpandedSlots(next);
                          }}
                          className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                        >
                          Expand All
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next: Record<string, boolean> = { ...expandedSlots };
                            (activeBoardSection.slots || []).forEach((s) => { next[s.id] = false; });
                            setExpandedSlots(next);
                          }}
                          className="text-[11px] font-bold text-slate-500 hover:underline cursor-pointer"
                        >
                          Collapse All
                        </button>
                      </div>
                    </div>

                    {(activeBoardSection.slots || []).map((slot) => (
                      <BoardSlotEditorCard
                        key={slot.id}
                        slot={slot}
                        content={slotContents[slot.id] || createStarterSlotContent(slot)}
                        isActiveTarget={activeSlot?.id === slot.id}
                        isExpanded={Boolean(expandedSlots[slot.id])}
                        onToggleExpand={() =>
                          setExpandedSlots((prev) => ({ ...prev, [slot.id]: !prev[slot.id] }))
                        }
                        onSelectTarget={() => {
                          setActiveSlotId(slot.id);
                          setExpandedSlots((prev) => ({ ...prev, [slot.id]: true }));
                        }}
                        onChange={(nextContent) =>
                          setSlotContents((prev) => ({ ...prev, [slot.id]: nextContent }))
                        }
                      />
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
              {sections.map((sec) => (
                <div
                  key={sec.id}
                  className={`bg-white rounded-2xl shadow-sm border-2 p-4 ${activeSectionId === sec.id ? 'border-indigo-400' : 'border-gray-100'}`}
                  onClick={() => setActiveSectionId(sec.id)}
                >
                  <div className="flex items-center gap-2 mb-3">
                    <h4 className="font-bold text-slate-700 text-sm">{sec.name}</h4>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">{typeLabel(sec.type)}</span>
                    <span className="text-xs text-slate-500">{sec.questions.length}/{sec.totalQuestions} · {sectionMarks(sec)}M</span>
                    <button
                      onClick={(e) => { e.stopPropagation(); autoFillSection(sec); }}
                      className="ml-auto inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-violet-50 text-violet-700 border border-violet-200 text-[11px] font-bold hover:bg-violet-100 cursor-pointer"
                      title="Auto-fill remaining slots from bank using current filters"
                    >
                      <Wand2 className="w-3.5 h-3.5" /> Auto-fill
                    </button>
                  </div>

                  {sec.questions.length === 0 ? (
                    <p className="text-xs text-slate-400 py-3 text-center">No questions selected. Click "Add" from the bank.</p>
                  ) : (
                    <div className="space-y-2">
                      {sec.questions.map((q, qi) => (
                        <div key={q.id} className="flex items-start gap-2 bg-slate-50 rounded-xl p-2.5 border border-slate-100">
                          <span className="text-xs font-bold text-slate-500 mt-0.5">{qi + 1}.</span>
                          <p className="flex-1 text-xs text-slate-700 line-clamp-2">{q.questionText}</p>
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button onClick={(e) => { e.stopPropagation(); moveQuestion(sec.id, q.id, -1); }} disabled={qi === 0} className="p-1 rounded text-slate-400 hover:text-indigo-600 hover:bg-white disabled:opacity-30 cursor-pointer"><ChevronUp className="w-3.5 h-3.5" /></button>
                            <button onClick={(e) => { e.stopPropagation(); moveQuestion(sec.id, q.id, 1); }} disabled={qi === sec.questions.length - 1} className="p-1 rounded text-slate-400 hover:text-indigo-600 hover:bg-white disabled:opacity-30 cursor-pointer"><ChevronDown className="w-3.5 h-3.5" /></button>
                            <button onClick={(e) => { e.stopPropagation(); removeQuestionFromSection(sec.id, q.id); }} className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-white cursor-pointer"><X className="w-3.5 h-3.5" /></button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {sections.length === 0 && (
                <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-400">
                  Add sections in Step 2 first.
                </div>
              )}
              </div>
            )}
          </div>
        )}

        {/* STEP 4 — Preview & Save */}
        {step === 4 && (
          <div className="space-y-4">
            <div className={`rounded-2xl p-4 border-2 ${actualTotal === Number(meta.totalMarks) ? 'bg-emerald-50 border-emerald-200' : 'bg-amber-50 border-amber-200'}`}>
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-bold text-slate-700 text-sm">Total Marks:</span>
                <span className={`text-lg font-extrabold ${actualTotal === Number(meta.totalMarks) ? 'text-emerald-700' : 'text-amber-700'}`}>{actualTotal}</span>
                <span className="text-sm text-slate-500">/ target {meta.totalMarks}</span>
                {actualTotal !== Number(meta.totalMarks) && (
                  <span className="text-xs font-bold text-amber-700">⚠ Marks do not match the paper total</span>
                )}
                <div className="ml-auto flex items-center gap-3 text-xs text-slate-600">
                  <span>{isBlueprintMode ? blueprintSections.length : sections.length} sections</span>
                  <span>
                    {isBlueprintMode
                      ? `${blueprintSections.reduce((n, s) => n + (s.slots?.length || 0), 0)} blueprint slots`
                      : `${sections.reduce((n, s) => n + s.questions.length, 0)} questions`}
                  </span>
                </div>
              </div>
            </div>

            {!isBlueprintMode && sections.every((s) => s.questions.length === 0) ? (
              <div className="bg-white rounded-2xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-400">
                Add questions to sections (Step 3) to see the preview.
              </div>
            ) : (
              <div className="overflow-x-auto pb-4">
                <AcademicPaperPreview
                  title={meta.title || 'Untitled Paper'}
                  className={selectedClassLabel || undefined}
                  subjectName={selectedSubjectName}
                  examType={meta.examType}
                  totalMarks={Number(meta.totalMarks)}
                  duration={Number(meta.duration)}
                  instructions={meta.instructions}
                  schoolName={meta.schoolName}
                  schoolSubtitle={meta.schoolSubtitle}
                  schoolAddress={meta.schoolAddress}
                  logoUrl={meta.logoUrl}
                  sections={previewSections}
                  paperMeta={
                    isBlueprintMode
                      ? {
                          headerConfig: appliedTemplate.headerConfig,
                          templateSections: blueprintSections,
                          slotContents,
                        }
                      : null
                  }
                  showPrintButton
                />
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer nav (sticky to bottom of scroll viewport, never overlaps mid-page) */}
      <div className="sticky bottom-0 z-30 mt-auto bg-white/95 backdrop-blur-md border-t border-indigo-100 shadow-[0_-6px_20px_-6px_rgba(79,70,229,0.12)] print:hidden">
        <div className="max-w-[1500px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-3">
          <button
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            disabled={step === 1}
            className="inline-flex items-center gap-1 px-4 py-2 rounded-xl border-2 border-gray-200 text-slate-600 font-bold text-sm hover:bg-gray-50 disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" /> Back
          </button>

          <div className="text-xs font-bold text-slate-500">
            Step {step} of 4 · Actual marks: <span className="text-indigo-700">{actualTotal}</span>
          </div>

          {step < 4 ? (
            <button
              onClick={() => setStep((s) => Math.min(4, s + 1))}
              className="inline-flex items-center gap-1 px-5 py-2 rounded-xl bg-indigo-600 text-white font-bold text-sm shadow hover:bg-indigo-700 cursor-pointer"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 text-white font-bold text-sm shadow-md hover:shadow-lg disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-4 h-4" /> {saving ? 'Saving...' : editingId ? 'Update Paper' : 'Save Paper'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default AcademicPaperBuilderPage;
