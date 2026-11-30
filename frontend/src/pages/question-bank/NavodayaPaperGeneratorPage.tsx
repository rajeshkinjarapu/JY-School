import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  Code2,
  Copy,
  FileText,
  ImagePlus,
  Key,
  Maximize,
  Printer,
  Save,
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
import { BLUEPRINT_STARTERS, calculatePaperTotalMarks } from './academicPaperPresets';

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

const QUESTION_TYPE_PILLS = [
  { id: 'MCQs (1M)', label: 'MCQs (1M)' },
  { id: 'Assertion & Reason (1M)', label: 'Assertion & Reason' },
  { id: 'Fill in the Blanks (1M)', label: 'Fill in the Blanks' },
  { id: 'Match the Following (4M)', label: 'Match Table' },
  { id: 'Very Short Answer (2M)', label: '2 Marks' },
  { id: 'Short Answer (4M)', label: '4 Marks' },
  { id: 'Long Answer with [OR] choices (8M)', label: '8 Marks (OR)' },
  { id: 'Diagram-based Questions', label: 'Diagrams' },
];

const DEFAULT_LATEX_SAMPLE = `\\documentclass[12pt]{article}
\\usepackage{amsmath, amssymb}
\\begin{document}

\\section*{SECTION - A : MULTIPLE CHOICE QUESTIONS \\hfill [4 Marks]}
\\begin{enumerate}
  \\item Solve for $x$: $3x - 7 = 14$ \\hfill [1 Mark]
  \\begin{enumerate}
    \\item 5
    \\item 7
    \\item 9
    \\item 21
  \\end{enumerate}

  \\item Which gas is evolved when dilute HCl reacts with Zinc? \\hfill [1 Mark]
  \\begin{enumerate}
    \\item Oxygen
    \\item Nitrogen
    \\item Hydrogen
    \\item Carbon dioxide
  \\end{enumerate}

  \\item Assertion (A): Pure water is a poor conductor of electricity. \\\\ Reason (R): Pure water lacks free ions to carry electric charge. \\hfill [1 Mark]
  \\begin{enumerate}
    \\item Both A and R are true and R is the correct explanation of A.
    \\item Both A and R are true but R is not the correct explanation of A.
    \\item A is true but R is false.
    \\item A is false but R is true.
  \\end{enumerate}

  \\item The SI unit of electric current is \\underline{\\hspace{2.5cm}}. \\hfill [1 Mark]
\\end{enumerate}

\\section*{SECTION - B : SHORT & LONG ANSWER QUESTIONS \\hfill [12 Marks]}
\\begin{enumerate}
  \\item State Ohm's Law and write the relation between $V$, $I$, and $R$. \\hfill [4 Marks]

  \\item (a) State and prove Pythagoras Theorem. \\\\ [OR] \\\\ (b) Explain the working of an electric motor with neat steps. \\hfill [8 Marks]
\\end{enumerate}

\\end{document}`;

const sectionsToReadableLatex = (secs: PaperSection[]): string => {
  return secs
    .map((sec) => {
      const mpq = Number(sec.marksPerQuestion || 0);
      const cnt = Number(sec.attemptCount || sec.totalQuestions || 0);
      const secMarks = cnt > 0 && mpq > 0 ? ` \\hfill [${cnt * mpq} Marks]` : '';
      const note = sec.instructions ? `\\textit{Note: ${sec.instructions}}\n\n` : '';
      return `\\section*{${sec.name}${secMarks}}\n${note}${sec.content || ''}`;
    })
    .join('\n\n');
};

export const NavodayaPaperGeneratorPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const paperId = searchParams.get('id');
  const [isSaving, setIsSaving] = useState(false);

  // Header & Layout Settings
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

  // Workspace Mode: Pure AI Generator Tab vs Direct LaTeX/Text Code Editor Tab
  const [activeTab, setActiveTab] = useState<'ai' | 'latex'>('ai');
  const [previewSource, setPreviewSource] = useState<'ai-sections' | 'latex'>('latex');
  const [sections, setSections] = useState<PaperSection[]>(() =>
    BLUEPRINT_STARTERS[0].sections.map((s) => ({ ...s })),
  );
  const [latexText, setLatexText] = useState<string>(DEFAULT_LATEX_SAMPLE);
  const [answerKeyText, setAnswerKeyText] = useState<string>('');

  // AI Studio State
  const [selectedQuestionTypes, setSelectedQuestionTypes] = useState<string[]>([
    'MCQs (1M)',
    'Assertion & Reason (1M)',
    'Fill in the Blanks (1M)',
    'Very Short Answer (2M)',
    'Short Answer (4M)',
    'Long Answer with [OR] choices (8M)',
  ]);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiDifficultyNote, setAiDifficultyNote] = useState('');
  const [aiImageBase64, setAiImageBase64] = useState('');
  const [aiImageMimeType, setAiImageMimeType] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [showInlineAiBar, setShowInlineAiBar] = useState(false);
  const [pendingPastedDataUrl, setPendingPastedDataUrl] = useState<string | null>(null);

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

  // Inline / Floating Images
  const [inlineImages, setInlineImages] = useState<Record<string, FloatingImage>>({});
  const diagramInputRef = useRef<HTMLInputElement>(null);
  const latexTextareaRef = useRef<HTMLTextAreaElement>(null);

  // Answer Key Modal, Preview Zoom & Split Resizer
  const [isAnswerKeyOpen, setIsAnswerKeyOpen] = useState(false);
  const [previewZoom, setPreviewZoom] = useState(0.76);
  const [leftWidth, setLeftWidth] = useState(46);
  const isDragging = useRef(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const computedTotalMarks = useMemo(() => {
    if (previewSource === 'ai-sections' && sections.length > 0) {
      return calculatePaperTotalMarks(sections) || Number(maxMarks || 0);
    }
    return Number(maxMarks || 0);
  }, [previewSource, sections, maxMarks]);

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

  // Split-pane resizer
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging.current) return;
      const pct = (e.clientX / window.innerWidth) * 100;
      if (pct >= 30 && pct <= 68) setLeftWidth(pct);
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

  // Load saved paper by ?id=...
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
            if (parsed.previewSource === 'latex' && parsed.latexText) {
              setLatexText(parsed.latexText);
              setPreviewSource('latex');
              setActiveTab('latex');
            } else if (Array.isArray(parsed.sections) && parsed.sections.length > 0) {
              setSections(parsed.sections);
              setLatexText(parsed.latexText || sectionsToReadableLatex(parsed.sections));
              setPreviewSource('ai-sections');
            } else if (parsed.text || parsed.latexText) {
              setLatexText(parsed.latexText || parsed.text);
              setPreviewSource('latex');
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
            console.error('Failed to parse saved paper:', err);
          }
        } else if (raw) {
          setLatexText(raw);
          setPreviewSource('latex');
          setActiveTab('latex');
        }
        toast.success('Paper loaded!', { id: 'load-qpg' });
      } catch {
        toast.error('Failed to load paper.', { id: 'load-qpg' });
      }
    };
    loadPaper();
  }, [paperId]);

  const getSelectedApiKey = () => {
    if (activeAiModel === 'gemini') return geminiApiKey || undefined;
    if (activeAiModel === 'claude') return claudeApiKey || undefined;
    if (activeAiModel === 'chatgpt') return chatgptApiKey || undefined;
    if (activeAiModel === 'deepseek') return deepseekApiKey || undefined;
    return undefined;
  };

  const toggleQuestionTypePill = (id: string) => {
    setSelectedQuestionTypes((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  // AI File & Paste Handlers
  const handleAiImagePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        e.preventDefault();
        const blob = items[i].getAsFile();
        if (blob) {
          const reader = new FileReader();
          reader.onload = (ev) => {
            const result = ev.target?.result as string;
            const [prefix, base64] = result.split(',');
            const mime = prefix.split(':')[1]?.split(';')[0] || 'image/png';
            setAiImageBase64(base64);
            setAiImageMimeType(mime);
            toast.success('Pattern / syllabus photo attached for AI!');
          };
          reader.readAsDataURL(blob);
        }
        return;
      }
    }
  };

  const handleAiFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    autoRunAi = false,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      toast.error('File too large! Max 15MB.');
      e.target.value = '';
      return;
    }

    const ext = '.' + (file.name.split('.').pop()?.toLowerCase() || '');
    if (ext === '.doc') {
      toast.error('Old .doc files are not supported. Save as .docx first.');
      e.target.value = '';
      return;
    }

    if (ext === '.docx') {
      const toastId = toast.loading('AI is reading Word document and generating LaTeX paper...');
      setIsGenerating(true);
      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('subject', examSubject);
        formData.append('outputMode', 'academic-latex');
        if (activeAiModel === 'gemini' && geminiApiKey) formData.append('apiKey', geminiApiKey);

        const response = await api.post('/api/questions/import-docx', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 180000,
        });
        const data = response.data;
        if (data?.latexCode) {
          setLatexText(data.latexCode);
          setPreviewSource('latex');
          setActiveTab('latex');
          if (data.examName) setExamName(data.examName);
          if (data.maxMarks) setMaxMarks(String(data.maxMarks));
          if (data.time) setTime(data.time);
          if (data.instructions) setInstructions(data.instructions);
          if (data.answerKey) setAnswerKeyText(data.answerKey);
          toast.success('Generated full LaTeX paper from Word document!', { id: toastId });
        } else {
          toast.error('No questions found in Word document.', { id: toastId });
        }
      } catch (err: any) {
        toast.error(err?.response?.data?.message || 'Word extraction failed.', { id: toastId });
      } finally {
        setIsGenerating(false);
      }
      e.target.value = '';
      return;
    }

    if (['.tex', '.txt', '.csv', '.md'].includes(ext) || file.type.startsWith('text/')) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const txt = (ev.target?.result as string) || '';
        setLatexText(txt);
        setPreviewSource('latex');
        setActiveTab('latex');
        toast.success(`${file.name} loaded straight into Paper Preview!`);
      };
      reader.readAsText(file);
      e.target.value = '';
      return;
    }

    // PDF or Image -> read as base64; if autoRunAi is true, immediately generate LaTeX code!
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const result = ev.target?.result as string;
      const [prefix, base64] = result.split(',');
      const mime = prefix.split(':')[1]?.split(';')[0] || 'image/jpeg';
      if (autoRunAi) {
        await runAiLatexGeneration({
          promptOverride:
            'Extract and convert EVERY section, question, option, blank, table, equation, and mark from this uploaded PDF/image into complete clean LaTeX code.',
          imgBase64: base64,
          imgMime: mime,
        });
      } else {
        setAiImageBase64(base64);
        setAiImageMimeType(mime);
        toast.success(`${file.name} attached! Click "Build Paper & Generate LaTeX Code".`);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Unified AI LaTeX Paper Generator (handles prompt, copied text, PDF, and pasted image)
  const runAiLatexGeneration = async (opts?: {
    promptOverride?: string;
    imgBase64?: string;
    imgMime?: string;
    switchToCodeTab?: boolean;
  }) => {
    setIsGenerating(true);
    toast.loading(
      `AI is generating LaTeX code & building your ${maxMarks || '80'}M paper...`,
      { id: 'ai-full-paper' },
    );

    try {
      const typesInstruction =
        selectedQuestionTypes.length > 0
          ? `Include these question types across clear sections: ${selectedQuestionTypes.join(', ')}.`
          : 'Design a balanced academic mix of sections (MCQs, Assertion-Reason, Fill in the Blanks, 2M, 4M, and 8M with OR choices).';

      const sourcePrompt = opts?.promptOverride ?? aiPrompt;
      const combinedPrompt = [
        typesInstruction,
        aiDifficultyNote.trim() ? `Instructions / Difficulty: ${aiDifficultyNote.trim()}` : '',
        sourcePrompt.trim()
          ? `Source Content / Syllabus / Copied Text:\n${sourcePrompt.trim()}`
          : `Cover core syllabus chapters of ${examClass} ${examSubject}.`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const payload: any = {
        mode: 'generate-latex',
        promptText: combinedPrompt,
        subject: examSubject,
        examClass,
        totalMarks: maxMarks || '80',
        provider: activeAiModel,
        apiKey: getSelectedApiKey(),
      };

      const useImg64 = opts?.imgBase64 ?? aiImageBase64;
      const useImgMime = opts?.imgMime ?? aiImageMimeType;
      if (useImg64) {
        payload.imageBase64 = useImg64;
        payload.imageMimeType = useImgMime || 'image/jpeg';
      }

      const res = await api.post('/api/questions/generate-academic-paper', payload, {
        timeout: 180000,
      });
      const data = res.data;

      if (data.latexCode) {
        setLatexText(data.latexCode);
        setPreviewSource('latex');
        if (opts?.switchToCodeTab) setActiveTab('latex');
      } else if (Array.isArray(data.sections) && data.sections.length > 0) {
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
        setLatexText(sectionsToReadableLatex(generatedSections));
        setPreviewSource('ai-sections');
      } else {
        throw new Error('AI returned empty output. Please try again.');
      }

      if (data.examName) setExamName(data.examName);
      if (data.maxMarks) setMaxMarks(String(data.maxMarks));
      if (data.time) setTime(data.time);
      if (data.instructions) setInstructions(data.instructions);
      if (data.answerKey) setAnswerKeyText(data.answerKey);

      setAiImageBase64('');
      setAiImageMimeType('');
      setPendingPastedDataUrl(null);
      setShowInlineAiBar(false);
      toast.success(
        `Generated ${data.maxMarks || maxMarks}M LaTeX Paper + Answer Key!`,
        { id: 'ai-full-paper' },
      );
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'AI generation failed.', {
        id: 'ai-full-paper',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleBuildPaperWithAI = () => runAiLatexGeneration();

  // Convert / Clean whatever LaTeX or copied text is currently inside the LaTeX Box using AI
  const handleAiCleanLatexBox = async () => {
    if (!latexText.trim()) {
      toast.error('Please paste your copied text or LaTeX code first.');
      return;
    }
    await runAiLatexGeneration({
      promptOverride: `Clean, structure, and format all questions below into a complete valid LaTeX question paper preserving every question:\n\n${latexText}`,
      switchToCodeTab: true,
    });
  };

  // Insert Diagram into LaTeX Box
  const insertDiagramIntoLatexBox = (dataUrl: string) => {
    const id = `img_${Math.random().toString(36).substring(2, 8)}`;
    setInlineImages((prev) => ({
      ...prev,
      [id]: { dataUrl, x: 60, y: 80, width: 220, height: 160 },
    }));
    const tag = `\n[IMAGE:${id}|medium|center]\n`;
    const ta = latexTextareaRef.current;
    let next = latexText;
    if (ta && document.activeElement === ta) {
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      next = latexText.slice(0, start) + tag + latexText.slice(end);
    } else {
      next = latexText + tag;
    }
    setLatexText(next);
    setPreviewSource('latex');
    toast.success('Diagram added to paper!');
  };

  const handleLatexPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        e.preventDefault();
        const blob = items[i].getAsFile();
        if (blob) {
          const reader = new FileReader();
          reader.onload = (ev) => {
            if (typeof ev.target?.result === 'string') {
              setPendingPastedDataUrl(ev.target.result);
              toast.success('Image pasted! Choose AI Extract to LaTeX or Insert as Diagram.');
            }
          };
          reader.readAsDataURL(blob);
        }
        return;
      }
    }
  };

  const handleDiagramUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a JPG/PNG image.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') {
        insertDiagramIntoLatexBox(ev.target.result);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Print A4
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

  // Save Paper
  const serializePaperContent = (): string => {
    const payload = {
      previewSource,
      sections: previewSource === 'ai-sections' ? sections : undefined,
      latexText,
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
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-extrabold border bg-emerald-50 text-emerald-800 border-emerald-200 shadow-sm">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Marks: {computedTotalMarks || maxMarks}M</span>
            </div>

            <button
              type="button"
              onClick={() => setIsAnswerKeyOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-bold backdrop-blur-sm cursor-pointer"
            >
              <Key className="w-4 h-4" />
              <span>Answer Key</span>
            </button>

            <button
              type="button"
              onClick={() => handlePrintElement('a4-preview-paper', `${examName} - ${examSubject}`)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white text-[#5B21B6] hover:bg-[#F5F3FF] text-xs font-extrabold shadow-md cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print A4</span>
            </button>
          </div>
        }
      />

      {/* Top Secondary Toolbar */}
      <div className="bg-white border-b border-[#DDD7F3] px-4 py-2 flex flex-wrap items-center justify-between gap-2 print:hidden shadow-sm z-10">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/question-bank')}
            className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl cursor-pointer"
            title="Back to Question Bank Hub"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {/* Two Clear Modes Only: AI Generator vs Direct LaTeX Code Box */}
          <div className="flex items-center p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('ai')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'ai'
                  ? 'bg-gradient-to-r from-[#5B21B6] to-[#4F46E5] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Paper Generator</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('latex')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-extrabold flex items-center gap-1.5 transition-all cursor-pointer ${
                activeTab === 'latex'
                  ? 'bg-gradient-to-r from-[#5B21B6] to-[#4F46E5] text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>LaTeX / Code Box</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/question-bank/saved-papers')}
            className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Saved Papers</span>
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
            <span>{isSaving ? 'Saving...' : paperId ? 'Update' : 'Save Paper'}</span>
          </button>
        </div>
      </div>

      {/* Main Workspace */}
      <div className="flex-1 flex overflow-hidden print:overflow-visible h-[calc(100vh-132px)] print:h-auto print:block">
        {/* Left Pane: ONLY AI Generator & Direct LaTeX Box */}
        <div
          style={{ width: `${leftWidth}%` }}
          className="p-4 overflow-y-auto border-r border-slate-200 bg-[#F8FAFC] print:hidden custom-scrollbar flex flex-col gap-3"
        >
          {activeTab === 'ai' ? (
            <div className="space-y-4">
              {/* Exam Quick Config Card */}
              <div className="bg-white rounded-2xl border border-[#DDD7F3] p-4 shadow-sm space-y-3">
                <div className="text-xs font-extrabold uppercase tracking-wider text-indigo-700 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4" />
                  <span>1. Choose Class, Subject &amp; Total Marks</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">
                      Class
                    </label>
                    <select
                      value={examClass}
                      onChange={(e) => {
                        setExamClass(e.target.value);
                        localStorage.setItem('qpg_exam_class', e.target.value);
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                    >
                      {CLASS_OPTIONS.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">
                      Subject
                    </label>
                    <select
                      value={examSubject}
                      onChange={(e) => {
                        setExamSubject(e.target.value);
                        localStorage.setItem('qpg_exam_subject', e.target.value);
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-[#F8FAFC] text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                    >
                      {SUBJECT_OPTIONS.map((sub) => (
                        <option key={sub} value={sub}>
                          {sub}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Target Marks 1-Click Pills */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 mb-1.5">
                    Total Paper Marks
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    {['40', '50', '80', '100'].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          setMaxMarks(m);
                          localStorage.setItem('qpg_max_marks', m);
                        }}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold border transition-all cursor-pointer ${
                          maxMarks === m
                            ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-indigo-50'
                        }`}
                      >
                        {m} Marks
                      </button>
                    ))}
                    <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border border-slate-200 bg-[#F8FAFC]">
                      <input
                        type="text"
                        value={maxMarks}
                        onChange={(e) => {
                          setMaxMarks(e.target.value);
                          localStorage.setItem('qpg_max_marks', e.target.value);
                        }}
                        className="w-10 bg-transparent text-xs font-extrabold text-indigo-700 text-center focus:outline-none"
                        placeholder="80"
                      />
                      <span className="text-[11px] font-bold text-slate-500">M</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Question Types Selector Card */}
              <div className="bg-white rounded-2xl border border-[#DDD7F3] p-4 shadow-sm space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-700">
                    2. Question Types to Include
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedQuestionTypes(
                        selectedQuestionTypes.length === QUESTION_TYPE_PILLS.length
                          ? []
                          : QUESTION_TYPE_PILLS.map((p) => p.id),
                      )
                    }
                    className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                  >
                    {selectedQuestionTypes.length === QUESTION_TYPE_PILLS.length
                      ? 'Clear All'
                      : 'Select All'}
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {QUESTION_TYPE_PILLS.map((pill) => {
                    const active = selectedQuestionTypes.includes(pill.id);
                    return (
                      <button
                        key={pill.id}
                        type="button"
                        onClick={() => toggleQuestionTypePill(pill.id)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          active
                            ? 'bg-violet-50 text-violet-800 border-violet-400 shadow-sm'
                            : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {active ? '✓ ' : '+ '}
                        {pill.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Syllabus / Prompt / Photo / Upload Card */}
              <div className="bg-white rounded-2xl border border-[#DDD7F3] p-4 shadow-sm space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-700">
                    3. Syllabus / Topics / Pattern Photo
                  </span>
                  <label className="px-3 py-1 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Photo / PDF / DOCX / TEX</span>
                    <input
                      type="file"
                      accept="image/*,application/pdf,.docx,.tex,.txt,.md"
                      onChange={handleAiFileUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <textarea
                  rows={5}
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  onPaste={handleAiImagePaste}
                  placeholder={`Type chapters or pattern instructions (or Ctrl+V paste textbook/pattern photo)...\nExample: Chapters 1 to 4 (Chemical Reactions, Acids & Bases, Metals, Electricity). Make an 80M paper with internal OR choices in 8M questions.`}
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] focus:bg-white p-3.5 text-xs sm:text-sm text-slate-800 focus:outline-none focus:border-indigo-500 resize-none"
                />

                {aiImageBase64 && (
                  <div className="relative inline-block">
                    <img
                      src={`data:${aiImageMimeType};base64,${aiImageBase64}`}
                      alt="Attached pattern"
                      className="h-24 rounded-xl border border-indigo-200 object-contain bg-white p-1"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setAiImageBase64('');
                        setAiImageMimeType('');
                      }}
                      className="absolute -top-2 -right-2 bg-rose-600 text-white rounded-full p-1 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}

                <input
                  type="text"
                  value={aiDifficultyNote}
                  onChange={(e) => setAiDifficultyNote(e.target.value)}
                  placeholder="Optional: Difficulty (Easy / Board Standard / Tough) or special notes..."
                  className="w-full rounded-xl border border-slate-200 bg-[#F8FAFC] px-3 py-2 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                />

                <button
                  type="button"
                  disabled={isGenerating}
                  onClick={handleBuildPaperWithAI}
                  className="w-full py-3 rounded-2xl bg-gradient-to-r from-[#5B21B6] via-[#6D28D9] to-[#4F46E5] text-white text-sm font-extrabold shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>
                    {isGenerating
                      ? `AI is Building ${maxMarks || '80'}M Paper...`
                      : `Build Complete ${maxMarks || '80'}M Paper with AI`}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            /* TAB 2: DIRECT LATEX & AI CODE GENERATOR BOX */
            <div className="flex flex-col flex-1 gap-2.5 min-h-0">
              <div className="bg-white rounded-2xl border border-[#DDD7F3] p-3 shadow-sm space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-extrabold text-indigo-950">
                      AI LaTeX Code Generator &amp; Direct Editor
                    </div>
                    <p className="text-[11px] font-medium text-slate-500">
                      Generate LaTeX code with AI from prompt, copied text, PDF, Word (.docx), or pasted photo (`Ctrl+V`).
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowInlineAiBar(!showInlineAiBar)}
                      className={`px-2.5 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1 cursor-pointer border transition-all ${
                        showInlineAiBar
                          ? 'bg-indigo-600 text-white border-indigo-600'
                          : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border-indigo-200'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>AI Generate Code</span>
                    </button>

                    <label className="px-2.5 py-1.5 rounded-xl bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 text-xs font-bold flex items-center gap-1 cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      <span>PDF / Word / Photo → AI</span>
                      <input
                        type="file"
                        accept="image/*,application/pdf,.docx,.tex,.txt,.md"
                        onChange={(e) => handleAiFileUpload(e, true)}
                        className="hidden"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(latexText);
                        toast.success('LaTeX code copied!');
                      }}
                      className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1 cursor-pointer"
                      title="Copy LaTeX Code"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy</span>
                    </button>

                    <input
                      type="file"
                      ref={diagramInputRef}
                      accept="image/*"
                      onChange={handleDiagramUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => diagramInputRef.current?.click()}
                      className="px-2.5 py-1.5 rounded-xl bg-fuchsia-50 hover:bg-fuchsia-100 text-fuchsia-700 border border-fuchsia-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                    >
                      <ImagePlus className="w-3.5 h-3.5" />
                      <span>Diagram</span>
                    </button>

                    <button
                      type="button"
                      disabled={isGenerating}
                      onClick={handleAiCleanLatexBox}
                      className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#4F46E5] text-white text-xs font-bold flex items-center gap-1 shadow-sm cursor-pointer disabled:opacity-60"
                      title="Convert pasted plain/messy text inside box into clean LaTeX with AI"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>AI Format</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setLatexText('');
                        setPreviewSource('latex');
                      }}
                      className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 cursor-pointer"
                      title="Clear Editor Box"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Inline AI LaTeX Code Generator Strip */}
                {showInlineAiBar && (
                  <div className="pt-2.5 border-t border-slate-100 space-y-2 bg-indigo-50/40 rounded-xl p-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-bold text-indigo-800 mr-1">Marks:</span>
                      {['40', '50', '80', '100'].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setMaxMarks(m)}
                          className={`px-2 py-0.5 rounded-lg text-[11px] font-extrabold border cursor-pointer ${
                            maxMarks === m
                              ? 'bg-indigo-600 text-white border-indigo-600'
                              : 'bg-white text-slate-700 border-slate-200'
                          }`}
                        >
                          {m}M
                        </button>
                      ))}
                    </div>
                    <textarea
                      rows={3}
                      value={aiPrompt}
                      onChange={(e) => setAiPrompt(e.target.value)}
                      onPaste={handleAiImagePaste}
                      placeholder="Type topic/prompt, paste copied questions, or Ctrl+V paste a paper photo to generate complete LaTeX code..."
                      className="w-full rounded-xl border border-indigo-200 bg-white p-2.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500 resize-none"
                    />
                    {aiImageBase64 && (
                      <div className="relative inline-block">
                        <img
                          src={`data:${aiImageMimeType};base64,${aiImageBase64}`}
                          alt="Attached"
                          className="h-16 rounded-lg border border-indigo-200 bg-white p-0.5 object-contain"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setAiImageBase64('');
                            setAiImageMimeType('');
                          }}
                          className="absolute -top-1.5 -right-1.5 bg-rose-600 text-white rounded-full p-0.5 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                    <div className="flex justify-end">
                      <button
                        type="button"
                        disabled={isGenerating}
                        onClick={() => runAiLatexGeneration({ switchToCodeTab: true })}
                        className="px-4 py-1.5 rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#4F46E5] text-white text-xs font-extrabold shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>
                          {isGenerating ? 'Generating LaTeX...' : `Generate ${maxMarks || '80'}M LaTeX Code`}
                        </span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Smart Banner when User Pastes Screenshot/Image Directly into Editor Box */}
                {pendingPastedDataUrl && (
                  <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <img
                        src={pendingPastedDataUrl}
                        alt="Pasted"
                        className="h-10 w-14 object-contain bg-white rounded border border-amber-200"
                      />
                      <span className="text-xs font-bold text-amber-900">
                        Image pasted! Extract questions to LaTeX or insert as Diagram?
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isGenerating}
                        onClick={() => {
                          const [prefix, b64] = pendingPastedDataUrl.split(',');
                          const mime = prefix.split(':')[1]?.split(';')[0] || 'image/png';
                          runAiLatexGeneration({
                            promptOverride:
                              'Extract all questions, options, equations, and marks from this pasted paper image into clean valid LaTeX code.',
                            imgBase64: b64,
                            imgMime: mime,
                            switchToCodeTab: true,
                          });
                        }}
                        className="px-3 py-1 rounded-lg bg-indigo-600 text-white text-xs font-bold cursor-pointer"
                      >
                        ✨ AI Extract to LaTeX
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          insertDiagramIntoLatexBox(pendingPastedDataUrl);
                          setPendingPastedDataUrl(null);
                        }}
                        className="px-3 py-1 rounded-lg bg-fuchsia-600 text-white text-xs font-bold cursor-pointer"
                      >
                        🖼️ Insert Diagram
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingPastedDataUrl(null)}
                        className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <textarea
                ref={latexTextareaRef}
                value={latexText}
                onPaste={handleLatexPaste}
                onChange={(e) => {
                  setLatexText(e.target.value);
                  setPreviewSource('latex');
                }}
                className="flex-1 w-full rounded-2xl border border-slate-200 bg-white p-4 font-mono text-xs leading-relaxed text-slate-800 focus:outline-none focus:border-indigo-500 resize-none min-h-[400px] shadow-sm"
                placeholder="Paste LaTeX code, copied text, or Ctrl+V a paper screenshot here... Or click 'AI Generate Code' / 'PDF / Word / Photo → AI' above!"
              />
            </div>
          )}
        </div>

        {/* Resizer Handle */}
        <div
          onMouseDown={() => {
            isDragging.current = true;
            document.body.style.cursor = 'col-resize';
            document.body.style.userSelect = 'none';
          }}
          className="w-1.5 bg-slate-200 hover:bg-indigo-400 cursor-col-resize transition-colors print:hidden"
          title="Drag to resize"
        />

        {/* Right Pane: Live A4 Board Paper Preview */}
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
                sections={previewSource === 'ai-sections' ? sections : undefined}
                content={previewSource === 'latex' ? latexText : undefined}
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
                rows={8}
                className="w-full rounded-xl border border-slate-200 p-4 font-mono text-xs sm:text-sm bg-[#F8FAFC] focus:bg-white focus:outline-none focus:border-amber-500"
                placeholder="AI-generated Answer Key & Marking Scheme appears here..."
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
                {answerKeyText || 'Generate a paper with AI to auto-create the Answer Key.'}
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
