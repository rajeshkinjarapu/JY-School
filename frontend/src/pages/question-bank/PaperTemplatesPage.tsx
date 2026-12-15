import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  LayoutTemplate,
  Plus,
  Search,
  Copy,
  Pencil,
  Trash2,
  Eye,
  ArrowRight,
  X,
  Check,
  ChevronUp,
  ChevronDown,
  Award,
  Clock,
  Layers,
  Lock,
  BookOpen,
  FileText,
  Sparkles,
} from 'lucide-react';
import api from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';
import { QuestionBankNav } from '../../components/UI/QuestionBankNav';
import { useAuth } from '../../hooks/useAuth';
import { getClassOrderIndex } from '../../utils/sortClasses';
import { EXAM_TYPES } from './AcademicQuestionForm';
import {
  type AcademicPaperTemplateItem,
  type BlueprintHeaderConfig,
  type BlueprintSection,
  type BlueprintSlot,
  BOARD_TYPE_META,
  SLOT_TYPE_OPTIONS,
  computeSectionMarks,
  computeTemplateMarks,
  computeTemplateQuestionSpan,
  formatSlotRange,
  slotTypeLabel,
} from './blueprintTypes';

interface ClassItem { id: string; name: string; section: string; }
interface SubjectItem { id: string; name: string; }

const uid = (prefix = 'id') => `${prefix}-${Math.random().toString(36).slice(2, 9)}`;

const emptySlot = (nextQ: number): BlueprintSlot => ({
  id: uid('slot'),
  qStart: nextQ,
  qEnd: nextQ,
  title: 'New Question Slot',
  slotType: 'VSA_SERIES',
  questionTypeFilter: 'VSA_2M',
  subQuestionCount: 1,
  marksPerSubQ: 2,
  totalMarks: 2,
  marksLabel: '2M',
  hasInternalChoice: false,
  choiceLabels: ['A)', 'B)'],
  promptRule: 'Answer the following question.',
  formatHint: '',
});

const createBlankDraft = (): {
  id?: string;
  name: string;
  description: string;
  className: string;
  subjectName: string;
  boardType: string;
  examType: string;
  durationMinutes: number;
  durationLabel: string;
  instructions: string;
  headerConfig: BlueprintHeaderConfig;
  sections: BlueprintSection[];
} => ({
  name: '',
  description: '',
  className: '10th',
  subjectName: 'ENGLISH',
  boardType: 'SCHOOL_CUSTOM',
  examType: 'MODEL',
  durationMinutes: 180,
  durationLabel: '3 Hours',
  instructions:
    'Answer all questions cleanly in the separate answer booklet.\nMarks allotted to each question are indicated on the right.',
  headerConfig: {
    headerStyle: 'BOARD_SSC',
    examHeading: 'SUMMATIVE / MODEL EXAMINATION',
    paperTitle: 'ENGLISH',
    classDisplay: 'CLASS : 10th',
    timeDisplay: '3 Hours',
    maxMarksDisplay: '100',
  },
  sections: [
    {
      id: uid('sec'),
      name: 'SECTION - A',
      subtitle: 'READING & OBJECTIVE',
      sectionNote: '',
      totalMarks: 2,
      slots: [emptySlot(1)],
    },
  ],
});

export const PaperTemplatesPage: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === 'SUPER_ADMIN' || user?.role === 'ADMIN';

  const [templates, setTemplates] = useState<AcademicPaperTemplateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [subjects, setSubjects] = useState<SubjectItem[]>([]);

  // Filters
  const [classFilter, setClassFilter] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [boardFilter, setBoardFilter] = useState('');
  const [search, setSearch] = useState('');

  // Inspector Modal
  const [inspectTpl, setInspectTpl] = useState<AcademicPaperTemplateItem | null>(null);

  // Clone Modal
  const [cloneSource, setCloneSource] = useState<AcademicPaperTemplateItem | null>(null);
  const [cloneForm, setCloneForm] = useState({ name: '', className: '', subjectName: '' });
  const [cloning, setCloning] = useState(false);

  // Editor Modal (Create / Edit Custom)
  const [editorOpen, setEditorOpen] = useState(false);
  const [draft, setDraft] = useState(createBlankDraft);
  const [saving, setSaving] = useState(false);

  const inputCls =
    'w-full border border-slate-200 rounded-xl px-3 py-2 bg-slate-50/70 text-sm font-medium text-slate-800 focus:bg-white outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 transition-all';
  const labelCls = 'block text-[11px] font-bold text-slate-500 mb-1 uppercase tracking-wider';

  const loadClassesAndSubjects = useCallback(async () => {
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
      console.error('Error loading class/subject metadata:', e);
    }
  }, []);

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (classFilter) params.set('className', classFilter);
      if (subjectFilter) params.set('subjectName', subjectFilter);
      if (boardFilter) params.set('boardType', boardFilter);
      if (search.trim()) params.set('search', search.trim());

      const res: any = await api.get(`/api/academic-question-bank/templates?${params.toString()}`);
      const rows = res.data?.data ?? res.data ?? [];
      setTemplates(Array.isArray(rows) ? rows : []);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to load paper templates');
    } finally {
      setLoading(false);
    }
  }, [classFilter, subjectFilter, boardFilter, search]);

  useEffect(() => {
    loadClassesAndSubjects();
  }, [loadClassesAndSubjects]);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  const classOptions = useMemo(() => {
    const set = new Set<string>(['ALL', '10th', '9th', '8th', '7th', '6th']);
    classes.forEach((c) => c.name?.trim() && set.add(c.name.trim()));
    templates.forEach((t) => t.className?.trim() && set.add(t.className.trim()));
    return Array.from(set).sort((a, b) => {
      if (a === 'ALL') return -1;
      if (b === 'ALL') return 1;
      return getClassOrderIndex(a) - getClassOrderIndex(b);
    });
  }, [classes, templates]);

  const subjectOptions = useMemo(() => {
    const set = new Set<string>([
      'ALL',
      'TELUGU',
      'HINDI',
      'ENGLISH',
      'MATHEMATICS',
      'SCIENCE',
      'PHYSICS',
      'CHEMISTRY',
      'BIOLOGY',
      'SOCIAL',
    ]);
    subjects.forEach((s) => s.name?.trim() && set.add(s.name.trim().toUpperCase()));
    templates.forEach((t) => t.subjectName?.trim() && set.add(t.subjectName.trim().toUpperCase()));
    return Array.from(set).sort((a, b) => (a === 'ALL' ? -1 : b === 'ALL' ? 1 : a.localeCompare(b)));
  }, [subjects, templates]);

  const openCreateModal = () => {
    const blank = createBlankDraft();
    if (classFilter && classFilter !== 'ALL') blank.className = classFilter;
    if (subjectFilter && subjectFilter !== 'ALL') {
      blank.subjectName = subjectFilter;
      blank.headerConfig.paperTitle = subjectFilter;
    }
    setDraft(blank);
    setEditorOpen(true);
  };

  const openEditModal = (tpl: AcademicPaperTemplateItem) => {
    if (tpl.isBuiltIn) {
      openCloneModal(tpl);
      return;
    }
    setDraft({
      id: tpl.id,
      name: tpl.name,
      description: tpl.description || '',
      className: tpl.className,
      subjectName: tpl.subjectName,
      boardType: tpl.boardType || 'SCHOOL_CUSTOM',
      examType: tpl.examType || 'MODEL',
      durationMinutes: tpl.durationMinutes || 180,
      durationLabel: tpl.durationLabel || '3 Hours',
      instructions: tpl.instructions || '',
      headerConfig: {
        headerStyle: tpl.headerConfig?.headerStyle || 'BOARD_SSC',
        examHeading: tpl.headerConfig?.examHeading || '',
        paperTitle: tpl.headerConfig?.paperTitle || tpl.subjectName,
        classDisplay: tpl.headerConfig?.classDisplay || `CLASS : ${tpl.className}`,
        timeDisplay: tpl.headerConfig?.timeDisplay || tpl.durationLabel,
        maxMarksDisplay: String(tpl.totalMarks),
      },
      sections: JSON.parse(JSON.stringify(tpl.sections || [])),
    });
    setEditorOpen(true);
  };

  const openCloneModal = (tpl: AcademicPaperTemplateItem) => {
    setCloneSource(tpl);
    setCloneForm({
      name: `${tpl.name} (Custom)`,
      className: tpl.className,
      subjectName: tpl.subjectName,
    });
  };

  const handleConfirmClone = async () => {
    if (!cloneSource) return;
    if (!cloneForm.name.trim() || !cloneForm.className.trim() || !cloneForm.subjectName.trim()) {
      toast.error('Please fill template name, class, and subject');
      return;
    }
    setCloning(true);
    try {
      const res: any = await api.post(`/api/academic-question-bank/templates/${cloneSource.id}/clone`, cloneForm);
      const created = res.data?.data ?? res.data;
      toast.success('Template cloned! You can now customize every slot.');
      setCloneSource(null);
      await fetchTemplates();
      if (created?.id) openEditModal(created);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to clone template');
    } finally {
      setCloning(false);
    }
  };

  const handleDeleteTemplate = async (tpl: AcademicPaperTemplateItem) => {
    if (tpl.isBuiltIn) {
      toast.error('Built-in board presets cannot be deleted');
      return;
    }
    if (!window.confirm(`Delete custom template "${tpl.name}"?`)) return;
    try {
      await api.delete(`/api/academic-question-bank/templates/${tpl.id}`);
      toast.success('Template deleted');
      fetchTemplates();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Delete failed');
    }
  };

  // Draft Editor Mutators
  const draftTotalMarks = useMemo(() => computeTemplateMarks(draft.sections), [draft.sections]);

  const updateDraftSection = (secId: string, patch: Partial<BlueprintSection>) => {
    setDraft((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.id === secId ? { ...s, ...patch } : s)),
    }));
  };

  const addDraftSection = () => {
    const nextLetter = String.fromCharCode(65 + draft.sections.length);
    const currentMaxQ = computeTemplateQuestionSpan(draft.sections);
    setDraft((prev) => ({
      ...prev,
      sections: [
        ...prev.sections,
        {
          id: uid('sec'),
          name: `SECTION - ${nextLetter}`,
          subtitle: 'NEW SECTION',
          sectionNote: '',
          totalMarks: 2,
          slots: [emptySlot(currentMaxQ + 1)],
        },
      ],
    }));
  };

  const removeDraftSection = (secId: string) => {
    setDraft((prev) => ({
      ...prev,
      sections: prev.sections.filter((s) => s.id !== secId),
    }));
  };

  const addSlotToSection = (secId: string) => {
    const nextQ = computeTemplateQuestionSpan(draft.sections) + 1;
    setDraft((prev) => ({
      ...prev,
      sections: prev.sections.map((sec) => {
        if (sec.id !== secId) return sec;
        const nextSlots = [...sec.slots, emptySlot(nextQ)];
        return {
          ...sec,
          slots: nextSlots,
          totalMarks: nextSlots.reduce((sum, x) => sum + (Number(x.totalMarks) || 0), 0),
        };
      }),
    }));
  };

  const updateSlot = (secId: string, slotId: string, patch: Partial<BlueprintSlot>) => {
    setDraft((prev) => ({
      ...prev,
      sections: prev.sections.map((sec) => {
        if (sec.id !== secId) return sec;
        const nextSlots = sec.slots.map((sl) => {
          if (sl.id !== slotId) return sl;
          const merged = { ...sl, ...patch };
          // Auto-recompute totalMarks if count or marksPerSubQ changed and totalMarks wasn't manually overridden
          if (
            (patch.subQuestionCount !== undefined || patch.marksPerSubQ !== undefined) &&
            patch.totalMarks === undefined
          ) {
            merged.totalMarks = Number((merged.subQuestionCount * merged.marksPerSubQ).toFixed(2));
            if (merged.subQuestionCount > 1) {
              merged.marksLabel = `${merged.subQuestionCount} x ${merged.marksPerSubQ} = ${merged.totalMarks}M`;
            } else {
              merged.marksLabel = `${merged.totalMarks}M`;
            }
          }
          return merged;
        });
        return {
          ...sec,
          slots: nextSlots,
          totalMarks: nextSlots.reduce((sum, x) => sum + (Number(x.totalMarks) || 0), 0),
        };
      }),
    }));
  };

  const moveSlot = (secId: string, idx: number, dir: -1 | 1) => {
    setDraft((prev) => ({
      ...prev,
      sections: prev.sections.map((sec) => {
        if (sec.id !== secId) return sec;
        const target = idx + dir;
        if (target < 0 || target >= sec.slots.length) return sec;
        const copy = [...sec.slots];
        [copy[idx], copy[target]] = [copy[target], copy[idx]];
        return { ...sec, slots: copy };
      }),
    }));
  };

  const removeSlot = (secId: string, slotId: string) => {
    setDraft((prev) => ({
      ...prev,
      sections: prev.sections.map((sec) => {
        if (sec.id !== secId) return sec;
        const nextSlots = sec.slots.filter((s) => s.id !== slotId);
        return {
          ...sec,
          slots: nextSlots,
          totalMarks: nextSlots.reduce((sum, x) => sum + (Number(x.totalMarks) || 0), 0),
        };
      }),
    }));
  };

  const handleSaveDraft = async () => {
    if (!draft.name.trim() || !draft.className.trim() || !draft.subjectName.trim()) {
      toast.error('Template Name, Class, and Subject are required');
      return;
    }
    if (draft.sections.length === 0 || draft.sections.every((s) => s.slots.length === 0)) {
      toast.error('Please add at least one section and question slot');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: draft.name.trim(),
        description: draft.description.trim(),
        className: draft.className.trim(),
        subjectName: draft.subjectName.trim().toUpperCase(),
        boardType: draft.boardType,
        examType: draft.examType,
        totalMarks: draftTotalMarks,
        durationMinutes: Number(draft.durationMinutes) || 180,
        durationLabel: draft.durationLabel.trim() || '3 Hours',
        instructions: draft.instructions,
        headerConfig: {
          ...draft.headerConfig,
          paperTitle: draft.headerConfig.paperTitle || draft.subjectName.toUpperCase(),
          classDisplay: draft.headerConfig.classDisplay || `CLASS : ${draft.className}`,
          timeDisplay: draft.durationLabel.trim() || '3 Hours',
          maxMarksDisplay: String(draftTotalMarks),
        },
        sections: draft.sections,
      };

      if (draft.id) {
        await api.put(`/api/academic-question-bank/templates/${draft.id}`, payload);
        toast.success('Paper blueprint updated');
      } else {
        await api.post('/api/academic-question-bank/templates', payload);
        toast.success('New class & subject paper template created');
      }
      setEditorOpen(false);
      fetchTemplates();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to save template');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-full bg-[#F4F7FC] flex flex-col">
      <PageHeader
        title="Class & Subject Paper Templates"
        icon={<LayoutTemplate className="w-5 h-5" />}
        action={
          <button
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-indigo-700 hover:bg-indigo-50 text-xs sm:text-sm font-bold shadow-sm transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Create Blueprint
          </button>
        }
      />
      <QuestionBankNav />

      <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5 flex-1">
        {/* Filter & Summary Bar */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 p-4 flex flex-col lg:flex-row lg:items-end gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 flex-1">
            <div>
              <label className={labelCls}>Class</label>
              <select className={inputCls} value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
                <option value="">All Classes</option>
                {classOptions.map((c) => (
                  <option key={c} value={c}>
                    {c === 'ALL' ? 'All Classes (Universal)' : c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Subject</label>
              <select className={inputCls} value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
                <option value="">All Subjects</option>
                {subjectOptions.map((s) => (
                  <option key={s} value={s}>
                    {s === 'ALL' ? 'All Subjects (Universal)' : s}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelCls}>Board / Pattern</label>
              <select className={inputCls} value={boardFilter} onChange={(e) => setBoardFilter(e.target.value)}>
                <option value="">All Patterns</option>
                <option value="AP_SSC">AP SSC Board</option>
                <option value="CBSE">CBSE Pattern</option>
                <option value="TELANGANA_SSC">TS SSC Pattern</option>
                <option value="SCHOOL_CUSTOM">School Custom</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Search Blueprint</label>
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  className={`${inputCls} pl-9`}
                  placeholder="e.g. English, 100M, Model..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {(classFilter || subjectFilter || boardFilter || search) && (
              <button
                onClick={() => {
                  setClassFilter('');
                  setSubjectFilter('');
                  setBoardFilter('');
                  setSearch('');
                }}
                className="px-3 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
              >
                Reset
              </button>
            )}
            <span className="px-3 py-2 rounded-xl bg-indigo-50 text-indigo-700 text-xs font-bold border border-indigo-100">
              {templates.length} {templates.length === 1 ? 'Blueprint' : 'Blueprints'}
            </span>
          </div>
        </div>

        {/* Templates Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {[1, 2, 3].map((n) => (
              <div key={n} className="bg-white rounded-2xl border border-slate-200 h-64 animate-pulse p-5" />
            ))}
          </div>
        ) : templates.length === 0 ? (
          <div className="bg-white rounded-2xl border-2 border-dashed border-slate-200 p-12 text-center">
            <LayoutTemplate className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-700">No Blueprint Templates Found</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
              Create a custom class and subject question paper blueprint or reset your active filters.
            </p>
            <button
              onClick={openCreateModal}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 text-white text-sm font-bold hover:bg-indigo-700 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Create New Blueprint
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {templates.map((tpl) => {
              const board = BOARD_TYPE_META[tpl.boardType] || BOARD_TYPE_META.SCHOOL_CUSTOM;
              const qSpan = computeTemplateQuestionSpan(tpl.sections || []);
              const slotCount = (tpl.sections || []).reduce((n, s) => n + (s.slots?.length || 0), 0);
              const canManage = isAdmin || (!!tpl.createdById && tpl.createdById === user?.id);

              return (
                <div
                  key={tpl.id}
                  className="bg-white rounded-2xl border border-slate-200/90 shadow-sm hover:shadow-md transition-all flex flex-col overflow-hidden"
                >
                  <div className={`h-1.5 w-full bg-gradient-to-r ${board.stripClass}`} />

                  <div className="p-5 flex-1 flex flex-col gap-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${board.badgeClass}`}>
                          {board.label}
                        </span>
                        {tpl.isBuiltIn ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                            <Lock className="w-2.5 h-2.5" /> Official Preset
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            Custom
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-slate-100 text-slate-600">
                        {tpl.examType.replace(/_/g, ' ')}
                      </span>
                    </div>

                    <div>
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="px-2.5 py-0.5 rounded-lg bg-blue-50 text-blue-700 text-xs font-extrabold border border-blue-100">
                          Class: {tpl.className}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-lg bg-purple-50 text-purple-700 text-xs font-extrabold border border-purple-100">
                          {tpl.subjectName}
                        </span>
                      </div>
                      <h3 className="text-[15px] font-extrabold text-slate-800 leading-snug">{tpl.name}</h3>
                      {tpl.description && (
                        <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">{tpl.description}</p>
                      )}
                    </div>

                    {/* Key Metrics Strip */}
                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <div className="rounded-xl bg-slate-50 border border-slate-100 px-2.5 py-2">
                        <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase">
                          <Award className="w-3 h-3 text-indigo-500" /> Marks
                        </div>
                        <div className="text-sm font-extrabold text-slate-800 mt-0.5">{tpl.totalMarks}M</div>
                      </div>
                      <div className="rounded-xl bg-slate-50 border border-slate-100 px-2.5 py-2">
                        <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase">
                          <Clock className="w-3 h-3 text-emerald-500" /> Time
                        </div>
                        <div className="text-sm font-extrabold text-slate-800 mt-0.5 truncate">{tpl.durationLabel}</div>
                      </div>
                      <div className="rounded-xl bg-slate-50 border border-slate-100 px-2.5 py-2">
                        <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400 uppercase">
                          <Layers className="w-3 h-3 text-amber-500" /> Pattern
                        </div>
                        <div className="text-sm font-extrabold text-slate-800 mt-0.5">
                          {qSpan} Qs · {slotCount} Slots
                        </div>
                      </div>
                    </div>

                    {/* Section Breakdown Chips */}
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {(tpl.sections || []).map((sec) => (
                        <span
                          key={sec.id}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-50/70 text-indigo-800 border border-indigo-100 text-[11px] font-bold"
                        >
                          {sec.name}: {computeSectionMarks(sec)}M
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="px-4 py-3 bg-slate-50/80 border-t border-slate-100 flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => setInspectTpl(tpl)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-bold cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" /> View Blueprint
                    </button>
                    <button
                      onClick={() => openCloneModal(tpl)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-bold cursor-pointer"
                      title="Clone to customize for any class or subject"
                    >
                      <Copy className="w-3.5 h-3.5" /> Clone
                    </button>

                    {!tpl.isBuiltIn && canManage && (
                      <>
                        <button
                          onClick={() => openEditModal(tpl)}
                          className="p-1.5 rounded-xl bg-white border border-slate-200 text-indigo-600 hover:bg-indigo-50 cursor-pointer"
                          title="Edit Blueprint"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteTemplate(tpl)}
                          className="p-1.5 rounded-xl bg-white border border-slate-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Delete Blueprint"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </>
                    )}

                    <button
                      onClick={() => navigate(`/question-bank/academic/builder?templateId=${tpl.id}`)}
                      className="ml-auto inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm cursor-pointer"
                    >
                      Use in Builder <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* BLUEPRINT INSPECTOR MODAL */}
      {inspectTpl && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
            <div className="px-6 py-4 bg-gradient-to-r from-[#0F2C59] to-[#1E40AF] text-white flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                  <FileText className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-extrabold text-base truncate">{inspectTpl.name}</h3>
                  <p className="text-xs text-blue-100">
                    Class: {inspectTpl.className} · Subject: {inspectTpl.subjectName} · {inspectTpl.totalMarks} Marks ·{' '}
                    {inspectTpl.durationLabel}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setInspectTpl(null)}
                className="p-2 rounded-xl hover:bg-white/15 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto space-y-5 bg-slate-50/50">
              {/* Board Header Preview Card */}
              <div className="bg-white rounded-2xl border-2 border-slate-800 p-4 sm:p-5 shadow-xs">
                <div className="text-center space-y-1">
                  <div className="text-xs font-extrabold tracking-widest uppercase text-slate-600">
                    {inspectTpl.headerConfig?.examHeading || inspectTpl.name}
                  </div>
                  <div className="text-lg font-black tracking-wide uppercase text-slate-900 underline underline-offset-4">
                    {inspectTpl.headerConfig?.paperTitle || inspectTpl.subjectName}
                  </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-slate-300 flex flex-wrap items-center justify-between text-xs font-extrabold text-slate-800 gap-2">
                  <span>{inspectTpl.headerConfig?.classDisplay || `CLASS : ${inspectTpl.className}`}</span>
                  <span>Time : {inspectTpl.headerConfig?.timeDisplay || inspectTpl.durationLabel}</span>
                  <span>Max. Marks : {inspectTpl.headerConfig?.maxMarksDisplay || inspectTpl.totalMarks}</span>
                </div>
                {inspectTpl.instructions && (
                  <div className="mt-3 pt-2.5 border-t border-dashed border-slate-300 text-xs text-slate-700 space-y-1">
                    <div className="font-extrabold uppercase text-slate-900">Instructions:</div>
                    {inspectTpl.instructions
                      .split('\n')
                      .filter(Boolean)
                      .map((line, i) => (
                        <div key={i} className="pl-2">
                          {i + 1}. {line}
                        </div>
                      ))}
                  </div>
                )}
              </div>

              {/* Section-by-Section Slot Matrix */}
              {(inspectTpl.sections || []).map((sec) => (
                <div key={sec.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                  <div className="px-4 py-3 bg-indigo-50/70 border-b border-indigo-100 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-extrabold text-sm text-indigo-950">
                        {sec.name} {sec.subtitle ? `— ${sec.subtitle}` : ''}
                      </div>
                      {sec.sectionNote && (
                        <div className="text-xs italic text-indigo-700 mt-0.5">{sec.sectionNote}</div>
                      )}
                    </div>
                    <span className="px-3 py-1 rounded-full bg-indigo-600 text-white text-xs font-extrabold">
                      {computeSectionMarks(sec)} Marks
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 text-slate-500 border-b border-slate-200 uppercase text-[10px] font-bold">
                          <th className="py-2.5 px-3 w-20">Q. No</th>
                          <th className="py-2.5 px-3">Slot Title & Prompt Rule</th>
                          <th className="py-2.5 px-3 w-48">Slot Format Type</th>
                          <th className="py-2.5 px-3 w-32 text-right">Marks Rule</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {(sec.slots || []).map((sl) => (
                          <tr key={sl.id} className="hover:bg-slate-50/80">
                            <td className="py-2.5 px-3 font-extrabold text-indigo-700 whitespace-nowrap">
                              {formatSlotRange(sl)}
                            </td>
                            <td className="py-2.5 px-3">
                              <div className="font-bold text-slate-800 flex flex-wrap items-center gap-1.5">
                                {sl.title}
                                {sl.hasInternalChoice && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
                                    Internal Choice ({sl.choiceLabels?.[0] || 'A'} OR {sl.choiceLabels?.[1] || 'B'})
                                  </span>
                                )}
                              </div>
                              {sl.promptRule && <div className="text-[11px] text-slate-500 mt-0.5">{sl.promptRule}</div>}
                            </td>
                            <td className="py-2.5 px-3">
                              <span className="inline-block px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-semibold text-[11px]">
                                {slotTypeLabel(sl.slotType)}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-right font-extrabold text-slate-800 whitespace-nowrap">
                              {sl.marksLabel || `${sl.totalMarks}M`}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>

            <div className="px-6 py-3.5 bg-white border-t border-slate-200 flex flex-wrap items-center justify-end gap-2.5 shrink-0">
              <button
                onClick={() => {
                  const target = inspectTpl;
                  setInspectTpl(null);
                  openCloneModal(target);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs hover:bg-slate-50 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" /> Clone & Customize
              </button>
              <button
                onClick={() => navigate(`/question-bank/academic/builder?templateId=${inspectTpl.id}`)}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs shadow-sm cursor-pointer"
              >
                Use in Paper Builder <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CLONE TEMPLATE MODAL */}
      {cloneSource && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200">
            <div className="px-5 py-4 bg-gradient-to-r from-[#0F2C59] to-[#1E40AF] text-white flex items-center justify-between">
              <div className="flex items-center gap-2 font-bold text-sm">
                <Copy className="w-4 h-4" /> Clone Paper Blueprint
              </div>
              <button onClick={() => setCloneSource(null)} className="p-1 rounded-lg hover:bg-white/15 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-4">
              <p className="text-xs text-slate-500">
                Create an editable copy of <strong className="text-slate-700">{cloneSource.name}</strong> for any class or subject.
              </p>
              <div>
                <label className={labelCls}>New Template Name *</label>
                <input
                  className={inputCls}
                  value={cloneForm.name}
                  onChange={(e) => setCloneForm((p) => ({ ...p, name: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Target Class *</label>
                  <input
                    className={inputCls}
                    list="blueprint-class-list"
                    value={cloneForm.className}
                    onChange={(e) => setCloneForm((p) => ({ ...p, className: e.target.value }))}
                    placeholder="e.g. 9th"
                  />
                </div>
                <div>
                  <label className={labelCls}>Target Subject *</label>
                  <input
                    className={inputCls}
                    list="blueprint-subject-list"
                    value={cloneForm.subjectName}
                    onChange={(e) => setCloneForm((p) => ({ ...p, subjectName: e.target.value.toUpperCase() }))}
                    placeholder="e.g. ENGLISH"
                  />
                </div>
              </div>
            </div>
            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex justify-end gap-2">
              <button
                onClick={() => setCloneSource(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmClone}
                disabled={cloning}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" /> {cloning ? 'Cloning...' : 'Clone & Edit'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CREATE / EDIT CUSTOM BLUEPRINT MODAL */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-2 sm:p-5">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200">
            <div className="px-6 py-4 bg-gradient-to-r from-[#0F2C59] to-[#1E40AF] text-white flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-5 h-5 text-amber-300" />
                <div>
                  <h3 className="font-extrabold text-base">
                    {draft.id ? 'Edit Custom Blueprint' : 'Create Class & Subject Blueprint'}
                  </h3>
                  <p className="text-xs text-blue-100">
                    Define sections, exact question numbers, slot types, internal OR choices, and marks rules
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 rounded-full bg-white/15 text-xs font-extrabold">
                  Total: {draftTotalMarks} Marks · {computeTemplateQuestionSpan(draft.sections)} Qs
                </span>
                <button
                  onClick={() => setEditorOpen(false)}
                  className="p-2 rounded-xl hover:bg-white/15 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-5 sm:p-6 overflow-y-auto space-y-5 bg-slate-50/70 flex-1">
              {/* Top Configuration */}
              <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-indigo-700">
                  <BookOpen className="w-4 h-4" /> Template Metadata & Exam Header
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  <div className="sm:col-span-2">
                    <label className={labelCls}>Template Name *</label>
                    <input
                      className={inputCls}
                      value={draft.name}
                      onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
                      placeholder="e.g. 9th Class English Summative 100M Blueprint"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Class *</label>
                    <input
                      className={inputCls}
                      list="blueprint-class-list"
                      value={draft.className}
                      onChange={(e) => setDraft((p) => ({ ...p, className: e.target.value }))}
                      placeholder="10th, 9th, ALL..."
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Subject *</label>
                    <input
                      className={inputCls}
                      list="blueprint-subject-list"
                      value={draft.subjectName}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          subjectName: e.target.value.toUpperCase(),
                          headerConfig: { ...p.headerConfig, paperTitle: e.target.value.toUpperCase() },
                        }))
                      }
                      placeholder="ENGLISH, MATHS, ALL..."
                    />
                  </div>

                  <div>
                    <label className={labelCls}>Board / Pattern</label>
                    <select
                      className={inputCls}
                      value={draft.boardType}
                      onChange={(e) => setDraft((p) => ({ ...p, boardType: e.target.value }))}
                    >
                      <option value="AP_SSC">AP SSC Board</option>
                      <option value="CBSE">CBSE Pattern</option>
                      <option value="TELANGANA_SSC">TS SSC Pattern</option>
                      <option value="SCHOOL_CUSTOM">School Custom</option>
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Exam Type</label>
                    <select
                      className={inputCls}
                      value={draft.examType}
                      onChange={(e) => setDraft((p) => ({ ...p, examType: e.target.value }))}
                    >
                      {EXAM_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t.replace(/_/g, ' ')}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className={labelCls}>Duration Label</label>
                    <input
                      className={inputCls}
                      value={draft.durationLabel}
                      onChange={(e) => setDraft((p) => ({ ...p, durationLabel: e.target.value }))}
                      placeholder="e.g. 3.15 Hours"
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Duration (Minutes)</label>
                    <input
                      type="number"
                      min={15}
                      className={inputCls}
                      value={draft.durationMinutes}
                      onChange={(e) => setDraft((p) => ({ ...p, durationMinutes: Number(e.target.value) }))}
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className={labelCls}>Paper Header Title (on Print Sheet)</label>
                    <input
                      className={inputCls}
                      value={draft.headerConfig.examHeading || ''}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          headerConfig: { ...p.headerConfig, examHeading: e.target.value },
                        }))
                      }
                      placeholder="e.g. SSC PUBLIC EXAMINATION MODEL PAPER"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelCls}>Header Style</label>
                    <select
                      className={inputCls}
                      value={draft.headerConfig.headerStyle || 'BOARD_SSC'}
                      onChange={(e) =>
                        setDraft((p) => ({
                          ...p,
                          headerConfig: {
                            ...p.headerConfig,
                            headerStyle: e.target.value as 'BOARD_SSC' | 'SCHOOL_HEADER',
                          },
                        }))
                      }
                    >
                      <option value="BOARD_SSC">Board / SSC Official Model Header</option>
                      <option value="SCHOOL_HEADER">School Logo & Address Header</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className={labelCls}>Short Description</label>
                    <input
                      className={inputCls}
                      value={draft.description}
                      onChange={(e) => setDraft((p) => ({ ...p, description: e.target.value }))}
                      placeholder="Summary of sections and weightage..."
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className={labelCls}>General Instructions (one per line)</label>
                    <textarea
                      rows={2}
                      className={inputCls}
                      value={draft.instructions}
                      onChange={(e) => setDraft((p) => ({ ...p, instructions: e.target.value }))}
                    />
                  </div>
                </div>
              </div>

              {/* Sections & Question Slots */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-extrabold text-sm text-slate-800">
                    Sections & Blueprint Question Slots ({draft.sections.length} Sections)
                  </h4>
                  <button
                    type="button"
                    onClick={addDraftSection}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Section
                  </button>
                </div>

                {draft.sections.map((sec) => (
                  <div key={sec.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                    <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                      <div className="sm:col-span-3">
                        <input
                          className={`${inputCls} font-bold`}
                          value={sec.name}
                          onChange={(e) => updateDraftSection(sec.id, { name: e.target.value })}
                          placeholder="SECTION - A"
                        />
                      </div>
                      <div className="sm:col-span-4">
                        <input
                          className={inputCls}
                          value={sec.subtitle || ''}
                          onChange={(e) => updateDraftSection(sec.id, { subtitle: e.target.value })}
                          placeholder="Subtitle (e.g. READING COMPREHENSION)"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <input
                          className={inputCls}
                          value={sec.sectionNote || ''}
                          onChange={(e) => updateDraftSection(sec.id, { sectionNote: e.target.value })}
                          placeholder="Optional section note..."
                        />
                      </div>
                      <div className="sm:col-span-2 flex items-center justify-end gap-2">
                        <span className="px-2.5 py-1 rounded-lg bg-indigo-100 text-indigo-800 text-xs font-extrabold">
                          {computeSectionMarks(sec)}M
                        </span>
                        <button
                          type="button"
                          onClick={() => removeDraftSection(sec.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                          title="Delete section"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="p-3.5 space-y-2.5">
                      {sec.slots.map((sl, slIdx) => (
                        <div
                          key={sl.id}
                          className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 grid grid-cols-1 lg:grid-cols-12 gap-2.5 items-end"
                        >
                          <div className="lg:col-span-1">
                            <label className={labelCls}>Q From</label>
                            <input
                              type="number"
                              min={1}
                              className={inputCls}
                              value={sl.qStart}
                              onChange={(e) => updateSlot(sec.id, sl.id, { qStart: Number(e.target.value) })}
                            />
                          </div>
                          <div className="lg:col-span-1">
                            <label className={labelCls}>Q To</label>
                            <input
                              type="number"
                              min={1}
                              className={inputCls}
                              value={sl.qEnd}
                              onChange={(e) => updateSlot(sec.id, sl.id, { qEnd: Number(e.target.value) })}
                            />
                          </div>
                          <div className="lg:col-span-3">
                            <label className={labelCls}>Slot Title</label>
                            <input
                              className={inputCls}
                              value={sl.title}
                              onChange={(e) => updateSlot(sec.id, sl.id, { title: e.target.value })}
                              placeholder="e.g. Prose Passage / Prepositions"
                            />
                          </div>
                          <div className="lg:col-span-3">
                            <label className={labelCls}>Slot Format Type</label>
                            <select
                              className={inputCls}
                              value={sl.slotType}
                              onChange={(e) => {
                                const opt = SLOT_TYPE_OPTIONS.find((o) => o.value === e.target.value);
                                updateSlot(sec.id, sl.id, {
                                  slotType: e.target.value,
                                  questionTypeFilter: opt?.defaultQuestionFilter || sl.questionTypeFilter,
                                });
                              }}
                            >
                              {SLOT_TYPE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="lg:col-span-1">
                            <label className={labelCls}>Items</label>
                            <input
                              type="number"
                              min={1}
                              className={inputCls}
                              value={sl.subQuestionCount}
                              onChange={(e) =>
                                updateSlot(sec.id, sl.id, { subQuestionCount: Math.max(1, Number(e.target.value)) })
                              }
                            />
                          </div>
                          <div className="lg:col-span-1">
                            <label className={labelCls}>Marks Ea</label>
                            <input
                              type="number"
                              min={0.5}
                              step={0.5}
                              className={inputCls}
                              value={sl.marksPerSubQ}
                              onChange={(e) =>
                                updateSlot(sec.id, sl.id, { marksPerSubQ: Math.max(0.5, Number(e.target.value)) })
                              }
                            />
                          </div>
                          <div className="lg:col-span-1">
                            <label className={labelCls}>Total M</label>
                            <input
                              type="number"
                              min={0.5}
                              step={0.5}
                              className={inputCls}
                              value={sl.totalMarks}
                              onChange={(e) => updateSlot(sec.id, sl.id, { totalMarks: Number(e.target.value) })}
                            />
                          </div>
                          <div className="lg:col-span-1 flex items-center justify-end gap-1 pb-1">
                            <button
                              type="button"
                              onClick={() => moveSlot(sec.id, slIdx, -1)}
                              disabled={slIdx === 0}
                              className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-indigo-600 disabled:opacity-30 cursor-pointer"
                            >
                              <ChevronUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => moveSlot(sec.id, slIdx, 1)}
                              disabled={slIdx === sec.slots.length - 1}
                              className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-indigo-600 disabled:opacity-30 cursor-pointer"
                            >
                              <ChevronDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeSlot(sec.id, sl.id)}
                              className="p-1.5 rounded-lg bg-white border border-slate-200 text-rose-500 hover:bg-rose-50 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          {/* Row 2 of Slot: Prompt Rule + Marks Display + OR Choice toggle */}
                          <div className="lg:col-span-6">
                            <input
                              className={inputCls}
                              value={sl.promptRule}
                              onChange={(e) => updateSlot(sec.id, sl.id, { promptRule: e.target.value })}
                              placeholder="Prompt / Question instruction shown on paper..."
                            />
                          </div>
                          <div className="lg:col-span-3">
                            <input
                              className={inputCls}
                              value={sl.marksLabel}
                              onChange={(e) => updateSlot(sec.id, sl.id, { marksLabel: e.target.value })}
                              placeholder="Marks badge (e.g. 5 x 2 = 10M)"
                            />
                          </div>
                          <div className="lg:col-span-3 flex items-center gap-2 pb-1">
                            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer select-none">
                              <input
                                type="checkbox"
                                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                checked={Boolean(sl.hasInternalChoice)}
                                onChange={(e) => updateSlot(sec.id, sl.id, { hasInternalChoice: e.target.checked })}
                              />
                              Internal Choice (A OR B)
                            </label>
                          </div>
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={() => addSlotToSection(sec.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-dashed border-indigo-300 text-indigo-700 hover:bg-indigo-50 text-xs font-bold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add Question Slot to {sec.name}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="px-6 py-3.5 bg-white border-t border-slate-200 flex items-center justify-between gap-3 shrink-0">
              <div className="text-xs font-bold text-slate-500">
                Computed Blueprint Total: <span className="text-indigo-700 text-sm">{draftTotalMarks} Marks</span>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 text-xs font-bold hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 text-white text-xs font-bold shadow hover:shadow-md disabled:opacity-50 cursor-pointer"
                >
                  <Check className="w-4 h-4" /> {saving ? 'Saving...' : draft.id ? 'Update Blueprint' : 'Save Blueprint'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Shared Datalists for Flexible Class / Subject Input */}
      <datalist id="blueprint-class-list">
        {classOptions.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <datalist id="blueprint-subject-list">
        {subjectOptions.map((s) => (
          <option key={s} value={s} />
        ))}
      </datalist>
    </div>
  );
};

export default PaperTemplatesPage;
