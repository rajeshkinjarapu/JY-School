import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronLeft,
  Code2,
  Copy,
  Cpu,
  FileText,
  ImagePlus,
  Key,
  Layers,
  Maximize,
  Palette,
  Paperclip,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  Send,
  Settings,
  Sparkles,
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
  { id: 'MCQs (1M)', label: 'MCQs' },
  { id: 'Assertion & Reason (1M)', label: 'Assertion & Reason' },
  { id: 'Fill in the Blanks (1M)', label: 'Blanks' },
  { id: 'Match the Following', label: 'Match Table' },
  { id: 'Very Short Answer (2M)', label: '2 Marks' },
  { id: 'Short Answer (4M)', label: '4 Marks' },
  { id: 'Long Answer with [OR] choices (8M)', label: '8 Marks (OR)' },
  { id: 'SVG Diagram Questions', label: 'SVG Diagrams' },
];

type CommandBarMode = 'new' | 'edit' | 'paste';
type DensityMode = 'normal' | 'compact' | 'tight';
type SettingsTabId = 'header' | 'layout' | 'ai';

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
  const containerRef = useRef<HTMLDivElement>(null);
  const aiFileInputRef = useRef<HTMLInputElement>(null);
  const diagramInputRef = useRef<HTMLInputElement>(null);

  const [isSaving, setIsSaving] = useState(false);

  // Header & Full Paper Design Settings
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [activeSettingsTab, setActiveSettingsTab] = useState<SettingsTabId>('header');
  const [isAnswerKeyOpen, setIsAnswerKeyOpen] = useState(false);
  const [isCodeModalOpen, setIsCodeModalOpen] = useState(false);

  const [schoolName, setSchoolName] = useState<string>(
    () => localStorage.getItem('qpg_school_name') || 'SRI VENKATESWARA JY SCHOOL',
  );
  const [schoolSubtitle, setSchoolSubtitle] = useState<string>(
    () => localStorage.getItem('qpg_school_subtitle') || '(IIT-JEE/NEET Foundation – Olympiads)',
  );
  const [schoolAddress, setSchoolAddress] = useState<string>(
    () =>
      localStorage.getItem('qpg_school_address') ||
      'Opp. Hero Showroom, SVL Paradise Campus, Narasannapeta',
  );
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
  const [academicThemeVariant, setAcademicThemeVariant] = useState<
    'boxed' | 'classic-rule' | 'minimal'
  >(
    () =>
      (localStorage.getItem('qpg_theme_variant') as 'boxed' | 'classic-rule' | 'minimal') ||
      'boxed',
  );
  const [fontFamilyPreset, setFontFamilyPreset] = useState<'schola' | 'times' | 'sans'>(
    () => (localStorage.getItem('qpg_font_family') as 'schola' | 'times' | 'sans') || 'schola',
  );
  const [contentPaddingMm, setContentPaddingMm] = useState<'narrow' | 'standard' | 'wide'>(
    () =>
      (localStorage.getItem('qpg_content_padding') as 'narrow' | 'standard' | 'wide') ||
      'standard',
  );
  const [showHeader, setShowHeader] = useState<boolean>(
    () => localStorage.getItem('qpg_show_header') !== 'false',
  );
  const [showCandidateBox, setShowCandidateBox] = useState<boolean>(
    () => localStorage.getItem('qpg_show_candidate_box') === 'true',
  );
  const [sectionHeadingStyle, setSectionHeadingStyle] = useState<'roman' | 'alpha' | 'custom'>(
    () =>
      (localStorage.getItem('qpg_section_heading_style') as 'roman' | 'alpha' | 'custom') ||
      'roman',
  );
  const [diagramAlignChoice, setDiagramAlignChoice] = useState<'center' | 'float-right' | 'float-left'>('center');
  const questionDiagramInputRef = useRef<HTMLInputElement>(null);
  const [showInstructionsBox, setShowInstructionsBox] = useState<boolean>(
    () => localStorage.getItem('qpg_show_instructions') !== 'false',
  );
  const [showFooterMessage, setShowFooterMessage] = useState<boolean>(
    () => localStorage.getItem('qpg_show_footer') !== 'false',
  );
  const [footerText, setFooterText] = useState<string>(
    () => localStorage.getItem('qpg_footer_text') || '*** ALL THE BEST ***',
  );
  const [hideQuestionMarksBadge, setHideQuestionMarksBadge] = useState<boolean>(
    () => localStorage.getItem('qpg_hide_marks_badge') === 'true',
  );
  const [showPageBorder, setShowPageBorder] = useState<boolean>(
    () => localStorage.getItem('qpg_show_border') === 'true',
  );
  const [pageBorderPadding, setPageBorderPadding] = useState<string>(
    () => localStorage.getItem('qpg_border_padding') || 'medium',
  );
  const [pageBorderThickness, setPageBorderThickness] = useState<string>(
    () => localStorage.getItem('qpg_border_thickness') || 'medium',
  );
  const [pageBorderStyle, setPageBorderStyle] = useState<string>(
    () => localStorage.getItem('qpg_border_style') || 'solid',
  );
  const [watermarkText, setWatermarkText] = useState<string>(
    () => localStorage.getItem('qpg_watermark_text') || '',
  );
  const [watermarkOpacity, setWatermarkOpacity] = useState<number>(() =>
    Number(localStorage.getItem('qpg_watermark_opacity') || '0.06'),
  );

  // Structured Paper Data (Primary engine for click-to-edit + parallel AI + page guides)
  const [sections, setSections] = useState<PaperSection[]>(() =>
    BLUEPRINT_STARTERS[0].sections.map((s) => ({ ...s })),
  );
  const [rawLatexFallback, setRawLatexFallback] = useState<string>('');
  const [previewSource, setPreviewSource] = useState<'ai-sections' | 'latex'>('ai-sections');
  const [answerKeyText, setAnswerKeyText] = useState<string>('');
  const [inlineImages, setInlineImages] = useState<Record<string, FloatingImage | string>>({});

  // Canvas & Auto-Fit Page Metrics
  const previewPaneRef = useRef<HTMLDivElement>(null);
  const [previewZoom, setPreviewZoom] = useState<number>(0.82);
  const [isAutoFitZoom, setIsAutoFitZoom] = useState<boolean>(true);
  const [pageCount, setPageCount] = useState<number>(1);
  const [showPageGuides, setShowPageGuides] = useState<boolean>(
    () => localStorage.getItem('qpg_show_page_guides') !== 'false',
  );

  // AI Studio Panel State
  const [commandMode, setCommandMode] = useState<CommandBarMode>('new');
  const [selectedQuestionTypes, setSelectedQuestionTypes] = useState<string[]>([
    'MCQs (1M)',
    'Assertion & Reason (1M)',
    'Fill in the Blanks (1M)',
    'Very Short Answer (2M)',
    'Short Answer (4M)',
    'Long Answer with [OR] choices (8M)',
    'SVG Diagram Questions',
  ]);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiImageBase64, setAiImageBase64] = useState('');
  const [aiImageMimeType, setAiImageMimeType] = useState('');
  const [attachedFileName, setAttachedFileName] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStatus, setGenerationStatus] = useState('');
  const [generatingSectionIds, setGeneratingSectionIds] = useState<string[]>([]);

  // Inline Single Question Editor Modal
  const [editingTarget, setEditingTarget] = useState<{
    sectionId: string;
    originalBlock: string;
    draftText: string;
  } | null>(null);

  // Raw Code Drawer Draft
  const [codeDraft, setCodeDraft] = useState('');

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

  const computedTotalMarks = useMemo(() => {
    if (previewSource === 'ai-sections' && sections.length > 0) {
      return calculatePaperTotalMarks(sections) || Number(maxMarks || 0);
    }
    return Number(maxMarks || 0);
  }, [previewSource, sections, maxMarks]);

  const currentDensity: DensityMode =
    fontSize === 'xsmall' || questionSpacing === 'tight'
      ? 'tight'
      : fontSize === 'small' || questionSpacing === 'compact'
        ? 'compact'
        : 'normal';

  const applyDensityMode = (mode: DensityMode) => {
    if (mode === 'tight') {
      setFontSize('xsmall');
      setQuestionSpacing('tight');
      localStorage.setItem('qpg_font_size', 'xsmall');
      localStorage.setItem('qpg_spacing', 'tight');
      toast.success('Tight page fit applied (maximum content per A4 sheet)');
    } else if (mode === 'compact') {
      setFontSize('small');
      setQuestionSpacing('compact');
      localStorage.setItem('qpg_font_size', 'small');
      localStorage.setItem('qpg_spacing', 'compact');
      toast.success('Compact A4 spacing applied');
    } else {
      setFontSize('medium');
      setQuestionSpacing('normal');
      localStorage.setItem('qpg_font_size', 'medium');
      localStorage.setItem('qpg_spacing', 'normal');
      toast.success('Standard reading spacing restored');
    }
  };

  // Auto-sync School Header details directly from JY School Global /api/settings (no duplicate setup needed)
  useEffect(() => {
    api
      .get('/api/settings')
      .then((res) => {
        const s = res.data?.data ?? res.data;
        if (s?.schoolName) setSchoolName(s.schoolName);
        if (s?.schoolSubtitle) setSchoolSubtitle(s.schoolSubtitle);
        if (s?.address) setSchoolAddress(s.address);
        if (s?.logoUrl && !logoBase64) setLogoBase64(s.logoUrl);
      })
      .catch(() => {});
  }, [logoBase64]);

  // Auto-Fit right-side A4 preview cleanly to the available screen width
  useEffect(() => {
    if (!isAutoFitZoom) return;
    const el = previewPaneRef.current;
    if (!el) return;

    const updateFitZoom = () => {
      const availWidth = el.clientWidth - 28;
      if (availWidth <= 100) return;
      // 210mm A4 paper width at 96dpi is ~793.7px
      const fitted = Math.min(1.06, Math.max(0.54, Number((availWidth / 794).toFixed(2))));
      setPreviewZoom(fitted);
    };

    updateFitZoom();
    const ro = new ResizeObserver(updateFitZoom);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isAutoFitZoom]);

  const persistAllDesignSettings = () => {
    localStorage.setItem('qpg_school_name', schoolName);
    localStorage.setItem('qpg_school_subtitle', schoolSubtitle);
    localStorage.setItem('qpg_school_address', schoolAddress);
    localStorage.setItem('qpg_exam_name', examName);
    localStorage.setItem('qpg_exam_date', examDate);
    localStorage.setItem('qpg_exam_time', time);
    localStorage.setItem('qpg_exam_instructions', instructions);
    localStorage.setItem('qpg_font_size', fontSize);
    localStorage.setItem('qpg_spacing', questionSpacing);
    localStorage.setItem('qpg_theme_variant', academicThemeVariant);
    localStorage.setItem('qpg_font_family', fontFamilyPreset);
    localStorage.setItem('qpg_content_padding', contentPaddingMm);
    localStorage.setItem('qpg_show_header', String(showHeader));
    localStorage.setItem('qpg_show_candidate_box', String(showCandidateBox));
    localStorage.setItem('qpg_show_instructions', String(showInstructionsBox));
    localStorage.setItem('qpg_show_footer', String(showFooterMessage));
    localStorage.setItem('qpg_footer_text', footerText);
    localStorage.setItem('qpg_hide_marks_badge', String(hideQuestionMarksBadge));
    localStorage.setItem('qpg_show_border', String(showPageBorder));
    localStorage.setItem('qpg_border_padding', pageBorderPadding);
    localStorage.setItem('qpg_border_thickness', pageBorderThickness);
    localStorage.setItem('qpg_border_style', pageBorderStyle);
    localStorage.setItem('qpg_watermark_text', watermarkText);
    localStorage.setItem('qpg_watermark_opacity', String(watermarkOpacity));
    localStorage.setItem('qpg_show_page_guides', String(showPageGuides));
    localStorage.setItem('qpg_section_heading_style', sectionHeadingStyle);
  };

  const resetDesignDefaults = () => {
    setSchoolName('SRI VENKATESWARA JY SCHOOL');
    setSchoolSubtitle('(IIT-JEE/NEET Foundation – Olympiads)');
    setSchoolAddress('Opp. Hero Showroom, SVL Paradise Campus, Narasannapeta');
    setAcademicThemeVariant('boxed');
    setFontFamilyPreset('schola');
    setFontSize('medium');
    setQuestionSpacing('normal');
    setContentPaddingMm('standard');
    setShowHeader(true);
    setShowCandidateBox(false);
    setSectionHeadingStyle('roman');
    setShowInstructionsBox(true);
    setShowFooterMessage(true);
    setFooterText('*** ALL THE BEST ***');
    setHideQuestionMarksBadge(false);
    setShowPageBorder(false);
    setPageBorderPadding('medium');
    setPageBorderThickness('medium');
    setPageBorderStyle('solid');
    setWatermarkText('');
    setWatermarkOpacity(0.06);
    setShowPageGuides(true);
    toast.success('Paper design reset to default board theme!');
  };

  // Auto-load saved paper when ?id= is present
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
              setPreviewSource('ai-sections');
            } else if (parsed.latexText || parsed.text) {
              setRawLatexFallback(parsed.latexText || parsed.text);
              setPreviewSource('latex');
            }
            if (parsed.inlineImages) setInlineImages(parsed.inlineImages);
            if (parsed.examClass) setExamClass(parsed.examClass);
            if (parsed.maxMarks) setMaxMarks(String(parsed.maxMarks));
            if (parsed.answerKey) setAnswerKeyText(parsed.answerKey);
            if (parsed.fontSize) setFontSize(parsed.fontSize);
            if (parsed.questionSpacing) setQuestionSpacing(parsed.questionSpacing);
            if (parsed.schoolName) setSchoolName(parsed.schoolName);
            if (parsed.schoolSubtitle !== undefined) setSchoolSubtitle(parsed.schoolSubtitle);
            if (parsed.schoolAddress !== undefined) setSchoolAddress(parsed.schoolAddress);
            if (parsed.academicThemeVariant) setAcademicThemeVariant(parsed.academicThemeVariant);
            if (parsed.fontFamilyPreset) setFontFamilyPreset(parsed.fontFamilyPreset);
            if (parsed.contentPaddingMm) setContentPaddingMm(parsed.contentPaddingMm);
            if (typeof parsed.showHeader === 'boolean') setShowHeader(parsed.showHeader);
            if (typeof parsed.showCandidateBox === 'boolean') setShowCandidateBox(parsed.showCandidateBox);
            if (typeof parsed.showInstructionsBox === 'boolean') setShowInstructionsBox(parsed.showInstructionsBox);
            if (typeof parsed.showFooterMessage === 'boolean') setShowFooterMessage(parsed.showFooterMessage);
            if (parsed.footerText !== undefined) setFooterText(parsed.footerText);
            if (typeof parsed.hideQuestionMarksBadge === 'boolean') setHideQuestionMarksBadge(parsed.hideQuestionMarksBadge);
            if (typeof parsed.showPageBorder === 'boolean') {
              setShowPageBorder(parsed.showPageBorder);
            }
            if (parsed.pageBorderPadding) setPageBorderPadding(parsed.pageBorderPadding);
            if (parsed.pageBorderThickness) setPageBorderThickness(parsed.pageBorderThickness);
            if (parsed.pageBorderStyle) setPageBorderStyle(parsed.pageBorderStyle);
            if (parsed.watermarkText !== undefined) setWatermarkText(parsed.watermarkText);
            if (typeof parsed.watermarkOpacity === 'number') setWatermarkOpacity(parsed.watermarkOpacity);
            if (parsed.sectionHeadingStyle) setSectionHeadingStyle(parsed.sectionHeadingStyle);
          } catch (err) {
            console.error('Failed to parse saved paper:', err);
          }
        } else if (raw) {
          setRawLatexFallback(raw);
          setPreviewSource('latex');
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

  // Helper to apply returned sections cleanly
  const normalizeAiSections = (rawSections: any[]): PaperSection[] => {
    return rawSections.map((s: any, idx: number) => ({
      id: s.id || `sec-${Date.now()}-${idx}`,
      name: s.name || `SECTION - ${idx + 1}`,
      sectionType: s.sectionType || 'MIXED',
      instructions: s.instructions || 'Answer all questions.',
      marksPerQuestion: String(s.marksPerQuestion || '1'),
      totalQuestions: String(s.totalQuestions || '5'),
      attemptCount: String(s.attemptCount || s.totalQuestions || '5'),
      layout: '1-col',
      numberingMode: idx === 0 ? 'restart' : s.numberingMode || 'continue',
      marksMode: s.marksMode || 'uniform',
      content: s.content || '',
    }));
  };

  /**
   * 2-Step Parallel AI Paper Pipeline:
   * Step 1 (~1.5s): Plan fast blueprint -> immediately paint skeleton sections on A4 canvas
   * Step 2 (Parallel): Generate every section simultaneously & stream them live onto the sheet
   */
  const runParallelPaperBuilder = async (opts?: {
    promptOverride?: string;
    targetMarksOverride?: string;
    starterSections?: PaperSection[];
    starterExamName?: string;
    starterTime?: string;
    starterInstructions?: string;
  }) => {
    const promptVal = (opts?.promptOverride ?? aiPrompt).trim();
    const targetMarks = opts?.targetMarksOverride || maxMarks || '80';
    if (opts?.targetMarksOverride) {
      setMaxMarks(opts.targetMarksOverride);
      localStorage.setItem('qpg_max_marks', opts.targetMarksOverride);
    }

    setIsGenerating(true);
    setGenerationStatus('Planning section blueprint...');
    const toastId = toast.loading(`Planning ${targetMarks}M blueprint...`, { id: 'parallel-ai' });

    try {
      const typesText =
        selectedQuestionTypes.length > 0
          ? `Preferred Question Types: ${selectedQuestionTypes.join(', ')}.`
          : 'Balanced board exam mix (MCQs, Assertion-Reason, Blanks, 2M, 4M, 8M [OR] choices, SVG Diagrams).';

      const fullPrompt = [
        typesText,
        promptVal
          ? `Teacher Instructions / Syllabus / Topics:\n${promptVal}`
          : `Create an authentic complete ${targetMarks}M paper covering core syllabus of ${examClass} ${examSubject}.`,
      ].join('\n\n');

      let plannedSections: PaperSection[] = [];

      if (opts?.starterSections && opts.starterSections.length > 0) {
        plannedSections = opts.starterSections.map((s, idx) => ({
          ...s,
          id: `sec-${Date.now()}-${idx}`,
          content: '',
        }));
        if (opts.starterExamName) setExamName(opts.starterExamName);
        if (opts.starterTime) setTime(opts.starterTime);
        if (opts.starterInstructions) setInstructions(opts.starterInstructions);
      } else {
        const planRes = await api.post(
          '/api/questions/generate-academic-paper',
          {
            mode: 'plan-blueprint',
            promptText: fullPrompt,
            subject: examSubject,
            examClass,
            totalMarks: targetMarks,
            provider: activeAiModel,
            apiKey: getSelectedApiKey(),
            imageBase64: aiImageBase64 || undefined,
            imageMimeType: aiImageMimeType || undefined,
          },
          { timeout: 60000 },
        );

        const planData = planRes.data;
        if (!Array.isArray(planData?.blueprint) || planData.blueprint.length === 0) {
          throw new Error('Could not plan paper sections. Please try again.');
        }

        if (planData.examName) setExamName(planData.examName);
        if (planData.maxMarks) setMaxMarks(String(planData.maxMarks));
        if (planData.time) setTime(planData.time);
        if (planData.instructions) setInstructions(planData.instructions);

        plannedSections = normalizeAiSections(
          planData.blueprint.map((b: any) => ({ ...b, content: '' })),
        );
      }

      // Immediately render skeleton sections on the full-screen A4 paper
      setPreviewSource('ai-sections');
      setSections(plannedSections);
      const sectionIds = plannedSections.map((s) => s.id);
      setGeneratingSectionIds(sectionIds);

      let completedCount = 0;
      const sectionAnswerKeys: Record<string, string> = {};
      let runningQNum = 1;

      const startNumbers = plannedSections.map((sec, idx) => {
        const startAt = idx === 0 || sec.numberingMode === 'restart' ? 1 : runningQNum;
        const count = Math.max(1, Number(sec.totalQuestions || 1));
        runningQNum = startAt + count;
        return startAt;
      });

      setGenerationStatus(`Generating ${plannedSections.length} sections cleanly...`);
      toast.loading(`⚡ Writing ${plannedSections.length} sections...`, { id: toastId });

      // Concurrency-limited worker queue (max 2 parallel + 1 automatic retry) to avoid Gemini burst rate limits
      const generateSingleSectionWithRetry = async (sec: PaperSection, idx: number) => {
        const requestPayload = {
          mode: 'active-section',
          activeSection: sec,
          questionStartNumber: startNumbers[idx],
          includeSvgDiagrams: selectedQuestionTypes.includes('SVG Diagram Questions'),
          promptText: `${fullPrompt}\nSection Focus: ${(sec as any).focusTopics || sec.name}`,
          subject: examSubject,
          examClass,
          totalMarks: targetMarks,
          provider: activeAiModel,
          apiKey: getSelectedApiKey(),
        };

        let lastErr: any = null;
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            if (attempt > 0) await new Promise((r) => setTimeout(r, 1200));
            const secRes = await api.post('/api/questions/generate-academic-paper', requestPayload, {
              timeout: 120000,
            });
            const content = secRes.data?.content || '';
            const key = secRes.data?.answerKey || '';
            sectionAnswerKeys[sec.id] = `${sec.name}:\n${key}`;
            setSections((prev) =>
              prev.map((item) => (item.id === sec.id ? { ...item, content } : item)),
            );
            return;
          } catch (err) {
            lastErr = err;
          }
        }
        console.error(`Section ${sec.name} error after retry:`, lastErr);
        setSections((prev) =>
          prev.map((item) =>
            item.id === sec.id
              ? {
                  ...item,
                  content: `${startNumbers[idx]}. [Generation interrupted — hover & click ↻ Swap AI or use Edit to retry] [MARKS:${sec.marksPerQuestion}]`,
                }
              : item,
          ),
        );
      };

      const queue = plannedSections.map((sec, idx) => ({ sec, idx }));
      const workerCount = Math.min(2, queue.length);
      await Promise.all(
        Array.from({ length: workerCount }).map(async () => {
          while (queue.length > 0) {
            const nextItem = queue.shift();
            if (!nextItem) break;
            try {
              await generateSingleSectionWithRetry(nextItem.sec, nextItem.idx);
            } finally {
              completedCount += 1;
              setGeneratingSectionIds((prev) => prev.filter((id) => id !== nextItem.sec.id));
              setGenerationStatus(`Completed ${completedCount}/${plannedSections.length} sections`);
              toast.loading(`⚡ Generated ${completedCount}/${plannedSections.length} sections...`, {
                id: toastId,
              });
            }
          }
        }),
      );

      const combinedKeys = plannedSections
        .map((s) => sectionAnswerKeys[s.id])
        .filter(Boolean)
        .join('\n\n');
      if (combinedKeys) setAnswerKeyText(combinedKeys);

      setAiImageBase64('');
      setAiImageMimeType('');
      setAttachedFileName('');
      toast.success(`Complete ${targetMarks}M Question Paper & Answer Key ready!`, { id: toastId });
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'AI generation failed.', {
        id: toastId,
      });
    } finally {
      setIsGenerating(false);
      setGenerationStatus('');
      setGeneratingSectionIds([]);
    }
  };

  /**
   * Parse Pasted Raw Paper / LaTeX / Image / PDF into clean structured sections
   */
  const runParsePastedOrUploaded = async (opts?: {
    rawInputOverride?: string;
    imgBase64?: string;
    imgMime?: string;
  }) => {
    const rawText = (opts?.rawInputOverride ?? aiPrompt).trim();
    const useImg64 = opts?.imgBase64 ?? aiImageBase64;
    const useImgMime = opts?.imgMime ?? aiImageMimeType;

    if (!rawText && !useImg64) {
      toast.error('Please paste paper text / LaTeX code or attach a PDF / Photo first.');
      return;
    }

    setIsGenerating(true);
    setGenerationStatus('Converting input into clean A4 paper...');
    const toastId = toast.loading('AI is structuring every question onto the A4 sheet...');

    try {
      const res = await api.post(
        '/api/questions/generate-academic-paper',
        {
          mode: 'parse-pasted-paper',
          promptText: rawText || 'Extract ALL questions, options, formulas, and marks cleanly.',
          subject: examSubject,
          examClass,
          totalMarks: maxMarks || '80',
          includeSvgDiagrams: true,
          provider: activeAiModel,
          apiKey: getSelectedApiKey(),
          imageBase64: useImg64 || undefined,
          imageMimeType: useImgMime || undefined,
        },
        { timeout: 180000 },
      );

      const data = res.data;
      if (Array.isArray(data?.sections) && data.sections.length > 0) {
        setSections(normalizeAiSections(data.sections));
        setPreviewSource('ai-sections');
        if (data.examName) setExamName(data.examName);
        if (data.examClass) setExamClass(data.examClass);
        if (data.examSubject) setExamSubject(data.examSubject);
        if (data.maxMarks) setMaxMarks(String(data.maxMarks));
        if (data.time) setTime(data.time);
        if (data.instructions) setInstructions(data.instructions);
        if (data.answerKey) setAnswerKeyText(data.answerKey);
        setAiPrompt('');
        setAiImageBase64('');
        setAiImageMimeType('');
        setAttachedFileName('');
        toast.success('Paper structured onto A4 canvas!', { id: toastId });
      } else {
        throw new Error('Could not extract questions from input.');
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Conversion failed.', {
        id: toastId,
      });
    } finally {
      setIsGenerating(false);
      setGenerationStatus('');
    }
  };

  /**
   * Conversational AI Edit across the existing paper
   */
  const runConversationalEdit = async () => {
    if (!aiPrompt.trim()) {
      toast.error('Type what you want to change (e.g., "Make Section B harder" or "Add 2 diagram questions").');
      return;
    }

    setIsGenerating(true);
    setGenerationStatus('Applying AI edit to your paper...');
    const toastId = toast.loading('Updating paper with AI...');

    try {
      const res = await api.post(
        '/api/questions/generate-academic-paper',
        {
          mode: 'ai-edit-paper',
          promptText: aiPrompt.trim(),
          currentSections: sections,
          subject: examSubject,
          examClass,
          totalMarks: maxMarks,
          includeSvgDiagrams: true,
          provider: activeAiModel,
          apiKey: getSelectedApiKey(),
        },
        { timeout: 180000 },
      );

      const data = res.data;
      if (Array.isArray(data?.sections) && data.sections.length > 0) {
        setSections(normalizeAiSections(data.sections));
        setPreviewSource('ai-sections');
        if (data.answerKey) setAnswerKeyText(data.answerKey);
        setAiPrompt('');
        toast.success(data.summary || 'Paper updated!', { id: toastId });
      } else {
        throw new Error('AI returned no updated sections.');
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'AI edit failed.', {
        id: toastId,
      });
    } finally {
      setIsGenerating(false);
      setGenerationStatus('');
    }
  };

  /**
   * Instant 1-Question AI Swap directly from hover button on A4 paper
   */
  const handleRegenerateSingleQuestion = async (sectionId: string, originalBlock: string) => {
    const targetSec = sections.find((s) => s.id === sectionId);
    if (!targetSec) return;

    const toastId = toast.loading('Swapping question with AI...');
    try {
      const res = await api.post(
        '/api/questions/generate-academic-paper',
        {
          mode: 'regenerate-question',
          activeSection: {
            name: targetSec.name,
            sectionType: targetSec.sectionType,
            marksPerQuestion: targetSec.marksPerQuestion,
          },
          currentQuestion: originalBlock,
          subject: examSubject,
          examClass,
          includeSvgDiagrams: true,
          provider: activeAiModel,
          apiKey: getSelectedApiKey(),
        },
        { timeout: 60000 },
      );

      const newQ = res.data?.newQuestion;
      if (!newQ) throw new Error('No replacement received.');

      setSections((prev) =>
        prev.map((sec) => {
          if (sec.id !== sectionId) return sec;
          const updatedContent = sec.content.includes(originalBlock)
            ? sec.content.replace(originalBlock, newQ.trim())
            : `${sec.content}\n\n${newQ.trim()}`;
          return { ...sec, content: updatedContent };
        }),
      );

      if (res.data?.newAnswerKey) {
        setAnswerKeyText((prev) =>
          prev ? `${prev}\n• Updated Question Key: ${res.data.newAnswerKey}` : res.data.newAnswerKey,
        );
      }
      toast.success('Question swapped!', { id: toastId });
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Swap failed.', { id: toastId });
    }
  };

  const handleSaveInlineQuestionEdit = () => {
    if (!editingTarget) return;
    const { sectionId, originalBlock, draftText } = editingTarget;
    setSections((prev) =>
      prev.map((sec) => {
        if (sec.id !== sectionId) return sec;
        const cleanDraft = draftText.trim();
        if (!cleanDraft) {
          // Delete block if emptied
          const updated = sec.content
            .replace(originalBlock, '')
            .replace(/\n{3,}/g, '\n\n')
            .trim();
          return { ...sec, content: updated };
        }
        const updatedContent = sec.content.includes(originalBlock)
          ? sec.content.replace(originalBlock, cleanDraft)
          : `${sec.content}\n\n${cleanDraft}`;
        return { ...sec, content: updatedContent };
      }),
    );
    setEditingTarget(null);
    toast.success('Question updated on A4 paper!');
  };

  // Handle Unified Bottom Bar Submit
  const handleCommandBarSubmit = () => {
    if (isGenerating) return;
    if (commandMode === 'new') {
      runParallelPaperBuilder();
      return;
    }
    if (commandMode === 'edit') {
      runConversationalEdit();
      return;
    }
    runParsePastedOrUploaded();
  };

  // File upload handler (Word .docx, PDF, Image, or .tex/.txt)
  const handleFileAttached = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 15 * 1024 * 1024) {
      toast.error('File too large! Max 15MB.');
      e.target.value = '';
      return;
    }

    const ext = '.' + (file.name.split('.').pop()?.toLowerCase() || '');
    if (ext === '.doc') {
      toast.error('Old .doc format unsupported. Save as .docx first.');
      e.target.value = '';
      return;
    }

    if (ext === '.docx') {
      const toastId = toast.loading('AI is reading Word document onto your A4 paper...');
      setIsGenerating(true);
      setGenerationStatus('Importing Word (.docx) document...');
      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('subject', examSubject);
        formData.append('outputMode', 'academic-sections');
        if (activeAiModel === 'gemini' && geminiApiKey) formData.append('apiKey', geminiApiKey);

        const response = await api.post('/api/questions/import-docx', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 180000,
        });
        const data = response.data;
        if (Array.isArray(data?.sections) && data.sections.length > 0) {
          setSections(normalizeAiSections(data.sections));
          setPreviewSource('ai-sections');
          if (data.examName) setExamName(data.examName);
          if (data.maxMarks) setMaxMarks(String(data.maxMarks));
          if (data.time) setTime(data.time);
          if (data.instructions) setInstructions(data.instructions);
          if (data.answerKey) setAnswerKeyText(data.answerKey);
          toast.success('Word paper loaded directly onto A4 sheet!', { id: toastId });
        } else {
          toast.error('No questions found in Word document.', { id: toastId });
        }
      } catch (err: any) {
        toast.error(err?.response?.data?.message || 'Word extraction failed.', { id: toastId });
      } finally {
        setIsGenerating(false);
        setGenerationStatus('');
      }
      e.target.value = '';
      return;
    }

    if (['.tex', '.txt', '.md'].includes(ext) || file.type.startsWith('text/')) {
      const reader = new FileReader();
      reader.onload = async (ev) => {
        const txt = (ev.target?.result as string) || '';
        setCommandMode('paste');
        await runParsePastedOrUploaded({ rawInputOverride: txt });
      };
      reader.readAsText(file);
      e.target.value = '';
      return;
    }

    // PDF or Image -> read & either convert directly or attach
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const result = ev.target?.result as string;
      const [prefix, base64] = result.split(',');
      const mime = prefix.split(':')[1]?.split(';')[0] || 'image/jpeg';
      setAiImageBase64(base64);
      setAiImageMimeType(mime);
      setAttachedFileName(file.name);
      if (commandMode === 'paste') {
        await runParsePastedOrUploaded({ imgBase64: base64, imgMime: mime });
      } else {
        toast.success(`Attached ${file.name}! Click Build Paper or switch to Paste mode to extract verbatim.`);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Clipboard image paste inside command bar
  const handleCommandBarPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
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
            setAttachedFileName('Pasted Screenshot');
            toast.success('Screenshot attached for AI!');
          };
          reader.readAsDataURL(blob);
        }
        return;
      }
    }
  };

  // Insert floating draggable diagram image onto the paper
  const handleDiagramUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please select a JPG/PNG diagram image.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const dataUrl = ev.target?.result;
      if (typeof dataUrl === 'string') {
        const id = `img_${Math.random().toString(36).substring(2, 8)}`;
        setInlineImages((prev) => ({
          ...prev,
          [id]: { dataUrl, x: 70, y: 120, width: 220, height: 155 },
        }));
        toast.success('Draggable diagram placed on paper! Drag/resize it anywhere.');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Print clean A4 via isolated iframe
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

  // Save / Update Paper
  const serializePaperContent = (): string => {
    const payload = {
      previewSource,
      sections: previewSource === 'ai-sections' ? sections : undefined,
      latexText: previewSource === 'latex' ? rawLatexFallback : sectionsToReadableLatex(sections),
      inlineImages,
      examClass,
      maxMarks: String(computedTotalMarks || maxMarks),
      answerKey: answerKeyText,
      fontSize,
      questionSpacing,
      schoolName,
      schoolSubtitle,
      schoolAddress,
      academicThemeVariant,
      fontFamilyPreset,
      contentPaddingMm,
      showHeader,
      showCandidateBox,
      showInstructionsBox,
      showFooterMessage,
      footerText,
      hideQuestionMarksBadge,
      showPageBorder,
      pageBorderPadding,
      pageBorderThickness,
      pageBorderStyle,
      watermarkText,
      watermarkOpacity,
      sectionHeadingStyle,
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
        toast.success('Paper updated!', { id: 'save-qpg' });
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

  const sheetCount = Math.ceil(pageCount / 2);

  return (
    <div
      ref={containerRef}
      className="flex flex-col h-full lg:h-[calc(100vh-64px)] lg:overflow-hidden bg-[#F4F7FC] print:h-auto print:overflow-visible print:block relative"
    >
      <PageHeader
        title="Question Paper Studio"
        icon={<Sparkles className="w-5 h-5 text-white" />}
        action={
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => navigate('/question-bank')}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-bold cursor-pointer transition-all"
              title="Back to Question Bank Hub"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Hub</span>
            </button>

            <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-extrabold bg-emerald-500 text-white shadow-sm">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{computedTotalMarks || maxMarks}M</span>
            </div>

            <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-extrabold bg-sky-500 text-white shadow-sm">
              <Layers className="w-3.5 h-3.5" />
              <span>
                {pageCount}P • {sheetCount} {sheetCount === 1 ? 'Sheet' : 'Sheets'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => navigate('/question-bank/saved-papers')}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-400/25 hover:bg-sky-400/40 text-white border border-sky-200/40 text-xs font-bold cursor-pointer transition-all"
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Saved</span>
            </button>

            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-500/35 hover:bg-violet-500/55 text-white border border-violet-200/40 text-xs font-extrabold cursor-pointer transition-all"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Paper Design</span>
            </button>

            <button
              type="button"
              onClick={() => setIsAnswerKeyOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 hover:from-amber-300 hover:to-orange-300 text-amber-950 text-xs font-extrabold shadow-sm cursor-pointer transition-all"
            >
              <Key className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Answer Key</span>
            </button>

            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white text-xs font-extrabold shadow-sm disabled:opacity-60 cursor-pointer transition-all"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{isSaving ? 'Saving...' : paperId ? 'Update' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={() => handlePrintElement('a4-preview-paper', `${examName} - ${examSubject}`)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white text-[#5B21B6] hover:bg-[#F5F3FF] text-xs font-extrabold shadow-md cursor-pointer transition-all"
            >
              <Printer className="w-4 h-4" />
              <span>Print A4</span>
            </button>
          </div>
        }
      />

      {/* Hidden inputs for Floating Diagram */}
      <input
        ref={diagramInputRef}
        type="file"
        accept="image/*"
        onChange={handleDiagramUpload}
        className="hidden"
      />

      {/* Main Two-Pane Full-Screen Colorful Studio */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden print:overflow-visible print:h-auto print:block">
        {/* LEFT SIDE: Vibrant Colorful Pastel Light-Theme AI Studio */}
        <aside className="w-full lg:w-[44%] xl:w-[45%] lg:max-w-[600px] flex-shrink-0 bg-[#F4F7FC] border-b lg:border-b-0 lg:border-r border-[#DDD6FE] p-3.5 sm:p-4 overflow-y-auto custom-scrollbar print:hidden space-y-3">
          {/* Mode Switcher */}
          <div className="grid grid-cols-3 p-1 bg-white rounded-2xl border border-[#DDD6FE] shadow-sm">
            <button
              type="button"
              onClick={() => setCommandMode('new')}
              className={`py-2 px-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                commandMode === 'new'
                  ? 'bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white shadow-md'
                  : 'text-slate-600 hover:text-indigo-700 hover:bg-indigo-50/50'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Build</span>
            </button>
            <button
              type="button"
              onClick={() => setCommandMode('edit')}
              className={`py-2 px-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                commandMode === 'edit'
                  ? 'bg-gradient-to-r from-[#EC4899] to-[#8B5CF6] text-white shadow-md'
                  : 'text-slate-600 hover:text-fuchsia-700 hover:bg-fuchsia-50/50'
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>AI Edit</span>
            </button>
            <button
              type="button"
              onClick={() => setCommandMode('paste')}
              className={`py-2 px-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                commandMode === 'paste'
                  ? 'bg-gradient-to-r from-[#10B981] to-[#0284C7] text-white shadow-md'
                  : 'text-slate-600 hover:text-emerald-700 hover:bg-emerald-50/50'
              }`}
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Paste / Import</span>
            </button>
          </div>

          {/* CARD 1: Class, Subject, Marks & 1-Click Preset Builders (Violet Pastel Gradient) */}
          <div className="rounded-2xl p-3.5 bg-gradient-to-br from-[#EDE9FE] via-[#F5F3FF] to-white border border-[#DDD6FE] shadow-sm space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#5B21B6] text-white flex items-center justify-center shadow-sm">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-xs font-extrabold text-slate-800">Exam Setup &amp; Quick Build</h3>
                  <p className="text-[10px] font-semibold text-violet-700">
                    Choose class, subject, marks or launch 1-click AI
                  </p>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-white/90 text-[#5B21B6] border border-[#DDD6FE]">
                Fast AI
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <select
                value={examClass}
                onChange={(e) => {
                  setExamClass(e.target.value);
                  localStorage.setItem('qpg_exam_class', e.target.value);
                }}
                className="px-2.5 py-2 rounded-xl border border-violet-200 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-violet-500 shadow-sm"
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
                className="px-2.5 py-2 rounded-xl border border-violet-200 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-violet-500 shadow-sm"
              >
                {SUBJECT_OPTIONS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>

              <div className="flex items-center rounded-xl border border-violet-200 bg-white px-2.5 py-1.5 shadow-sm">
                <span className="text-[10px] font-extrabold text-violet-600 mr-1">Marks:</span>
                <input
                  type="text"
                  value={maxMarks}
                  onChange={(e) => {
                    setMaxMarks(e.target.value);
                    localStorage.setItem('qpg_max_marks', e.target.value);
                  }}
                  className="w-full bg-transparent text-xs font-extrabold text-indigo-800 focus:outline-none text-center"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                disabled={isGenerating}
                onClick={() =>
                  runParallelPaperBuilder({
                    targetMarksOverride: '80',
                    starterSections: BLUEPRINT_STARTERS[0].sections,
                    starterExamName: BLUEPRINT_STARTERS[0].examName,
                    starterTime: BLUEPRINT_STARTERS[0].time,
                    starterInstructions: BLUEPRINT_STARTERS[0].instructions,
                    promptOverride:
                      aiPrompt ||
                      `Generate a complete 80M ${examClass} ${examSubject} Board Exam Paper with MCQs, Assertion-Reason, Blanks, 2M, 4M (including SVG Diagrams), and 8M [OR] choices.`,
                  })
                }
                className="py-2 px-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white text-[11px] font-extrabold text-center shadow-sm transition-all cursor-pointer disabled:opacity-50"
              >
                ⚡ 80M Board
              </button>
              <button
                type="button"
                disabled={isGenerating}
                onClick={() =>
                  runParallelPaperBuilder({
                    targetMarksOverride: '100',
                    starterSections: BLUEPRINT_STARTERS[1].sections,
                    starterExamName: BLUEPRINT_STARTERS[1].examName,
                    starterTime: BLUEPRINT_STARTERS[1].time,
                    starterInstructions: BLUEPRINT_STARTERS[1].instructions,
                    promptOverride:
                      aiPrompt ||
                      `Generate a complete 100M ${examClass} ${examSubject} Grand Test Paper covering all sections with SVG diagrams where needed.`,
                  })
                }
                className="py-2 px-2 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-700 hover:to-purple-700 text-white text-[11px] font-extrabold text-center shadow-sm transition-all cursor-pointer disabled:opacity-50"
              >
                ⚡ 100M Grand
              </button>
              <button
                type="button"
                disabled={isGenerating}
                onClick={() =>
                  runParallelPaperBuilder({
                    targetMarksOverride: '50',
                    starterSections: BLUEPRINT_STARTERS[2].sections,
                    starterExamName: BLUEPRINT_STARTERS[2].examName,
                    starterTime: BLUEPRINT_STARTERS[2].time,
                    starterInstructions: BLUEPRINT_STARTERS[2].instructions,
                    promptOverride:
                      aiPrompt || `Generate a 50M ${examClass} ${examSubject} Unit Assessment Paper.`,
                  })
                }
                className="py-2 px-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white text-[11px] font-extrabold text-center shadow-sm transition-all cursor-pointer disabled:opacity-50"
              >
                ⚡ 50M Unit
              </button>
            </div>
          </div>

          {/* CARD 2: Question Types & Quick Diagram / LaTeX Tools (Sky Pastel Gradient) */}
          {commandMode === 'new' && (
            <div className="rounded-2xl p-3.5 bg-gradient-to-br from-[#E0F2FE] via-[#F0F9FF] to-white border border-[#BAE6FD] shadow-sm space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#0284C7] to-[#0369A1] text-white flex items-center justify-center shadow-sm">
                    <Layers className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-xs font-extrabold text-slate-800">
                    Question Types &amp; Tools
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => diagramInputRef.current?.click()}
                    className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[10px] font-extrabold flex items-center gap-1 cursor-pointer"
                  >
                    <ImagePlus className="w-3 h-3" />
                    <span>+ Diagram</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setCodeDraft(
                        previewSource === 'latex'
                          ? rawLatexFallback
                          : sectionsToReadableLatex(sections),
                      );
                      setIsCodeModalOpen(true);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-[10px] font-extrabold flex items-center gap-1 cursor-pointer"
                  >
                    <Code2 className="w-3 h-3" />
                    <span>LaTeX</span>
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {QUESTION_TYPE_PILLS.map((pill) => {
                  const active = selectedQuestionTypes.includes(pill.id);
                  return (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => toggleQuestionTypePill(pill.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold border transition-all cursor-pointer ${
                        active
                          ? 'bg-gradient-to-r from-[#0284C7] to-[#2563EB] text-white border-transparent shadow-sm'
                          : 'bg-white text-slate-600 border-sky-200 hover:bg-sky-50'
                      }`}
                    >
                      {active ? '✓ ' : '+ '}
                      {pill.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* CARD 3: Main AI Prompt / Upload / Paste Studio (Amber/Indigo Pastel Gradient) */}
          <div className="rounded-2xl p-4 bg-gradient-to-br from-[#FFFBEB] via-white to-[#EEF2FF] border border-[#C7D2FE] shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#F59E0B] to-[#D97706] text-white flex items-center justify-center shadow-sm">
                  {commandMode === 'new' ? (
                    <Sparkles className="w-4 h-4" />
                  ) : commandMode === 'edit' ? (
                    <Wand2 className="w-4 h-4" />
                  ) : (
                    <FileText className="w-4 h-4" />
                  )}
                </div>
                <span className="text-xs font-extrabold text-slate-800">
                  {commandMode === 'new'
                    ? 'Topics, Chapters & Instructions'
                    : commandMode === 'edit'
                      ? 'Tell AI What to Update'
                      : 'Paste Paper Text, LaTeX or File'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => aiFileInputRef.current?.click()}
                className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white text-[11px] font-extrabold flex items-center gap-1 shadow-sm cursor-pointer transition-all"
                title="Upload Word (.docx), PDF, Photo, or .tex file"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>PDF / Word / Photo</span>
              </button>
              <input
                ref={aiFileInputRef}
                type="file"
                accept="image/*,.pdf,.docx,.tex,.txt"
                onChange={handleFileAttached}
                className="hidden"
              />
            </div>

            {attachedFileName && (
              <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                <span className="truncate flex items-center gap-1.5">
                  <Paperclip className="w-3.5 h-3.5 flex-shrink-0" />
                  {attachedFileName}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setAiImageBase64('');
                    setAiImageMimeType('');
                    setAttachedFileName('');
                  }}
                  className="p-0.5 hover:text-rose-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <textarea
              rows={commandMode === 'paste' ? 12 : 6}
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              onPaste={handleCommandBarPaste}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  handleCommandBarSubmit();
                }
              }}
              placeholder={
                commandMode === 'new'
                  ? `Example:\n"Class 10 Science 80M — Chapters: Light, Electricity, Metals & Non-Metals. Include ray & circuit SVG diagrams."\n\n(Press Ctrl+V to paste a pattern photo or upload PDF/Word above!)`
                  : commandMode === 'edit'
                    ? `Example:\n"Make Section III questions more challenging" OR "Translate Section I to Telugu" OR "Add a triangle SVG question"`
                    : `Paste any copied exam paper text OR raw LaTeX code here — AI will automatically format every section cleanly onto the A4 sheet.`
              }
              className="w-full rounded-xl border border-indigo-200 bg-white p-3 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 leading-relaxed shadow-inner"
            />

            <button
              type="button"
              onClick={handleCommandBarSubmit}
              disabled={isGenerating}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#5B21B6] via-[#4F46E5] to-[#2563EB] hover:from-[#4C1D95] hover:to-[#1D4ED8] text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 shadow-md disabled:opacity-60 cursor-pointer transition-all"
            >
              {isGenerating ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
              <span>
                {isGenerating
                  ? generationStatus || 'Working...'
                  : commandMode === 'new'
                    ? `Build ${maxMarks || '80'}M Paper with AI`
                    : commandMode === 'edit'
                      ? 'Apply AI Edit to Paper'
                      : 'Build Paper from Paste'}
              </span>
            </button>

            {isGenerating && generationStatus && (
              <div className="px-3 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold flex items-center gap-2 animate-pulse">
                <RefreshCw className="w-3.5 h-3.5 animate-spin flex-shrink-0" />
                <span>{generationStatus}</span>
              </div>
            )}
          </div>

          {/* Direct Edit & Design Tip Card */}
          <div className="rounded-2xl p-3 bg-gradient-to-r from-[#D1FAE5]/70 via-[#ECFDF5] to-white border border-[#A7F3D0] text-[11px] text-emerald-900 leading-relaxed space-y-1 shadow-sm">
            <div className="font-extrabold text-emerald-800">⚡ Studio Quick Tips:</div>
            <p>
              • Hover over any question on the A4 sheet to <strong>✏️ Edit</strong>,{' '}
              <strong>Pin Diagram</strong>, or <strong>↻ Swap AI</strong>.
            </p>
            <p>
              • Open <strong>Paper Design</strong> in the top header to adjust Fonts, Fit, Borders &amp; Section format.
            </p>
          </div>
        </aside>

        {/* RIGHT SIDE: Auto-Fitted Full-Height Live A4 Paper Preview */}
        <main
          ref={previewPaneRef}
          className="flex-1 min-h-0 overflow-y-auto bg-[#EEF2F7] print:bg-white print:overflow-visible custom-scrollbar"
        >
          <div className="sticky top-0 z-10 bg-gradient-to-r from-[#EEF2FF] via-white to-[#ECFDF5] backdrop-blur-sm border-b border-indigo-200/80 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 print:hidden">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-800 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-indigo-600" />
              Live A4 Print Preview ({pageCount} {pageCount === 1 ? 'Page' : 'Pages'} • {sheetCount}{' '}
              {sheetCount === 1 ? 'Sheet' : 'Sheets'})
            </span>

            <div className="flex items-center gap-1 bg-white border border-indigo-100 shadow-sm rounded-xl px-1.5 py-0.5">
              <button
                type="button"
                onClick={() => setIsAutoFitZoom(true)}
                className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold cursor-pointer transition-all ${
                  isAutoFitZoom
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-white'
                }`}
                title="Automatically fit A4 paper width to screen"
              >
                Fit Screen
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsAutoFitZoom(false);
                  setPreviewZoom((z) => Math.max(0.5, Number((z - 0.08).toFixed(2))));
                }}
                className="p-1 rounded-lg hover:bg-white text-slate-600 cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-[11px] font-bold text-slate-700 min-w-[36px] text-center">
                {Math.round(previewZoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsAutoFitZoom(false);
                  setPreviewZoom((z) => Math.min(1.25, Number((z + 0.08).toFixed(2))));
                }}
                className="p-1 rounded-lg hover:bg-white text-slate-600 cursor-pointer"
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
                className="p-1 rounded-lg hover:bg-white text-slate-600 cursor-pointer"
                title="Fullscreen"
              >
                <Maximize className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex justify-center px-2 py-2.5 print:p-0 print:block">
            <div
              style={{ zoom: previewZoom }}
              className="origin-top transition-all print:!transform-none"
            >
              <LiveLatexPreview
                paperStyle="academic"
                interactiveMode={previewSource === 'ai-sections'}
                showPageGuides={showPageGuides}
                generatingSectionIds={generatingSectionIds}
                onPageMetricsChange={(count) => setPageCount(count)}
                onEditQuestion={(sectionId, rawBlock) =>
                  setEditingTarget({
                    sectionId,
                    originalBlock: rawBlock,
                    draftText: rawBlock,
                  })
                }
                onRegenerateQuestion={handleRegenerateSingleQuestion}
                sections={previewSource === 'ai-sections' ? sections : undefined}
                content={previewSource === 'latex' ? rawLatexFallback : undefined}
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
                showHeader={showHeader}
                schoolName={schoolName}
                schoolSubtitle={schoolSubtitle}
                schoolAddress={schoolAddress}
                academicThemeVariant={academicThemeVariant}
                fontFamilyPreset={fontFamilyPreset}
                contentPaddingMm={contentPaddingMm}
                showCandidateBox={showCandidateBox}
                showInstructionsBox={showInstructionsBox}
                showFooterMessage={showFooterMessage}
                footerText={footerText}
                hideQuestionMarksBadge={hideQuestionMarksBadge}
                showPageBorder={showPageBorder}
                pageBorderPadding={pageBorderPadding}
                pageBorderThickness={pageBorderThickness}
                pageBorderStyle={pageBorderStyle}
                watermarkText={watermarkText}
                watermarkOpacity={watermarkOpacity}
                previewScale={previewZoom}
                sectionHeadingStyle={sectionHeadingStyle}
                onImageUpdate={(id, updates) =>
                  setInlineImages((prev) => {
                    const existing = prev[id];
                    if (!existing || typeof existing === 'string') return prev;
                    return { ...prev, [id]: { ...existing, ...updates } };
                  })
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
        </main>
      </div>

      {/* INLINE SINGLE QUESTION EDITOR MODAL */}
      {editingTarget && (
        <div className="fixed inset-0 z-[200] bg-slate-500/25 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
            <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <span>Direct Question Editor</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingTarget(null)}
                className="p-1.5 rounded-full hover:bg-slate-200 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 overflow-y-auto">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingTarget((prev) =>
                        prev ? { ...prev, draftText: `${prev.draftText}\n[OR]\n(b) ` } : null,
                      )
                    }
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-slate-700 cursor-pointer"
                  >
                    + [OR] Choice
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingTarget((prev) =>
                        prev ? { ...prev, draftText: `${prev.draftText} [MARKS:4]` } : null,
                      )
                    }
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-slate-700 cursor-pointer"
                  >
                    + [MARKS:4]
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingTarget((prev) =>
                        prev ? { ...prev, draftText: `${prev.draftText} _____ ` } : null,
                      )
                    }
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-[11px] font-bold text-slate-700 cursor-pointer"
                  >
                    + Blank _____
                  </button>
                </div>

                {/* Insert & Pin Diagram Directly Inside This Question */}
                <div className="flex items-center gap-1.5 bg-indigo-50/70 border border-indigo-200 rounded-xl px-2 py-1">
                  <select
                    value={diagramAlignChoice}
                    onChange={(e) =>
                      setDiagramAlignChoice(
                        e.target.value as 'center' | 'float-right' | 'float-left',
                      )
                    }
                    className="bg-transparent text-[11px] font-bold text-indigo-800 focus:outline-none"
                    title="Diagram placement inside this question"
                  >
                    <option value="center">Center</option>
                    <option value="float-right">Right Side</option>
                    <option value="float-left">Left Side</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => questionDiagramInputRef.current?.click()}
                    className="px-2 py-0.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <ImagePlus className="w-3 h-3" />
                    <span>Pin Diagram Here</span>
                  </button>
                  <input
                    ref={questionDiagramInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = (ev) => {
                        const dataUrl = ev.target?.result;
                        if (typeof dataUrl === 'string') {
                          const imgId = `qimg_${Math.random().toString(36).substring(2, 8)}`;
                          // Store as plain string so LiveLatexPreview pins it ONLY inside this question!
                          setInlineImages((prev) => ({
                            ...prev,
                            [imgId]: dataUrl,
                          }));
                          const widthParam =
                            diagramAlignChoice === 'center' ? 'w=220' : 'w=175';
                          const tag = `\n[IMAGE:${imgId}|${diagramAlignChoice}|${widthParam}]\n`;
                          setEditingTarget((prev) =>
                            prev ? { ...prev, draftText: `${prev.draftText}${tag}` } : null,
                          );
                          toast.success('Diagram pinned inside this question!');
                        }
                      };
                      reader.readAsDataURL(file);
                      e.target.value = '';
                    }}
                  />
                </div>
              </div>
              <textarea
                rows={9}
                value={editingTarget.draftText}
                onChange={(e) =>
                  setEditingTarget((prev) =>
                    prev ? { ...prev, draftText: e.target.value } : null,
                  )
                }
                className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white p-3.5 text-sm text-slate-800 focus:outline-none focus:border-indigo-500 font-sans leading-relaxed"
              />
              <p className="text-[11px] text-slate-500">
                Leave empty and save to delete this question. Math formulas use $...$.
              </p>
            </div>
            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingTarget(null)}
                className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveInlineQuestionEdit}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-xs font-bold text-white shadow-sm cursor-pointer"
              >
                Update Question
              </button>
            </div>
          </div>
        </div>
      )}

      {/* OPTIONAL LATEX CODE VIEW / PASTE MODAL (Hidden from main workflow!) */}
      {isCodeModalOpen && (
        <div className="fixed inset-0 z-[200] bg-slate-500/25 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-3xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-2">
                <Code2 className="w-4 h-4 text-indigo-600" />
                <span>Import / Export LaTeX Code</span>
              </h3>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(codeDraft);
                    toast.success('LaTeX copied!');
                  }}
                  className="px-3 py-1 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-1 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsCodeModalOpen(false)}
                  className="p-1.5 rounded-full hover:bg-slate-200 text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="p-5 flex-1 overflow-y-auto space-y-3">
              <textarea
                rows={14}
                value={codeDraft}
                onChange={(e) => setCodeDraft(e.target.value)}
                placeholder="Paste any raw LaTeX paper code here (\documentclass, \section*, \begin{enumerate})..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white p-3.5 font-mono text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50 flex flex-wrap justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setRawLatexFallback(codeDraft);
                  setPreviewSource('latex');
                  setIsCodeModalOpen(false);
                  toast.success('Rendered directly onto A4 sheet!');
                }}
                className="px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Render Raw LaTeX Instantly
              </button>
              <button
                type="button"
                onClick={async () => {
                  setIsCodeModalOpen(false);
                  await runParsePastedOrUploaded({ rawInputOverride: codeDraft });
                }}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-xs font-bold text-white shadow-sm cursor-pointer"
              >
                Convert with AI to Click-Editable Paper
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ANSWER KEY MODAL */}
      {isAnswerKeyOpen && (
        <div className="fixed inset-0 z-[200] bg-slate-500/25 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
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
                className="w-full rounded-xl border border-slate-200 p-4 font-mono text-xs sm:text-sm bg-slate-50 focus:bg-white focus:outline-none focus:border-amber-500"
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

      {/* FOCUSED PAPER DESIGN STUDIO MODAL (No Redundant School Settings — Syncs Automatically from Global Settings) */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-[200] bg-slate-500/25 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
          <div className="bg-white rounded-2xl border border-[#DDD6FE] w-full max-w-4xl h-[86vh] flex flex-col shadow-2xl overflow-hidden">
            {/* Colorful Gradient Modal Header */}
            <div className="px-6 py-4 border-b border-indigo-200 flex justify-between items-center bg-gradient-to-r from-[#5B21B6] via-[#4F46E5] to-[#2563EB] text-white flex-shrink-0">
              <div>
                <h2 className="font-extrabold text-base flex items-center gap-2">
                  <Settings className="w-5 h-5" />
                  <span>Paper Design &amp; Formatting Settings</span>
                </h2>
                <p className="text-xs text-indigo-100 mt-0.5">
                  School Name &amp; Logo sync automatically from School Settings. Customize your exam paper style below.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                className="p-2 bg-white/15 hover:bg-white/25 rounded-xl cursor-pointer transition-colors"
              >
                <X className="w-5 h-5 text-white" />
              </button>
            </div>

            {/* Tabbed Body */}
            <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
              {/* Left Settings Navigation Rail */}
              <div className="w-full md:w-56 bg-gradient-to-b from-[#F5F3FF] to-[#F8FAFC] border-b md:border-b-0 md:border-r border-[#DDD6FE] p-3 flex md:flex-col gap-1.5 overflow-x-auto flex-shrink-0">
                {[
                  { id: 'header' as SettingsTabId, label: 'Exam Header & Sections', icon: Building2 },
                  { id: 'layout' as SettingsTabId, label: 'Layout, Borders & Fit', icon: Palette },
                  { id: 'ai' as SettingsTabId, label: 'AI Engine Override', icon: Cpu },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const active = activeSettingsTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveSettingsTab(tab.id)}
                      className={`px-3.5 py-2.5 rounded-xl text-xs font-extrabold flex items-center gap-2.5 whitespace-nowrap transition-all cursor-pointer ${
                        active
                          ? 'bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white shadow-md'
                          : 'text-slate-600 hover:bg-white hover:text-indigo-700 border border-transparent hover:border-indigo-200'
                      }`}
                    >
                      <Icon className="w-4 h-4 flex-shrink-0" />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}

                <div className="hidden md:block mt-auto pt-4 border-t border-indigo-200/70">
                  <button
                    type="button"
                    onClick={resetDesignDefaults}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-xs font-bold text-rose-700 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset to Defaults</span>
                  </button>
                </div>
              </div>

              {/* Right Settings Panel Content */}
              <div className="flex-1 p-5 sm:p-6 overflow-y-auto custom-scrollbar space-y-5 bg-white">
                {activeSettingsTab === 'header' && (
                  <div className="space-y-5">
                    <div className="rounded-2xl p-4 bg-gradient-to-br from-[#EDE9FE]/55 to-white border border-[#DDD6FE] grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-bold text-indigo-900 mb-1">
                          Examination Title
                        </label>
                        <input
                          type="text"
                          value={examName}
                          onChange={(e) => setExamName(e.target.value)}
                          className="w-full rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-sm font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-indigo-900 mb-1">
                          Exam Date
                        </label>
                        <input
                          type="text"
                          value={examDate}
                          onChange={(e) => setExamDate(e.target.value)}
                          placeholder="DD/MM/YYYY"
                          className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-indigo-900 mb-1">
                          Time Allowed
                        </label>
                        <input
                          type="text"
                          value={time}
                          onChange={(e) => setTime(e.target.value)}
                          placeholder="e.g. 3 Hours"
                          className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-sm focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>

                    {/* Section Naming Style Selector */}
                    <div>
                      <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                        Section Heading Format
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {[
                          {
                            id: 'roman' as const,
                            title: 'SECTION - I, II, III',
                            desc: 'Clean Roman numerals (Simple view)',
                          },
                          {
                            id: 'alpha' as const,
                            title: 'SECTION - A, B, C',
                            desc: 'Clean Alphabetical headings only',
                          },
                          {
                            id: 'custom' as const,
                            title: 'Custom Headings',
                            desc: 'Keeps section titles as authored',
                          },
                        ].map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setSectionHeadingStyle(opt.id)}
                            className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                              sectionHeadingStyle === opt.id
                                ? 'border-indigo-500 bg-gradient-to-br from-indigo-50 to-violet-50 shadow-sm ring-1 ring-indigo-500'
                                : 'border-slate-200 bg-slate-50/50 hover:bg-white'
                            }`}
                          >
                            <div className="text-xs font-extrabold text-slate-800">{opt.title}</div>
                            <div className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Header Elements Visibility */}
                    <div className="bg-gradient-to-br from-sky-50/70 to-white rounded-2xl border border-sky-200 p-4 space-y-3">
                      <div className="text-xs font-extrabold uppercase tracking-wider text-sky-800">
                        Header &amp; Footer Visibility
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="flex items-center gap-2.5 text-xs font-bold text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={showHeader}
                            onChange={(e) => setShowHeader(e.target.checked)}
                            className="w-4 h-4 text-indigo-600 rounded"
                          />
                          <span>Show School &amp; Exam Header</span>
                        </label>
                        <label className="flex items-center gap-2.5 text-xs font-bold text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={showCandidateBox}
                            onChange={(e) => setShowCandidateBox(e.target.checked)}
                            className="w-4 h-4 text-indigo-600 rounded"
                          />
                          <span>Show Candidate Roll No / Sec Box</span>
                        </label>
                        <label className="flex items-center gap-2.5 text-xs font-bold text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={showInstructionsBox}
                            onChange={(e) => setShowInstructionsBox(e.target.checked)}
                            className="w-4 h-4 text-indigo-600 rounded"
                          />
                          <span>Show General Instructions Box</span>
                        </label>
                        <label className="flex items-center gap-2.5 text-xs font-bold text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={showFooterMessage}
                            onChange={(e) => setShowFooterMessage(e.target.checked)}
                            className="w-4 h-4 text-indigo-600 rounded"
                          />
                          <span>Show Closing Paper Footer</span>
                        </label>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1">
                          General Instructions (One per line)
                        </label>
                        <textarea
                          value={instructions}
                          onChange={(e) => setInstructions(e.target.value)}
                          rows={3}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white p-3 text-xs sm:text-sm focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1">
                          Closing Footer Text
                        </label>
                        <input
                          type="text"
                          value={footerText}
                          onChange={(e) => setFooterText(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 bg-slate-50/70 focus:bg-white px-3.5 py-2 text-sm focus:outline-none focus:border-indigo-500"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {activeSettingsTab === 'layout' && (
                  <div className="space-y-5">
                    {/* Header Design Theme Cards */}
                    <div>
                      <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                        Paper Header Style
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {[
                          {
                            id: 'boxed' as const,
                            title: 'Academic Boxed',
                            desc: 'Bordered board-exam header box',
                          },
                          {
                            id: 'classic-rule' as const,
                            title: 'Classic Rule',
                            desc: 'Clean open header with bold rule',
                          },
                          {
                            id: 'minimal' as const,
                            title: 'Modern Minimal',
                            desc: 'Light airy dividers for unit tests',
                          },
                        ].map((theme) => (
                          <button
                            key={theme.id}
                            type="button"
                            onClick={() => setAcademicThemeVariant(theme.id)}
                            className={`p-3 rounded-2xl border text-left transition-all cursor-pointer ${
                              academicThemeVariant === theme.id
                                ? 'border-indigo-500 bg-gradient-to-br from-indigo-50 to-violet-50 shadow-sm ring-1 ring-indigo-500'
                                : 'border-slate-200 bg-slate-50/50 hover:bg-white'
                            }`}
                          >
                            <div className="text-xs font-extrabold text-slate-800">{theme.title}</div>
                            <div className="text-[11px] text-slate-500 mt-0.5">{theme.desc}</div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Quick Page Density / Fit Presets */}
                    <div>
                      <label className="block text-xs font-extrabold uppercase tracking-wider text-slate-500 mb-2">
                        1-Click Page Fit Presets (Save Sheets)
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <button
                          type="button"
                          onClick={() => applyDensityMode('normal')}
                          className={`p-3 rounded-2xl border text-left cursor-pointer transition-all ${
                            currentDensity === 'normal'
                              ? 'border-indigo-500 bg-indigo-50 text-indigo-900 shadow-sm'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <div className="text-xs font-extrabold">Standard Reading</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">11pt • Normal spacing</div>
                        </button>
                        <button
                          type="button"
                          onClick={() => applyDensityMode('compact')}
                          className={`p-3 rounded-2xl border text-left cursor-pointer transition-all ${
                            currentDensity === 'compact'
                              ? 'border-indigo-500 bg-indigo-50 text-indigo-900 shadow-sm'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <div className="text-xs font-extrabold">Compact Fit</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">10pt • Balanced fit</div>
                        </button>
                        <button
                          type="button"
                          onClick={() => applyDensityMode('tight')}
                          className={`p-3 rounded-2xl border text-left cursor-pointer transition-all ${
                            currentDensity === 'tight'
                              ? 'border-emerald-500 bg-emerald-50 text-emerald-900 shadow-sm'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <div className="text-xs font-extrabold">Tight Fit (Save Pages)</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">9pt • Max content/sheet</div>
                        </button>
                      </div>
                    </div>

                    {/* Fine Typography & Margins Controls */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 rounded-2xl border border-slate-200 p-4">
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1">Font Style</label>
                        <select
                          value={fontFamilyPreset}
                          onChange={(e) =>
                            setFontFamilyPreset(e.target.value as 'schola' | 'times' | 'sans')
                          }
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
                        >
                          <option value="schola">Academic Book Serif (TeX Gyre Schola)</option>
                          <option value="times">Classic Exam Serif (Times New Roman)</option>
                          <option value="sans">Clean Modern Sans-Serif</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1">Font Size</label>
                        <select
                          value={fontSize}
                          onChange={(e) => setFontSize(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
                        >
                          <option value="xsmall">Tight Fit (9pt)</option>
                          <option value="small">Small (10pt)</option>
                          <option value="medium">Medium (11pt)</option>
                          <option value="large">Large (12pt)</option>
                          <option value="xlarge">Extra Large (14pt)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1">Question Spacing</label>
                        <select
                          value={questionSpacing}
                          onChange={(e) => setQuestionSpacing(e.target.value)}
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
                        >
                          <option value="tight">Tight (Save Paper)</option>
                          <option value="compact">Compact</option>
                          <option value="normal">Normal</option>
                          <option value="relaxed">Relaxed</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1">A4 Side Margins</label>
                        <select
                          value={contentPaddingMm}
                          onChange={(e) =>
                            setContentPaddingMm(e.target.value as 'narrow' | 'standard' | 'wide')
                          }
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm bg-white"
                        >
                          <option value="narrow">Narrow (5.5mm)</option>
                          <option value="standard">Standard (8mm)</option>
                          <option value="wide">Wide (11.5mm)</option>
                        </select>
                      </div>
                    </div>

                    {/* A4 Page Border & Diagonal Watermark */}
                    <div className="bg-gradient-to-br from-amber-50/60 to-white rounded-2xl border border-amber-200 p-4 space-y-4">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-amber-900">
                          A4 Page Border &amp; Watermark
                        </span>
                        <label className="inline-flex items-center gap-2 text-xs font-bold text-indigo-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={showPageBorder}
                            onChange={(e) => setShowPageBorder(e.target.checked)}
                            className="w-4 h-4 text-indigo-600 rounded"
                          />
                          <span>Enable A4 Border</span>
                        </label>
                      </div>

                      {showPageBorder && (
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-amber-200/70">
                          <select
                            value={pageBorderStyle}
                            onChange={(e) => setPageBorderStyle(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold bg-white"
                          >
                            <option value="solid">Solid Line</option>
                            <option value="double">Double Frame</option>
                            <option value="dashed">Dashed Line</option>
                          </select>
                          <select
                            value={pageBorderThickness}
                            onChange={(e) => setPageBorderThickness(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold bg-white"
                          >
                            <option value="thin">Thin (1px)</option>
                            <option value="medium">Medium (2px)</option>
                            <option value="thick">Thick (4px)</option>
                          </select>
                          <select
                            value={pageBorderPadding}
                            onChange={(e) => setPageBorderPadding(e.target.value)}
                            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold bg-white"
                          >
                            <option value="small">Close (4mm)</option>
                            <option value="medium">Medium (8mm)</option>
                            <option value="large">Wide (12mm)</option>
                          </select>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <input
                          type="text"
                          value={watermarkText}
                          onChange={(e) => setWatermarkText(e.target.value)}
                          placeholder="Optional diagonal watermark text..."
                          className="sm:col-span-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold"
                        />
                        <select
                          value={String(watermarkOpacity)}
                          onChange={(e) => setWatermarkOpacity(Number(e.target.value))}
                          className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-bold bg-white"
                        >
                          <option value="0.04">Watermark 4%</option>
                          <option value="0.06">Watermark 6%</option>
                          <option value="0.1">Watermark 10%</option>
                          <option value="0.15">Watermark 15%</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={showPageGuides}
                          onChange={(e) => setShowPageGuides(e.target.checked)}
                          className="w-4 h-4 text-indigo-600 rounded"
                        />
                        <span>Show Page-Break Lines in Preview</span>
                      </label>
                      <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={hideQuestionMarksBadge}
                          onChange={(e) => setHideQuestionMarksBadge(e.target.checked)}
                          className="w-4 h-4 text-indigo-600 rounded"
                        />
                        <span>Hide per-question [Marks] badges</span>
                      </label>
                    </div>
                  </div>
                )}

                {activeSettingsTab === 'ai' && (
                  <div className="space-y-4">
                    <div className="bg-gradient-to-br from-indigo-50/70 to-white rounded-2xl border border-indigo-200 p-4 space-y-3">
                      <div className="text-xs font-extrabold uppercase tracking-wider text-indigo-800">
                        Active AI Engine
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {(['gemini', 'chatgpt', 'claude', 'deepseek'] as const).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => {
                              setActiveAiModel(m);
                              localStorage.setItem('jy_active_ai_model', m);
                            }}
                            className={`py-2.5 px-3 rounded-xl border text-xs font-extrabold uppercase cursor-pointer transition-all ${
                              activeAiModel === m
                                ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm'
                                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-600 mb-1">
                          Optional {activeAiModel.toUpperCase()} API Key Override
                        </label>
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
                          placeholder="Leave blank to use default server key"
                          className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between flex-shrink-0">
              <span className="text-[11px] font-semibold text-slate-500">
                All paper styles update live in your A4 preview immediately.
              </span>
              <button
                type="button"
                onClick={() => {
                  persistAllDesignSettings();
                  setIsSettingsOpen(false);
                  toast.success('Paper design preferences saved!');
                }}
                className="px-5 py-2 bg-gradient-to-r from-[#5B21B6] to-[#4F46E5] text-white text-xs font-extrabold rounded-xl hover:from-[#4C1D95] hover:to-[#4338CA] shadow-sm cursor-pointer"
              >
                Done &amp; Save Preferences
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
