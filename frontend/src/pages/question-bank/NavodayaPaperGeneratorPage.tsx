import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ClipboardPaste,
  Code2,
  Copy,
  Database,
  FileText,
  Key,
  LayoutGrid,
  LayoutTemplate,
  Maximize,
  Plus,
  Printer,
  Save,
  Search,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { LiveLatexPreview } from '../../components/QuestionBank/LiveLatexPreview';
import type { FloatingImage, PaperSection } from '../../components/QuestionBank/LiveLatexPreview';
import { api } from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';
import {
  BLUEPRINT_STARTERS,
  SECTION_TYPE_META,
  calculatePaperTotalMarks,
  calculateSectionMarks,
} from './academicPaperPresets';
import type { BlueprintStarter, SectionTypeId } from './academicPaperPresets';
import { QuestionCardItem } from './QuestionCardItem';
import {
  createEmptyQuestion,
  inferQuestionKindFromSectionType,
  parseContentToQuestionItems,
  parseFullPaperTextToSections,
  serializeQuestionItems,
} from './questionBlockCodec';
import type { QuestionItem, QuestionKind } from './questionBlockCodec';

const SUBJECT_OPTIONS = [
  'Mathematics',
  'Science',
  'Physics',
  'Chemistry',
  'Biology',
  'Social',
  'English',
  'Telugu',
  'Hindi',
  'General',
];

const CLASS_OPTIONS = [
  '1st Class',
  '2nd Class',
  '3rd Class',
  '4th Class',
  '5th Class',
  '6th Class',
  '7th Class',
  '8th Class',
  '9th Class',
  '10th Class',
  'Navodaya',
];

const CUSTOM_BLUEPRINTS_KEY = 'jy_custom_academic_blueprints_v1';

const getSavedCustomBlueprints = (): BlueprintStarter[] => {
  try {
    const raw = localStorage.getItem(CUSTOM_BLUEPRINTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

export const NavodayaPaperGeneratorPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const paperId = searchParams.get('id');
  const [isSaving, setIsSaving] = useState(false);

  // Paper Header & Layout Settings
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [examName, setExamName] = useState<string>(
    () => localStorage.getItem('qpg_exam_name') || 'SUMMATIVE ASSESSMENT EXAMINATION',
  );
  const [examSubject, setExamSubject] = useState<string>(
    () => localStorage.getItem('qpg_exam_subject') || 'Science',
  );
  const [examClass, setExamClass] = useState<string>(
    () => localStorage.getItem('qpg_exam_class') || '10th Class',
  );
  const [examDate, setExamDate] = useState<string>(
    () => localStorage.getItem('qpg_exam_date') || '',
  );
  const [maxMarks, setMaxMarks] = useState<string>(
    () => localStorage.getItem('qpg_max_marks') || '80',
  );
  const [time, setTime] = useState<string>(
    () => localStorage.getItem('qpg_exam_time') || '3 Hours',
  );
  const [instructions, setInstructions] = useState<string>(
    () => localStorage.getItem('qpg_exam_instructions') || BLUEPRINT_STARTERS[0].instructions,
  );
  const [logoBase64, setLogoBase64] = useState<string>(
    () => localStorage.getItem('jy_school_logo') || '',
  );
  const [fontSize, setFontSize] = useState<string>(
    () => localStorage.getItem('qpg_font_size') || 'medium',
  );
  const [questionSpacing, setQuestionSpacing] = useState<string>(
    () => localStorage.getItem('qpg_spacing') || 'normal',
  );
  const [showPageBorder, setShowPageBorder] = useState<boolean>(
    () => localStorage.getItem('qpg_show_border') === 'true',
  );

  // Dynamic Sections State
  const [sections, setSections] = useState<PaperSection[]>(() =>
    BLUEPRINT_STARTERS[0].sections.map((s) => ({ ...s })),
  );
  const [activeSectionId, setActiveSectionId] = useState<string>(
    BLUEPRINT_STARTERS[0].sections[0].id,
  );
  const [editorViewMode, setEditorViewMode] = useState<'cards' | 'raw'>('cards');
  const [showSectionProps, setShowSectionProps] = useState(false);
  const [answerKeyText, setAnswerKeyText] = useState('');

  // Inline / Floating Images
  const [inlineImages, setInlineImages] = useState<Record<string, FloatingImage>>({});

  // Blueprint & Modals State
  const [isBlueprintModalOpen, setIsBlueprintModalOpen] = useState(false);
  const [customBlueprints, setCustomBlueprints] = useState<BlueprintStarter[]>(
    getSavedCustomBlueprints,
  );
  const [newBlueprintName, setNewBlueprintName] = useState('');

  // AI Modal State
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [aiMode, setAiMode] = useState<'auto-blueprint' | 'active-section'>('auto-blueprint');
  const [aiSourceType, setAiSourceType] = useState<'text' | 'file'>('text');
  const [aiInput, setAiInput] = useState('');
  const [aiInstructions, setAiInstructions] = useState('');
  const [aiUseExistingBlueprint, setAiUseExistingBlueprint] = useState(false);
  const [aiImageBase64, setAiImageBase64] = useState('');
  const [aiImageMimeType, setAiImageMimeType] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

  // Paste Whole Paper Modal State
  const [isPastePaperOpen, setIsPastePaperOpen] = useState(false);
  const [fullPaperRawText, setFullPaperRawText] = useState('');

  // AI Provider Keys
  const [activeAiModel, setActiveAiModel] = useState<string>(
    () => localStorage.getItem('jy_active_ai_model') || 'gemini',
  );
  const [geminiApiKey, setGeminiApiKey] = useState<string>(
    () => localStorage.getItem('jy_gemini_api_key') || '',
  );
  const [claudeApiKey, setClaudeApiKey] = useState<string>(
    () => localStorage.getItem('jy_claude_api_key') || '',
  );
  const [chatgptApiKey, setChatgptApiKey] = useState<string>(
    () => localStorage.getItem('jy_chatgpt_api_key') || '',
  );
  const [deepseekApiKey, setDeepseekApiKey] = useState<string>(
    () => localStorage.getItem('jy_deepseek_api_key') || '',
  );

  // Master Bank Picker Modal
  const [isBankModalOpen, setIsBankModalOpen] = useState(false);
  const [bankQuestions, setBankQuestions] = useState<any[]>([]);
  const [bankLoading, setBankLoading] = useState(false);
  const [bankSearch, setBankSearch] = useState('');
  const [bankSubjectFilter, setBankSubjectFilter] = useState('ALL');

  // Answer Key Modal & Add Section Popover
  const [isAnswerKeyOpen, setIsAnswerKeyOpen] = useState(false);
  const [isAddSectionOpen, setIsAddSectionOpen] = useState(false);

  // UI Resizer & Zoom
  const [previewZoom, setPreviewZoom] = useState(0.76);
  const [leftWidth, setLeftWidth] = useState(49);
  const isDragging = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeSection = useMemo(
    () => sections.find((s) => s.id === activeSectionId) || sections[0],
    [sections, activeSectionId],
  );

  const computedTotalMarks = useMemo(
    () => calculatePaperTotalMarks(sections),
    [sections],
  );

  const activeQuestionCards: QuestionItem[] = useMemo(() => {
    if (!activeSection) return [];
    const fallbackKind = inferQuestionKindFromSectionType(activeSection.sectionType);
    return parseContentToQuestionItems(
      activeSection.content,
      fallbackKind,
      activeSection.marksPerQuestion || '1',
    );
  }, [activeSection]);

  // Compute starting question number for the active section (matches LiveLatexPreview!)
  const activeSectionStartNum = useMemo(() => {
    if (!activeSection || activeSection.numberingMode !== 'continue') return 1;
    let count = 0;
    for (const sec of sections) {
      if (sec.id === activeSection.id) break;
      const items = parseContentToQuestionItems(
        sec.content,
        inferQuestionKindFromSectionType(sec.sectionType),
        sec.marksPerQuestion || '1',
      );
      count += items.length;
    }
    return count + 1;
  }, [sections, activeSection]);

  // Fetch school logo automatically if none stored locally
  useEffect(() => {
    if (logoBase64) return;
    api
      .get('/api/settings')
      .then((res) => {
        const s = res.data?.data ?? res.data;
        if (s?.logoUrl) setLogoBase64(s.logoUrl);
      })
      .catch(() => {});
  }, [logoBase64]);

  // Split-pane drag listener
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging.current) return;
      const pct = (e.clientX / window.innerWidth) * 100;
      if (pct >= 30 && pct <= 70) setLeftWidth(pct);
    };
    const handleMouseUp = () => {
      if (isDragging.current) {
        isDragging.current = false;
        document.body.style.cursor = 'default';
        document.body.style.userSelect = 'auto';
      }
    };
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  // Load existing paper by ?id=...
  useEffect(() => {
    if (!paperId) return;
    const loadPaper = async () => {
      try {
        toast.loading('Loading saved paper...', { id: 'load-qpg' });
        const res = await api.get(`/api/generated-papers/${paperId}`);
        const p = res.data;
        setExamName(p.examName || 'EXAMINATION');
        setExamSubject(p.examSubject || 'General');
        setExamDate(p.examDate || '');
        setTime(p.time || '3 Hours');
        let loadedInst = p.instructions || '';
        if (typeof loadedInst === 'string' && loadedInst.trim().startsWith('[')) {
          try {
            const arr = JSON.parse(loadedInst);
            if (Array.isArray(arr)) loadedInst = arr.join('\n');
          } catch {
            // keep string
          }
        }
        setInstructions(loadedInst);
        if (p.examClass) setExamClass(p.examClass);

        const raw: string = p.content || '';
        const jsonMatch = raw.match(/^<!--BOARD_EXAM_JSON:([\s\S]*?)-->$/);
        if (jsonMatch) {
          try {
            const parsed = JSON.parse(jsonMatch[1]);
            if (Array.isArray(parsed.sections) && parsed.sections.length > 0) {
              setSections(parsed.sections);
              setActiveSectionId(parsed.sections[0].id);
            } else if (parsed.text) {
              setSections([
                {
                  id: 'sec-imported',
                  name: 'SECTION - I',
                  instructions: 'Answer all questions.',
                  marksPerQuestion: '1',
                  totalQuestions: '10',
                  layout: '1-col',
                  numberingMode: 'restart',
                  marksMode: 'per-question',
                  content: parsed.text,
                },
              ]);
              setActiveSectionId('sec-imported');
            }
            if (parsed.inlineImages) setInlineImages(parsed.inlineImages);
            if (parsed.examClass) setExamClass(parsed.examClass);
            if (parsed.maxMarks) setMaxMarks(String(parsed.maxMarks));
            if (parsed.answerKey) setAnswerKeyText(parsed.answerKey);
            if (parsed.fontSize) setFontSize(parsed.fontSize);
            if (parsed.questionSpacing) setQuestionSpacing(parsed.questionSpacing);
            if (typeof parsed.showPageBorder === 'boolean') {
              setShowPageBorder(parsed.showPageBorder);
            }
          } catch (err) {
            console.error('Failed to parse BOARD_EXAM_JSON:', err);
          }
        }
        toast.success('Paper loaded!', { id: 'load-qpg' });
      } catch {
        toast.error('Failed to load paper.', { id: 'load-qpg' });
      }
    };
    loadPaper();
  }, [paperId]);

  const updateActiveSection = (updates: Partial<PaperSection>) => {
    if (!activeSection) return;
    setSections((prev) =>
      prev.map((s) => (s.id === activeSection.id ? { ...s, ...updates } : s)),
    );
  };

  const commitQuestionCards = (cards: QuestionItem[]) => {
    if (!activeSection) return;
    const serialized = serializeQuestionItems(cards, activeSection.marksPerQuestion || '1');
    updateActiveSection({ content: serialized });
  };

  const handleAddVisualQuestion = (kind?: QuestionKind) => {
    if (!activeSection) return;
    const targetKind = kind || inferQuestionKindFromSectionType(activeSection.sectionType);
    const newQ = createEmptyQuestion(targetKind, activeSection.marksPerQuestion || '1');
    commitQuestionCards([...activeQuestionCards, newQ]);
  };

  const handleUpdateCard = (idx: number, updated: QuestionItem) => {
    const next = [...activeQuestionCards];
    next[idx] = updated;
    commitQuestionCards(next);
  };

  const handleMoveCard = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= activeQuestionCards.length) return;
    const next = [...activeQuestionCards];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    commitQuestionCards(next);
  };

  const handleDeleteCard = (idx: number) => {
    const next = activeQuestionCards.filter((_, i) => i !== idx);
    commitQuestionCards(next);
  };

  const handleAttachDiagramToCard = (idx: number, dataUrl: string) => {
    const id = `img_${Math.random().toString(36).substring(2, 8)}`;
    setInlineImages((prev) => ({
      ...prev,
      [id]: { dataUrl, x: 60, y: 80, width: 220, height: 160 },
    }));
    const current = activeQuestionCards[idx];
    handleUpdateCard(idx, {
      ...current,
      imageId: id,
      imageSize: current.imageSize || 'medium',
      diagramNote: undefined,
    });
    toast.success('Diagram attached to question!');
  };

  const handleAddSection = (typeId: SectionTypeId) => {
    const meta = SECTION_TYPE_META[typeId];
    const romanList = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
    const secRoman = romanList[sections.length] || String(sections.length + 1);
    const newId = `sec-${Date.now()}`;
    const newSec: PaperSection = {
      id: newId,
      name: `SECTION - ${secRoman} (${meta.shortLabel.toUpperCase()})`,
      sectionType: typeId,
      instructions: meta.defaultInstructions,
      totalQuestions: meta.defaultCount,
      attemptCount: meta.defaultCount,
      marksPerQuestion: meta.defaultMarks,
      layout: meta.defaultLayout,
      numberingMode: sections.length === 0 ? 'restart' : 'continue',
      marksMode: 'uniform',
      content: meta.sampleSnippet,
    };
    setSections((prev) => [...prev, newSec]);
    setActiveSectionId(newId);
    setIsAddSectionOpen(false);
    toast.success(`Added ${meta.label}!`);
  };

  const handleMoveSection = (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= sections.length) return;
    const copy = [...sections];
    const [moved] = copy.splice(index, 1);
    copy.splice(targetIdx, 0, moved);
    setSections(copy);
  };

  const handleDuplicateSection = (sec: PaperSection) => {
    const newId = `sec-${Date.now()}`;
    const copy: PaperSection = { ...sec, id: newId, name: `${sec.name} (Copy)` };
    setSections((prev) => [...prev, copy]);
    setActiveSectionId(newId);
    toast.success('Section duplicated!');
  };

  const handleApplyBlueprint = (bp: BlueprintStarter) => {
    if (
      sections.some((s) => s.content.trim().length > 0) &&
      !window.confirm(`Load "${bp.name}" blueprint? This will replace your current sections.`)
    ) {
      return;
    }
    const clonedSections = bp.sections.map((s, idx) => ({
      ...s,
      id: `sec-${Date.now()}-${idx}`,
    }));
    setExamName(bp.examName);
    setMaxMarks(bp.maxMarks);
    setTime(bp.time);
    setInstructions(bp.instructions);
    setSections(clonedSections);
    setActiveSectionId(clonedSections[0]?.id || '');
    setIsBlueprintModalOpen(false);
    toast.success(`Loaded template: ${bp.name}`);
  };

  const handleSaveCustomBlueprint = () => {
    const trimmed = newBlueprintName.trim();
    if (!trimmed) {
      toast.error('Please enter a name for this blueprint.');
      return;
    }
    const bp: BlueprintStarter = {
      id: `custom-${Date.now()}`,
      name: trimmed,
      badge: `${computedTotalMarks}M`,
      examName,
      maxMarks: String(computedTotalMarks || maxMarks),
      time,
      instructions,
      sections: sections.map((s) => ({ ...s })),
    };
    const next = [bp, ...customBlueprints];
    setCustomBlueprints(next);
    localStorage.setItem(CUSTOM_BLUEPRINTS_KEY, JSON.stringify(next));
    setNewBlueprintName('');
    toast.success(`Saved "${trimmed}" blueprint!`);
  };

  const handleDeleteCustomBlueprint = (id: string) => {
    const next = customBlueprints.filter((b) => b.id !== id);
    setCustomBlueprints(next);
    localStorage.setItem(CUSTOM_BLUEPRINTS_KEY, JSON.stringify(next));
    toast.success('Blueprint deleted.');
  };

  const autoFormatRawText = () => {
    if (!activeSection) return;
    const lines = activeSection.content.split('\n');
    const formatted: string[] = [];
    for (let i = 0; i < lines.length; i++) {
      let line = lines[i].trim();
      if (!line) {
        formatted.push('');
        continue;
      }
      const optionRegex = /\b([a-dA-D])[\)\.]\s+/g;
      if (line.match(optionRegex) && (line.match(optionRegex)?.length ?? 0) > 1) {
        line = line
          .replace(/\b([a-dA-D])[\)\.]\s+/g, (_, letter) => `\n(${letter.toUpperCase()}) `)
          .trim();
      }
      line = line.replace(/^\(?([a-dA-D])[\)\.]\s+/i, (_, letter) => `(${letter.toUpperCase()}) `);
      if (/^\d+[\.\)]\s/.test(line)) {
        if (formatted.length > 0 && formatted[formatted.length - 1] !== '') {
          formatted.push('');
        }
        line = line.replace(/^(\d+)[\.\)]\s/, '$1. ');
      }
      formatted.push(line);
    }
    updateActiveSection({ content: formatted.join('\n') });
    toast.success('Formatted section questions!');
  };

  const handlePrintElement = (elementId: string, docTitle: string) => {
    const paperEl = document.getElementById(elementId);
    if (!paperEl) {
      window.print();
      return;
    }

    const cloneEl = paperEl.cloneNode(true) as HTMLElement;
    cloneEl.classList.remove('shadow-2xl', 'min-h-[297mm]', 'w-[210mm]');
    cloneEl.style.boxShadow = 'none';
    cloneEl.style.minHeight = '0';
    cloneEl.style.width = '210mm';

    const oldIframe = document.getElementById('qpg-print-iframe');
    if (oldIframe) oldIframe.remove();

    const iframe = document.createElement('iframe');
    iframe.id = 'qpg-print-iframe';
    iframe.style.cssText =
      'position:fixed;top:0;left:0;width:210mm;height:100vh;border:0;opacity:0;pointer-events:none;z-index:-9999;';
    document.body.appendChild(iframe);

    const printDoc = iframe.contentDocument!;
    const styleLinks = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
      .map((n) => n.outerHTML)
      .join('\n');

    printDoc.open();
    printDoc.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="color-scheme" content="light" />
  <title>${docTitle}</title>
  ${styleLinks}
  <style>
    @page { size: A4 portrait; margin: 10mm 0; }
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      background: #ffffff !important;
      color: #000000 !important;
      width: 210mm !important;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    #${elementId} {
      transform: none !important;
      zoom: 1 !important;
      width: 210mm !important;
      max-width: 210mm !important;
      min-height: 0 !important;
      margin: 0 auto !important;
      box-shadow: none !important;
    }
    .question-block { break-inside: avoid !important; page-break-inside: avoid !important; }
  </style>
</head>
<body>${cloneEl.outerHTML}</body>
</html>`);
    printDoc.close();

    setTimeout(async () => {
      if (printDoc.fonts) {
        try {
          await printDoc.fonts.ready;
        } catch {
          // ignore
        }
      }
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => iframe.remove(), 2500);
    }, 500);
  };

  const serializePaperContent = (): string => {
    const payload = {
      sections,
      inlineImages,
      examClass,
      maxMarks: String(computedTotalMarks || maxMarks),
      answerKey: answerKeyText,
      fontSize,
      questionSpacing,
      showPageBorder,
    };
    return '<!--BOARD_EXAM_JSON:' + JSON.stringify(payload) + '-->';
  };

  const handleSave = async () => {
    let finalExamName = examName;
    if (!paperId) {
      const userTitle = window.prompt('Enter a Title/Name for this Question Paper:', examName);
      if (userTitle === null) return;
      if (userTitle.trim()) {
        finalExamName = userTitle.trim();
        setExamName(finalExamName);
      }
    }

    setIsSaving(true);
    toast.loading(paperId ? 'Updating paper...' : 'Saving paper...', { id: 'save-qpg' });
    try {
      const payload = {
        examName: finalExamName,
        examSubject,
        examClass,
        examDate,
        time,
        instructions,
        content: serializePaperContent(),
      };
      if (paperId) {
        await api.put(`/api/generated-papers/${paperId}`, payload);
        toast.success('Paper updated successfully!', { id: 'save-qpg' });
      } else {
        const res = await api.post('/api/generated-papers', payload);
        toast.success('Paper saved to Saved Papers!', { id: 'save-qpg' });
        navigate(`/question-bank/navodaya-generator?id=${res.data.id}`, { replace: true });
      }
    } catch {
      toast.error('Failed to save paper.', { id: 'save-qpg' });
    } finally {
      setIsSaving(false);
    }
  };

  // AI handlers
  const handleAiPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const blob = items[i].getAsFile();
        if (blob) {
          const reader = new FileReader();
          reader.onload = (ev) => {
            const result = ev.target?.result as string;
            const [prefix, base64] = result.split(',');
            const mime = prefix.split(':')[1]?.split(';')[0] || 'image/png';
            setAiImageBase64(base64);
            setAiImageMimeType(mime);
            toast.success('Pattern / syllabus image pasted!');
          };
          reader.readAsDataURL(blob);
        }
      }
    }
  };

  const handleAiFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      toast.error('File too large! Max 15MB.');
      return;
    }

    const ext = '.' + (file.name.split('.').pop()?.toLowerCase() || '');
    if (ext === '.doc') {
      toast.error('Old .doc files are not supported. Save as .docx first.');
      return;
    }

    if (ext === '.docx') {
      const toastId = toast.loading('Extracting questions from Word document...');
      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('subject', examSubject);
        if (activeAiModel === 'gemini' && geminiApiKey) formData.append('apiKey', geminiApiKey);

        const response = await api.post('/api/questions/import-docx', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 120000,
        });
        const questions = response.data.questions || [];
        if (questions.length === 0) {
          toast.error('No questions found in document.', { id: toastId });
          return;
        }
        const extractedCards: QuestionItem[] = questions.map((q: any, idx: number) => ({
          id: `docx_${Date.now()}_${idx}`,
          kind: q.optionA ? 'MCQ' : 'DESCRIPTIVE',
          marks: String(q.marks || activeSection?.marksPerQuestion || '1'),
          text: q.questionText || '',
          optionA: q.optionA || undefined,
          optionB: q.optionB || undefined,
          optionC: q.optionC || undefined,
          optionD: q.optionD || undefined,
        }));
        commitQuestionCards([...activeQuestionCards, ...extractedCards]);
        toast.success(`Inserted ${extractedCards.length} questions from Word!`, { id: toastId });
        setIsAiModalOpen(false);
      } catch (err: any) {
        toast.error(err?.response?.data?.message || 'DOCX extraction failed.', { id: toastId });
      }
      return;
    }

    if (['.tex', '.txt', '.csv', '.md'].includes(ext) || file.type.startsWith('text/')) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        setAiInput((ev.target?.result as string) || '');
        setAiSourceType('text');
        toast.success(`${file.name} loaded as text!`);
      };
      reader.readAsText(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      const [prefix, base64] = result.split(',');
      const mime = prefix.split(':')[1]?.split(';')[0] || 'image/jpeg';
      setAiImageBase64(base64);
      setAiImageMimeType(mime);
      setAiSourceType('text');
      toast.success(`${file.name} attached for AI!`);
    };
    reader.readAsDataURL(file);
  };

  const getSelectedApiKey = () => {
    if (activeAiModel === 'gemini') return geminiApiKey || undefined;
    if (activeAiModel === 'claude') return claudeApiKey || undefined;
    if (activeAiModel === 'chatgpt') return chatgptApiKey || undefined;
    if (activeAiModel === 'deepseek') return deepseekApiKey || undefined;
    return undefined;
  };

  const handleAiGenerate = async () => {
    if (!aiInput.trim() && !aiInstructions.trim() && !aiImageBase64 && !aiUseExistingBlueprint) {
      toast.error('Please enter syllabus/topics or attach an image.');
      return;
    }

    setIsGenerating(true);
    toast.loading(
      aiMode === 'auto-blueprint'
        ? 'AI is creating your full multi-section question paper...'
        : `AI is generating questions for ${activeSection?.name || 'section'}...`,
      { id: 'ai-qpg' },
    );

    try {
      const combinedPrompt = [aiInstructions.trim(), aiInput.trim()].filter(Boolean).join('\n\n');
      const payload: any = {
        promptText: combinedPrompt,
        subject: examSubject,
        examClass,
        totalMarks: maxMarks || '80',
        mode: aiMode,
        provider: activeAiModel,
        apiKey: getSelectedApiKey(),
      };

      if (aiMode === 'auto-blueprint' && aiUseExistingBlueprint) {
        payload.sectionsBlueprint = sections.map((s) => ({
          name: s.name,
          sectionType: s.sectionType || 'MIXED',
          instructions: s.instructions,
          totalQuestions: s.totalQuestions,
          attemptCount: s.attemptCount || s.totalQuestions,
          marksPerQuestion: s.marksPerQuestion,
          layout: s.layout || '1-col',
          numberingMode: s.numberingMode || 'continue',
        }));
      }

      if (aiMode === 'active-section' && activeSection) {
        payload.activeSection = {
          name: activeSection.name,
          sectionType: activeSection.sectionType || 'MIXED',
          instructions: activeSection.instructions,
          totalQuestions: activeSection.totalQuestions,
          attemptCount: activeSection.attemptCount || activeSection.totalQuestions,
          marksPerQuestion: activeSection.marksPerQuestion,
        };
      }

      if (aiImageBase64) {
        payload.imageBase64 = aiImageBase64;
        payload.imageMimeType = aiImageMimeType;
      }

      const res = await api.post('/api/questions/generate-academic-paper', payload, {
        timeout: 180000,
      });
      const data = res.data;

      if (aiMode === 'active-section') {
        const nextText = (data.content || '').trim();
        if (!nextText) throw new Error('AI returned empty section content.');
        const current = (activeSection?.content || '').trim();
        updateActiveSection({ content: current ? `${current}\n\n${nextText}` : nextText });
        if (data.answerKey) {
          setAnswerKeyText((prev) =>
            prev ? `${prev}\n\n--- ${activeSection?.name} ---\n${data.answerKey}` : data.answerKey,
          );
        }
        toast.success(`Questions added to ${activeSection?.name || 'section'}!`, { id: 'ai-qpg' });
      } else {
        if (!Array.isArray(data.sections) || data.sections.length === 0) {
          throw new Error('AI did not return valid sections.');
        }
        const generatedSections: PaperSection[] = data.sections.map((s: any, idx: number) => ({
          id: `sec-ai-${Date.now()}-${idx}`,
          name: s.name || `SECTION - ${idx + 1}`,
          sectionType: s.sectionType || 'MIXED',
          instructions: s.instructions || 'Answer all questions.',
          marksPerQuestion: String(s.marksPerQuestion || '1'),
          totalQuestions: String(s.totalQuestions || '5'),
          attemptCount: String(s.attemptCount || s.totalQuestions || '5'),
          layout: s.layout === '2-col' ? '2-col' : '1-col',
          numberingMode: idx === 0 ? 'restart' : s.numberingMode || 'continue',
          marksMode: s.marksMode || 'uniform',
          content: s.content || '',
        }));

        setSections(generatedSections);
        setActiveSectionId(generatedSections[0].id);
        if (data.examName) setExamName(data.examName);
        if (data.maxMarks) setMaxMarks(String(data.maxMarks));
        if (data.time) setTime(data.time);
        if (data.instructions) setInstructions(data.instructions);
        if (data.answerKey) setAnswerKeyText(data.answerKey);

        toast.success(
          `Generated ${generatedSections.length} sections (${data.maxMarks || maxMarks}M) + Answer Key!`,
          { id: 'ai-qpg' },
        );
      }

      setAiImageBase64('');
      setAiImageMimeType('');
      setIsAiModalOpen(false);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'AI generation failed.', {
        id: 'ai-qpg',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleInstantPasteBuild = () => {
    if (!fullPaperRawText.trim()) {
      toast.error('Please paste your full question paper text first.');
      return;
    }
    const { sections: parsedSections, detectedTotalMarks } =
      parseFullPaperTextToSections(fullPaperRawText);
    if (parsedSections.length === 0) {
      toast.error('Could not detect any questions. Try adding "SECTION - A" or numbered lines "1. ".');
      return;
    }
    setSections(parsedSections);
    setActiveSectionId(parsedSections[0].id);
    if (detectedTotalMarks > 0) setMaxMarks(String(detectedTotalMarks));
    setIsPastePaperOpen(false);
    toast.success(
      `Built complete ${parsedSections.length}-section paper (${detectedTotalMarks} Marks) in 1 click!`,
    );
  };

  const handleAiParseWholePaper = async () => {
    if (!fullPaperRawText.trim()) {
      toast.error('Please paste your raw paper text first.');
      return;
    }
    setIsGenerating(true);
    toast.loading('AI is structuring your full paper into sections...', { id: 'ai-parse-full' });
    try {
      const res = await api.post(
        '/api/questions/generate-academic-paper',
        {
          mode: 'parse-pasted-paper',
          promptText: fullPaperRawText,
          subject: examSubject,
          examClass,
          totalMarks: maxMarks || '80',
          provider: activeAiModel,
          apiKey: getSelectedApiKey(),
        },
        { timeout: 180000 },
      );
      const data = res.data;
      if (!Array.isArray(data.sections) || data.sections.length === 0) {
        throw new Error('Could not structure paper sections.');
      }
      const generatedSections: PaperSection[] = data.sections.map((s: any, idx: number) => ({
        id: `sec-ai-parse-${Date.now()}-${idx}`,
        name: s.name || `SECTION - ${idx + 1}`,
        sectionType: s.sectionType || 'MIXED',
        instructions: s.instructions || 'Answer all questions.',
        marksPerQuestion: String(s.marksPerQuestion || '1'),
        totalQuestions: String(s.totalQuestions || '5'),
        attemptCount: String(s.attemptCount || s.totalQuestions || '5'),
        layout: s.layout === '2-col' ? '2-col' : '1-col',
        numberingMode: idx === 0 ? 'restart' : s.numberingMode || 'continue',
        marksMode: s.marksMode || 'uniform',
        content: s.content || '',
      }));
      setSections(generatedSections);
      setActiveSectionId(generatedSections[0].id);
      if (data.examName) setExamName(data.examName);
      if (data.maxMarks) setMaxMarks(String(data.maxMarks));
      if (data.time) setTime(data.time);
      if (data.instructions) setInstructions(data.instructions);
      if (data.answerKey) setAnswerKeyText(data.answerKey);
      setIsPastePaperOpen(false);
      toast.success(`Structured complete ${generatedSections.length}-section paper!`, {
        id: 'ai-parse-full',
      });
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'AI structuring failed.', {
        id: 'ai-parse-full',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  // Master Bank Picker
  const openMasterBank = async () => {
    setIsBankModalOpen(true);
    setBankLoading(true);
    try {
      const res = await api.get('/api/master-questions?limit=100');
      const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
      setBankQuestions(list);
    } catch {
      toast.error('Failed to load Master Question Bank.');
    } finally {
      setBankLoading(false);
    }
  };

  const insertMasterQuestion = (q: any) => {
    let optionsObj: Record<string, string> = {};
    if (q.options) {
      if (typeof q.options === 'string') {
        try {
          optionsObj = JSON.parse(q.options);
        } catch {
          optionsObj = {};
        }
      } else if (typeof q.options === 'object') {
        optionsObj = q.options;
      }
    }
    const optA = q.optionA || optionsObj.A || optionsObj.a;
    const optB = q.optionB || optionsObj.B || optionsObj.b;
    const optC = q.optionC || optionsObj.C || optionsObj.c;
    const optD = q.optionD || optionsObj.D || optionsObj.d;

    const card: QuestionItem = {
      id: `bank_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      kind: optA && optB ? 'MCQ' : 'DESCRIPTIVE',
      marks: String(q.marks || activeSection?.marksPerQuestion || '1'),
      text: q.questionText || '',
      optionA: optA,
      optionB: optB,
      optionC: optC,
      optionD: optD,
    };
    commitQuestionCards([...activeQuestionCards, card]);
    toast.success('Added question to section!');
  };

  const filteredBankQuestions = useMemo(() => {
    return bankQuestions.filter((q) => {
      const matchesSub =
        bankSubjectFilter === 'ALL' ||
        (q.subjectName || q.subject?.name || '')
          .toLowerCase()
          .includes(bankSubjectFilter.toLowerCase());
      const matchesSearch =
        !bankSearch.trim() ||
        (q.questionText || '').toLowerCase().includes(bankSearch.toLowerCase()) ||
        (q.chapterName || '').toLowerCase().includes(bankSearch.toLowerCase());
      return matchesSub && matchesSearch;
    });
  }, [bankQuestions, bankSubjectFilter, bankSearch]);

  const marksTarget = Number(maxMarks || 0);
  const marksMatched = marksTarget > 0 && computedTotalMarks === marksTarget;

  return (
    <div
      ref={containerRef}
      className="flex flex-col h-full bg-[#F4F7FC] print:block"
      style={{ minHeight: 'calc(100vh - 64px)' }}
    >
      <PageHeader
        title="Question Paper Generator"
        icon={<FileText className="w-5 h-5 text-white" />}
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold border shadow-sm ${
                marksMatched
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>
                Total: {computedTotalMarks} / {maxMarks || '?'} Marks
              </span>
            </div>

            <button
              type="button"
              onClick={() => setIsBlueprintModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-bold backdrop-blur-sm transition-all cursor-pointer"
            >
              <LayoutTemplate className="w-4 h-4" />
              <span>Templates ({sections.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setIsAiModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#5B21B6] hover:bg-[#F5F3FF] text-xs font-extrabold shadow-md transition-all cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>AI Auto-Build</span>
            </button>
          </div>
        }
      />

      {/* Clean Action Bar */}
      <div className="bg-white border-b border-[#DDD7F3] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 print:hidden shadow-sm z-10">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/question-bank')}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors cursor-pointer"
            title="Back to Question Bank Hub"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <select
            value={examClass}
            onChange={(e) => {
              setExamClass(e.target.value);
              localStorage.setItem('qpg_exam_class', e.target.value);
            }}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs font-bold text-slate-700 focus:outline-none focus:border-indigo-500"
          >
            {CLASS_OPTIONS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={examSubject}
            onChange={(e) => {
              setExamSubject(e.target.value);
              localStorage.setItem('qpg_exam_subject', e.target.value);
            }}
            className="px-2.5 py-1.5 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs font-bold text-slate-700 focus:outline-none focus:border-indigo-500"
          >
            {SUBJECT_OPTIONS.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>

          <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs">
            <span className="text-slate-400 font-bold">Max:</span>
            <input
              type="text"
              value={maxMarks}
              onChange={(e) => {
                setMaxMarks(e.target.value);
                localStorage.setItem('qpg_max_marks', e.target.value);
              }}
              className="w-9 bg-transparent font-extrabold text-indigo-700 text-center focus:outline-none"
            />
            <span className="text-slate-500 font-bold">M</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openMasterBank}
            className="px-3 py-1.5 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Database className="w-3.5 h-3.5" />
            <span>Master Bank</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAnswerKeyOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Key className="w-3.5 h-3.5" />
            <span>Answer Key</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/question-bank/saved-papers')}
            className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Saved</span>
          </button>

          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            className="px-3 py-1.5 bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Paper Setup</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="px-3.5 py-1.5 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 text-xs font-bold flex items-center gap-1.5 disabled:opacity-60 shadow-sm cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSaving ? 'Saving...' : paperId ? 'Update' : 'Save'}</span>
          </button>

          <button
            type="button"
            onClick={() => handlePrintElement('a4-preview-paper', `${examName} - ${examSubject}`)}
            className="px-3.5 py-1.5 bg-gradient-to-r from-[#5B21B6] to-[#4F46E5] text-white rounded-xl hover:shadow-md text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print A4</span>
          </button>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="flex-1 flex overflow-hidden print:overflow-visible h-[calc(100vh-132px)] print:h-auto print:block">
        {/* Left Pane: Visual Paper Builder */}
        <div
          style={{ width: `${leftWidth}%` }}
          className="p-4 overflow-y-auto border-r border-slate-200 bg-[#F8FAFC] print:hidden custom-scrollbar flex flex-col gap-3"
        >
          {/* Prominent 1-Click Whole Paper Launcher */}
          <div className="rounded-2xl bg-gradient-to-r from-[#EEF2FF] via-[#F5F3FF] to-[#FFFBEB] border border-indigo-200 p-3 shadow-sm flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-extrabold text-indigo-950 flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-amber-500 fill-amber-400" />
                <span>Build Entire 80M / 100M Paper in One Shot</span>
              </div>
              <p className="text-[11px] font-medium text-slate-600">
                No need to type question by question — generate or paste the whole paper at once!
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setAiMode('auto-blueprint');
                  setIsAiModalOpen(true);
                }}
                className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#4F46E5] text-white text-xs font-extrabold shadow-sm hover:shadow-md flex items-center gap-1.5 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>AI Full Paper (1-Click)</span>
              </button>
              <button
                type="button"
                onClick={() => setIsPastePaperOpen(true)}
                className="px-3 py-1.5 rounded-xl bg-white hover:bg-amber-50 text-amber-900 border border-amber-300 text-xs font-extrabold shadow-sm flex items-center gap-1.5 cursor-pointer"
              >
                <ClipboardPaste className="w-3.5 h-3.5 text-amber-600" />
                <span>Paste Full Paper</span>
              </button>
            </div>
          </div>

          {/* Wrapping Section Pills (All Sections Always Visible!) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-sm space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                Paper Sections ({sections.length})
              </span>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsAddSectionOpen(!isAddSectionOpen)}
                  className="px-3 py-1 rounded-xl text-xs font-extrabold bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Section</span>
                </button>

                {isAddSectionOpen && (
                  <div className="absolute right-0 mt-1.5 w-64 bg-white rounded-2xl border border-slate-200 shadow-xl p-2 z-50 space-y-1">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-2 py-1">
                      Select Section Type
                    </div>
                    {(Object.keys(SECTION_TYPE_META) as SectionTypeId[]).map((tid) => {
                      const meta = SECTION_TYPE_META[tid];
                      return (
                        <button
                          key={tid}
                          type="button"
                          onClick={() => handleAddSection(tid)}
                          className="w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-indigo-50 text-xs font-bold text-slate-700 flex items-center justify-between cursor-pointer"
                        >
                          <span>{meta.label}</span>
                          <span className={`px-1.5 py-0.5 rounded text-[10px] border ${meta.badgeClass}`}>
                            {meta.defaultMarks}M
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {sections.map((sec, idx) => {
                const secMarks = calculateSectionMarks(sec);
                const isActive = sec.id === activeSection?.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => setActiveSectionId(sec.id)}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer ${
                      isActive
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-800 ring-2 ring-indigo-500/15'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <span className="truncate max-w-[165px]">
                      {sec.name || `Section ${idx + 1}`}
                    </span>
                    {secMarks > 0 && (
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold ${
                          isActive
                            ? 'bg-indigo-600 text-white'
                            : 'bg-white text-slate-700 border border-slate-200'
                        }`}
                      >
                        {secMarks}M
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Section Compact Header + Collapsible Settings */}
          {activeSection && (
            <div className="bg-white rounded-2xl border border-indigo-200/80 p-3 shadow-sm space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-extrabold text-indigo-950 truncate">
                    {activeSection.name}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500 truncate">
                    {activeQuestionCards.length} question(s) added •{' '}
                    {activeSection.layout === '2-col' ? '2-Column' : '1-Column'} •{' '}
                    {calculateSectionMarks(activeSection)} Marks
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      updateActiveSection({
                        layout: activeSection.layout === '2-col' ? '1-col' : '2-col',
                      })
                    }
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold cursor-pointer"
                    title="Toggle 1-Column / 2-Column layout for this section"
                  >
                    {activeSection.layout === '2-col' ? '2-Col' : '1-Col'}
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowSectionProps(!showSectionProps)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border flex items-center gap-1 cursor-pointer ${
                      showSectionProps
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100'
                    }`}
                  >
                    <SlidersHorizontal className="w-3 h-3" />
                    <span>Edit Section</span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setEditorViewMode(editorViewMode === 'cards' ? 'raw' : 'cards')
                    }
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    title="Switch between Visual Cards and Bulk Text mode"
                  >
                    {editorViewMode === 'cards' ? (
                      <>
                        <Code2 className="w-3 h-3" />
                        <span>Bulk Text</span>
                      </>
                    ) : (
                      <>
                        <LayoutGrid className="w-3 h-3" />
                        <span>Visual Cards</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {showSectionProps && (
                <div className="pt-2.5 border-t border-slate-100 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={activeSection.name}
                      onChange={(e) => updateActiveSection({ name: e.target.value })}
                      className="flex-1 min-w-[180px] px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-800"
                      placeholder="Section Title"
                    />
                    {(() => {
                      const idx = sections.findIndex((s) => s.id === activeSection.id);
                      return (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={idx <= 0}
                            onClick={() => handleMoveSection(idx, -1)}
                            className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-40 cursor-pointer"
                            title="Move Section Earlier"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === sections.length - 1}
                            onClick={() => handleMoveSection(idx, 1)}
                            className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 disabled:opacity-40 cursor-pointer"
                            title="Move Section Later"
                          >
                            <ArrowRight className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDuplicateSection(activeSection)}
                            className="p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 cursor-pointer"
                            title="Duplicate Section"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (sections.length <= 1) {
                                toast.error('At least one section is required.');
                                return;
                              }
                              if (window.confirm(`Delete "${activeSection.name}"?`)) {
                                const next = sections.filter((s) => s.id !== activeSection.id);
                                setSections(next);
                                setActiveSectionId(next[0].id);
                              }
                            }}
                            className="p-1.5 rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100 cursor-pointer"
                            title="Delete Section"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })()}
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">
                        Default Question Type
                      </label>
                      <select
                        value={activeSection.sectionType || 'MIXED'}
                        onChange={(e) => {
                          const t = e.target.value as SectionTypeId;
                          updateActiveSection({
                            sectionType: t,
                            layout: SECTION_TYPE_META[t].defaultLayout,
                          });
                        }}
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700"
                      >
                        {(Object.keys(SECTION_TYPE_META) as SectionTypeId[]).map((tid) => (
                          <option key={tid} value={tid}>
                            {SECTION_TYPE_META[tid].label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">
                        Numbering
                      </label>
                      <select
                        value={activeSection.numberingMode || 'restart'}
                        onChange={(e) =>
                          updateActiveSection({
                            numberingMode: e.target.value as 'restart' | 'continue',
                          })
                        }
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700"
                      >
                        <option value="restart">Start 1, 2..</option>
                        <option value="continue">Continue</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">
                        Attempt Qs
                      </label>
                      <input
                        type="text"
                        value={activeSection.attemptCount ?? activeSection.totalQuestions}
                        onChange={(e) => updateActiveSection({ attemptCount: e.target.value })}
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-800"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">
                        Marks / Q
                      </label>
                      <input
                        type="text"
                        value={activeSection.marksPerQuestion}
                        onChange={(e) => updateActiveSection({ marksPerQuestion: e.target.value })}
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-800"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <select
                      value={activeSection.marksMode || 'uniform'}
                      onChange={(e) =>
                        updateActiveSection({
                          marksMode: e.target.value as 'uniform' | 'per-question' | 'none',
                        })
                      }
                      className="px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-indigo-700"
                    >
                      <option value="uniform">Marks: Attempt × Marks/Q</option>
                      <option value="per-question">Marks: Sum Each Card</option>
                      <option value="none">Marks: Hidden</option>
                    </select>
                    <input
                      type="text"
                      value={activeSection.instructions}
                      onChange={(e) => updateActiveSection({ instructions: e.target.value })}
                      className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
                      placeholder="Section Note / Instructions..."
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* VISUAL QUESTION CARDS OR BULK RAW MODE */}
          {activeSection && editorViewMode === 'cards' ? (
            <div className="space-y-3 pb-10">
              {activeQuestionCards.length === 0 ? (
                <div className="bg-white rounded-2xl border-2 border-dashed border-indigo-200 p-6 text-center space-y-3">
                  <div className="text-sm font-extrabold text-slate-700">
                    No questions in {activeSection.name} yet
                  </div>
                  <p className="text-xs text-slate-500">
                    Click any button below to add your first question visually, or let AI build this section:
                  </p>
                  <div className="flex flex-wrap justify-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleAddVisualQuestion('MCQ')}
                      className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-xs font-bold cursor-pointer"
                    >
                      + MCQ
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddVisualQuestion('ASSERTION_REASON')}
                      className="px-3 py-1.5 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 text-xs font-bold cursor-pointer"
                    >
                      + Assertion &amp; Reason
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddVisualQuestion('FILL_BLANKS')}
                      className="px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 text-xs font-bold cursor-pointer"
                    >
                      + Fill Blank
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddVisualQuestion('DESCRIPTIVE')}
                      className="px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-bold cursor-pointer"
                    >
                      + 2M / 4M Question
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddVisualQuestion('CHOICE_OR')}
                      className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold cursor-pointer"
                    >
                      + 8M (a OR b)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddVisualQuestion('DIAGRAM')}
                      className="px-3 py-1.5 rounded-xl bg-fuchsia-50 hover:bg-fuchsia-100 text-fuchsia-700 border border-fuchsia-200 text-xs font-bold cursor-pointer"
                    >
                      + Diagram Question
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddVisualQuestion('MATCH')}
                      className="px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-700 border border-teal-200 text-xs font-bold cursor-pointer"
                    >
                      + Match Table
                    </button>
                  </div>
                </div>
              ) : (
                activeQuestionCards.map((card, idx) => (
                  <QuestionCardItem
                    key={card.id}
                    item={card}
                    displayNumber={activeSectionStartNum + idx}
                    index={idx}
                    total={activeQuestionCards.length}
                    inlineImages={inlineImages}
                    onChange={(updated) => handleUpdateCard(idx, updated)}
                    onMove={(dir) => handleMoveCard(idx, dir)}
                    onDelete={() => handleDeleteCard(idx)}
                    onAttachImage={(dataUrl) => handleAttachDiagramToCard(idx, dataUrl)}
                  />
                ))
              )}

              {/* Quick Add Bottom Bar */}
              <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-sm flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleAddVisualQuestion()}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#4F46E5] text-white text-xs font-extrabold shadow-sm hover:shadow-md flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>
                    Add {SECTION_TYPE_META[(activeSection.sectionType as SectionTypeId) || 'MIXED']?.shortLabel || 'Question'}
                  </span>
                </button>

                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { k: 'MCQ', label: '+ MCQ' },
                      { k: 'ASSERTION_REASON', label: '+ A&R' },
                      { k: 'FILL_BLANKS', label: '+ Blank' },
                      { k: 'DESCRIPTIVE', label: '+ Descriptive' },
                      { k: 'CHOICE_OR', label: '+ (OR)' },
                      { k: 'MATCH', label: '+ Match' },
                      { k: 'DIAGRAM', label: '+ Diagram' },
                    ] as { k: QuestionKind; label: string }[]
                  ).map((btn) => (
                    <button
                      key={btn.k}
                      type="button"
                      onClick={() => handleAddVisualQuestion(btn.k)}
                      className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : activeSection ? (
            <div className="flex-1 flex flex-col gap-2">
              <div className="flex items-center justify-between bg-amber-50 border border-amber-200 rounded-xl px-3 py-2 text-xs text-amber-900">
                <span className="font-semibold">
                  Bulk Text Mode — Paste 10–20 questions at once, then click Visual Cards to edit individually.
                </span>
                <button
                  type="button"
                  onClick={autoFormatRawText}
                  className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-amber-800 font-bold flex items-center gap-1 cursor-pointer shrink-0"
                >
                  <Wand2 className="w-3 h-3" /> Auto-Format
                </button>
              </div>
              <textarea
                value={activeSection.content}
                onChange={(e) => updateActiveSection({ content: e.target.value })}
                className="flex-1 w-full rounded-2xl border border-slate-200 bg-white p-4 font-mono text-xs sm:text-sm leading-relaxed focus:outline-none focus:border-indigo-500 min-h-[340px]"
                placeholder="Paste raw questions here..."
              />
            </div>
          ) : null}
        </div>

        {/* Resizer Handle */}
        <div
          onMouseDown={() => {
            isDragging.current = true;
            document.body.style.cursor = 'col-resize';
            document.body.style.userSelect = 'none';
          }}
          className="w-1.5 bg-slate-200 hover:bg-indigo-400 cursor-col-resize transition-colors print:hidden"
          title="Drag to resize Editor / Preview"
        />

        {/* Right Pane: Publication-Grade A4 Preview */}
        <div
          style={{ width: `${100 - leftWidth}%` }}
          className="overflow-y-auto bg-[#E8EEF6] print:w-full print:bg-white custom-scrollbar flex flex-col relative print:overflow-visible print:block"
        >
          <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 py-2 flex justify-between items-center print:hidden">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
              Live A4 Board Paper Preview
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setPreviewZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(2))))}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs font-bold text-slate-700 w-11 text-center">
                {Math.round(previewZoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setPreviewZoom((z) => Math.min(1.25, Number((z + 0.1).toFixed(2))))}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!document.fullscreenElement) {
                    containerRef.current?.requestFullscreen().catch(() => {});
                  } else {
                    document.exitFullscreen().catch(() => {});
                  }
                }}
                className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer ml-1"
                title="Fullscreen"
              >
                <Maximize className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex justify-center p-6 print:p-0 print:block">
            <div
              style={{ zoom: previewZoom }}
              className="origin-top transition-transform print:!transform-none"
            >
              <LiveLatexPreview
                paperStyle="academic"
                sections={sections}
                examName={examName}
                examDate={examDate}
                examClass={examClass}
                examSubject={examSubject}
                realSubject={examSubject}
                logoBase64={logoBase64}
                maxMarks={String(computedTotalMarks || maxMarks)}
                time={time}
                instructions={instructions.split('\n').filter((i) => i.trim() !== '')}
                inlineImages={inlineImages}
                fontSize={fontSize}
                questionSpacing={questionSpacing}
                showPageBorder={showPageBorder}
                onImageUpdate={(id, updates) =>
                  setInlineImages((prev) => ({ ...prev, [id]: { ...prev[id], ...updates } }))
                }
                onImageDelete={(id) =>
                  setInlineImages((prev) => {
                    const copy = { ...prev };
                    delete copy[id];
                    return copy;
                  })
                }
              />
            </div>
          </div>
        </div>
      </div>

      {/* PASTE FULL PAPER MODAL */}
      {isPastePaperOpen && (
        <div className="fixed inset-0 z-[200] bg-[#2E1065]/35 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDD7F3] w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-[#D97706] to-[#F59E0B] text-white flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <ClipboardPaste className="w-5 h-5" />
                <div>
                  <h2 className="font-bold text-base">Paste Entire 80M / 100M Question Paper</h2>
                  <p className="text-xs text-amber-50">
                    Paste all sections &amp; questions together from Word, WhatsApp, PDF, or ChatGPT — builds the full paper at once!
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsPastePaperOpen(false)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 flex-1 overflow-y-auto space-y-3 custom-scrollbar">
              <textarea
                value={fullPaperRawText}
                onChange={(e) => setFullPaperRawText(e.target.value)}
                rows={14}
                className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white p-4 font-mono text-xs leading-relaxed focus:outline-none focus:border-amber-500"
                placeholder={`Paste your entire paper here! Example:\n\nSECTION - A (MCQs)\n1. What is the SI unit of force?\n(A) Joule\n(B) Newton\n(C) Watt\n(D) Pascal\n\nSECTION - B (2 Marks)\nAnswer all questions. (5 x 2 = 10M)\n2. Define photosynthesis. (2 Marks)\n\nSECTION - C (8 Marks)\n3. (a) Explain Ohm's Law.\nOR\n(b) Derive mirror formula. (8 Marks)`}
              />
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex flex-wrap justify-between items-center gap-2">
              <span className="text-[11px] font-semibold text-slate-500">
                Clean formatted text? Use Instant Build. Messy text? Use AI Clean &amp; Build.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={handleAiParseWholePaper}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#4F46E5] text-white text-xs font-bold shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>AI Clean &amp; Build</span>
                </button>
                <button
                  type="button"
                  onClick={handleInstantPasteBuild}
                  className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-extrabold shadow-sm flex items-center gap-1.5 cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>Instant Build (0.1s)</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* BLUEPRINTS MODAL */}
      {isBlueprintModalOpen && (
        <div className="fixed inset-0 z-[200] bg-[#2E1065]/35 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDD7F3] w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-[#5B21B6] to-[#4F46E5] text-white flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <LayoutTemplate className="w-5 h-5" />
                <div>
                  <h2 className="font-bold text-base">Exam Templates &amp; Saved Blueprints</h2>
                  <p className="text-xs text-violet-100">
                    Load an 80M / 50M / 40M pattern or save your current sections
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsBlueprintModalOpen(false)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 custom-scrollbar">
              <div className="bg-indigo-50/70 border border-indigo-200 rounded-xl p-4 space-y-2.5">
                <div className="text-xs font-extrabold uppercase tracking-wider text-indigo-800">
                  Save Current Layout as Reusable Template ({computedTotalMarks}M)
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newBlueprintName}
                    onChange={(e) => setNewBlueprintName(e.target.value)}
                    placeholder="e.g., 10th SSC Science 80M"
                    className="flex-1 px-3 py-2 rounded-xl border border-indigo-200 bg-white text-sm font-medium focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    onClick={handleSaveCustomBlueprint}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-sm cursor-pointer"
                  >
                    Save Blueprint
                  </button>
                </div>
              </div>

              {customBlueprints.length > 0 && (
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                    Your Saved Blueprints
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {customBlueprints.map((bp) => (
                      <div
                        key={bp.id}
                        className="p-3.5 rounded-xl border border-violet-200 bg-violet-50/40 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="font-bold text-sm text-slate-800 truncate">{bp.name}</div>
                          <div className="text-xs text-slate-500">
                            {bp.sections.length} Sections • {bp.maxMarks} Marks
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleApplyBlueprint(bp)}
                            className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 cursor-pointer"
                          >
                            Load
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomBlueprint(bp.id)}
                            className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                  Ready-to-Use Templates
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {BLUEPRINT_STARTERS.map((bp) => (
                    <button
                      key={bp.id}
                      type="button"
                      onClick={() => handleApplyBlueprint(bp)}
                      className="text-left p-4 rounded-xl border border-slate-200 hover:border-indigo-400 bg-white hover:bg-indigo-50/30 transition-all shadow-sm cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-sm text-slate-800">{bp.name}</span>
                        <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-700 text-[10px] font-extrabold">
                          {bp.badge}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        {bp.sections.length} section(s) • {bp.time}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AI AUTO-BUILD MODAL */}
      {isAiModalOpen && (
        <div className="fixed inset-0 z-[200] bg-[#2E1065]/35 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDD7F3] w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white flex justify-between items-center">
              <h2 className="font-bold text-base flex items-center gap-2">
                <Sparkles className="w-5 h-5" />
                <span>AI Question Paper Builder</span>
              </h2>
              <button
                type="button"
                onClick={() => setIsAiModalOpen(false)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto custom-scrollbar">
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setAiMode('auto-blueprint')}
                  className={`py-2 px-3 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                    aiMode === 'auto-blueprint'
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-600'
                  }`}
                >
                  Build Full Multi-Section Paper
                </button>
                <button
                  type="button"
                  onClick={() => setAiMode('active-section')}
                  className={`py-2 px-3 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
                    aiMode === 'active-section'
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-600'
                  }`}
                >
                  Fill Active Section ({activeSection?.name || 'Current'})
                </button>
              </div>

              {aiMode === 'auto-blueprint' && (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                    <span className="text-xs font-extrabold text-slate-700">Target Total Marks:</span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {['40', '50', '80', '100'].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => {
                            setMaxMarks(m);
                            localStorage.setItem('qpg_max_marks', m);
                          }}
                          className={`px-3 py-1 rounded-lg text-xs font-extrabold border cursor-pointer transition-all ${
                            maxMarks === m
                              ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-indigo-50'
                          }`}
                        >
                          {m} Marks
                        </button>
                      ))}
                      <input
                        type="text"
                        value={maxMarks}
                        onChange={(e) => setMaxMarks(e.target.value)}
                        className="w-14 px-2 py-1 rounded-lg border border-slate-200 bg-white text-xs font-extrabold text-center text-indigo-700"
                        placeholder="Marks"
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2.5 p-2.5 rounded-xl bg-indigo-50/60 border border-indigo-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={aiUseExistingBlueprint}
                      onChange={(e) => setAiUseExistingBlueprint(e.target.checked)}
                      className="w-4 h-4 text-indigo-600 rounded"
                    />
                    <span className="text-xs font-bold text-indigo-900">
                      Lock to my current {sections.length} section layout (leave unchecked to let AI auto-design a complete {maxMarks || '80'}M paper!)
                    </span>
                  </label>
                </div>
              )}

              <div className="flex gap-2 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setAiSourceType('text')}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    aiSourceType === 'text' ? 'bg-white shadow-sm text-indigo-700' : 'text-slate-600'
                  }`}
                >
                  📝 Syllabus / Topics / Image Paste
                </button>
                <button
                  type="button"
                  onClick={() => setAiSourceType('file')}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    aiSourceType === 'file' ? 'bg-white shadow-sm text-indigo-700' : 'text-slate-600'
                  }`}
                >
                  📄 Upload Photo / PDF / Word (.docx)
                </button>
              </div>

              {aiSourceType === 'text' ? (
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Chapters / Topics / Pattern Instructions (or paste photo with Ctrl+V)
                  </label>
                  <textarea
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    onPaste={handleAiPaste}
                    className="w-full rounded-xl border border-slate-200 p-3 text-sm h-32 resize-none focus:outline-none focus:border-indigo-500"
                    placeholder="Example: Class 10 Science 80M paper on Electricity, Light, Chemical Reactions. Include MCQs, Assertion-Reason, Fill Blanks, 2M, 4M diagram questions, and 8M with OR choices."
                  />
                  {aiImageBase64 && (
                    <div className="mt-2 relative inline-block">
                      <img
                        src={`data:${aiImageMimeType};base64,${aiImageBase64}`}
                        alt="Attached"
                        className="h-24 rounded-lg border border-slate-200 object-contain"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setAiImageBase64('');
                          setAiImageMimeType('');
                        }}
                        className="absolute -top-2 -right-2 bg-rose-600 text-white rounded-full p-1"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center bg-slate-50 relative cursor-pointer hover:bg-slate-100">
                  <input
                    type="file"
                    accept="image/*,application/pdf,.docx,.txt,.tex,.md"
                    onChange={handleAiFileUpload}
                    className="absolute inset-0 opacity-0 cursor-pointer"
                  />
                  <Upload className="w-7 h-7 text-indigo-600 mx-auto mb-2" />
                  <p className="text-sm font-bold text-slate-700">
                    Upload Pattern Photo, Textbook PDF, or Word (.docx)
                  </p>
                  <p className="text-xs text-slate-500 mt-1">Max 15MB</p>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Extra Instructions (Optional)
                </label>
                <input
                  type="text"
                  value={aiInstructions}
                  onChange={(e) => setAiInstructions(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
                  placeholder="e.g., Moderate level, include numericals..."
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setIsAiModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isGenerating}
                onClick={handleAiGenerate}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#4F46E5] text-white text-xs font-bold shadow-md flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4" />
                <span>{isGenerating ? 'Generating...' : 'Generate Now'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MASTER QUESTION BANK PICKER MODAL */}
      {isBankModalOpen && (
        <div className="fixed inset-0 z-[200] bg-[#2E1065]/35 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDD7F3] w-full max-w-3xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Database className="w-5 h-5" />
                <h2 className="font-bold text-base">
                  Insert from Master Bank → {activeSection?.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsBankModalOpen(false)}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 border-b border-slate-200 flex flex-wrap gap-2 bg-slate-50">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={bankSearch}
                  onChange={(e) => setBankSearch(e.target.value)}
                  placeholder="Search question text or chapter..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium focus:outline-none focus:border-indigo-500"
                />
              </div>
              <select
                value={bankSubjectFilter}
                onChange={(e) => setBankSubjectFilter(e.target.value)}
                className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700"
              >
                <option value="ALL">All Subjects</option>
                {SUBJECT_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-2.5 custom-scrollbar">
              {bankLoading ? (
                <div className="text-center py-10 text-sm text-slate-500 font-semibold">
                  Loading questions...
                </div>
              ) : filteredBankQuestions.length === 0 ? (
                <div className="text-center py-10 text-sm text-slate-500 font-semibold">
                  No matching questions found in Master Bank.
                </div>
              ) : (
                filteredBankQuestions.map((q) => (
                  <div
                    key={q.id}
                    className="p-3.5 rounded-xl border border-slate-200 bg-white hover:border-indigo-300 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 mb-1">
                        <span className="px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-bold">
                          {q.subjectName || q.subject?.name || 'General'}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-bold">
                          {q.questionType || 'MCQ'} • {q.marks || 1}M
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-800 line-clamp-3">
                        {q.questionText}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => insertMasterQuestion(q)}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shrink-0 cursor-pointer"
                    >
                      + Add Card
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ANSWER KEY MODAL */}
      {isAnswerKeyOpen && (
        <div className="fixed inset-0 z-[200] bg-[#2E1065]/35 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDD7F3] w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-[#D97706] to-[#F59E0B] text-white flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Key className="w-5 h-5" />
                <h2 className="font-bold text-base">Answer Key &amp; Marking Scheme</h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    handlePrintElement('a4-answer-key-sheet', `${examName} - Answer Key`)
                  }
                  className="px-3 py-1.5 rounded-xl bg-white text-amber-800 text-xs font-bold flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Key</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsAnswerKeyOpen(false)}
                  className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 custom-scrollbar">
              <textarea
                value={answerKeyText}
                onChange={(e) => setAnswerKeyText(e.target.value)}
                rows={9}
                className="w-full rounded-xl border border-slate-200 p-4 font-mono text-xs sm:text-sm bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-amber-500"
                placeholder="Write or AI-generate your Answer Key & Marking Scheme here..."
              />
              <div
                id="a4-answer-key-sheet"
                className="p-6 border border-slate-200 rounded-xl bg-white text-black text-sm whitespace-pre-wrap leading-relaxed"
              >
                <div className="text-center border-b-2 border-black pb-2 mb-4">
                  <h2 className="font-bold text-base uppercase">
                    {examName} — ANSWER KEY &amp; MARKING SCHEME
                  </h2>
                  <p className="text-xs font-semibold mt-0.5">
                    {examClass} • {examSubject} • Max Marks: {computedTotalMarks || maxMarks}
                  </p>
                </div>
                {answerKeyText || 'No answer key added yet.'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PAPER SETUP MODAL */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-[200] bg-[#2E1065]/35 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDD7F3] w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="font-bold text-base text-slate-800 flex items-center gap-2">
                <Settings className="w-5 h-5 text-indigo-600" />
                <span>Paper Setup &amp; AI Settings</span>
              </h2>
              <button
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                className="p-1.5 hover:bg-slate-200 rounded-full cursor-pointer"
              >
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            <div className="p-6 space-y-4 overflow-y-auto flex-1 custom-scrollbar">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Exam Name</label>
                  <input
                    type="text"
                    value={examName}
                    onChange={(e) => setExamName(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Exam Date</label>
                  <input
                    type="text"
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                    placeholder="DD/MM/YYYY"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Time Allowed</label>
                  <input
                    type="text"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    placeholder="e.g. 3 Hours"
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Font Size</label>
                  <select
                    value={fontSize}
                    onChange={(e) => setFontSize(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
                  >
                    <option value="small">Small (10pt)</option>
                    <option value="medium">Medium (11pt)</option>
                    <option value="large">Large (12pt)</option>
                    <option value="xlarge">Extra Large (14pt)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Question Spacing
                  </label>
                  <select
                    value={questionSpacing}
                    onChange={(e) => setQuestionSpacing(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
                  >
                    <option value="compact">Compact</option>
                    <option value="normal">Normal</option>
                    <option value="relaxed">Relaxed</option>
                  </select>
                </div>
                <div className="flex items-center pt-5">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showPageBorder}
                      onChange={(e) => setShowPageBorder(e.target.checked)}
                      className="w-4 h-4 text-indigo-600 rounded"
                    />
                    <span>Show A4 Page Border</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  General Instructions (One per line)
                </label>
                <textarea
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  rows={3}
                  className="w-full rounded-xl border border-slate-200 p-3 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">School Logo</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (ev) => {
                        const result = ev.target?.result as string;
                        setLogoBase64(result);
                        localStorage.setItem('jy_school_logo', result);
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                  className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-full file:border-0 file:font-bold file:bg-indigo-50 file:text-indigo-700"
                />
              </div>

              <div className="pt-3 border-t border-slate-200 space-y-2.5">
                <div className="text-xs font-extrabold uppercase text-slate-500">
                  AI Provider &amp; API Key (Optional Override)
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['gemini', 'chatgpt', 'claude', 'deepseek'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        setActiveAiModel(m);
                        localStorage.setItem('jy_active_ai_model', m);
                      }}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold uppercase cursor-pointer ${
                        activeAiModel === m
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                          : 'border-slate-200 text-slate-600'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <input
                  type="password"
                  value={
                    activeAiModel === 'gemini'
                      ? geminiApiKey
                      : activeAiModel === 'chatgpt'
                        ? chatgptApiKey
                        : activeAiModel === 'claude'
                          ? claudeApiKey
                          : deepseekApiKey
                  }
                  onChange={(e) => {
                    const val = e.target.value;
                    if (activeAiModel === 'gemini') {
                      setGeminiApiKey(val);
                      localStorage.setItem('jy_gemini_api_key', val);
                    } else if (activeAiModel === 'chatgpt') {
                      setChatgptApiKey(val);
                      localStorage.setItem('jy_chatgpt_api_key', val);
                    } else if (activeAiModel === 'claude') {
                      setClaudeApiKey(val);
                      localStorage.setItem('jy_claude_api_key', val);
                    } else {
                      setDeepseekApiKey(val);
                      localStorage.setItem('jy_deepseek_api_key', val);
                    }
                  }}
                  placeholder={`Optional ${activeAiModel.toUpperCase()} API Key`}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  localStorage.setItem('qpg_exam_name', examName);
                  localStorage.setItem('qpg_exam_date', examDate);
                  localStorage.setItem('qpg_exam_time', time);
                  localStorage.setItem('qpg_exam_instructions', instructions);
                  localStorage.setItem('qpg_font_size', fontSize);
                  localStorage.setItem('qpg_spacing', questionSpacing);
                  localStorage.setItem('qpg_show_border', String(showPageBorder));
                  setIsSettingsOpen(false);
                  toast.success('Settings saved!');
                }}
                className="px-5 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl hover:bg-indigo-700 cursor-pointer"
              >
                Save Settings
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 7px; height: 7px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
      `}</style>
    </div>
  );
};

export default NavodayaPaperGeneratorPage;
