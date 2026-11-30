import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  Copy,
  Database,
  FileText,
  ImagePlus,
  Key,
  Layers,
  LayoutTemplate,
  Maximize,
  Plus,
  Printer,
  Save,
  Search,
  Settings,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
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
  QUESTION_SNIPPETS,
  SECTION_TYPE_META,
  calculatePaperTotalMarks,
  calculateSectionMarks,
} from './academicPaperPresets';
import type { BlueprintStarter, SectionTypeId } from './academicPaperPresets';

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
    () =>
      localStorage.getItem('qpg_exam_instructions') ||
      BLUEPRINT_STARTERS[0].instructions,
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
  const [isDoubleColumn, setIsDoubleColumn] = useState(false);

  // Dynamic Sections State (starts with 80M Board Mixed sample so user sees every capability immediately)
  const [isSectionMode, setIsSectionMode] = useState(true);
  const [sections, setSections] = useState<PaperSection[]>(() =>
    BLUEPRINT_STARTERS[0].sections.map((s) => ({ ...s })),
  );
  const [activeSectionId, setActiveSectionId] = useState<string>(
    BLUEPRINT_STARTERS[0].sections[0].id,
  );
  const [simpleContent, setSimpleContent] = useState('');
  const [answerKeyText, setAnswerKeyText] = useState('');

  // Inline / Floating Images
  const [inlineImages, setInlineImages] = useState<Record<string, FloatingImage>>({});
  const imageInputRef = useRef<HTMLInputElement>(null);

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
  const [aiUseExistingBlueprint, setAiUseExistingBlueprint] = useState(true);
  const [aiImageBase64, setAiImageBase64] = useState('');
  const [aiImageMimeType, setAiImageMimeType] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);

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

  // Answer Key Drawer / Modal
  const [isAnswerKeyOpen, setIsAnswerKeyOpen] = useState(false);

  // Add Section Quick Picker
  const [isAddSectionOpen, setIsAddSectionOpen] = useState(false);

  // UI Resizer & Zoom
  const [previewZoom, setPreviewZoom] = useState(0.78);
  const [leftWidth, setLeftWidth] = useState(50);
  const isDragging = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const activeSection = useMemo(
    () => sections.find((s) => s.id === activeSectionId) || sections[0],
    [sections, activeSectionId],
  );

  const computedTotalMarks = useMemo(
    () => (isSectionMode ? calculatePaperTotalMarks(sections) : Number(maxMarks || 0)),
    [isSectionMode, sections, maxMarks],
  );

  // Fetch school logo automatically if none stored locally
  useEffect(() => {
    if (logoBase64) return;
    api
      .get('/api/settings')
      .then((res) => {
        const s = res.data?.data ?? res.data;
        if (s?.logoUrl) setLogoBase64(s.logoUrl);
      })
      .catch(() => {
        // fallback to default /logo.png in LiveLatexPreview
      });
  }, [logoBase64]);

  // Split-pane drag listener
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging.current) return;
      const pct = (e.clientX / window.innerWidth) * 100;
      if (pct >= 28 && pct <= 72) setLeftWidth(pct);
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
            // keep raw string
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
              setIsSectionMode(true);
            } else {
              setSimpleContent(parsed.text || '');
              setIsSectionMode(false);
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
        } else {
          setSimpleContent(raw);
          setIsSectionMode(false);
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

  const getActiveText = () => (isSectionMode ? activeSection?.content || '' : simpleContent);

  const setActiveText = (val: string) => {
    if (isSectionMode && activeSection) {
      updateActiveSection({ content: val });
    } else {
      setSimpleContent(val);
    }
  };

  // Insert snippet or image tag at cursor inside active textarea
  const insertAtCursor = (snippet: string, renumberIfQuestion = false) => {
    const currentText = getActiveText();
    let finalSnippet = snippet;

    if (renumberIfQuestion && /^\d+\.\s/.test(snippet.trim())) {
      let maxQ = 0;
      for (const line of currentText.split('\n')) {
        const m = line.match(/^(\d+)\.\s/);
        if (m) {
          const n = parseInt(m[1], 10);
          if (n > maxQ) maxQ = n;
        }
      }
      finalSnippet = snippet.replace(/^\d+\.\s/, `${maxQ + 1}. `);
    }

    const ta = textareaRef.current;
    if (ta && document.activeElement === ta) {
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const prefix = start > 0 && !currentText.slice(0, start).endsWith('\n\n') ? '\n\n' : '';
      const suffix = end < currentText.length && !currentText.slice(end).startsWith('\n') ? '\n' : '';
      const next =
        currentText.slice(0, start) + prefix + finalSnippet + suffix + currentText.slice(end);
      setActiveText(next);
      setTimeout(() => {
        ta.focus();
        const pos = start + prefix.length + finalSnippet.length;
        ta.setSelectionRange(pos, pos);
      }, 0);
    } else {
      const trimmed = currentText.trim();
      setActiveText(trimmed ? `${trimmed}\n\n${finalSnippet}` : finalSnippet);
    }
  };

  const generateImageId = () => `img_${Math.random().toString(36).substring(2, 8)}`;

  const insertInlineDiagram = (dataUrl: string) => {
    const id = generateImageId();
    setInlineImages((prev) => ({
      ...prev,
      [id]: { dataUrl, x: 60, y: 80, width: 220, height: 160 },
    }));
    insertAtCursor(`[IMAGE:${id}|medium|center]`, false);
    toast.success('Diagram inserted into question! (Adjust size tag if needed)');
  };

  const handleEditorPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        e.preventDefault();
        const blob = items[i].getAsFile();
        if (blob) {
          const reader = new FileReader();
          reader.onload = (ev) => {
            const dataUrl = ev.target?.result as string;
            if (dataUrl) insertInlineDiagram(dataUrl);
          };
          reader.readAsDataURL(blob);
        }
        return;
      }
    }
  };

  const handleImageUploadForEditor = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select an image file (JPG/PNG).');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Image too large! Max 10MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result as string;
      if (dataUrl) insertInlineDiagram(dataUrl);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const val = getActiveText();
      const next = val.substring(0, start) + '    ' + val.substring(end);
      setActiveText(next);
      setTimeout(() => {
        target.selectionStart = target.selectionEnd = start + 4;
      }, 0);
    }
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
    toast.success(`Added ${meta.label} section!`);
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
    const copy: PaperSection = {
      ...sec,
      id: newId,
      name: `${sec.name} (Copy)`,
    };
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
    setIsSectionMode(true);
    setIsBlueprintModalOpen(false);
    toast.success(`Applied blueprint: ${bp.name}`);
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
    toast.success(`Saved blueprint "${trimmed}" for future exams!`);
  };

  const handleDeleteCustomBlueprint = (id: string) => {
    const next = customBlueprints.filter((b) => b.id !== id);
    setCustomBlueprints(next);
    localStorage.setItem(CUSTOM_BLUEPRINTS_KEY, JSON.stringify(next));
    toast.success('Blueprint removed.');
  };

  const autoFormatText = () => {
    const lines = getActiveText().split('\n');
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
    setActiveText(formatted.join('\n'));
    toast.success('Auto-formatted active section!');
  };

  // Print A4 Paper cleanly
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

  // Serialize & Save paper
  const serializePaperContent = (): string => {
    const payload = {
      sections: isSectionMode ? sections : undefined,
      inlineImages,
      text: !isSectionMode ? simpleContent : undefined,
      examClass,
      maxMarks: isSectionMode ? String(computedTotalMarks || maxMarks) : maxMarks,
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

  // AI File / Paste Handlers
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
        let block = '';
        questions.forEach((q: any, idx: number) => {
          block += `${idx + 1}. ${q.questionText}\n`;
          if (q.optionA) block += `(A) ${q.optionA}\n`;
          if (q.optionB) block += `(B) ${q.optionB}\n`;
          if (q.optionC) block += `(C) ${q.optionC}\n`;
          if (q.optionD) block += `(D) ${q.optionD}\n`;
          block += '\n';
        });
        insertAtCursor(block.trim(), true);
        toast.success(`Inserted ${questions.length} questions from Word file!`, { id: toastId });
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
      toast.success(`${file.name} attached for AI analysis!`);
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
      toast.error('Please enter syllabus/pattern details or attach an image.');
      return;
    }

    setIsGenerating(true);
    toast.loading(
      aiMode === 'auto-blueprint'
        ? 'AI is crafting your complete multi-section paper & marking scheme...'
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

      if (aiMode === 'auto-blueprint' && aiUseExistingBlueprint && isSectionMode) {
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
        timeout: 120000,
      });
      const data = res.data;

      if (aiMode === 'active-section') {
        const nextText = (data.content || '').trim();
        if (!nextText) throw new Error('AI returned empty section content.');
        const current = getActiveText().trim();
        setActiveText(current ? `${current}\n\n${nextText}` : nextText);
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
          numberingMode: s.numberingMode === 'restart' && idx === 0 ? 'restart' : s.numberingMode || 'continue',
          marksMode: s.marksMode || 'uniform',
          content: s.content || '',
        }));

        setSections(generatedSections);
        setActiveSectionId(generatedSections[0].id);
        setIsSectionMode(true);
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
    const marksTag = q.marks ? ` [MARKS:${q.marks}]` : '';
    let formatted = `1. ${q.questionText || ''}${marksTag}`;
    const optA = q.optionA || optionsObj.A || optionsObj.a;
    const optB = q.optionB || optionsObj.B || optionsObj.b;
    const optC = q.optionC || optionsObj.C || optionsObj.c;
    const optD = q.optionD || optionsObj.D || optionsObj.d;
    if (optA) formatted += `\n(A) ${optA}`;
    if (optB) formatted += `\n(B) ${optB}`;
    if (optC) formatted += `\n(C) ${optC}`;
    if (optD) formatted += `\n(D) ${optD}`;

    insertAtCursor(formatted, true);
    toast.success('Question inserted into active section!');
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
  const marksMatched = isSectionMode && marksTarget > 0 && computedTotalMarks === marksTarget;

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
            {/* Live Total Marks Counter */}
            {isSectionMode && (
              <div
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold border shadow-sm ${
                  marksMatched
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>
                  Marks: {computedTotalMarks} / {maxMarks || '?'}
                </span>
              </div>
            )}

            <button
              type="button"
              onClick={() => setIsBlueprintModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-bold backdrop-blur-sm transition-all cursor-pointer"
            >
              <LayoutTemplate className="w-4 h-4" />
              <span>Blueprints</span>
            </button>

            <button
              type="button"
              onClick={() => setIsAiModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#5B21B6] hover:bg-[#F5F3FF] text-xs font-extrabold shadow-md transition-all cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              <span>AI Paper Builder</span>
            </button>
          </div>
        }
      />

      {/* Secondary Light Toolbar */}
      <div className="bg-white border-b border-[#DDD7F3] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 print:hidden shadow-sm z-10">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/question-bank')}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors cursor-pointer"
            title="Back to Question Bank Hub"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {/* Quick Exam Meta Chips */}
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
            <span className="text-slate-400 font-bold">Target:</span>
            <input
              type="text"
              value={maxMarks}
              onChange={(e) => {
                setMaxMarks(e.target.value);
                localStorage.setItem('qpg_max_marks', e.target.value);
              }}
              className="w-10 bg-transparent font-extrabold text-indigo-700 text-center focus:outline-none"
              title="Target Max Marks (e.g. 80)"
            />
            <span className="text-slate-500 font-bold">M</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={openMasterBank}
            className="px-3 py-1.5 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Database className="w-3.5 h-3.5" />
            <span>Master Bank</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAnswerKeyOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Key className="w-3.5 h-3.5" />
            <span>Answer Key</span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/question-bank/saved-papers')}
            className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 transition-all flex items-center gap-1.5 text-xs font-bold cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Saved</span>
          </button>

          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            className="px-3 py-1.5 bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Settings</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="px-3.5 py-1.5 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 text-xs font-bold transition-all flex items-center gap-1.5 disabled:opacity-60 shadow-sm cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{isSaving ? 'Saving...' : paperId ? 'Update' : 'Save'}</span>
          </button>

          <button
            type="button"
            onClick={() => handlePrintElement('a4-preview-paper', `${examName} - ${examSubject}`)}
            className="px-3.5 py-1.5 bg-gradient-to-r from-[#5B21B6] to-[#4F46E5] text-white rounded-xl hover:shadow-md text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print A4</span>
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="flex-1 flex overflow-hidden print:overflow-visible h-[calc(100vh-132px)] print:h-auto print:block">
        {/* Left Pane: Dynamic Section Builder & Editor */}
        <div
          style={{ width: `${leftWidth}%` }}
          className="p-4 overflow-y-auto border-r border-slate-200 bg-white print:hidden custom-scrollbar flex flex-col gap-3"
        >
          {/* Mode Toggle + Quick Utilities */}
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-600" />
              <span className="text-sm font-extrabold text-slate-800">
                {isSectionMode ? 'Dynamic Sections' : 'Simple Single-Block Mode'}
              </span>
              <button
                type="button"
                onClick={() => setIsSectionMode(!isSectionMode)}
                className="text-[11px] px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 font-bold transition-colors cursor-pointer"
              >
                {isSectionMode ? 'Switch to Simple Mode' : 'Switch to Dynamic Sections'}
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="file"
                ref={imageInputRef}
                accept="image/*"
                onChange={handleImageUploadForEditor}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => imageInputRef.current?.click()}
                className="px-2.5 py-1.5 bg-fuchsia-50 text-fuchsia-700 text-xs font-bold rounded-lg hover:bg-fuchsia-100 flex items-center gap-1 border border-fuchsia-200 cursor-pointer"
              >
                <ImagePlus className="w-3.5 h-3.5" />
                <span>Insert Diagram</span>
              </button>
              <button
                type="button"
                onClick={autoFormatText}
                className="px-2.5 py-1.5 bg-indigo-50 text-indigo-700 text-xs font-bold rounded-lg hover:bg-indigo-100 flex items-center gap-1 border border-indigo-200 cursor-pointer"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Auto-Format</span>
              </button>
            </div>
          </div>

          {isSectionMode ? (
            <div className="flex flex-col flex-1 gap-3 min-h-0">
              {/* Section Tabs Bar */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 custom-scrollbar">
                {sections.map((sec, idx) => {
                  const secMarks = calculateSectionMarks(sec);
                  const isActive = sec.id === activeSection?.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => setActiveSectionId(sec.id)}
                      className={`px-3 py-1.5 whitespace-nowrap rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer ${
                        isActive
                          ? 'border-indigo-500 bg-indigo-50 text-indigo-800 shadow-sm'
                          : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <span>{sec.name || `Sec ${idx + 1}`}</span>
                      {secMarks > 0 && (
                        <span
                          className={`px-1.5 py-0.5 rounded-md text-[10px] font-extrabold ${
                            isActive ? 'bg-indigo-600 text-white' : 'bg-white text-slate-700 border border-slate-200'
                          }`}
                        >
                          {secMarks}M
                        </span>
                      )}
                    </button>
                  );
                })}

                {/* + Add Section Dropdown */}
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsAddSectionOpen(!isAddSectionOpen)}
                    className="px-3 py-1.5 whitespace-nowrap rounded-xl text-xs font-extrabold border-2 border-dashed border-indigo-300 text-indigo-700 bg-indigo-50/40 hover:bg-indigo-50 transition-all flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Section</span>
                  </button>
                  {isAddSectionOpen && (
                    <div className="absolute left-0 mt-1.5 w-60 bg-white rounded-2xl border border-slate-200 shadow-xl p-2 z-50 space-y-1">
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 px-2 py-1">
                        Choose Section Type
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

              {/* Active Section Properties Card */}
              {activeSection && (
                <div className="bg-[#F8FAFC] border border-slate-200 rounded-2xl p-3 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 flex-1 min-w-[200px]">
                      <input
                        type="text"
                        value={activeSection.name}
                        onChange={(e) => updateActiveSection({ name: e.target.value })}
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-extrabold text-slate-800 focus:outline-none focus:border-indigo-500"
                        placeholder="Section Name (e.g. SECTION - A)"
                      />
                    </div>

                    {/* Section Order & Actions */}
                    <div className="flex items-center gap-1">
                      {(() => {
                        const idx = sections.findIndex((s) => s.id === activeSection.id);
                        return (
                          <>
                            <button
                              type="button"
                              disabled={idx <= 0}
                              onClick={() => handleMoveSection(idx, -1)}
                              className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                              title="Move Section Left / Up"
                            >
                              <ArrowLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === sections.length - 1}
                              onClick={() => handleMoveSection(idx, 1)}
                              className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
                              title="Move Section Right / Down"
                            >
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          </>
                        );
                      })()}
                      <button
                        type="button"
                        onClick={() => handleDuplicateSection(activeSection)}
                        className="p-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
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
                        className="p-1.5 rounded-lg bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Delete Section"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Section Type, Layout, Numbering, Marks Formula */}
                  <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-xs">
                    <div className="sm:col-span-2">
                      <label className="block text-[10px] font-bold uppercase text-slate-400 mb-0.5">
                        Type
                      </label>
                      <select
                        value={activeSection.sectionType || 'MIXED'}
                        onChange={(e) => {
                          const t = e.target.value as SectionTypeId;
                          const m = SECTION_TYPE_META[t];
                          updateActiveSection({
                            sectionType: t,
                            layout: m.defaultLayout,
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
                        Columns
                      </label>
                      <select
                        value={activeSection.layout || '1-col'}
                        onChange={(e) =>
                          updateActiveSection({
                            layout: e.target.value as '1-col' | '2-col' | 'inherit',
                          })
                        }
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700"
                      >
                        <option value="1-col">1-Column</option>
                        <option value="2-col">2-Column</option>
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
                        <option value="restart">Restart (1..)</option>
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
                        placeholder="e.g. 5"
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
                        placeholder="e.g. 4"
                      />
                    </div>
                  </div>

                  {/* Marks Calculation Mode & Section Instructions */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 items-center">
                    <div>
                      <select
                        value={activeSection.marksMode || 'uniform'}
                        onChange={(e) =>
                          updateActiveSection({
                            marksMode: e.target.value as 'uniform' | 'per-question' | 'none',
                          })
                        }
                        className="w-full px-2 py-1.5 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-indigo-700"
                      >
                        <option value="uniform">Marks: Attempt × Marks/Q</option>
                        <option value="per-question">Marks: Sum [MARKS:X] tags</option>
                        <option value="none">Marks: Hidden</option>
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <input
                        type="text"
                        value={activeSection.instructions}
                        onChange={(e) => updateActiveSection({ instructions: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700"
                        placeholder="Section instructions (e.g. Answer any 5 of 6 questions...)"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : null}

          {/* 1-Click Question Template Insertion Bar */}
          <div className="flex flex-wrap items-center gap-1.5 py-1">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 mr-1">
              Insert:
            </span>
            {Object.entries(QUESTION_SNIPPETS).map(([key, item]) => (
              <button
                key={key}
                type="button"
                onClick={() => insertAtCursor(item.snippet, key !== 'OR_LINE')}
                className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 hover:border-indigo-200 text-[11px] font-bold transition-colors cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Question Content Textarea */}
          <textarea
            ref={textareaRef}
            value={getActiveText()}
            onChange={(e) => setActiveText(e.target.value)}
            onPaste={handleEditorPaste}
            onKeyDown={handleEditorKeyDown}
            className="flex-1 w-full rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white p-4 font-mono text-xs sm:text-sm leading-relaxed focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none resize-none min-h-[280px]"
            placeholder="Type or insert questions here. Use Ctrl+V to paste a diagram image directly, [MARKS:4] for marks badge, [OR] for internal choice, ___ for blanks, or Left | Right for Match tables."
          />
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

        {/* Right Pane: Live A4 Preview */}
        <div
          style={{ width: `${100 - leftWidth}%` }}
          className="overflow-y-auto bg-[#EDF1F7] print:w-full print:bg-white custom-scrollbar flex flex-col relative print:overflow-visible print:block"
        >
          <div className="sticky top-0 z-10 bg-white/90 backdrop-blur-md border-b border-slate-200 px-4 py-2 flex justify-between items-center print:hidden">
            <span className="text-xs font-extrabold uppercase tracking-wider text-slate-600">
              Live A4 Print Preview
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
                title="Toggle Fullscreen"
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
                content={simpleContent}
                sections={isSectionMode ? sections : undefined}
                examName={examName}
                examDate={examDate}
                examClass={examClass}
                examSubject={examSubject}
                realSubject={examSubject}
                logoBase64={logoBase64}
                maxMarks={isSectionMode ? String(computedTotalMarks || maxMarks) : maxMarks}
                time={time}
                instructions={instructions.split('\n').filter((i) => i.trim() !== '')}
                isDoubleColumn={isDoubleColumn}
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

      {/* BLUEPRINTS MODAL */}
      {isBlueprintModalOpen && (
        <div className="fixed inset-0 z-[200] bg-[#2E1065]/35 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDD7F3] w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-[#5B21B6] to-[#4F46E5] text-white flex justify-between items-center">
              <div className="flex items-center gap-2.5">
                <LayoutTemplate className="w-5 h-5" />
                <div>
                  <h2 className="font-bold text-base">Exam Blueprints &amp; Starters</h2>
                  <p className="text-xs text-violet-100">
                    Load any pattern or save your current sections as a reusable template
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
              {/* Save Current as Blueprint */}
              <div className="bg-indigo-50/70 border border-indigo-200 rounded-xl p-4 space-y-2.5">
                <div className="text-xs font-extrabold uppercase tracking-wider text-indigo-800">
                  Save Current Sections as Reusable School Blueprint ({computedTotalMarks}M)
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newBlueprintName}
                    onChange={(e) => setNewBlueprintName(e.target.value)}
                    placeholder="e.g., 10th SSC Maths 80M Model"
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

              {/* Saved Custom Blueprints */}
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

              {/* Built-in Starters */}
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                  Ready-to-Use Exam Starters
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

      {/* AI DYNAMIC PAPER BUILDER MODAL */}
      {isAiModalOpen && (
        <div className="fixed inset-0 z-[200] bg-[#2E1065]/35 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDD7F3] w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-gradient-to-r from-[#5B21B6] to-[#7C3AED] text-white flex justify-between items-center">
              <h2 className="font-bold text-base flex items-center gap-2">
                <Sparkles className="w-5 h-5" />
                <span>AI Academic Paper &amp; Section Builder</span>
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
              {/* Target Mode Toggle */}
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

              {aiMode === 'auto-blueprint' && isSectionMode && (
                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-indigo-50/60 border border-indigo-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={aiUseExistingBlueprint}
                    onChange={(e) => setAiUseExistingBlueprint(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 rounded"
                  />
                  <span className="text-xs font-bold text-indigo-900">
                    Follow my current {sections.length} dynamic sections ({computedTotalMarks} Marks) — uncheck to let AI decide sections from your prompt
                  </span>
                </label>
              )}

              {/* Source Tabs */}
              <div className="flex gap-2 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setAiSourceType('text')}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    aiSourceType === 'text' ? 'bg-white shadow-sm text-indigo-700' : 'text-slate-600'
                  }`}
                >
                  📝 Syllabus / Rough Pattern / Image Paste
                </button>
                <button
                  type="button"
                  onClick={() => setAiSourceType('file')}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${
                    aiSourceType === 'file' ? 'bg-white shadow-sm text-indigo-700' : 'text-slate-600'
                  }`}
                >
                  📄 Upload Pattern Photo / PDF / DOCX
                </button>
              </div>

              {aiSourceType === 'text' ? (
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Describe topics, chapters, or paste a pattern photo (Ctrl+V)
                  </label>
                  <textarea
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    onPaste={handleAiPaste}
                    className="w-full rounded-xl border border-slate-200 p-3 text-sm h-32 resize-none focus:outline-none focus:border-indigo-500"
                    placeholder="Example: Class 10 Science 80M paper on Chemical Reactions, Acids & Bases, Electricity, Human Eye. Include 16 MCQs, 4 Assertion-Reason, 4 Fill Blanks, 6x2M, 5x4M (include 2 diagram questions), and 3x8M with OR choices."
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
                    Click to upload Rough Pattern Image, PDF, or Word (.docx)
                  </p>
                  <p className="text-xs text-slate-500 mt-1">Max 15MB</p>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Difficulty / Special Instructions (Optional)
                </label>
                <input
                  type="text"
                  value={aiInstructions}
                  onChange={(e) => setAiInstructions(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
                  placeholder="e.g., Moderate CBSE level, include numericals and diagram questions..."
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
                  Insert from Master Question Bank → {activeSection?.name || 'Editor'}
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
                        {q.chapterName && (
                          <span className="text-[10px] text-slate-400 font-semibold">
                            {q.chapterName}
                          </span>
                        )}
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
                      + Insert
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ANSWER KEY & MARKING SCHEME MODAL */}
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
                rows={10}
                className="w-full rounded-xl border border-slate-200 p-4 font-mono text-xs sm:text-sm bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-amber-500"
                placeholder="Write or AI-generate your synchronized Answer Key & Marking Scheme points here..."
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

      {/* SETTINGS MODAL */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-[200] bg-[#2E1065]/35 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#DDD7F3] w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <h2 className="font-bold text-base text-slate-800 flex items-center gap-2">
                <Settings className="w-5 h-5 text-indigo-600" />
                <span>Paper &amp; AI Settings</span>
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
                  <label className="block text-xs font-bold text-slate-600 mb-1">Duration / Time</label>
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
                <div className="flex items-center gap-4 pt-5">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={showPageBorder}
                      onChange={(e) => setShowPageBorder(e.target.checked)}
                      className="w-4 h-4 text-indigo-600 rounded"
                    />
                    <span>A4 Page Border</span>
                  </label>
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isDoubleColumn}
                      onChange={(e) => setIsDoubleColumn(e.target.checked)}
                      className="w-4 h-4 text-indigo-600 rounded"
                    />
                    <span>Global 2-Col (Simple mode)</span>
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

              {/* AI Model Config */}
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
