import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Search, Plus, Trash2, Edit, Copy, RefreshCw, Sparkles, BookOpen,
  Database, X, FileSpreadsheet, Download, Upload, Image as ImageIcon,
  FolderOpen, ChevronRight, Zap, CheckSquare, Square, Eye, EyeOff, Printer, Layers,
  CheckCircle2, LayoutGrid, List, AlertTriangle, PanelLeft, ArrowLeft, RotateCcw, Check
} from 'lucide-react';
import * as XLSX from 'xlsx';
import api from '../../api/axios';
import toast from 'react-hot-toast';
import { LatexRenderer, parseSingleRawQuestionAndOptions } from '../../pages/exams/CompetitiveExamsPage';
import { formatMCQText } from '../../pages/question-bank/MCQPaperGeneratorPage';
import { getPhotoUrl } from '../../utils/photo';

const CATEGORY_OPTIONS = ['ALL', 'SCHOOL', 'JEE', 'NEET', 'NAVODAYA', 'APPSC', 'SSC', 'GENERAL'];
const CLASS_PRESETS = ['10th', '9th', '8th', '7th', '6th', '5th', 'Foundation', 'Navodaya', 'IIT-JEE', 'NEET'];
const STANDARD_SUBJECTS = [
  'Telugu',
  'Hindi',
  'English',
  'Mathematics',
  'Science',
  'Physics',
  'Chemistry',
  'Biology',
  'Social',
  'Mental Ability',
  'General',
];
const QUESTION_TYPES = [
  { key: 'ALL', label: 'All Types' },
  { key: 'MCQ', label: 'MCQ Single' },
  { key: 'MCQ_MULTI', label: 'MCQ Multi-Correct' },
  { key: 'INTEGER', label: 'Numerical / Integer' },
  { key: 'ASSERTION_REASON', label: 'Assertion & Reason' },
  { key: 'TRUE_FALSE', label: 'True / False' },
];

const normalizeSubjectLabel = (raw: string = ''): string => {
  const s = (raw || '').trim();
  if (!s) return 'General';
  const lower = s.toLowerCase();
  if (lower.includes('math')) return 'Mathematics';
  if (lower.includes('phys')) return 'Physics';
  if (lower.includes('chem')) return 'Chemistry';
  if (lower.includes('bio') || lower.includes('botan') || lower.includes('zool')) return 'Biology';
  if (lower.includes('telugu')) return 'Telugu';
  if (lower.includes('hindi')) return 'Hindi';
  if (lower.includes('eng')) return 'English';
  if (lower.includes('soc') || lower.includes('hist') || lower.includes('geog') || lower.includes('civ')) return 'Social';
  if (lower.includes('scien') || lower.includes('evs')) return 'Science';
  if (lower.includes('mental') || lower.includes('reason') || lower.includes('arith') || lower.includes('mat')) return 'Mental Ability';
  if (lower === 'general') return 'General';
  return s.split(':')[0].trim() || 'General';
};

const extractChapterLabel = (q: any): string => {
  const raw = (q.topicName || q.chapterName || 'General').trim();
  if (!raw) return 'General';
  if (raw.includes(':')) {
    const after = raw.split(':').slice(1).join(':').trim();
    return after || raw;
  }
  return raw;
};

const safeParseOptions = (raw: any): string[] => {
  if (Array.isArray(raw)) return raw.map((x) => String(x ?? ''));
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map((x) => String(x ?? ''));
    } catch {
      return [];
    }
  }
  return ['Option A', 'Option B', 'Option C', 'Option D'];
};

const normalizeQuestionKey = (txt: string = '') =>
  String(txt).replace(/\s+/g, ' ').trim().toLowerCase();

const buildExamQuestionLookup = (exam: any) => {
  const eqs: any[] = exam?.questions || [];
  const masterIds = new Set<string>();
  const texts = new Set<string>();
  eqs.forEach((eq: any) => {
    if (eq?.masterQuestionId) masterIds.add(eq.masterQuestionId);
    const t = normalizeQuestionKey(eq?.questionText);
    if (t) texts.add(t);
  });
  return {
    count: exam?._count?.questions ?? eqs.length,
    hasQuestion: (mq: any) =>
      Boolean(exam && (masterIds.has(mq?.id) || texts.has(normalizeQuestionKey(mq?.questionText)))),
  };
};

export interface MasterQuestionBankWorkspaceProps {
  exams: any[];
  selectedExamId?: string;
  setSelectedExamId?: (id: string) => void;
  onExamsUpdated: () => void;
  presetSubject?: string;
  openBulkImportInitially?: boolean;
  onConsumeBulkImportFlag?: () => void;
  navigate: any;
}

export const MasterQuestionBankWorkspace: React.FC<MasterQuestionBankWorkspaceProps> = ({
  exams,
  selectedExamId = '',
  setSelectedExamId,
  onExamsUpdated,
  presetSubject,
  openBulkImportInitially,
  onConsumeBulkImportFlag,
  navigate,
}) => {
  const [questions, setQuestions] = useState<any[]>([]);
  const [schoolSubjects, setSchoolSubjects] = useState<string[]>([]);
  const [schoolClasses, setSchoolClasses] = useState<string[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [syncing, setSyncing] = useState<boolean>(false);
  const [hideAlreadyInExam, setHideAlreadyInExam] = useState<boolean>(false);

  // Pagination & Server Stats State (Fast initial load even with 5,000+ questions)
  const [page, setPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(30);
  const [filteredTotalCount, setFilteredTotalCount] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [statsData, setStatsData] = useState<{
    total: number;
    filteredTotal: number;
    subjectTreeCounts: Record<string, number>;
    chaptersBySubject: Record<string, Record<string, number>>;
    classOptions: string[];
    difficultyStats: { easy: number; medium: number; hard: number };
  } | null>(null);
  const questionCacheRef = React.useRef<Map<string, any>>(new Map());
  const listTopRef = React.useRef<HTMLDivElement | null>(null);
  const [bulkBusy, setBulkBusy] = useState<boolean>(false);
  const [autoPickPool, setAutoPickPool] = useState<any[] | null>(null);
  const [sendToExamQuestions, setSendToExamQuestions] = useState<any[] | null>(null);

  // Filters
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [selectedClass, setSelectedClass] = useState<string>('ALL');
  const [selectedSubject, setSelectedSubject] = useState<string>(presetSubject || 'ALL');
  const [selectedChapter, setSelectedChapter] = useState<string>('ALL');
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [difficultyFilter, setDifficultyFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [debouncedSearch, setDebouncedSearch] = useState<string>('');
  const [showSolutions, setShowSolutions] = useState<boolean>(true);
  const [compactView, setCompactView] = useState<boolean>(false);
  const [showSubjectsExplorer, setShowSubjectsExplorer] = useState<boolean>(true);
  const [showEmptySubjects, setShowEmptySubjects] = useState<boolean>(false);
  const [expandedSubjects, setExpandedSubjects] = useState<Record<string, boolean>>({});

  // Multi-Select Cart & Delete State
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [deletingQuestions, setDeletingQuestions] = useState<boolean>(false);
  const [deleteConfirmState, setDeleteConfirmState] = useState<
    | { mode: 'SINGLE'; id: string; title: string }
    | { mode: 'BULK'; ids: string[] }
    | null
  >(null);

  // Modals
  const [composerState, setComposerState] = useState<{ open: boolean; mode: 'ADD' | 'EDIT' | 'DUPLICATE'; question?: any }>({
    open: false,
    mode: 'ADD',
  });
  const [showExcelModal, setShowExcelModal] = useState<boolean>(false);
  const [showAutoPickModal, setShowAutoPickModal] = useState<boolean>(false);
  const [showSendToExamModal, setShowSendToExamModal] = useState<boolean>(false);

  // Debounce search query (300ms) so typing never hammers API or KaTeX
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchQuery.trim());
    }, 300);
    return () => clearTimeout(t);
  }, [searchQuery]);

  const buildFilterQueryParams = (extra?: Record<string, string | number | undefined>) => {
    const params = new URLSearchParams();
    if (selectedCategory !== 'ALL') params.set('category', selectedCategory);
    if (selectedClass !== 'ALL') params.set('className', selectedClass);
    if (selectedSubject !== 'ALL') params.set('subjectName', selectedSubject);
    if (selectedChapter !== 'ALL') params.set('chapterName', selectedChapter);
    if (selectedType !== 'ALL') params.set('questionType', selectedType);
    if (difficultyFilter !== 'ALL') params.set('difficulty', difficultyFilter);
    if (debouncedSearch) params.set('search', debouncedSearch);
    if (selectedExamId && hideAlreadyInExam) params.set('excludeExamId', selectedExamId);
    if (extra) {
      Object.entries(extra).forEach(([k, v]) => {
        if (v !== undefined && v !== '') params.set(k, String(v));
      });
    }
    return params.toString();
  };

  // Load lightweight Subjects & Classes metadata once
  useEffect(() => {
    Promise.all([
      api.get('/api/subjects?limit=200').catch(() => null),
      api.get('/api/classes?limit=200').catch(() => null),
    ]).then(([subRes, clsRes]) => {
      const dbSubNames: string[] = (subRes?.data?.data || [])
        .map((s: any) => normalizeSubjectLabel(s.name))
        .filter(Boolean);
      setSchoolSubjects(Array.from(new Set<string>(dbSubNames)));

      const dbClsNames: string[] = (clsRes?.data?.data || [])
        .map((c: any) => (c.name || '').trim())
        .filter(Boolean);
      setSchoolClasses(Array.from(new Set<string>(dbClsNames)));
    });
  }, []);

  const fetchStats = async () => {
    try {
      const sp = new URLSearchParams();
      if (selectedCategory !== 'ALL') sp.set('category', selectedCategory);
      if (selectedClass !== 'ALL') sp.set('className', selectedClass);
      const res = await api.get(`/api/master-questions/stats?${sp.toString()}`);
      if (res?.data?.data) {
        setStatsData(res.data.data);
      }
    } catch {
      // Non-blocking fallback
    }
  };

  const fetchMasterQuestions = async (targetPage: number = page) => {
    setLoading(true);
    try {
      const qs = buildFilterQueryParams({ page: targetPage, limit: pageSize });
      const mqRes = await api.get(`/api/master-questions?${qs}`);
      const list = mqRes?.data?.data || [];
      const pag = mqRes?.data?.pagination;
      const safeList = Array.isArray(list) ? list : [];
      safeList.forEach((q: any) => {
        if (q?.id) questionCacheRef.current.set(q.id, q);
      });
      setQuestions(safeList);
      setFilteredTotalCount(pag?.total ?? safeList.length);
      setTotalPages(pag?.totalPages ?? 1);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to load Master Question Bank');
    } finally {
      setLoading(false);
    }
  };

  // Refresh lightweight stats when Category or Class changes
  useEffect(() => {
    fetchStats();
  }, [selectedCategory, selectedClass]);

  // Reset to page 1 when filters change
  const filterSignature = `${selectedCategory}|${selectedClass}|${selectedSubject}|${selectedChapter}|${selectedType}|${difficultyFilter}|${debouncedSearch}|${hideAlreadyInExam}|${selectedExamId}|${pageSize}`;
  const prevFilterSigRef = React.useRef<string>(filterSignature);

  useEffect(() => {
    if (prevFilterSigRef.current !== filterSignature) {
      prevFilterSigRef.current = filterSignature;
      if (page !== 1) {
        setPage(1);
        return;
      }
    }
    fetchMasterQuestions(page);
  }, [page, filterSignature]);

  const refreshBank = async () => {
    await Promise.all([fetchStats(), fetchMasterQuestions(page)]);
  };

  useEffect(() => {
    if (presetSubject) {
      setSelectedSubject(normalizeSubjectLabel(presetSubject));
      setSelectedChapter('ALL');
    }
  }, [presetSubject]);

  useEffect(() => {
    if (openBulkImportInitially) {
      setShowExcelModal(true);
      onConsumeBulkImportFlag?.();
    }
  }, [openBulkImportInitially]);

  // Combined subjects list (DB + Stats API + Standard) — instant even with 10,000+ questions
  const subjectList = useMemo(() => {
    const counts: Record<string, number> = {};
    const chaptersBySubject: Record<string, Record<string, number>> = {};

    STANDARD_SUBJECTS.forEach((s) => {
      counts[s] = 0;
      chaptersBySubject[s] = {};
    });
    schoolSubjects.forEach((s) => {
      if (counts[s] === undefined) {
        counts[s] = 0;
        chaptersBySubject[s] = {};
      }
    });

    if (statsData?.subjectTreeCounts) {
      Object.entries(statsData.subjectTreeCounts).forEach(([sub, cnt]) => {
        counts[sub] = cnt;
        chaptersBySubject[sub] = statsData.chaptersBySubject?.[sub] || {};
      });
    } else {
      questions.forEach((q: any) => {
        const sub = normalizeSubjectLabel(q.subjectName || q.subject?.name || q.chapterName);
        counts[sub] = (counts[sub] || 0) + 1;
        if (!chaptersBySubject[sub]) chaptersBySubject[sub] = {};
        const ch = extractChapterLabel(q);
        chaptersBySubject[sub][ch] = (chaptersBySubject[sub][ch] || 0) + 1;
      });
    }

    const allNames = Object.keys(counts).sort((a, b) => {
      if ((counts[b] || 0) !== (counts[a] || 0)) return (counts[b] || 0) - (counts[a] || 0);
      return a.localeCompare(b);
    });

    return { allNames, counts, chaptersBySubject };
  }, [statsData, questions, schoolSubjects]);

  const classOptions = useMemo(() => {
    const fromStats = statsData?.classOptions || [];
    const fromQs = questions.map((q) => (q.className || '').trim()).filter(Boolean);
    return ['ALL', ...Array.from(new Set([...schoolClasses, ...CLASS_PRESETS, ...fromStats, ...fromQs]))];
  }, [statsData, questions, schoolClasses]);

  const targetExam = useMemo(
    () => (selectedExamId ? exams.find((e: any) => e.id === selectedExamId) || null : null),
    [exams, selectedExamId]
  );

  const targetExamLookup = useMemo(
    () => buildExamQuestionLookup(targetExam),
    [targetExam]
  );

  const filteredQuestions = questions;
  const totalBankCount = statsData?.total ?? filteredTotalCount;

  const difficultyStats = useMemo(() => {
    if (statsData?.difficultyStats) {
      return statsData.difficultyStats;
    }
    let easy = 0;
    let medium = 0;
    let hard = 0;
    filteredQuestions.forEach((q) => {
      const d = (q.difficulty || 'MEDIUM').toUpperCase();
      if (d === 'EASY') easy += 1;
      else if (d === 'HARD') hard += 1;
      else medium += 1;
    });
    return { easy, medium, hard };
  }, [statsData, filteredQuestions]);

  // Resolve full question objects for selected IDs (using local cache first, fetching only missing ones)
  const resolveQuestionsByIds = async (idsToResolve: string[]): Promise<any[]> => {
    const missing: string[] = [];
    const cached: any[] = [];
    idsToResolve.forEach((id) => {
      const hit = questionCacheRef.current.get(id);
      if (hit) cached.push(hit);
      else missing.push(id);
    });
    if (missing.length === 0) return cached;

    if (missing.length <= 150) {
      const res = await api.get(`/api/master-questions?ids=${encodeURIComponent(missing.join(','))}`);
      const fetched: any[] = res?.data?.data || [];
      fetched.forEach((q) => {
        if (q?.id) questionCacheRef.current.set(q.id, q);
      });
      return [...cached, ...fetched];
    }

    const qs = buildFilterQueryParams();
    const res = await api.get(`/api/master-questions?${qs}`);
    const fetchedAll: any[] = res?.data?.data || [];
    fetchedAll.forEach((q) => {
      if (q?.id) questionCacheRef.current.set(q.id, q);
    });
    const wantedSet = new Set(idsToResolve);
    return fetchedAll.filter((q) => wantedSet.has(q.id));
  };

  const handleSyncFromExams = async () => {
    setSyncing(true);
    try {
      const res = await api.post('/api/master-questions/sync-from-exams');
      toast.success(res.data?.message || 'Synced exam questions into Master Bank!');
      await refreshBank();
      onExamsUpdated();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to sync exam questions');
    } finally {
      setSyncing(false);
    }
  };

  const handleDeleteQuestion = React.useCallback((q: any) => {
    const snippet = String(q?.questionText || '').replace(/\s+/g, ' ').trim();
    const preview = snippet.length > 90 ? `${snippet.slice(0, 90)}...` : snippet || 'this question';
    setDeleteConfirmState({ mode: 'SINGLE', id: q.id, title: preview });
  }, []);

  const handleEditQuestion = React.useCallback((item: any) => {
    setComposerState({ open: true, mode: 'EDIT', question: item });
  }, []);

  const handleDuplicateQuestion = React.useCallback((item: any) => {
    setComposerState({ open: true, mode: 'DUPLICATE', question: item });
  }, []);

  const handleRequestBulkDelete = () => {
    if (selectedIds.length === 0) {
      toast.error('Select at least one question to delete');
      return;
    }
    setDeleteConfirmState({ mode: 'BULK', ids: [...selectedIds] });
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirmState || deletingQuestions) return;
    setDeletingQuestions(true);
    try {
      if (deleteConfirmState.mode === 'SINGLE') {
        const targetId = deleteConfirmState.id;
        await api.delete(`/api/master-questions/${targetId}`);
        toast.success('Question deleted');
        setSelectedIds((prev) => prev.filter((x) => x !== targetId));
      } else {
        const idsToDelete = deleteConfirmState.ids;
        const res = await api.post('/api/master-questions/bulk-delete', { ids: idsToDelete });
        const deletedCount = res.data?.deletedCount ?? idsToDelete.length;
        toast.success(`Deleted ${deletedCount} selected question${deletedCount === 1 ? '' : 's'}`);
        const deletedSet = new Set(idsToDelete);
        setSelectedIds((prev) => prev.filter((x) => !deletedSet.has(x)));
      }
      setDeleteConfirmState(null);
      await refreshBank();
      onExamsUpdated();
    } catch (error: any) {
      toast.error(error?.response?.data?.message || 'Failed to delete question(s)');
    } finally {
      setDeletingQuestions(false);
    }
  };

  const toggleSelectId = React.useCallback((id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  const allCurrentPageSelected =
    filteredQuestions.length > 0 && filteredQuestions.every((q) => selectedIds.includes(q.id));

  const toggleSelectAllFiltered = async () => {
    if (allCurrentPageSelected || (filteredTotalCount > 0 && selectedIds.length >= filteredTotalCount)) {
      const visibleSet = new Set(filteredQuestions.map((q) => q.id));
      if (selectedIds.length >= filteredTotalCount) {
        setSelectedIds([]);
      } else {
        setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
      }
      return;
    }

    if (filteredTotalCount <= filteredQuestions.length) {
      const merged = new Set([...selectedIds, ...filteredQuestions.map((q) => q.id)]);
      setSelectedIds(Array.from(merged));
      return;
    }

    setBulkBusy(true);
    try {
      const qs = buildFilterQueryParams({ idsOnly: 'true' });
      const res = await api.get(`/api/master-questions?${qs}`);
      const allIds: string[] = Array.isArray(res?.data?.data) ? res.data.data : [];
      setSelectedIds(Array.from(new Set([...selectedIds, ...allIds])));
      toast.success(`Selected all ${allIds.length} matching questions`);
    } catch {
      const merged = new Set([...selectedIds, ...filteredQuestions.map((q) => q.id)]);
      setSelectedIds(Array.from(merged));
    } finally {
      setBulkBusy(false);
    }
  };

  const handleExportAllFiltered = async () => {
    if (filteredTotalCount <= filteredQuestions.length) {
      handleExportToExcel(filteredQuestions, selectedSubject !== 'ALL' ? selectedSubject : 'All');
      return;
    }
    setBulkBusy(true);
    const loadingId = toast.loading(`Preparing ${filteredTotalCount} questions for Excel export...`);
    try {
      const qs = buildFilterQueryParams();
      const res = await api.get(`/api/master-questions?${qs}`);
      const list = Array.isArray(res?.data?.data) ? res.data.data : filteredQuestions;
      toast.dismiss(loadingId);
      handleExportToExcel(list, selectedSubject !== 'ALL' ? selectedSubject : 'All');
    } catch {
      toast.dismiss(loadingId);
      toast.error('Failed to export filtered questions');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleExportSelectedIds = async (ids: string[]) => {
    if (ids.length === 0) return;
    setBulkBusy(true);
    try {
      const picked = await resolveQuestionsByIds(ids);
      handleExportToExcel(picked, 'Selected');
    } catch {
      toast.error('Failed to resolve selected questions for export');
    } finally {
      setBulkBusy(false);
    }
  };

  const handleExportToExcel = (list: any[], fileTag: string = 'All') => {
    if (!list || list.length === 0) {
      toast.error('No questions available to export');
      return;
    }

    const rows = list.map((q, idx) => {
      const opts = safeParseOptions(q.options);
      const qType = String(q.questionType || 'MCQ').toUpperCase();
      const rawAns = String(q.correctAnswer ?? '').trim();
      let formattedAnswer = rawAns;

      if (qType !== 'INTEGER' && qType !== 'NUMERIC' && qType !== 'MCQ_MULTI') {
        const matchIdx = opts.slice(0, 4).findIndex((o) => o.trim() === rawAns);
        if (matchIdx >= 0) {
          formattedAnswer = String.fromCharCode(65 + matchIdx);
        }
      }

      return {
        'Q.No': idx + 1,
        Category: String(q.category || 'SCHOOL').toUpperCase(),
        Class: q.className || '',
        Subject: normalizeSubjectLabel(q.subjectName || q.subject?.name || q.chapterName),
        Chapter: extractChapterLabel(q),
        Question: String(q.questionText || ''),
        'Option A': opts[0] ?? '',
        'Option B': opts[1] ?? '',
        'Option C': opts[2] ?? '',
        'Option D': opts[3] ?? '',
        'Correct Answer': formattedAnswer,
        Difficulty: String(q.difficulty || 'MEDIUM').toUpperCase(),
        Type: qType,
        Marks: Number(q.marks ?? 4),
        'Negative Marks': Number(q.negativeMarks ?? 0),
        Explanation: String(q.explanation || ''),
      };
    });

    const ws = XLSX.utils.json_to_sheet(rows);
    ws['!cols'] = [
      { wch: 6 },
      { wch: 11 },
      { wch: 10 },
      { wch: 15 },
      { wch: 22 },
      { wch: 52 },
      { wch: 22 },
      { wch: 22 },
      { wch: 22 },
      { wch: 22 },
      { wch: 15 },
      { wch: 11 },
      { wch: 14 },
      { wch: 8 },
      { wch: 14 },
      { wch: 42 },
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Questions');
    const safeTag =
      fileTag
        .replace(/[^a-zA-Z0-9_-]+/g, '_')
        .replace(/^_+|_+$/g, '') || 'All';
    const dateStr = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(wb, `Master_Question_Bank_${safeTag}_${dateStr}.xlsx`);
    toast.success(`Exported ${list.length} question${list.length === 1 ? '' : 's'} to Excel!`);
  };

  const handleSendToPaperGenerator = async (idsToSend: string[]) => {
    if (idsToSend.length === 0) {
      toast.error('Select at least one question');
      return;
    }
    setBulkBusy(true);
    let picked: any[] = [];
    try {
      picked = await resolveQuestionsByIds(idsToSend);
    } catch {
      picked = questions.filter((q) => idsToSend.includes(q.id));
    } finally {
      setBulkBusy(false);
    }
    if (picked.length === 0) {
      toast.error('Select at least one question');
      return;
    }

    const bySubject: Record<string, string[]> = {};
    const keysBySubject: Record<string, Record<string, string>> = {};
    const qCounts: Record<string, number> = {};

    picked.forEach((q) => {
      const sub = normalizeSubjectLabel(q.subjectName || q.subject?.name || q.chapterName);
      if (!bySubject[sub]) {
        bySubject[sub] = [];
        keysBySubject[sub] = {};
        qCounts[sub] = 0;
      }
      qCounts[sub] += 1;
      const num = qCounts[sub];
      const opts = safeParseOptions(q.options);

      let block = `${num}. ${(q.questionText || '').trim()}\n`;
      if (q.imageUrl) {
        block += `[IMAGE:${q.imageUrl}]\n`;
      }
      if ((q.questionType || 'MCQ').toUpperCase() !== 'INTEGER' && opts.length > 0) {
        opts.forEach((opt, oIdx) => {
          block += `(${String.fromCharCode(65 + oIdx)}) ${opt.trim()}\n`;
        });
        const ansIdx = opts.findIndex((o) => o.trim() === (q.correctAnswer || '').trim());
        keysBySubject[sub][String(num)] =
          ansIdx >= 0 ? String.fromCharCode(65 + ansIdx) : String(q.correctAnswer || 'A').trim();
      } else {
        keysBySubject[sub][String(num)] = String(q.correctAnswer || '');
      }
      bySubject[sub].push(block.trim());
    });

    const subjectContents: Record<string, string> = {};
    Object.entries(bySubject).forEach(([sub, blocks]) => {
      subjectContents[sub] = formatMCQText(blocks.join('\n\n'));
    });

    localStorage.setItem(
      'mcq_imported_from_bank',
      JSON.stringify({
        subjects: Object.keys(subjectContents),
        subjectContents,
        answerKeys: keysBySubject,
      })
    );
    toast.success(`Opening ${picked.length} questions in A4 Paper Generator!`);
    const returnUrl = `/competitive-exams/question-bank${typeof window !== 'undefined' ? window.location.search : ''}`;
    navigate(`/question-bank/mcq-generator?fromBank=true&returnTo=${encodeURIComponent(returnUrl)}`);
  };

  const targetExpectedCount = useMemo(() => {
    if (!targetExam) return 0;
    const mpq = Number(targetExam.marksPerQuestion || 0);
    const total = Number(targetExam.totalMarks || 0);
    if (mpq > 0 && total > 0) return Math.max(1, Math.round(total / mpq));
    return 0;
  }, [targetExam]);

  if (composerState.open) {
    return (
      <QuestionStudioModal
        mode={composerState.mode}
        initialQuestion={composerState.question}
        defaultSubject={selectedSubject !== 'ALL' ? selectedSubject : 'Mathematics'}
        defaultCategory={selectedCategory !== 'ALL' ? selectedCategory : 'SCHOOL'}
        defaultClass={selectedClass !== 'ALL' ? selectedClass : '10th'}
        subjectList={subjectList.allNames}
        classList={classOptions.filter((c) => c !== 'ALL')}
        onClose={() => setComposerState({ open: false, mode: 'ADD' })}
        onSaved={() => {
          setComposerState({ open: false, mode: 'ADD' });
          refreshBank();
          onExamsUpdated();
        }}
      />
    );
  }

  return (
    <div className="space-y-4 pb-24">
      {/* COMPACT TARGET EXAM BAR */}
      {targetExam && (
        <div className="bg-white rounded-2xl border border-indigo-200 px-4 py-3 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => navigate(`/competitive-exams/exams?examId=${targetExam.id}&wtab=questions`)}
              className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-indigo-50 border border-slate-200 text-slate-700 hover:text-indigo-700 text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer transition"
            >
              <ArrowLeft size={14} /> Back
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-black text-slate-900 truncate">
                  {targetExam.title}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-black shrink-0">
                  {targetExamLookup.count}{targetExpectedCount > 0 ? ` / ${targetExpectedCount}` : ''} Qs
                </span>
              </div>
              <p className="text-[11px] font-semibold text-slate-500 truncate mt-0.5">
                {targetExpectedCount > targetExamLookup.count
                  ? `${targetExpectedCount - targetExamLookup.count} more questions needed`
                  : 'All required questions added'}
                {targetExam.class?.name ? ` • Class ${targetExam.class.name}` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {exams.length > 1 && setSelectedExamId && (
              <select
                value={selectedExamId}
                onChange={(e) => setSelectedExamId(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 outline-none cursor-pointer max-w-[180px]"
                title="Switch target exam"
              >
                {exams.map((ex: any) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.title} ({ex._count?.questions ?? ex.questions?.length ?? 0} Qs)
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => setHideAlreadyInExam((v) => !v)}
              className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition ${
                hideAlreadyInExam
                  ? 'bg-emerald-600 text-white border-emerald-600'
                  : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200'
              }`}
            >
              {hideAlreadyInExam ? 'New Only ✓' : 'Hide Added'}
            </button>

            <button
              type="button"
              onClick={async () => {
                if (filteredTotalCount <= filteredQuestions.length) {
                  setAutoPickPool(filteredQuestions);
                  setShowAutoPickModal(true);
                  return;
                }
                setBulkBusy(true);
                const tId = toast.loading(`Loading ${filteredTotalCount} matching questions for Auto-Pick...`);
                try {
                  const qs = buildFilterQueryParams();
                  const res = await api.get(`/api/master-questions?${qs}`);
                  const pool = Array.isArray(res?.data?.data) ? res.data.data : filteredQuestions;
                  setAutoPickPool(pool);
                  setShowAutoPickModal(true);
                } catch {
                  setAutoPickPool(filteredQuestions);
                  setShowAutoPickModal(true);
                } finally {
                  toast.dismiss(tId);
                  setBulkBusy(false);
                }
              }}
              disabled={bulkBusy}
              className="px-3 py-1.5 rounded-xl bg-[#EFEAFE] hover:bg-[#E4DCFD] text-[#5B3DF5] border border-[#DDD4FE] text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition disabled:opacity-50"
            >
              <Zap size={13} /> Auto-Pick
            </button>

            {setSelectedExamId && (
              <button
                type="button"
                onClick={() => setSelectedExamId('')}
                className="p-1.5 rounded-xl bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 border border-slate-200 cursor-pointer transition"
                title="Exit Exam Selection Mode"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>
      )}

      {/* 1. CLEAN ACTION & FILTER TOOLBAR */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-2.5">
            <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
              <Database size={16} className="text-indigo-600" />
              <span>Question Bank</span>
            </h3>
            <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-extrabold">
              {totalBankCount} Questions
            </span>
            {totalBankCount > 0 && (
              <div className="hidden sm:flex items-center gap-2 text-[11px] font-bold text-slate-500">
                <span className="text-emerald-600">{difficultyStats.easy} Easy</span>
                <span>•</span>
                <span className="text-amber-600">{difficultyStats.medium} Med</span>
                <span>•</span>
                <span className="text-rose-600">{difficultyStats.hard} Hard</span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSyncFromExams}
              disabled={syncing}
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
              title="Pull questions from existing Online Exams"
            >
              <RefreshCw size={13} className={syncing ? 'animate-spin' : ''} />
              <span>Sync Exams</span>
            </button>

            <button
              type="button"
              onClick={() => setShowExcelModal(true)}
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <FileSpreadsheet size={13} className="text-emerald-600" />
              <span>Bulk Excel</span>
            </button>

            {filteredTotalCount > 0 && (
              <button
                type="button"
                onClick={handleExportAllFiltered}
                disabled={bulkBusy}
                className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                title="Export filtered questions to Excel (.xlsx)"
              >
                <Download size={13} className="text-sky-600" />
                <span>Export ({filteredTotalCount})</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => navigate('/competitive-exams/ai-studio')}
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <Sparkles size={13} className="text-amber-500" />
              <span>AI Extract</span>
            </button>

            <button
              type="button"
              onClick={() => setComposerState({ open: true, mode: 'ADD' })}
              className="px-4 py-1.5 rounded-xl bg-[#5B3DF5] hover:bg-[#4C2EE0] text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition cursor-pointer"
            >
              <Plus size={14} />
              <span>Add Question</span>
            </button>
          </div>
        </div>

        {/* Second Row: Sleek Single-Line Search + Stream + Class + Type + Difficulty */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5">
          <div className="lg:col-span-4 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search questions, formulas, chapters..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-8 py-2 rounded-xl bg-slate-50 focus:bg-white border border-slate-200 text-xs sm:text-sm font-semibold text-slate-800 placeholder-slate-400 outline-none focus:border-indigo-400 transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>

          <div className="lg:col-span-2">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 focus:bg-white border border-slate-200 text-xs font-bold text-slate-700 outline-none focus:border-indigo-400 cursor-pointer"
            >
              {CATEGORY_OPTIONS.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'ALL' ? 'All Streams' : cat === 'NAVODAYA' ? 'Navodaya' : cat === 'SCHOOL' ? 'School' : cat === 'GENERAL' ? 'General' : cat}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 focus:bg-white border border-slate-200 text-xs font-bold text-slate-700 outline-none focus:border-indigo-400 cursor-pointer"
            >
              {classOptions.map((c) => (
                <option key={c} value={c}>
                  {c === 'ALL' ? 'All Classes' : c}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 focus:bg-white border border-slate-200 text-xs font-bold text-slate-700 outline-none focus:border-indigo-400 cursor-pointer"
            >
              {QUESTION_TYPES.map((t) => (
                <option key={t.key} value={t.key}>
                  {t.label}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <select
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-50 focus:bg-white border border-slate-200 text-xs font-bold text-slate-700 outline-none focus:border-indigo-400 cursor-pointer"
            >
              <option value="ALL">All Levels</option>
              <option value="EASY">Easy ({difficultyStats.easy})</option>
              <option value="MEDIUM">Medium ({difficultyStats.medium})</option>
              <option value="HARD">Hard ({difficultyStats.hard})</option>
            </select>
          </div>
        </div>
      </div>

      {/* 2. SPLIT WORKSPACE: LEFT SUBJECT & CHAPTER TREE + RIGHT QUESTIONS LIST */}
      <div className={`grid grid-cols-1 ${showSubjectsExplorer ? 'lg:grid-cols-[276px_minmax(0,1fr)]' : ''} gap-5 items-start`}>
        {/* Left Sidebar: Smart Subject & Chapter Explorer */}
        {showSubjectsExplorer && (
          <div className="bg-white rounded-2xl border border-slate-200/90 p-3.5 shadow-2xs space-y-2 lg:sticky lg:top-4 lg:max-h-[calc(100vh-140px)] overflow-y-auto custom-scrollbar">
            <div className="px-2 py-1 flex items-center justify-between gap-2">
              <span className="text-[11px] font-black uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-indigo-500" /> Subjects & Chapters
              </span>
              <button
                type="button"
                onClick={() => setShowSubjectsExplorer(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition cursor-pointer"
                title="Collapse Subjects Panel"
              >
                <PanelLeft size={14} />
              </button>
            </div>

          <button
            type="button"
            onClick={() => {
              setSelectedSubject('ALL');
              setSelectedChapter('ALL');
            }}
            className={`w-full px-3 py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-between transition cursor-pointer ${selectedSubject === 'ALL'
              ? 'bg-indigo-50 text-indigo-800 border border-indigo-200'
              : 'text-slate-700 hover:bg-slate-50 border border-transparent'
              }`}
          >
            <span className="flex items-center gap-2">
              <Database className="w-3.5 h-3.5 text-indigo-600" /> All Subjects
            </span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${selectedSubject === 'ALL' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'}`}>
              {statsData?.filteredTotal ?? totalBankCount}
            </span>
          </button>

          {(() => {
            const activeSubs = subjectList.allNames.filter((s) => (subjectList.counts[s] || 0) > 0 || selectedSubject === s);
            const emptySubs = subjectList.allNames.filter((s) => (subjectList.counts[s] || 0) === 0 && selectedSubject !== s);
            const renderSubjectNode = (subName: string) => {
              const count = subjectList.counts[subName] || 0;
              const chapters = subjectList.chaptersBySubject[subName] || {};
              const chapterEntries = Object.entries(chapters).sort((a, b) => b[1] - a[1]);
              const isSelected = selectedSubject === subName;
              const isExpanded = isSelected || expandedSubjects[subName];

              return (
                <div key={subName} className="space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSubject(subName);
                      setSelectedChapter('ALL');
                      setExpandedSubjects((prev) => ({ ...prev, [subName]: !prev[subName] }));
                    }}
                    className={`w-full px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-between transition cursor-pointer ${isSelected
                      ? 'bg-blue-50 text-blue-800 border border-blue-200'
                      : count > 0
                        ? 'bg-slate-50/70 text-slate-800 hover:bg-indigo-50/60 border border-slate-100'
                        : 'text-slate-500 hover:bg-slate-50 border border-transparent'
                      }`}
                  >
                    <span className="flex items-center gap-2 truncate">
                      <ChevronRight
                        className={`w-3.5 h-3.5 text-slate-400 transition-transform shrink-0 ${isExpanded && chapterEntries.length > 0 ? 'rotate-90 text-blue-600' : ''
                          }`}
                      />
                      {count > 0 && <span className="w-2 h-2 rounded-full bg-indigo-500 shrink-0" />}
                      <span className="truncate">{subName}</span>
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${isSelected
                        ? 'bg-blue-600 text-white'
                        : count > 0
                          ? 'bg-indigo-100 text-indigo-700'
                          : 'bg-slate-100 text-slate-400'
                        }`}
                    >
                      {count}
                    </span>
                  </button>

                  {isExpanded && chapterEntries.length > 0 && (
                    <div className="pl-5 pr-1 space-y-0.5 border-l-2 border-indigo-100 ml-3.5">
                      {chapterEntries.map(([chName, chCount]) => {
                        const isChActive = isSelected && selectedChapter === chName;
                        return (
                          <button
                            key={chName}
                            type="button"
                            onClick={() => {
                              setSelectedSubject(subName);
                              setSelectedChapter(isChActive ? 'ALL' : chName);
                            }}
                            className={`w-full px-2.5 py-1.5 rounded-lg text-[11px] font-semibold flex items-center justify-between transition cursor-pointer ${isChActive
                              ? 'bg-indigo-600 text-white shadow-2xs'
                              : 'text-slate-600 hover:bg-indigo-50/70 hover:text-indigo-700'
                              }`}
                          >
                            <span className="flex items-center gap-1.5 truncate">
                              <FolderOpen className="w-3 h-3 shrink-0 opacity-75" />
                              <span className="truncate">{chName}</span>
                            </span>
                            <span className="text-[10px] font-bold opacity-80 shrink-0">{chCount}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            };

            return (
              <div className="space-y-1.5 pt-1">
                {activeSubs.map(renderSubjectNode)}

                {emptySubs.length > 0 && (
                  <div className="pt-2 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => setShowEmptySubjects((s) => !s)}
                      className="w-full px-2.5 py-1.5 rounded-lg text-[11px] font-bold text-slate-400 hover:text-slate-600 hover:bg-slate-50 flex items-center justify-between transition cursor-pointer"
                    >
                      <span>Other Subjects ({emptySubs.length})</span>
                      <ChevronRight className={`w-3.5 h-3.5 transition-transform ${showEmptySubjects ? 'rotate-90' : ''}`} />
                    </button>
                    {showEmptySubjects && (
                      <div className="space-y-0.5 mt-1">
                        {emptySubs.map(renderSubjectNode)}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })()}
          </div>
        )}

        {/* Right Panel: Question List */}
        <div ref={listTopRef} className="min-w-0 space-y-3.5">
          {/* Top List Action Bar */}
          <div className="bg-white rounded-2xl border border-slate-200/90 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-2xs">
            <div className="flex flex-wrap items-center gap-2.5">
              {!showSubjectsExplorer && (
                <>
                  <button
                    type="button"
                    onClick={() => setShowSubjectsExplorer(true)}
                    className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition"
                    title="Show Subjects & Chapters Panel"
                  >
                    <PanelLeft size={13} /> Subjects
                  </button>
                  <span className="text-slate-300">|</span>
                </>
              )}
              <button
                type="button"
                onClick={toggleSelectAllFiltered}
                disabled={filteredQuestions.length === 0 || bulkBusy}
                className="flex items-center gap-2 text-xs font-bold text-slate-700 hover:text-indigo-700 cursor-pointer disabled:opacity-40"
              >
                {allCurrentPageSelected ? (
                  <CheckSquare className="w-4 h-4 text-indigo-600" />
                ) : (
                  <Square className="w-4 h-4 text-slate-400" />
                )}
                <span>Select All ({filteredTotalCount})</span>
              </button>
              <span className="text-slate-300">|</span>
              <span className="text-xs font-semibold text-slate-500">
                Showing{' '}
                <strong className="text-slate-800">
                  {filteredTotalCount === 0
                    ? 0
                    : `${(page - 1) * pageSize + 1}–${Math.min(filteredTotalCount, (page - 1) * pageSize + filteredQuestions.length)}`}
                </strong>{' '}
                of {filteredTotalCount}
              </span>
              {selectedIds.length > 0 && (
                <>
                  <span className="text-slate-300">|</span>
                  <button
                    type="button"
                    onClick={handleRequestBulkDelete}
                    disabled={deletingQuestions}
                    className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 text-xs font-extrabold flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 size={13} /> Delete Selected ({selectedIds.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="text-[11px] font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    Clear Selection
                  </button>
                </>
              )}
              {(selectedSubject !== 'ALL' || selectedChapter !== 'ALL' || selectedCategory !== 'ALL' || selectedClass !== 'ALL' || difficultyFilter !== 'ALL') && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('ALL');
                    setSelectedClass('ALL');
                    setSelectedSubject('ALL');
                    setSelectedChapter('ALL');
                    setSelectedType('ALL');
                    setDifficultyFilter('ALL');
                    setSearchQuery('');
                  }}
                  className="px-2 py-0.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                >
                  <X size={11} /> Clear Filters
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <div className="inline-flex p-0.5 rounded-lg bg-slate-100 border border-slate-200">
                <button
                  type="button"
                  onClick={() => setCompactView(false)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 cursor-pointer transition ${!compactView ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                    }`}
                >
                  <LayoutGrid size={12} /> Cards
                </button>
                <button
                  type="button"
                  onClick={() => setCompactView(true)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold flex items-center gap-1 cursor-pointer transition ${compactView ? 'bg-white text-indigo-700 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                    }`}
                >
                  <List size={12} /> Compact
                </button>
              </div>

              {!compactView && (
                <button
                  type="button"
                  onClick={() => setShowSolutions((s) => !s)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold border flex items-center gap-1.5 transition cursor-pointer ${showSolutions
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-slate-50 text-slate-600 border-slate-200'
                    }`}
                >
                  {showSolutions ? <Eye size={13} /> : <EyeOff size={13} />}
                  <span>Solutions</span>
                </button>
              )}
            </div>
          </div>

          {loading ? (
            <div className="p-16 flex flex-col items-center justify-center bg-white rounded-2xl border border-slate-200">
              <RefreshCw className="w-7 h-7 animate-spin text-indigo-600 mb-2.5" />
              <p className="text-xs font-bold text-slate-500">Loading Question Bank...</p>
            </div>
          ) : filteredQuestions.length === 0 ? (
            <div className="p-12 flex flex-col items-center justify-center text-center bg-white rounded-2xl border border-slate-200 space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center">
                <BookOpen className="w-7 h-7" />
              </div>
              <h4 className="text-base font-black text-slate-800">
                {totalBankCount === 0 ? 'Master Question Bank is Empty' : 'No Questions Match Current Filters'}
              </h4>
              <p className="text-xs text-slate-500 max-w-md">
                {totalBankCount === 0
                  ? 'Add questions with + Add Question, extract with AI, upload Excel, or click Sync Exams to pull questions from your existing exams.'
                  : 'Clear filters or select All Subjects on the left to view all questions.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {totalBankCount === 0 ? (
                  <>
                    <button
                      type="button"
                      onClick={handleSyncFromExams}
                      disabled={syncing}
                      className="px-4 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold cursor-pointer"
                    >
                      {syncing ? 'Syncing...' : 'Sync from Existing Exams'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setComposerState({ open: true, mode: 'ADD' })}
                      className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
                    >
                      + Add First Question
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('ALL');
                      setSelectedClass('ALL');
                      setSelectedSubject('ALL');
                      setSelectedChapter('ALL');
                      setSelectedType('ALL');
                      setDifficultyFilter('ALL');
                      setSearchQuery('');
                    }}
                    className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
                  >
                    Reset All Filters
                  </button>
                )}
              </div>
            </div>
          ) : (
            <>
              <div className={compactView ? 'space-y-2' : 'space-y-3.5'}>
                {filteredQuestions.map((q: any, idx: number) => (
                  <MasterQuestionCard
                    key={q.id || idx}
                    q={q}
                    displayNum={(page - 1) * pageSize + idx + 1}
                    compactView={compactView}
                    showSolutions={showSolutions}
                    isSelected={selectedIds.includes(q.id)}
                    alreadyInTarget={Boolean(targetExam && targetExamLookup.hasQuestion(q))}
                    onToggleSelect={toggleSelectId}
                    onEdit={handleEditQuestion}
                    onDuplicate={handleDuplicateQuestion}
                    onDelete={handleDeleteQuestion}
                  />
                ))}
              </div>

              {/* Clean Server-Side Pagination Controls */}
              {(totalPages > 1 || filteredTotalCount > 20) && (
                <div className="bg-white rounded-2xl border border-slate-200/90 px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3 shadow-2xs">
                  <div className="flex items-center gap-2.5 text-xs font-semibold text-slate-600">
                    <span>
                      Page <strong className="text-slate-900">{page}</strong> of <strong className="text-slate-900">{totalPages}</strong> ({filteredTotalCount} Questions)
                    </span>
                    <select
                      value={pageSize}
                      onChange={(e) => setPageSize(Number(e.target.value) || 30)}
                      className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 outline-none cursor-pointer"
                      title="Questions per page"
                    >
                      <option value={20}>20 / page</option>
                      <option value={30}>30 / page</option>
                      <option value={50}>50 / page</option>
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={page <= 1 || loading}
                      onClick={() => {
                        setPage((p) => Math.max(1, p - 1));
                        listTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 text-xs font-bold disabled:opacity-40 cursor-pointer transition"
                    >
                      Previous
                    </button>

                    {(() => {
                      const pagesToShow: Array<number | '...'> = [];
                      for (let p = 1; p <= totalPages; p++) {
                        if (p === 1 || p === totalPages || Math.abs(p - page) <= 1) {
                          pagesToShow.push(p);
                        } else if (pagesToShow[pagesToShow.length - 1] !== '...') {
                          pagesToShow.push('...');
                        }
                      }
                      return pagesToShow.map((item, pIdx) =>
                        item === '...' ? (
                          <span key={`dots-${pIdx}`} className="px-2 text-xs font-bold text-slate-400">
                            ...
                          </span>
                        ) : (
                          <button
                            key={item}
                            type="button"
                            disabled={loading}
                            onClick={() => {
                              setPage(item);
                              listTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                            }}
                            className={`w-8 h-8 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                              page === item
                                ? 'bg-[#5B3DF5] text-white shadow-xs'
                                : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200'
                            }`}
                          >
                            {item}
                          </button>
                        )
                      );
                    })()}

                    <button
                      type="button"
                      disabled={page >= totalPages || loading}
                      onClick={() => {
                        setPage((p) => Math.min(totalPages, p + 1));
                        listTopRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}
                      className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 text-xs font-bold disabled:opacity-40 cursor-pointer transition"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* 3. STICKY LIGHT-THEME SELECTION ACTION BAR (Portal to document.body for true viewport pinning) */}
      {selectedIds.length > 0 && typeof document !== 'undefined' && createPortal(
        <div className="fixed bottom-3 left-0 right-0 z-50 pointer-events-none flex justify-center px-4 pb-[env(safe-area-inset-bottom)]">
          <div className="pointer-events-auto w-full max-w-3xl bg-white/95 backdrop-blur-md border-2 border-indigo-300 rounded-2xl shadow-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="px-2.5 py-1 rounded-xl bg-indigo-600 text-white font-black text-xs">
                {selectedIds.length} Selected
              </span>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="text-xs font-bold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Clear
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleRequestBulkDelete}
                disabled={deletingQuestions}
                className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-600 text-rose-700 hover:text-white border border-rose-200 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition disabled:opacity-50"
              >
                <Trash2 size={14} /> Delete Selected ({selectedIds.length})
              </button>
              <button
                type="button"
                onClick={() => handleExportSelectedIds(selectedIds)}
                disabled={bulkBusy}
                className="px-3.5 py-2 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition disabled:opacity-50"
              >
                <Download size={14} /> Export Excel
              </button>
              <button
                type="button"
                onClick={async () => {
                  setBulkBusy(true);
                  try {
                    const resolved = await resolveQuestionsByIds(selectedIds);
                    setSendToExamQuestions(resolved);
                    setShowSendToExamModal(true);
                  } catch {
                    setSendToExamQuestions(questions);
                    setShowSendToExamModal(true);
                  } finally {
                    setBulkBusy(false);
                  }
                }}
                disabled={bulkBusy}
                className="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition disabled:opacity-50"
              >
                <Plus size={14} /> Add to Online Exam
              </button>
              <button
                type="button"
                onClick={() => handleSendToPaperGenerator(selectedIds)}
                disabled={bulkBusy}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-xs cursor-pointer transition disabled:opacity-50"
              >
                <Printer size={14} /> Send to A4 Paper Generator
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* LIGHT-THEME DELETE CONFIRMATION MODAL */}
      {deleteConfirmState && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[70] bg-slate-200/65 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 bg-rose-50/90 border-b border-rose-100 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center shrink-0">
                  <AlertTriangle size={18} />
                </div>
                <div>
                  <h4 className="text-sm font-black text-slate-900">
                    {deleteConfirmState.mode === 'BULK'
                      ? `Delete ${deleteConfirmState.ids.length} Selected Question${deleteConfirmState.ids.length === 1 ? '' : 's'}?`
                      : 'Delete Question?'}
                  </h4>
                  <p className="text-[11px] font-semibold text-rose-700">
                    This action permanently removes from Master Question Bank
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !deletingQuestions && setDeleteConfirmState(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white cursor-pointer"
                disabled={deletingQuestions}
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {deleteConfirmState.mode === 'BULK' ? (
                <p className="text-xs font-medium text-slate-600 leading-relaxed">
                  Are you sure you want to permanently delete{' '}
                  <strong className="text-slate-900">{deleteConfirmState.ids.length} selected question(s)</strong> from the Master Question Bank? Existing Online Exams that already copied these questions will keep their own exam copies safely.
                </p>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-slate-600">
                    Are you sure you want to delete this question permanently?
                  </p>
                  <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-800 line-clamp-3">
                    {deleteConfirmState.title}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setDeleteConfirmState(null)}
                  disabled={deletingQuestions}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmDelete}
                  disabled={deletingQuestions}
                  className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold flex items-center gap-1.5 shadow-xs cursor-pointer disabled:opacity-60"
                >
                  <Trash2 size={14} />
                  {deletingQuestions
                    ? 'Deleting...'
                    : deleteConfirmState.mode === 'BULK'
                      ? `Delete ${deleteConfirmState.ids.length} Questions`
                      : 'Delete Question'}
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* MODALS */}

      {showExcelModal && (
        <MasterExcelBulkModal
          onClose={() => setShowExcelModal(false)}
          onSaved={() => {
            setShowExcelModal(false);
            refreshBank();
            onExamsUpdated();
          }}
        />
      )}

      {showAutoPickModal && (
        <AutoPickPaperModal
          questions={autoPickPool || filteredQuestions}
          exams={exams}
          selectedExamId={selectedExamId}
          onClose={() => setShowAutoPickModal(false)}
          onSendToPaper={(ids) => {
            setShowAutoPickModal(false);
            handleSendToPaperGenerator(ids);
          }}
          onAddedToExam={() => {
            setShowAutoPickModal(false);
            refreshBank();
            onExamsUpdated();
          }}
        />
      )}

      {showSendToExamModal && (
        <SendSelectedToExamModal
          selectedIds={selectedIds}
          questions={sendToExamQuestions || questions}
          exams={exams}
          selectedExamId={selectedExamId}
          onClose={() => setShowSendToExamModal(false)}
          onDone={() => {
            setShowSendToExamModal(false);
            setSelectedIds([]);
            refreshBank();
            onExamsUpdated();
          }}
        />
      )}
    </div>
  );
};

interface MasterQuestionCardProps {
  q: any;
  displayNum: number;
  compactView: boolean;
  showSolutions: boolean;
  isSelected: boolean;
  alreadyInTarget: boolean;
  onToggleSelect: (id: string) => void;
  onEdit: (q: any) => void;
  onDuplicate: (q: any) => void;
  onDelete: (q: any) => void;
}

const MasterQuestionCard: React.FC<MasterQuestionCardProps> = React.memo(({
  q,
  displayNum,
  compactView,
  showSolutions,
  isSelected,
  alreadyInTarget,
  onToggleSelect,
  onEdit,
  onDuplicate,
  onDelete,
}) => {
  const opts = safeParseOptions(q.options);
  const qSub = normalizeSubjectLabel(q.subjectName || q.subject?.name || q.chapterName);
  const qCh = extractChapterLabel(q);
  const qType = (q.questionType || 'MCQ').toUpperCase();
  const diff = (q.difficulty || 'MEDIUM').toUpperCase();
  const diffStyle =
    diff === 'EASY'
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : diff === 'HARD'
        ? 'bg-rose-50 text-rose-700 border-rose-200'
        : 'bg-amber-50 text-amber-700 border-amber-200';
  const diffDot =
    diff === 'EASY' ? 'bg-emerald-500' : diff === 'HARD' ? 'bg-rose-500' : 'bg-amber-500';

  if (compactView) {
    const ansIdx = opts.findIndex((o) => o.trim() === String(q.correctAnswer || '').trim());
    const ansBadge = qType === 'INTEGER' ? q.correctAnswer : ansIdx >= 0 ? String.fromCharCode(65 + ansIdx) : q.correctAnswer;
    return (
      <div
        className={`bg-white rounded-xl px-4 py-3 border border-l-4 transition-all flex items-center justify-between gap-3 shadow-2xs ${isSelected
          ? 'border-indigo-300 border-l-indigo-600 bg-indigo-50/20'
          : 'border-slate-200/90 border-l-slate-200 hover:border-indigo-200 hover:border-l-indigo-400'
          }`}
      >
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <button type="button" onClick={() => onToggleSelect(q.id)} className="shrink-0 cursor-pointer">
            {isSelected ? <CheckSquare className="w-4 h-4 text-indigo-600" /> : <Square className="w-4 h-4 text-slate-400" />}
          </button>
          <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 font-black text-[11px] shrink-0">
            Q{displayNum}
          </span>
          <div className="text-xs font-bold text-slate-800 truncate">
            <LatexRenderer text={q.questionText} />
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {alreadyInTarget && (
            <span className="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-black inline-flex items-center gap-1">
              <Check size={10} /> In Exam
            </span>
          )}
          <span className="hidden md:inline-block px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold">
            {qSub}{qCh && qCh !== 'General' ? ` › ${qCh}` : ''}
          </span>
          <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-black">
            Ans: {ansBadge}
          </span>
          <button type="button" onClick={() => onEdit(q)} className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 cursor-pointer" title="Edit">
            <Edit size={14} />
          </button>
          <button
            type="button"
            onClick={() => onDelete(q)}
            className="px-2 py-1 rounded-lg bg-rose-50/80 hover:bg-rose-100 text-rose-600 border border-rose-200/70 text-[11px] font-bold flex items-center gap-1 cursor-pointer transition"
            title="Delete Question"
          >
            <Trash2 size={12} /> Delete
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`bg-white rounded-2xl p-4 sm:p-5 border border-l-4 transition-all shadow-2xs ${isSelected
        ? 'border-indigo-300 border-l-indigo-600 ring-2 ring-indigo-500/10 bg-indigo-50/15'
        : 'border-slate-200/90 border-l-indigo-200 hover:border-indigo-200 hover:border-l-indigo-500'
        }`}
    >
      {/* Clean Breadcrumb Card Header */}
      <div className="flex items-center justify-between gap-3 mb-3 pb-2.5 border-b border-slate-100">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => onToggleSelect(q.id)}
            className="p-0.5 text-slate-500 hover:text-indigo-600 cursor-pointer"
            title="Select question"
          >
            {isSelected ? (
              <CheckSquare className="w-4 h-4 text-indigo-600" />
            ) : (
              <Square className="w-4 h-4 text-slate-400" />
            )}
          </button>

          <span className="px-2.5 py-0.5 rounded-lg bg-indigo-600 text-white font-black text-[11px]">
            Q{displayNum}
          </span>

          <span className="px-2.5 py-0.5 rounded-lg bg-sky-50 text-sky-800 border border-sky-200/80 text-[11px] font-bold">
            {qSub}{qCh && qCh !== 'General' ? ` › ${qCh}` : ''}
          </span>

          {q.className && (
            <span className="px-2 py-0.5 rounded-lg bg-purple-50 text-purple-700 border border-purple-200/80 text-[11px] font-bold">
              {q.className}
            </span>
          )}

          <span className={`px-2 py-0.5 rounded-lg border text-[10px] font-extrabold uppercase inline-flex items-center gap-1 ${diffStyle}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${diffDot}`} />
            {diff}
          </span>

          {qType !== 'MCQ' && (
            <span className="px-2 py-0.5 rounded-lg bg-cyan-50 text-cyan-700 border border-cyan-200 text-[10px] font-bold">
              {qType}
            </span>
          )}

          {alreadyInTarget && (
            <span className="px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-black inline-flex items-center gap-1">
              <Check size={11} /> In Exam
            </span>
          )}

          {typeof q._count?.examQuestions === 'number' && q._count.examQuestions > 0 && (
            <span className="px-2 py-0.5 rounded-lg bg-teal-50 text-teal-700 border border-teal-200 text-[10px] font-bold">
              Used in {q._count.examQuestions} {q._count.examQuestions === 1 ? 'Exam' : 'Exams'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onEdit(q)}
            className="p-1.5 rounded-lg bg-slate-50 hover:bg-indigo-50 text-slate-500 hover:text-indigo-600 border border-slate-200/80 transition cursor-pointer"
            title="Edit"
          >
            <Edit size={14} />
          </button>
          <button
            type="button"
            onClick={() => onDuplicate(q)}
            className="p-1.5 rounded-lg bg-slate-50 hover:bg-blue-50 text-slate-500 hover:text-blue-600 border border-slate-200/80 transition cursor-pointer"
            title="Duplicate"
          >
            <Copy size={14} />
          </button>
          <button
            type="button"
            onClick={() => onDelete(q)}
            className="px-2.5 py-1.5 rounded-lg bg-rose-50/90 hover:bg-rose-600 text-rose-600 hover:text-white border border-rose-200 text-[11px] font-bold flex items-center gap-1 transition cursor-pointer"
            title="Delete Question"
          >
            <Trash2 size={13} />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {/* Question Content */}
      <div className="text-sm font-semibold text-slate-800 mb-3.5 whitespace-pre-wrap leading-relaxed">
        <LatexRenderer text={q.questionText} />
      </div>

      {q.imageUrl && (
        <div className="mb-3 p-2 bg-slate-50 border border-slate-200 rounded-xl inline-block">
          <img
            src={q.imageUrl.startsWith('data:') || q.imageUrl.startsWith('http') ? q.imageUrl : getPhotoUrl(q.imageUrl)}
            alt="Question diagram"
            loading="lazy"
            className="max-h-44 object-contain rounded"
          />
        </div>
      )}

      {/* Options / Integer Answer */}
      {qType === 'INTEGER' ? (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-900 inline-flex items-center gap-2">
          <span>Answer:</span>
          <span className="px-2.5 py-0.5 rounded-lg bg-white border border-emerald-300 font-black">
            {q.correctAnswer}
          </span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
          {opts.map((opt: string, oIdx: number) => {
            const letter = String.fromCharCode(65 + oIdx);
            const isCorrect =
              opt.trim() === String(q.correctAnswer || '').trim() ||
              letter === String(q.correctAnswer || '').trim().toUpperCase();

            return (
              <div
                key={oIdx}
                className={`p-2.5 px-3 rounded-xl border flex items-center justify-between gap-2.5 transition ${isCorrect
                  ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950 font-bold shadow-2xs'
                  : 'bg-slate-50/60 border-slate-200/80 text-slate-700 font-medium hover:bg-slate-50'
                  }`}
              >
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <span
                    className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 mt-0.5 ${isCorrect ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-300 text-slate-600'
                      }`}
                  >
                    {letter}
                  </span>
                  <div className="flex-1 leading-snug">
                    <LatexRenderer text={opt} />
                  </div>
                </div>
                {isCorrect && <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />}
              </div>
            );
          })}
        </div>
      )}

      {/* Solution */}
      {showSolutions && q.explanation && (
        <div className="mt-3 p-3 rounded-xl bg-gradient-to-r from-sky-50/90 to-indigo-50/40 border border-sky-200/80 text-xs text-slate-700 leading-relaxed">
          <span className="font-black text-sky-800 mr-1.5">Solution:</span>
          <LatexRenderer text={q.explanation} />
        </div>
      )}
    </div>
  );
});

// ═══════════════════════════════════════════════════════════════
// 1. ADD / EDIT / DUPLICATE QUESTION STUDIO (SPLIT VIEW + IMAGE PASTE)
// ═══════════════════════════════════════════════════════════════

const QuestionStudioModal: React.FC<{
  mode: 'ADD' | 'EDIT' | 'DUPLICATE';
  initialQuestion?: any;
  defaultSubject: string;
  defaultCategory: string;
  defaultClass: string;
  subjectList: string[];
  classList: string[];
  onClose: () => void;
  onSaved: () => void;
}> = ({
  mode,
  initialQuestion,
  defaultSubject,
  defaultCategory,
  defaultClass,
  subjectList,
  classList,
  onClose,
  onSaved,
}) => {
    const initOpts = initialQuestion ? safeParseOptions(initialQuestion.options) : ['', '', '', ''];
    const initAnsIndex = initialQuestion
      ? Math.max(
        0,
        initOpts.findIndex(
          (o) =>
            o.trim() === String(initialQuestion.correctAnswer || '').trim() ||
            String.fromCharCode(65 + initOpts.indexOf(o)) === String(initialQuestion.correctAnswer || '').trim().toUpperCase()
        )
      )
      : 0;

    const initMultiIndices: number[] = initialQuestion && String(initialQuestion.questionType || '').toUpperCase() === 'MCQ_MULTI'
      ? String(initialQuestion.correctAnswer || '')
          .split(/\s*(?:,|;|\|\|)\s*/)
          .map((tok) => {
            const t = tok.trim();
            if (!t) return -1;
            const letterIdx = ['A', 'B', 'C', 'D', 'E', 'F'].indexOf(t.toUpperCase());
            if (letterIdx >= 0) return letterIdx;
            return initOpts.findIndex((o) => o.trim().toLowerCase() === t.toLowerCase());
          })
          .filter((idx) => idx >= 0)
      : [initAnsIndex];

    const [category, setCategory] = useState(initialQuestion?.category || defaultCategory);
    const [className, setClassName] = useState(initialQuestion?.className || defaultClass);
    const [subjectName, setSubjectName] = useState(
      initialQuestion ? normalizeSubjectLabel(initialQuestion.subjectName || initialQuestion.chapterName) : defaultSubject
    );
    const [chapterName, setChapterName] = useState(
      initialQuestion ? extractChapterLabel(initialQuestion) : 'General'
    );
    const [difficulty, setDifficulty] = useState(initialQuestion?.difficulty || 'MEDIUM');
    const [questionType, setQuestionType] = useState((initialQuestion?.questionType || 'MCQ').toUpperCase());
    const [questionText, setQuestionText] = useState(initialQuestion?.questionText || '');
    const [options, setOptions] = useState<string[]>([
      initOpts[0] || '',
      initOpts[1] || '',
      initOpts[2] || '',
      initOpts[3] || '',
    ]);
    const [correctIndex, setCorrectIndex] = useState<number>(initAnsIndex);
    const [multiCorrectIndices, setMultiCorrectIndices] = useState<number[]>(
      initMultiIndices.length > 0 ? initMultiIndices : [0]
    );
    const [integerAnswer, setIntegerAnswer] = useState<string>(
      initialQuestion?.questionType === 'INTEGER' || initialQuestion?.questionType === 'NUMERIC'
        ? String(initialQuestion?.correctAnswer || '')
        : ''
    );
    const [imageUrl, setImageUrl] = useState<string>(initialQuestion?.imageUrl || '');
    const [explanation, setExplanation] = useState<string>(initialQuestion?.explanation || '');
    const [marks, setMarks] = useState<number>(Number(initialQuestion?.marks) || 4);
    const [negativeMarks, setNegativeMarks] = useState<number>(Number(initialQuestion?.negativeMarks) || 0);
    const [rawPaste, setRawPaste] = useState<string>('');
    const [saving, setSaving] = useState<boolean>(false);
    const [uploadingImg, setUploadingImg] = useState<boolean>(false);

    const handleQuickRawApply = (raw: string) => {
      setRawPaste(raw);
      const parsed = parseSingleRawQuestionAndOptions(raw);
      if (parsed.questionText) setQuestionText(parsed.questionText);
      if (parsed.options.some((o) => o)) {
        setOptions(parsed.options);
        setCorrectIndex(parsed.correctAnswerIndex);
      }
    };

    const uploadDiagramFile = async (file: File | Blob) => {
      setUploadingImg(true);
      try {
        const fd = new FormData();
        fd.append('image', file, 'question_diagram.png');
        const res = await api.post('/api/questions/upload', fd, {
          headers: { 'Content-Type': 'multipart/form-data' },
        });
        if (res.data?.imageUrl) {
          setImageUrl(res.data.imageUrl);
          toast.success('Diagram uploaded!');
        }
      } catch {
        // fallback base64 preview if upload route fails
        const reader = new FileReader();
        reader.onload = (ev) => {
          if (typeof ev.target?.result === 'string') setImageUrl(ev.target.result);
        };
        reader.readAsDataURL(file);
      } finally {
        setUploadingImg(false);
      }
    };

    const handlePaste = (e: React.ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.includes('image')) {
          const blob = items[i].getAsFile();
          if (blob) {
            e.preventDefault();
            uploadDiagramFile(blob);
            return;
          }
        }
      }
    };

    const handleSave = async (e: React.FormEvent) => {
      e.preventDefault();
      if (!questionText.trim()) {
        toast.error('Please enter question text');
        return;
      }

      const isNumericType = questionType === 'INTEGER' || questionType === 'NUMERIC';
      const finalOptions =
        questionType === 'TRUE_FALSE'
          ? ['True', 'False']
          : isNumericType
            ? []
            : options.map((o, idx) => o.trim() || `Option ${String.fromCharCode(65 + idx)}`);

      if (questionType === 'MCQ_MULTI' && multiCorrectIndices.length === 0) {
        toast.error('Please select at least one correct option');
        return;
      }

      const finalAnswer = isNumericType
        ? integerAnswer.trim() || '0'
        : questionType === 'MCQ_MULTI'
          ? [...multiCorrectIndices]
              .sort((a, b) => a - b)
              .map((idx) => String.fromCharCode(65 + idx))
              .join(',')
          : finalOptions[correctIndex] || finalOptions[0] || 'A';

      const payload = {
        category,
        className,
        subjectName,
        chapterName: `${subjectName}: ${chapterName.trim() || 'General'}`,
        topicName: chapterName.trim() || 'General',
        difficulty,
        questionType,
        questionText: questionText.trim(),
        imageUrl: imageUrl || null,
        options: finalOptions,
        correctAnswer: finalAnswer,
        marks: Number(marks) || 4,
        negativeMarks: Number(negativeMarks) || 0,
        explanation: explanation.trim() || null,
      };

      setSaving(true);
      try {
        if (mode === 'EDIT' && initialQuestion?.id) {
          await api.put(`/api/master-questions/${initialQuestion.id}`, payload);
          toast.success('Question updated!');
        } else {
          await api.post('/api/master-questions', payload);
          toast.success('Question added to Master Bank!');
        }
        onSaved();
      } catch (err: any) {
        toast.error(err?.response?.data?.message || 'Failed to save question');
      } finally {
        setSaving(false);
      }
    };

    return (
      <form onSubmit={handleSave} className="space-y-3.5 pb-16">
        {/* Compact Full-Page Studio Header */}
        <div className="bg-white rounded-2xl border border-slate-200/90 px-4 py-3 shadow-[0_2px_10px_rgba(15,23,42,0.03)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0 transition"
            >
              <ArrowLeft size={14} /> Back to Bank
            </button>
            <h2 className="text-sm sm:text-base font-black text-slate-900 truncate">
              {mode === 'EDIT' ? 'Edit Question' : mode === 'DUPLICATE' ? 'Duplicate & Save Question' : 'Create New Question'}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-1.5 rounded-xl bg-[#5B3DF5] hover:bg-[#4C2EE0] text-white text-xs font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-50 transition"
            >
              <Check size={14} />
              <span>{saving ? 'Saving...' : mode === 'EDIT' ? 'Update Question' : 'Save Question'}</span>
            </button>
          </div>
        </div>

        {/* Ultra-Compact Single-Row Classification & Marking Strip */}
        <div className="bg-white rounded-2xl border border-slate-200/90 px-4 py-2.5 shadow-[0_2px_8px_rgba(15,23,42,0.02)]">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-9 gap-2 items-end">
            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">Stream</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg bg-[#F8FAFD] focus:bg-white border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-[#5B3DF5]">
                {CATEGORY_OPTIONS.filter((c) => c !== 'ALL').map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">Class</label>
              <select value={className} onChange={(e) => setClassName(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg bg-[#F8FAFD] focus:bg-white border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-[#5B3DF5]">
                {Array.from(new Set([...classList, ...CLASS_PRESETS])).map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">Subject</label>
              <select value={subjectName} onChange={(e) => setSubjectName(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg bg-[#F8FAFD] focus:bg-white border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-[#5B3DF5]">
                {subjectList.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">Difficulty</label>
              <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg bg-[#F8FAFD] focus:bg-white border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-[#5B3DF5]">
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </select>
            </div>
            <div className="col-span-2">
              <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">Chapter / Topic</label>
              <input
                type="text"
                value={chapterName}
                onChange={(e) => setChapterName(e.target.value)}
                placeholder="e.g., Quadratic Equations"
                className="w-full px-2.5 py-1.5 rounded-lg bg-[#F8FAFD] focus:bg-white border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-[#5B3DF5]"
              />
            </div>
            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">Type</label>
              <select value={questionType} onChange={(e) => setQuestionType(e.target.value)} className="w-full px-2.5 py-1.5 rounded-lg bg-[#F8FAFD] focus:bg-white border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:border-[#5B3DF5]">
                {QUESTION_TYPES.filter((t) => t.key !== 'ALL').map((t) => (
                  <option key={t.key} value={t.key}>{t.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">Marks</label>
              <input type="number" step={0.5} value={marks} onChange={(e) => setMarks(Number(e.target.value))} className="w-full px-2.5 py-1.5 rounded-lg bg-[#F8FAFD] focus:bg-white border border-slate-200 text-xs font-black text-slate-800 outline-none focus:border-[#5B3DF5]" />
            </div>
            <div>
              <label className="block text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mb-1">Neg</label>
              <input type="number" step={0.25} min={0} value={negativeMarks} onChange={(e) => setNegativeMarks(Number(e.target.value))} className="w-full px-2.5 py-1.5 rounded-lg bg-[#F8FAFD] focus:bg-white border border-slate-200 text-xs font-black text-slate-800 outline-none focus:border-[#5B3DF5]" />
            </div>
          </div>
        </div>

        {/* Main Editor-First Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left Editor Column (Spacious) */}
          <div className="lg:col-span-7 space-y-3.5">
            {mode === 'ADD' && (
              <div className="bg-[#F6F4FF] rounded-2xl border border-[#DDD4FE] p-3.5 space-y-1.5">
                <label className="block text-xs font-extrabold text-[#5B3DF5]">
                  Quick Smart Paste (Paste full question + (A)-(D) + Ans to auto-fill editor below)
                </label>
                <textarea
                  rows={8}
                  value={rawPaste}
                  onChange={(e) => handleQuickRawApply(e.target.value)}
                  className="w-full p-3.5 rounded-xl bg-white border border-[#DDD4FE] text-xs sm:text-sm font-mono text-slate-800 outline-none focus:border-[#5B3DF5] resize-y min-h-[200px]"
                  placeholder={"1. Solve $x^2-4=0$\n(A) 2\n(B) -2\n(C) ±2\n(D) 4\nAns: C"}
                />
              </div>
            )}

            {/* Big Spacious Question Text Editor */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-black uppercase tracking-wider text-slate-600">
                  Question Editor * <span className="normal-case font-semibold text-slate-400">(LaTeX `$ ... $` &amp; Ctrl+V Image supported)</span>
                </label>
                <label className="px-3 py-1.5 rounded-xl bg-[#EFEAFE] hover:bg-[#E4DCFD] text-[#5B3DF5] text-xs font-extrabold cursor-pointer flex items-center gap-1.5 transition">
                  <ImageIcon size={13} />
                  <span>{uploadingImg ? 'Uploading...' : 'Attach Image'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadDiagramFile(f);
                    }}
                  />
                </label>
              </div>
              <textarea
                rows={10}
                required
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                onPaste={handlePaste}
                className="w-full p-4 rounded-xl bg-[#F8FAFD] focus:bg-white border border-slate-200 text-sm sm:text-[15px] leading-relaxed font-semibold text-slate-900 outline-none focus:border-[#5B3DF5] transition resize-y min-h-[240px]"
                placeholder="Type or paste your full question here..."
              />
              {imageUrl && (
                <div className="inline-flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <img
                    src={imageUrl.startsWith('data:') || imageUrl.startsWith('http') ? imageUrl : getPhotoUrl(imageUrl)}
                    alt="Diagram"
                    className="h-20 object-contain rounded-lg"
                  />
                  <button type="button" onClick={() => setImageUrl('')} className="px-2.5 py-1 rounded-lg bg-rose-50 text-xs font-bold text-rose-600 hover:bg-rose-100 cursor-pointer">
                    Remove
                  </button>
                </div>
              )}
            </div>

            {/* Options / Numerical Answer + Solution */}
            <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-[0_2px_10px_rgba(15,23,42,0.03)] space-y-3.5">
              {questionType === 'INTEGER' || questionType === 'NUMERIC' ? (
                <div>
                  <label className="block text-xs font-black uppercase tracking-wider text-slate-600 mb-1.5">
                    Correct Numerical Answer * <span className="normal-case font-semibold text-slate-400">(single value or range e.g. 2.4..2.6)</span>
                  </label>
                  <input
                    type="text"
                    value={integerAnswer}
                    onChange={(e) => setIntegerAnswer(e.target.value)}
                    placeholder="e.g., 42 or 3.14 or 2.4..2.6"
                    className="w-full p-3 rounded-xl bg-emerald-50/50 border border-emerald-300 text-sm font-black text-emerald-900 outline-none"
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <label className="block text-xs font-black uppercase tracking-wider text-slate-600">
                    {questionType === 'MCQ_MULTI'
                      ? 'Options (Click badges to mark MULTIPLE Correct Answers)'
                      : 'Options (Click badge to mark Correct Answer)'}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {(questionType === 'TRUE_FALSE' ? ['True', 'False'] : options).map((optVal, i) => {
                      const isAns = questionType === 'MCQ_MULTI'
                        ? multiCorrectIndices.includes(i)
                        : correctIndex === i;
                      return (
                        <div key={i} className={`flex items-center gap-2.5 p-2.5 rounded-xl border transition ${isAns ? 'bg-emerald-50 border-emerald-400 shadow-2xs' : 'bg-[#F8FAFD] border-slate-200'}`}>
                          <button
                            type="button"
                            onClick={() => {
                              if (questionType === 'MCQ_MULTI') {
                                setMultiCorrectIndices((prev) =>
                                  prev.includes(i) ? prev.filter((idx) => idx !== i) : [...prev, i].sort((a, b) => a - b)
                                );
                              } else {
                                setCorrectIndex(i);
                              }
                            }}
                            className={`w-7 h-7 ${questionType === 'MCQ_MULTI' ? 'rounded-lg' : 'rounded-full'} text-xs font-black flex items-center justify-center shrink-0 cursor-pointer transition ${isAns ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-300 text-slate-600 hover:border-emerald-400'
                              }`}
                          >
                            {String.fromCharCode(65 + i)}
                          </button>
                          <input
                            type="text"
                            value={questionType === 'TRUE_FALSE' ? (i === 0 ? 'True' : 'False') : optVal}
                            readOnly={questionType === 'TRUE_FALSE'}
                            onChange={(e) => {
                              const next = [...options];
                              next[i] = e.target.value;
                              setOptions(next);
                            }}
                            placeholder={`Option ${String.fromCharCode(65 + i)}`}
                            className="flex-1 bg-transparent text-xs sm:text-sm font-bold text-slate-800 outline-none"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="pt-2 border-t border-slate-100">
                <label className="block text-xs font-black uppercase tracking-wider text-slate-600 mb-1.5">
                  Solution / Explanation (Optional)
                </label>
                <textarea
                  rows={3}
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  className="w-full p-3 rounded-xl bg-[#F8FAFD] focus:bg-white border border-slate-200 text-xs sm:text-sm font-semibold text-slate-800 outline-none focus:border-[#5B3DF5] transition resize-y"
                  placeholder="Step-by-step explanation or formula..."
                />
              </div>
            </div>
          </div>

          {/* Right Sticky Live Preview Column */}
          <div className="lg:col-span-5 lg:sticky lg:top-4">
            <div className="bg-white rounded-2xl border border-[#DDD4FE] shadow-[0_4px_20px_rgba(91,61,245,0.06)] overflow-hidden">
              <div className="bg-gradient-to-r from-[#5B3DF5] to-[#7B3DF5] px-5 py-3 flex items-center justify-between text-white">
                <span className="text-xs font-black uppercase tracking-wider">Live KaTeX Preview</span>
                <span className="text-[11px] font-bold bg-white/20 px-2.5 py-0.5 rounded-full">
                  +{marks} / -{negativeMarks}
                </span>
              </div>

              <div className="p-5 space-y-4 min-h-[380px]">
                <div className="flex flex-wrap gap-1.5 text-[10px] font-extrabold">
                  <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">{subjectName}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">{className}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">{chapterName || 'General'}</span>
                  <span className="px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">{difficulty}</span>
                </div>

                <div className="text-sm sm:text-[15px] font-bold text-slate-900 whitespace-pre-wrap leading-relaxed">
                  {questionText ? <LatexRenderer text={questionText} /> : <span className="text-slate-400 font-normal">Your question preview will appear here as you type...</span>}
                </div>

                {imageUrl && (
                  <img
                    src={imageUrl.startsWith('data:') || imageUrl.startsWith('http') ? imageUrl : getPhotoUrl(imageUrl)}
                    alt="Diagram preview"
                    className="max-h-52 rounded-xl border border-slate-200 object-contain"
                  />
                )}

                {questionType === 'INTEGER' || questionType === 'NUMERIC' ? (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800">
                    Answer: {integerAnswer || '-'}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2 text-xs sm:text-sm">
                    {(questionType === 'TRUE_FALSE' ? ['True', 'False'] : options).map((o, i) => {
                      const isAns = questionType === 'MCQ_MULTI'
                        ? multiCorrectIndices.includes(i)
                        : i === correctIndex;
                      return (
                        <div key={i} className={`p-2.5 rounded-xl border flex items-center gap-2 ${isAns ? 'bg-emerald-50 border-emerald-400 font-bold text-emerald-900' : 'bg-[#F8FAFD] border-slate-200 text-slate-700'}`}>
                          <span className={`w-5 h-5 rounded-full text-[10px] font-black flex items-center justify-center shrink-0 ${isAns ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-300 text-slate-500'}`}>
                            {String.fromCharCode(65 + i)}
                          </span>
                          <span className="min-w-0 flex-1"><LatexRenderer text={o || '-'} /></span>
                        </div>
                      );
                    })}
                  </div>
                )}

                {explanation && (
                  <div className="p-3 rounded-xl bg-sky-50 border border-sky-200 text-xs text-slate-700">
                    <strong className="text-sky-800">Solution: </strong>
                    <LatexRenderer text={explanation} />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </form>
    );
  };

// ═══════════════════════════════════════════════════════════════
// 2. EXCEL / CSV BULK IMPORT MODAL (INCLUDES CLASS & TYPE)
// ═══════════════════════════════════════════════════════════════

const MasterExcelBulkModal: React.FC<{ onClose: () => void; onSaved: () => void }> = ({ onClose, onSaved }) => {
  const [rows, setRows] = useState<any[]>([]);
  const [fileName, setFileName] = useState('');
  const [saving, setSaving] = useState(false);

  const handleDownloadSample = () => {
    const sample = [
      {
        Category: 'SCHOOL',
        Class: '10th',
        Subject: 'Mathematics',
        Chapter: 'Quadratic Equations',
        Question: 'If $x^2 - 5x + 6 = 0$, what are the roots?',
        'Option A': '2, 3',
        'Option B': '1, 6',
        'Option C': '-2, -3',
        'Option D': '3, 4',
        'Correct Answer': 'A',
        Difficulty: 'EASY',
        Type: 'MCQ',
        Explanation: 'Factoring gives $(x-2)(x-3)=0$.',
      },
    ];
    const ws = XLSX.utils.json_to_sheet(sample);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Questions');
    XLSX.writeFile(wb, 'Master_Question_Bank_Template.xlsx');
    toast.success('Sample Excel template downloaded!');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = new Uint8Array(evt.target?.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: 'array' });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const jsonRows: any[] = XLSX.utils.sheet_to_json(ws);
        const mapped = jsonRows
          .map((r) => {
            const opts = [
              String(r['Option A'] ?? r.optionA ?? '').trim(),
              String(r['Option B'] ?? r.optionB ?? '').trim(),
              String(r['Option C'] ?? r.optionC ?? '').trim(),
              String(r['Option D'] ?? r.optionD ?? '').trim(),
            ];
            const rawAns = String(r['Correct Answer'] ?? r.correctAnswer ?? 'A').trim();
            let correctAnswer = rawAns;
            const idxMap: Record<string, number> = { A: 0, B: 1, C: 2, D: 3 };
            if (idxMap[rawAns.toUpperCase()] !== undefined && opts[idxMap[rawAns.toUpperCase()]]) {
              correctAnswer = opts[idxMap[rawAns.toUpperCase()]];
            }
            const subName = String(r.Subject ?? r.subjectName ?? 'General').trim();
            const chName = String(r.Chapter ?? r.Topic ?? r.topicName ?? 'General').trim();
            return {
              category: String(r.Category ?? r.category ?? 'SCHOOL').toUpperCase(),
              className: String(r.Class ?? r.className ?? '').trim() || null,
              subjectName: subName,
              topicName: chName,
              chapterName: `${subName}: ${chName}`,
              questionText: String(r.Question ?? r.questionText ?? '').trim(),
              questionType: String(r.Type ?? r.questionType ?? 'MCQ').toUpperCase(),
              options: opts,
              correctAnswer,
              difficulty: String(r.Difficulty ?? r.difficulty ?? 'MEDIUM').toUpperCase(),
              marks: 4,
              negativeMarks: 0,
              explanation: String(r.Explanation ?? r.explanation ?? '').trim() || null,
            };
          })
          .filter((q) => q.questionText);
        setRows(mapped);
        if (mapped.length === 0) toast.error('No valid questions found');
        else toast.success(`Loaded ${mapped.length} questions from Excel!`);
      } catch {
        toast.error('Failed to read Excel/CSV file');
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleSaveAll = async () => {
    if (rows.length === 0) return;
    setSaving(true);
    try {
      await api.post('/api/master-questions/bulk', { questions: rows });
      toast.success(`Imported ${rows.length} questions to Master Bank!`);
      onSaved();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Bulk import failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
        <div className="px-5 py-4 bg-gradient-to-r from-white to-emerald-50/80 border-b border-slate-200 flex justify-between items-center">
          <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-emerald-600" /> Bulk Import Questions (Excel / CSV)
          </h3>
          <button type="button" onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full text-slate-500 cursor-pointer"><X size={20} /></button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-black text-emerald-900">Download Sample Excel Template</p>
              <p className="text-[11px] text-emerald-700 mt-0.5">Columns: Category, Class, Subject, Chapter, Question, Option A-D, Correct Answer, Difficulty, Type, Explanation</p>
            </div>
            <button type="button" onClick={handleDownloadSample} className="px-3.5 py-2 rounded-xl bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-300 text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer">
              <Download size={14} /> Template (.xlsx)
            </button>
          </div>

          <label className="block border-2 border-dashed border-slate-300 rounded-2xl p-6 text-center bg-slate-50 hover:bg-white cursor-pointer transition">
            <Upload className="w-7 h-7 text-indigo-500 mx-auto mb-2" />
            <span className="text-xs font-bold text-slate-700 block">
              {fileName ? `Selected: ${fileName} (${rows.length} questions)` : 'Click to choose Excel (.xlsx / .csv) file'}
            </span>
            <input type="file" accept=".xlsx,.xls,.csv" onChange={handleFileChange} className="hidden" />
          </label>
        </div>

        <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer">Cancel</button>
          <button type="button" onClick={handleSaveAll} disabled={saving || rows.length === 0} className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer disabled:opacity-50">
            {saving ? 'Importing...' : `Import ${rows.length} Questions`}
          </button>
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// 4. AUTO-PICK SMART PAPER GENERATOR MODAL (Preview + Re-Roll + Dedup)
// ═══════════════════════════════════════════════════════════════

const AutoPickPaperModal: React.FC<{
  questions: any[];
  exams: any[];
  selectedExamId?: string;
  onClose: () => void;
  onSendToPaper: (ids: string[]) => void;
  onAddedToExam: () => void;
}> = ({ questions, exams, selectedExamId = '', onClose, onSendToPaper, onAddedToExam }) => {
  const [targetExamId, setTargetExamId] = useState<string>(selectedExamId || exams[0]?.id || '');
  const [excludeExisting, setExcludeExisting] = useState<boolean>(true);
  const [balanceBySubject, setBalanceBySubject] = useState<boolean>(false);
  const [importing, setImporting] = useState<boolean>(false);
  const [previewList, setPreviewList] = useState<any[] | null>(null);

  useEffect(() => {
    if (selectedExamId) {
      setTargetExamId(selectedExamId);
    }
  }, [selectedExamId]);

  const targetExam = useMemo(
    () => exams.find((ex: any) => ex.id === targetExamId) || null,
    [exams, targetExamId]
  );

  const targetLookup = useMemo(() => buildExamQuestionLookup(targetExam), [targetExam]);

  const eligiblePool = useMemo(() => {
    if (!targetExam || !excludeExisting) return questions;
    return questions.filter((q) => !targetLookup.hasQuestion(q));
  }, [questions, targetExam, excludeExisting, targetLookup]);

  const easyPool = useMemo(
    () => eligiblePool.filter((q) => (q.difficulty || 'MEDIUM').toUpperCase() === 'EASY'),
    [eligiblePool]
  );
  const medPool = useMemo(
    () => eligiblePool.filter((q) => (q.difficulty || 'MEDIUM').toUpperCase() === 'MEDIUM'),
    [eligiblePool]
  );
  const hardPool = useMemo(
    () => eligiblePool.filter((q) => (q.difficulty || 'MEDIUM').toUpperCase() === 'HARD'),
    [eligiblePool]
  );

  const [easyCount, setEasyCount] = useState<number>(() => Math.min(5, easyPool.length));
  const [medCount, setMedCount] = useState<number>(() => Math.min(5, medPool.length));
  const [hardCount, setHardCount] = useState<number>(() => Math.min(2, hardPool.length));

  // Clamp counts cleanly whenever pool sizes change (e.g. toggling duplicate exclusion or switching target exam)
  useEffect(() => {
    setEasyCount((c) => Math.max(0, Math.min(c, easyPool.length)));
  }, [easyPool.length]);
  useEffect(() => {
    setMedCount((c) => Math.max(0, Math.min(c, medPool.length)));
  }, [medPool.length]);
  useEffect(() => {
    setHardCount((c) => Math.max(0, Math.min(c, hardPool.length)));
  }, [hardPool.length]);

  const expectedTotal = useMemo(() => {
    if (!targetExam) return 0;
    const mpq = Number(targetExam.marksPerQuestion || 0);
    const total = Number(targetExam.totalMarks || 0);
    return mpq > 0 && total > 0 ? Math.max(1, Math.round(total / mpq)) : 0;
  }, [targetExam]);
  const remainingNeeded = expectedTotal > 0 ? Math.max(0, expectedTotal - targetLookup.count) : 0;

  const shuffleArray = (arr: any[]) => {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const pickFromPool = (pool: any[], count: number): any[] => {
    const targetCount = Math.max(0, Math.min(count, pool.length));
    if (targetCount === 0) return [];
    if (!balanceBySubject) {
      return shuffleArray(pool).slice(0, targetCount);
    }
    // Round-robin across subjects for balanced paper distribution
    const buckets: Record<string, any[]> = {};
    pool.forEach((q) => {
      const sub = normalizeSubjectLabel(q.subjectName || q.subject?.name || q.chapterName);
      if (!buckets[sub]) buckets[sub] = [];
      buckets[sub].push(q);
    });
    const subjectKeys = shuffleArray(Object.keys(buckets));
    subjectKeys.forEach((k) => {
      buckets[k] = shuffleArray(buckets[k]);
    });
    const result: any[] = [];
    while (result.length < targetCount) {
      let addedInRound = false;
      for (const k of subjectKeys) {
        if (result.length >= targetCount) break;
        const nextItem = buckets[k].pop();
        if (nextItem) {
          result.push(nextItem);
          addedInRound = true;
        }
      }
      if (!addedInRound) break;
    }
    return result;
  };

  const generatePickedQuestions = () => [
    ...pickFromPool(easyPool, easyCount),
    ...pickFromPool(medPool, medCount),
    ...pickFromPool(hardPool, hardCount),
  ];

  const handleFillRemaining = () => {
    const needed = remainingNeeded > 0 ? remainingNeeded : Math.min(20, eligiblePool.length);
    let left = Math.min(needed, eligiblePool.length);
    // Distribute 40% Easy, 45% Medium, 15% Hard capped by availability
    const wantEasy = Math.min(easyPool.length, Math.round(needed * 0.4));
    left -= wantEasy;
    const wantHard = Math.min(hardPool.length, Math.min(left, Math.round(needed * 0.15)));
    left -= wantHard;
    const wantMed = Math.min(medPool.length, left);
    left -= wantMed;

    // Spill any remaining need across whichever pools still have room
    let e = wantEasy;
    let m = wantMed;
    let h = wantHard;
    if (left > 0) {
      const addE = Math.min(left, easyPool.length - e);
      e += addE;
      left -= addE;
    }
    if (left > 0) {
      const addM = Math.min(left, medPool.length - m);
      m += addM;
      left -= addM;
    }
    if (left > 0) {
      const addH = Math.min(left, hardPool.length - h);
      h += addH;
    }
    setEasyCount(e);
    setMedCount(m);
    setHardCount(h);
  };

  const handleSwapSingle = (indexToSwap: number) => {
    if (!previewList) return;
    const currentItem = previewList[indexToSwap];
    if (!currentItem) return;
    const usedSet = new Set(previewList.map((q) => q.id));
    const currentDiff = (currentItem.difficulty || 'MEDIUM').toUpperCase();
    const sameDiffUnused = eligiblePool.filter(
      (q) => !usedSet.has(q.id) && (q.difficulty || 'MEDIUM').toUpperCase() === currentDiff
    );
    const anyUnused = sameDiffUnused.length > 0 ? sameDiffUnused : eligiblePool.filter((q) => !usedSet.has(q.id));
    if (anyUnused.length === 0) {
      toast.error('No more unused questions available to swap');
      return;
    }
    const replacement = anyUnused[Math.floor(Math.random() * anyUnused.length)];
    const updated = [...previewList];
    updated[indexToSwap] = replacement;
    setPreviewList(updated);
  };

  const activeIds = previewList ? previewList.map((q) => q.id) : generatePickedQuestions().map((q) => q.id);
  const totalPicked = previewList ? previewList.length : easyCount + medCount + hardCount;

  const handleAddToExam = async () => {
    const ids = previewList ? previewList.map((q) => q.id) : generatePickedQuestions().map((q) => q.id);
    if (ids.length === 0) {
      toast.error('Select at least 1 question count');
      return;
    }
    if (!targetExamId) {
      toast.error('Please select a target exam');
      return;
    }
    setImporting(true);
    try {
      const res = await api.post(`/api/competitive-exams/${targetExamId}/import-from-bank`, { masterQuestionIds: ids });
      toast.success(res.data?.message || `Added ${ids.length} randomly picked questions to exam!`);
      onAddedToExam();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to add to exam');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-200/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200">
        <div className="px-5 py-4 bg-gradient-to-r from-white to-purple-50/80 border-b border-slate-200 flex justify-between items-center shrink-0">
          <div>
            <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
              <Zap className="w-5 h-5 text-purple-600" />
              {previewList ? `Preview Picked Questions (${previewList.length})` : 'Auto-Pick Smart Paper Builder'}
            </h3>
            <p className="text-[11px] font-semibold text-slate-500 mt-0.5">
              {eligiblePool.length} eligible question{eligiblePool.length === 1 ? '' : 's'} in current view
              {targetExam && excludeExisting && questions.length > eligiblePool.length
                ? ` · ${questions.length - eligiblePool.length} already in exam excluded`
                : ''}
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full text-slate-500 cursor-pointer"><X size={20} /></button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          {!previewList ? (
            <>
              {exams.length > 0 && (
                <div className="p-3.5 rounded-2xl bg-indigo-50/70 border border-indigo-200 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-extrabold text-indigo-900">Target Online Exam</label>
                    {targetExam && (
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] font-bold text-indigo-700">
                          Current: {targetLookup.count}{expectedTotal > 0 ? ` / ${expectedTotal}` : ''} Qs
                        </span>
                        {remainingNeeded > 0 && (
                          <button
                            type="button"
                            onClick={handleFillRemaining}
                            className="px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-black cursor-pointer transition"
                          >
                            Fill {remainingNeeded} Needed
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                  <select
                    value={targetExamId}
                    onChange={(e) => setTargetExamId(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-white border border-indigo-200 text-xs font-bold text-slate-800 outline-none"
                  >
                    <option value="">-- No Online Exam (A4 Paper Only) --</option>
                    {exams.map((ex: any) => (
                      <option key={ex.id} value={ex.id}>
                        {ex.title} ({ex._count?.questions ?? ex.questions?.length ?? 0} Qs)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                  <div className="text-[11px] font-bold text-emerald-700">Easy ({easyPool.length})</div>
                  <input
                    type="number"
                    min={0}
                    max={easyPool.length}
                    value={easyCount}
                    onChange={(e) => setEasyCount(Math.max(0, Math.min(easyPool.length, Number(e.target.value) || 0)))}
                    className="mt-1.5 w-full p-2 rounded-lg bg-white border border-emerald-200 text-sm font-black text-center"
                  />
                </div>
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                  <div className="text-[11px] font-bold text-amber-700">Medium ({medPool.length})</div>
                  <input
                    type="number"
                    min={0}
                    max={medPool.length}
                    value={medCount}
                    onChange={(e) => setMedCount(Math.max(0, Math.min(medPool.length, Number(e.target.value) || 0)))}
                    className="mt-1.5 w-full p-2 rounded-lg bg-white border border-amber-200 text-sm font-black text-center"
                  />
                </div>
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200">
                  <div className="text-[11px] font-bold text-rose-700">Hard ({hardPool.length})</div>
                  <input
                    type="number"
                    min={0}
                    max={hardPool.length}
                    value={hardCount}
                    onChange={(e) => setHardCount(Math.max(0, Math.min(hardPool.length, Number(e.target.value) || 0)))}
                    className="mt-1.5 w-full p-2 rounded-lg bg-white border border-rose-200 text-sm font-black text-center"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 pt-1">
                {targetExam && (
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={excludeExisting}
                      onChange={(e) => setExcludeExisting(e.target.checked)}
                      className="rounded border-slate-300 text-indigo-600"
                    />
                    Exclude questions already in target exam
                  </label>
                )}
                <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={balanceBySubject}
                    onChange={(e) => setBalanceBySubject(e.target.checked)}
                    className="rounded border-slate-300 text-purple-600"
                  />
                  Balance equally across subjects
                </label>
              </div>
            </>
          ) : (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                <button
                  type="button"
                  onClick={() => setPreviewList(null)}
                  className="text-xs font-extrabold text-indigo-600 hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft size={13} /> Adjust Difficulty Counts
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewList(generatePickedQuestions())}
                  className="px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition"
                >
                  <RotateCcw size={13} /> Re-Shuffle All
                </button>
              </div>

              {previewList.length === 0 ? (
                <div className="p-8 text-center rounded-2xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-500">
                  No questions remaining in preview. Go back to adjust counts.
                </div>
              ) : (
                previewList.map((q, pIdx) => {
                  const qSub = normalizeSubjectLabel(q.subjectName || q.subject?.name || q.chapterName);
                  const diff = (q.difficulty || 'MEDIUM').toUpperCase();
                  return (
                    <div
                      key={`${q.id}-${pIdx}`}
                      className="p-3 rounded-xl bg-slate-50 border border-slate-200/90 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-md bg-indigo-600 text-white text-[10px] font-black">
                            Q{pIdx + 1}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-sky-50 text-sky-800 border border-sky-200 text-[10px] font-bold">
                            {qSub}
                          </span>
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold border ${
                            diff === 'EASY'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : diff === 'HARD'
                                ? 'bg-rose-50 text-rose-700 border-rose-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}>
                            {diff}
                          </span>
                        </div>
                        <div className="text-xs font-bold text-slate-800 line-clamp-2">
                          <LatexRenderer text={q.questionText} />
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleSwapSingle(pIdx)}
                          className="p-1.5 rounded-lg bg-white hover:bg-purple-50 text-purple-600 border border-slate-200 cursor-pointer transition"
                          title="Swap with another question"
                        >
                          <RotateCcw size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewList((prev) => prev ? prev.filter((_, i) => i !== pIdx) : null)}
                          className="p-1.5 rounded-lg bg-white hover:bg-rose-50 text-rose-600 border border-slate-200 cursor-pointer transition"
                          title="Remove from pick"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>

        <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
          <span className="text-xs font-bold text-slate-500">
            Selected: <strong className="text-slate-900">{totalPicked}</strong> question{totalPicked === 1 ? '' : 's'}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {!previewList && (
              <button
                type="button"
                onClick={() => setPreviewList(generatePickedQuestions())}
                disabled={totalPicked === 0}
                className="px-4 py-2 rounded-xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <Eye size={13} /> Preview &amp; Swap ({totalPicked})
              </button>
            )}
            {targetExamId && (
              <button
                type="button"
                onClick={handleAddToExam}
                disabled={importing || totalPicked === 0}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black cursor-pointer disabled:opacity-50"
              >
                {importing ? 'Adding...' : `Add ${totalPicked} to Exam`}
              </button>
            )}
            <button
              type="button"
              onClick={() => onSendToPaper(activeIds)}
              disabled={totalPicked === 0}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer disabled:opacity-50"
            >
              Send {totalPicked} to A4 Paper
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
// 5. SEND SELECTED QUESTIONS TO AN ONLINE EXAM MODAL
// ═══════════════════════════════════════════════════════════════

const SendSelectedToExamModal: React.FC<{
  selectedIds: string[];
  questions: any[];
  exams: any[];
  selectedExamId?: string;
  onClose: () => void;
  onDone: () => void;
}> = ({ selectedIds, questions, exams, selectedExamId = '', onClose, onDone }) => {
  const [targetExamId, setTargetExamId] = useState(selectedExamId || exams[0]?.id || '');
  const [importing, setImporting] = useState(false);

  useEffect(() => {
    if (selectedExamId) setTargetExamId(selectedExamId);
  }, [selectedExamId]);

  const targetExam = useMemo(
    () => exams.find((ex: any) => ex.id === targetExamId) || null,
    [exams, targetExamId]
  );

  const selectionSummary = useMemo(() => {
    const picked = questions.filter((q) => selectedIds.includes(q.id));
    if (!targetExam) return { newCount: picked.length, dupCount: 0 };
    const lookup = buildExamQuestionLookup(targetExam);
    let dupCount = 0;
    picked.forEach((q) => {
      if (lookup.hasQuestion(q)) dupCount += 1;
    });
    return { newCount: picked.length - dupCount, dupCount };
  }, [questions, selectedIds, targetExam]);

  const handleConfirm = async () => {
    if (!targetExamId) {
      toast.error('Please select an exam');
      return;
    }
    setImporting(true);
    try {
      const res = await api.post(`/api/competitive-exams/${targetExamId}/import-from-bank`, {
        masterQuestionIds: selectedIds,
      });
      toast.success(res.data?.message || `Added ${selectionSummary.newCount} questions to exam!`);
      onDone();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to add questions');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-200/70 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full overflow-hidden shadow-2xl border border-slate-200">
        <div className="px-5 py-4 bg-gradient-to-r from-white to-indigo-50 border-b border-slate-200 flex justify-between items-center">
          <h3 className="text-base font-black text-slate-900">Add {selectedIds.length} Questions to Exam</h3>
          <button type="button" onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full text-slate-500 cursor-pointer"><X size={18} /></button>
        </div>
        <div className="p-5 space-y-3">
          {exams.length === 0 ? (
            <p className="text-xs font-semibold text-slate-500">No Online Exams created yet. Create an exam first in Exam Management.</p>
          ) : (
            <>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">Select Target Online Exam</label>
                <select value={targetExamId} onChange={(e) => setTargetExamId(e.target.value)} className="w-full p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800">
                  {exams.map((ex: any) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.title} ({ex._count?.questions ?? ex.questions?.length ?? 0} Qs)
                    </option>
                  ))}
                </select>
              </div>
              {targetExam && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Ready to add: <strong className="text-emerald-700">{selectionSummary.newCount} New</strong>
                  </span>
                  {selectionSummary.dupCount > 0 && (
                    <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-bold">
                      {selectionSummary.dupCount} already in exam (skipped)
                    </span>
                  )}
                </div>
              )}
            </>
          )}
        </div>
        <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-bold cursor-pointer">Cancel</button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={importing || exams.length === 0 || selectionSummary.newCount === 0}
            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black cursor-pointer disabled:opacity-50"
          >
            {importing ? 'Importing...' : `Import New (${selectionSummary.newCount})`}
          </button>
        </div>
      </div>
    </div>
  );
};
