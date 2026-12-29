import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  BookOpen,
  Building2,
  CheckCircle2,
  ChevronLeft,
  Code2,
  Copy,
  Cpu,
  FileText,
  ImagePlus,
  Layers,
  Lock,
  Maximize,
  Move,
  Palette,
  Pencil,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
  Send,
  Settings,
  SlidersHorizontal,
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
import type {
  FloatingImage,
  HindiFontFamily,
  PaperFontFamilyPreset,
  PaperSection,
  TeluguFontFamily,
} from '../../components/QuestionBank/LiveLatexPreview';
import { api } from '../../api/axios';
import { PageHeader } from '../../components/UI/PageHeader';
import {
  BLUEPRINT_STARTERS,
  SECTION_TYPE_META,
  calculatePaperTotalMarks,
  parseRawCodeToSections,
  type SectionTypeId,
} from './academicPaperPresets';
import { SCHOOL_NAME, getSchoolBranding } from '../../config/branding';
import { DEMO_ACADEMIC_100_SECTIONS } from './demoAcademic100Paper';
import { getPhotoUrl } from '../../utils/photo';
import { compressImageToWebp } from '../../utils/compressWebpIcon';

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

const TELUGU_FONT_OPTIONS: { id: TeluguFontFamily; label: string; styleTag: string }[] = [
  { id: 'Mandali', label: 'Mandali', styleTag: 'Clean Modern Print' },
  { id: 'Timmana', label: 'Timmana', styleTag: 'Bold Textbook Style' },
  { id: 'Suranna', label: 'Suranna', styleTag: 'Classic Literary Serif' },
  { id: 'Ramabhadra', label: 'Ramabhadra', styleTag: 'Sharp Display Print' },
];

const PAPER_LANGUAGE_QUICK_PILLS = [
  { value: 'English', shortLabel: 'English' },
  { value: 'Telugu', shortLabel: 'Telugu' },
  { value: 'Hindi', shortLabel: 'Hindi' },
  { value: 'Bilingual (English + Telugu)', shortLabel: 'Eng + Tel' },
  { value: 'Bilingual (English + Hindi)', shortLabel: 'Eng + Hin' },
];

type CommandBarMode = 'new' | 'manual' | 'section' | 'edit' | 'paste';
type DensityMode = 'normal' | 'compact' | 'tight';

interface PromptAttachment {
  id: string;
  name: string;
  mimeType: string;
  base64: string;
}

interface PaperDesignTemplate {
  id: string;
  name: string;
  createdAt: string;
  examClass: string;
  examSubject: string;
  maxMarks: string;
  examName: string;
  time: string;
  paperCode: string;
  academicYear: string;
  schoolName: string;
  schoolSubtitle: string;
  schoolAddress: string;
  logoBase64?: string;
  instructions: string;
  footerText: string;
  selectedQuestionTypes: string[];
  difficultyLevel: string;
  paperLanguage: string;
  academicThemeVariant: 'boxed' | 'classic-rule' | 'minimal' | 'ap-board';
  fontFamilyPreset: PaperFontFamilyPreset;
  teluguFont?: TeluguFontFamily;
  hindiFont?: HindiFontFamily;
  fontSize: string;
  headerFontSize?: 'small' | 'medium' | 'large' | 'xlarge';
  instructionsFontSize?: 'small' | 'medium' | 'large' | 'xlarge';
  questionSpacing: string;
  contentPaddingMm: 'narrow' | 'standard' | 'wide';
  sectionHeadingStyle: 'roman' | 'alpha' | 'custom';
  showSectionHeadings?: boolean;
  sectionHeaderBoxed: boolean;
  showSectionMarks: boolean;
  sectionInstructionRoman: boolean;
  showHeader: boolean;
  showInstructionsBox: boolean;
  showFooterMessage: boolean;
  hideQuestionMarksBadge: boolean;
  showPageBorder: boolean;
  pageBorderPadding: string;
  pageBorderThickness: string;
  pageBorderStyle: string;
  watermarkText: string;
  watermarkOpacity: number;
  showPageGuides: boolean;
  headerMode?: 'standard' | 'banner';
  headerBannerBase64?: string;
  bannerShowMetaRow?: boolean;
  sectionBlueprint?: PaperSection[];
}

const TEMPLATES_STORAGE_KEY = 'qpg_saved_templates_v1';

const buildBuiltInTemplates = (): PaperDesignTemplate[] => {
  const b = getSchoolBranding();
  const list: PaperDesignTemplate[] = [];

  const apTelugu = BLUEPRINT_STARTERS.find((x) => x.id === 'ap-ssc-telugu-100m');
  if (apTelugu) {
    list.push({
      id: 'builtin-ap-ssc-telugu-100m',
      name: 'AP SSC Telugu 100M (Board Model)',
      createdAt: 'Permanent',
      examClass: '10th Class',
      examSubject: 'Telugu (First Language)',
      maxMarks: apTelugu.maxMarks,
      examName: apTelugu.examName,
      time: apTelugu.time,
      paperCode: 'MODEL PAPER',
      academicYear: '2026-27',
      schoolName: b.schoolName,
      schoolSubtitle: b.tagline,
      schoolAddress: b.address,
      instructions: apTelugu.instructions,
      footerText: '',
      selectedQuestionTypes: [
        'MCQs (1M)',
        'Short Answer (4M)',
        'Long Answer with [OR] choices (8M)',
      ],
      difficultyLevel: 'AP SSC Board Standard',
      paperLanguage: 'Telugu',
      academicThemeVariant: 'ap-board',
      fontFamilyPreset: 'suranna',
      teluguFont: 'Suranna',
      hindiFont: 'Tiro Devanagari Hindi',
      fontSize: 'xlarge',
      headerFontSize: 'xlarge',
      instructionsFontSize: 'xlarge',
      questionSpacing: 'none',
      contentPaddingMm: 'standard',
      sectionHeadingStyle: 'custom',
      showSectionHeadings: true,
      sectionHeaderBoxed: false,
      showSectionMarks: false,
      sectionInstructionRoman: false,
      showHeader: true,
      showInstructionsBox: true,
      showFooterMessage: false,
      hideQuestionMarksBadge: true,
      showPageBorder: false,
      pageBorderPadding: 'medium',
      pageBorderThickness: 'medium',
      pageBorderStyle: 'solid',
      watermarkText: '',
      watermarkOpacity: 0.06,
      showPageGuides: true,
      sectionBlueprint: apTelugu.sections.map((s) => ({ ...s })),
    });
  }

  const apHindi = BLUEPRINT_STARTERS.find((x) => x.id === 'ap-ssc-hindi-100m');
  if (apHindi) {
    list.push({
      id: 'builtin-ap-ssc-hindi-100m',
      name: 'AP SSC Hindi 100M (Board Model)',
      createdAt: 'Permanent',
      examClass: '10th Class',
      examSubject: 'Hindi (Second Language)',
      maxMarks: apHindi.maxMarks,
      examName: apHindi.examName,
      time: apHindi.time,
      paperCode: '09H MODEL',
      academicYear: '2026-27',
      schoolName: b.schoolName,
      schoolSubtitle: b.tagline,
      schoolAddress: b.address,
      instructions: apHindi.instructions,
      footerText: '',
      selectedQuestionTypes: [
        'MCQs (1M)',
        'Fill in the Blanks (1M)',
        'Short Answer (4M)',
        'Long Answer with [OR] choices (8M)',
      ],
      difficultyLevel: 'AP SSC Board Standard',
      paperLanguage: 'Hindi',
      academicThemeVariant: 'ap-board',
      fontFamilyPreset: 'tiro-hindi',
      teluguFont: 'Suranna',
      hindiFont: 'Tiro Devanagari Hindi',
      fontSize: 'xlarge',
      headerFontSize: 'xlarge',
      instructionsFontSize: 'xlarge',
      questionSpacing: 'tight',
      contentPaddingMm: 'standard',
      sectionHeadingStyle: 'custom',
      showSectionHeadings: true,
      sectionHeaderBoxed: false,
      showSectionMarks: false,
      sectionInstructionRoman: false,
      showHeader: true,
      showInstructionsBox: true,
      showFooterMessage: false,
      hideQuestionMarksBadge: false,
      showPageBorder: false,
      pageBorderPadding: 'medium',
      pageBorderThickness: 'medium',
      pageBorderStyle: 'solid',
      watermarkText: '',
      watermarkOpacity: 0.06,
      showPageGuides: true,
      sectionBlueprint: apHindi.sections.map((s) => ({ ...s })),
    });
  }

  const apEnglish = BLUEPRINT_STARTERS.find((x) => x.id === 'ap-ssc-english-100m');
  if (apEnglish) {
    list.push({
      id: 'builtin-ap-ssc-english-100m',
      name: 'AP SSC English 100M (Board Model)',
      createdAt: 'Permanent',
      examClass: '10th Class',
      examSubject: 'English',
      maxMarks: apEnglish.maxMarks,
      examName: apEnglish.examName,
      time: apEnglish.time,
      paperCode: 'MODEL PAPER',
      academicYear: '2026-27',
      schoolName: b.schoolName,
      schoolSubtitle: b.tagline,
      schoolAddress: b.address,
      instructions: apEnglish.instructions,
      footerText: '*** ALL THE BEST ***',
      selectedQuestionTypes: [
        'MCQs (1M)',
        'Fill in the Blanks (1M)',
        'Match the Following',
        'Very Short Answer (2M)',
        'Short Answer (4M)',
        'Long Answer with [OR] choices (8M)',
      ],
      difficultyLevel: 'AP SSC Board Standard',
      paperLanguage: 'English',
      academicThemeVariant: 'boxed',
      fontFamilyPreset: 'schola',
      teluguFont: 'Mandali',
      hindiFont: 'Tiro Devanagari Hindi',
      fontSize: 'xlarge',
      headerFontSize: 'xlarge',
      instructionsFontSize: 'xlarge',
      questionSpacing: 'compact',
      contentPaddingMm: 'standard',
      sectionHeadingStyle: 'custom',
      showSectionHeadings: true,
      sectionHeaderBoxed: false,
      showSectionMarks: false,
      sectionInstructionRoman: false,
      showHeader: true,
      showInstructionsBox: true,
      showFooterMessage: true,
      hideQuestionMarksBadge: false,
      showPageBorder: false,
      pageBorderPadding: 'medium',
      pageBorderThickness: 'medium',
      pageBorderStyle: 'solid',
      watermarkText: '',
      watermarkOpacity: 0.06,
      showPageGuides: true,
      sectionBlueprint: apEnglish.sections.map((s) => ({ ...s })),
    });
  }

  const apPhySci = BLUEPRINT_STARTERS.find((x) => x.id === 'ap-ssc-physical-science-50m');
  if (apPhySci) {
    list.push({
      id: 'builtin-ap-ssc-physical-science-50m',
      name: 'AP SSC Physical Science 50M (Board Model)',
      createdAt: 'Permanent',
      examClass: '10th Class',
      examSubject: 'General Science - Paper-I (Physical Science)',
      maxMarks: apPhySci.maxMarks,
      examName: apPhySci.examName,
      time: apPhySci.time,
      paperCode: 'MODEL PAPER - 3',
      academicYear: '2026-27',
      schoolName: b.schoolName,
      schoolSubtitle: b.tagline,
      schoolAddress: b.address,
      instructions: apPhySci.instructions,
      footerText: '*** ALL THE BEST ***',
      selectedQuestionTypes: [
        'MCQs (1M)',
        'Fill in the Blanks (1M)',
        'Very Short Answer (2M)',
        'Short Answer (4M)',
        'Long Answer with [OR] choices (8M)',
      ],
      difficultyLevel: 'AP SSC Board Standard',
      paperLanguage: 'English',
      academicThemeVariant: 'ap-board',
      fontFamilyPreset: 'schola',
      teluguFont: 'Mandali',
      hindiFont: 'Tiro Devanagari Hindi',
      fontSize: 'xlarge',
      headerFontSize: 'xlarge',
      instructionsFontSize: 'xlarge',
      questionSpacing: 'compact',
      contentPaddingMm: 'standard',
      sectionHeadingStyle: 'custom',
      showSectionHeadings: true,
      sectionHeaderBoxed: false,
      showSectionMarks: false,
      sectionInstructionRoman: false,
      showHeader: true,
      showInstructionsBox: true,
      showFooterMessage: true,
      hideQuestionMarksBadge: true,
      showPageBorder: false,
      pageBorderPadding: 'medium',
      pageBorderThickness: 'medium',
      pageBorderStyle: 'solid',
      watermarkText: '',
      watermarkOpacity: 0.06,
      showPageGuides: true,
      sectionBlueprint: apPhySci.sections.map((s) => ({ ...s })),
    });
  }

  return list;
};

const sectionsToReadableLatex = (secs: PaperSection[]): string => {
  return secs
    .map((sec) => {
      const mpq = Number(sec.marksPerQuestion || 0);
      const cnt = Number(sec.attemptCount || sec.totalQuestions || 0);
      const secMarks = cnt > 0 && mpq > 0 ? ` \\hfill [${cnt} × ${mpq} = ${cnt * mpq} Marks]` : '';
      const cleanInstr = (sec.instructions || '').replace(/^\s*Note\s*:\s*/i, '');
      const note = cleanInstr ? `\\textit{${cleanInstr}}\n\n` : '';
      return `\\section*{${sec.name}${secMarks}}\n${note}${sec.content || ''}`;
    })
    .join('\n\n');
};

const EXTERNAL_AI_FORMAT_PROMPT = `Generate a school question paper in clean LaTeX format so I can paste it directly:
- Wrap each section header as: \\section*{SECTION - A \\hfill [2 × 8 = 16 Marks]}
- Put the section instruction on the next line inside \\textit{Answer the following questions. Each Question Carries 8 Marks.}
- Number all questions continuously as 1., 2., 3., ... with blank lines between questions.
- For MCQs use (A), (B), (C), (D) on separate lines; for math use $...$; for internal choices use [OR] between (a) and (b).
- Keep exact question counts matching the marks formula (e.g. 4 questions for 4 × 4 = 16 Marks).`;

export const QuestionPaperGeneratorPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const paperId = searchParams.get('id');
  const containerRef = useRef<HTMLDivElement>(null);
  const aiFileInputRef = useRef<HTMLInputElement>(null);
  const diagramInputRef = useRef<HTMLInputElement>(null);

  const [isSaving, setIsSaving] = useState(false);

  // Full-Screen Settings & Templates Pages synced with URL ?view=settings | ?view=templates
  const isSettingsOpen = searchParams.get('view') === 'settings';
  const isTemplatesOpen = searchParams.get('view') === 'templates';
  const openSettingsPage = () => {
    const next = new URLSearchParams(searchParams);
    next.set('view', 'settings');
    setSearchParams(next);
  };
  const openTemplatesPage = () => {
    const next = new URLSearchParams(searchParams);
    next.set('view', 'templates');
    setSearchParams(next);
  };
  const closeSettingsPage = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('view');
    setSearchParams(next);
  };
  const [isCodeModalOpen, setIsCodeModalOpen] = useState(false);

  const navBranding = getSchoolBranding();
  const [schoolName, setSchoolName] = useState<string>(
    () => localStorage.getItem('qpg_school_name') || navBranding.schoolName,
  );
  const [schoolSubtitle, setSchoolSubtitle] = useState<string>(
    () => localStorage.getItem('qpg_school_subtitle') || navBranding.tagline,
  );
  const [schoolAddress, setSchoolAddress] = useState<string>(
    () =>
      localStorage.getItem('qpg_school_address') ||
      navBranding.address,
  );
  const isDemoSandbox = String(getSchoolBranding().schoolCode || '').toUpperCase() === 'DEMO';

  const [examName, setExamName] = useState<string>(
    () => (isDemoSandbox ? 'SUMMATIVE ASSESSMENT EXAMINATION (100 MARKS)' : localStorage.getItem('qpg_exam_name') || 'SUMMATIVE ASSESSMENT EXAMINATION'),
  );
  const [examSubject, setExamSubject] = useState<string>(
    () => (isDemoSandbox ? 'Mathematics & Science' : localStorage.getItem('qpg_exam_subject') || 'Science'),
  );
  const [examClass, setExamClass] = useState<string>(
    () => localStorage.getItem('qpg_exam_class') || '10th Class',
  );
  const [examDate, setExamDate] = useState<string>(
    () => localStorage.getItem('qpg_exam_date') || '',
  );
  const [paperCode, setPaperCode] = useState<string>(
    () => localStorage.getItem('qpg_paper_code') || '',
  );
  const [academicYear, setAcademicYear] = useState<string>(
    () => localStorage.getItem('qpg_academic_year') || '',
  );
  const [maxMarks, setMaxMarks] = useState<string>(
    () => (isDemoSandbox ? '100' : localStorage.getItem('qpg_max_marks') || '80'),
  );
  const [time, setTime] = useState<string>(
    () => localStorage.getItem('qpg_exam_time') || '3 Hours',
  );
  const [instructions, setInstructions] = useState<string>(
    () => localStorage.getItem('qpg_exam_instructions') || BLUEPRINT_STARTERS[0].instructions,
  );
  const [difficultyLevel, setDifficultyLevel] = useState<string>(
    () => localStorage.getItem('qpg_difficulty') || 'Balanced Board Standard',
  );
  const [paperLanguage, setPaperLanguage] = useState<string>(
    () => localStorage.getItem('qpg_language') || 'English',
  );
  const [logoBase64, setLogoBase64] = useState<string>(
    () => localStorage.getItem('jy_school_logo') || '',
  );
  const [fontSize, setFontSize] = useState<string>(
    () => localStorage.getItem('qpg_font_size') || 'xlarge',
  );
  const [headerFontSize, setHeaderFontSize] = useState<'small' | 'medium' | 'large' | 'xlarge'>(
    () =>
      (localStorage.getItem('qpg_header_font_size') as
        | 'small'
        | 'medium'
        | 'large'
        | 'xlarge') || 'xlarge',
  );
  const [instructionsFontSize, setInstructionsFontSize] = useState<
    'small' | 'medium' | 'large' | 'xlarge'
  >(
    () =>
      (localStorage.getItem('qpg_instructions_font_size') as
        | 'small'
        | 'medium'
        | 'large'
        | 'xlarge') || 'xlarge',
  );
  const [questionSpacing, setQuestionSpacing] = useState<string>(
    () => localStorage.getItem('qpg_spacing') || 'normal',
  );
  const [academicThemeVariant, setAcademicThemeVariant] = useState<
    'boxed' | 'classic-rule' | 'minimal' | 'ap-board'
  >(
    () =>
      (localStorage.getItem('qpg_theme_variant') as
        | 'boxed'
        | 'classic-rule'
        | 'minimal'
        | 'ap-board') || 'boxed',
  );
  const [fontFamilyPreset, setFontFamilyPreset] = useState<PaperFontFamilyPreset>(
    () => (localStorage.getItem('qpg_font_family') as PaperFontFamilyPreset) || 'schola',
  );
  const [teluguFont, setTeluguFont] = useState<TeluguFontFamily>(
    () => (localStorage.getItem('qpg_telugu_font') as TeluguFontFamily) || 'Mandali',
  );
  const [hindiFont, setHindiFont] = useState<HindiFontFamily>(
    () => (localStorage.getItem('qpg_hindi_font') as HindiFontFamily) || 'Tiro Devanagari Hindi',
  );
  const [contentPaddingMm, setContentPaddingMm] = useState<'narrow' | 'standard' | 'wide'>(
    () =>
      (localStorage.getItem('qpg_content_padding') as 'narrow' | 'standard' | 'wide') ||
      'standard',
  );
  const [showHeader, setShowHeader] = useState<boolean>(
    () => localStorage.getItem('qpg_show_header') !== 'false',
  );
  const [headerMode, setHeaderMode] = useState<'standard' | 'banner'>(
    () => (localStorage.getItem('qpg_header_mode') as 'standard' | 'banner') || 'standard',
  );
  const [headerBannerBase64, setHeaderBannerBase64] = useState<string>(
    () => localStorage.getItem('qpg_header_banner_b64') || '',
  );
  const [bannerShowMetaRow, setBannerShowMetaRow] = useState<boolean>(
    () => localStorage.getItem('qpg_banner_show_meta') !== 'false',
  );
  const headerBannerInputRef = useRef<HTMLInputElement>(null);
  const [sectionHeadingStyle, setSectionHeadingStyle] = useState<'roman' | 'alpha' | 'custom'>(
    () =>
      (localStorage.getItem('qpg_section_heading_style_v2') as 'roman' | 'alpha' | 'custom') ||
      'alpha',
  );
  const [showSectionHeadings, setShowSectionHeadings] = useState<boolean>(
    () => localStorage.getItem('qpg_show_section_headings') !== 'false',
  );
  const [sectionHeaderBoxed, setSectionHeaderBoxed] = useState<boolean>(
    () => localStorage.getItem('qpg_section_header_boxed') === 'true',
  );
  const [showSectionMarks, setShowSectionMarks] = useState<boolean>(
    () => localStorage.getItem('qpg_show_section_marks') === 'true',
  );
  const [sectionInstructionRoman, setSectionInstructionRoman] = useState<boolean>(
    () => localStorage.getItem('qpg_section_instr_roman') !== 'false',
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
    () => localStorage.getItem('qpg_hide_marks_badge_v2') !== 'false',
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
    (isDemoSandbox ? DEMO_ACADEMIC_100_SECTIONS : BLUEPRINT_STARTERS[0].sections).map((s) => ({ ...s })),
  );
  const [rawLatexFallback, setRawLatexFallback] = useState<string>('');
  const [previewSource, setPreviewSource] = useState<'ai-sections' | 'latex'>('ai-sections');
  const [answerKeyText, setAnswerKeyText] = useState<string>('');
  const [inlineImages, setInlineImages] = useState<Record<string, FloatingImage | string>>({});
  const [showImageManager, setShowImageManager] = useState(false);

  // Canvas & Auto-Fit Page Metrics
  const previewPaneRef = useRef<HTMLDivElement>(null);
  const [previewZoom, setPreviewZoom] = useState<number>(0.82);
  const [isAutoFitZoom, setIsAutoFitZoom] = useState<boolean>(true);
  const [isAutoFittingPages, setIsAutoFittingPages] = useState<boolean>(false);
  const [pageCount, setPageCount] = useState<number>(1);
  const [showPageGuides, setShowPageGuides] = useState<boolean>(
    () => localStorage.getItem('qpg_show_page_guides') !== 'false',
  );

  // AI Studio Panel State (default to Manual & Sections on open)
  const [commandMode, setCommandMode] = useState<CommandBarMode>('manual');
  const [selectedQuestionTypes, setSelectedQuestionTypes] = useState<string[]>([
    'MCQs (1M)',
    'Assertion & Reason (1M)',
    'Fill in the Blanks (1M)',
    'Very Short Answer (2M)',
    'Short Answer (4M)',
    'Long Answer with [OR] choices (8M)',
  ]);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiAttachments, setAiAttachments] = useState<PromptAttachment[]>([]);
  const [previewAttachment, setPreviewAttachment] = useState<PromptAttachment | null>(null);
  const [isDraggingOverPrompt, setIsDraggingOverPrompt] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStatus, setGenerationStatus] = useState('');
  const [generatingSectionIds, setGeneratingSectionIds] = useState<string[]>([]);

  // Section-by-Section Incremental Builder State
  const [sectionBuilderType, setSectionBuilderType] = useState<SectionTypeId>('MCQ');
  const [sectionBuilderTargetId, setSectionBuilderTargetId] = useState<string>('__new__');
  const [sectionBuilderCount, setSectionBuilderCount] = useState<string>('5');
  const [sectionBuilderMarks, setSectionBuilderMarks] = useState<string>('1');
  const [sectionBuilderInstr, setSectionBuilderInstr] = useState<string>(
    SECTION_TYPE_META.MCQ.defaultInstructions,
  );

  // Manual Zero-AI Section & Question Studio State
  const [manualSelectedSectionId, setManualSelectedSectionId] = useState<string>('');
  const [manualNewSecName, setManualNewSecName] = useState<string>('');
  const [manualShowNewSectionForm, setManualShowNewSectionForm] = useState<boolean>(false);
  const [manualInputMode, setManualInputMode] = useState<'form' | 'raw'>('form');
  const [manualQStem, setManualQStem] = useState<string>('');
  const [manualQReason, setManualQReason] = useState<string>('');
  const [manualOptA, setManualOptA] = useState<string>('');
  const [manualOptB, setManualOptB] = useState<string>('');
  const [manualOptC, setManualOptC] = useState<string>('');
  const [manualOptD, setManualOptD] = useState<string>('');

  // Targeted AI Edit Scope State (Single Question / Single Section / Whole Paper)
  const [editScope, setEditScope] = useState<'question' | 'section' | 'paper'>('question');
  const [editTargetSectionId, setEditTargetSectionId] = useState<string>('');
  const [editTargetQInput, setEditTargetQInput] = useState<string>('1');
  const [singleQAiPrompt, setSingleQAiPrompt] = useState<string>('');
  const [isSingleQAiLoading, setIsSingleQAiLoading] = useState<boolean>(false);

  // Saved Reusable Paper Design Templates (always includes permanent built-in templates)
  const [savedTemplates, setSavedTemplates] = useState<PaperDesignTemplate[]>(() => {
    const builtIns = buildBuiltInTemplates();
    const builtInIds = new Set(builtIns.map((t) => t.id));
    try {
      const raw = localStorage.getItem(TEMPLATES_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      const userTemplates = Array.isArray(parsed)
        ? parsed.filter((t: PaperDesignTemplate) => t && !builtInIds.has(t.id))
        : [];
      return [...builtIns, ...userTemplates];
    } catch {
      return builtIns;
    }
  });
  const [templateNameDraft, setTemplateNameDraft] = useState('');
  const [includeStructureInTemplate, setIncludeStructureInTemplate] = useState(true);
  const [savedPapersForTemplates, setSavedPapersForTemplates] = useState<any[]>([]);
  const [loadingSavedPapers, setLoadingSavedPapers] = useState(false);

  // Inline Single Question Editor Modal
  const [editingTarget, setEditingTarget] = useState<{
    sectionId: string;
    originalBlock: string;
    draftText: string;
    targetSlotNum?: number;
    focusAi?: boolean;
  } | null>(null);

  // Inline Section Heading, Instruction & Marks Formula Editor Modal
  const [editingSectionMeta, setEditingSectionMeta] = useState<{
    sectionId: string;
    name: string;
    instructions: string;
    attemptCount: string;
    marksPerQuestion: string;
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

  const resolvedManualSection = useMemo(
    () => sections.find((s) => s.id === manualSelectedSectionId) || sections[0] || null,
    [sections, manualSelectedSectionId],
  );

  // ---- Inline image sizing / alignment / move (parity with MCQ Paper Generator) ----
  const IMAGE_SIZE_TOKENS = ['small', 'medium', 'large', 'full', 'xlarge', 's', 'm', 'l', 'xl'];
  const IMAGE_ALIGN_TOKENS = ['left', 'center', 'right', 'float-right', 'float-left'];

  const isImageSizeToken = (p: string): boolean =>
    IMAGE_SIZE_TOKENS.includes(p) ||
    p.endsWith('px') ||
    p.endsWith('%') ||
    p.startsWith('w=') ||
    p.startsWith('h=');

  const parseImageToken = (fullMatch: string) => {
    const clean = fullMatch.replace(/^\[IMAGE:/, '').replace(/\]$/, '').trim();
    const parts = clean.split('|').map((s) => s.trim());
    let size = 'medium';
    let align = 'center';
    for (let i = 1; i < parts.length; i++) {
      const p = parts[i].toLowerCase();
      if (isImageSizeToken(p)) size = parts[i];
      else if (IMAGE_ALIGN_TOKENS.includes(p)) align = p;
    }
    return { size, align };
  };

  // Matches [IMAGE:id] and [IMAGE:id|size|align]; id may itself be a data:/http URL.
  const getSectionImages = (content: string) =>
    Array.from((content || '').matchAll(/\[IMAGE:([^|\]]+)(?:\|([^\]]+))?\]/g)).map((m) => {
      const parsed = parseImageToken(m[0]);
      return { fullMatch: m[0], id: m[1].trim(), size: parsed.size, align: parsed.align };
    });

  const getSectionQuestionNumbers = (content: string) =>
    Array.from(
      new Set(
        Array.from((content || '').matchAll(/(?:^|\n)\s*(\d{1,3})\.\s/g)).map((m) => parseInt(m[1], 10))
      )
    ).sort((a, b) => a - b);

  const rebuildImageToken = (id: string, size: string, align: string) => {
    const params = [id];
    if (size && size !== 'medium') params.push(size);
    if (align && align !== 'center') params.push(align);
    return `[IMAGE:${params.join('|')}]`;
  };

  const updateImageInSection = (
    sectionId: string,
    fullMatch: string,
    updates: { size?: string; align?: string }
  ) => {
    const sec = sections.find((s) => s.id === sectionId);
    if (!sec) return;
    const current = parseImageToken(fullMatch);
    const nextSize = updates.size !== undefined ? updates.size : current.size;
    const nextAlign = updates.align !== undefined ? updates.align : current.align;
    const id = fullMatch.replace(/^\[IMAGE:/, '').replace(/\]$/, '').split('|')[0].trim();
    const replacement = rebuildImageToken(id, nextSize, nextAlign);
    setSections((prev) =>
      prev.map((s) =>
        s.id === sectionId ? { ...s, content: (s.content || '').replace(fullMatch, replacement) } : s
      )
    );
    setPreviewSource('ai-sections');
  };

  const moveImageInSection = (sectionId: string, fullMatch: string, target: 'top' | 'bottom' | number) => {
    const sec = sections.find((s) => s.id === sectionId);
    if (!sec) return;
    const token = fullMatch.trim();
    let text = (sec.content || '').replace(fullMatch, '').replace(/\n{3,}/g, '\n\n').trim();

    if (target === 'top') {
      text = `${token}\n\n${text}`;
    } else if (target === 'bottom') {
      text = `${text}\n\n${token}`;
    } else {
      const qRegex = new RegExp(`(^|\\n)(${target}\\.\\s+[\\s\\S]*?)(?=(?:\\n\\d+\\.\\s+)|$)`, 'i');
      const match = text.match(qRegex);
      if (match) {
        text = text.replace(match[0], `${match[0].replace(/\s+$/, '')}\n${token}\n`);
      } else {
        text = `${text}\n\n${token}`;
      }
    }

    setSections((prev) => prev.map((s) => (s.id === sectionId ? { ...s, content: text } : s)));
    setPreviewSource('ai-sections');
  };

  const resolvedEditSection = useMemo(
    () => sections.find((s) => s.id === editTargetSectionId) || sections[0] || null,
    [sections, editTargetSectionId],
  );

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

  const syncSchoolFromGlobalSettings = async (showToast = true) => {
    try {
      const res = await api.get('/api/settings');
      const s = res.data?.data ?? res.data;
      if (s?.schoolName) {
        setSchoolName(s.schoolName);
        localStorage.setItem('qpg_school_name', s.schoolName);
      }
      if (s?.schoolSubtitle) {
        setSchoolSubtitle(s.schoolSubtitle);
        localStorage.setItem('qpg_school_subtitle', s.schoolSubtitle);
      }
      if (s?.address) {
        setSchoolAddress(s.address);
        localStorage.setItem('qpg_school_address', s.address);
      }
      if (s?.logoUrl) {
        setLogoBase64(s.logoUrl);
        localStorage.setItem('jy_school_logo', s.logoUrl);
      }
      localStorage.removeItem('qpg_school_customized');
      if (showToast) toast.success('Synced school details from Global Settings!');
    } catch {
      if (showToast) toast.error('Could not fetch global school settings.');
    }
  };

  // Auto-sync School Header details from JY School Global /api/settings unless customized locally
  useEffect(() => {
    if (localStorage.getItem('qpg_school_customized') === 'true') return;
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
    localStorage.setItem('qpg_header_font_size', headerFontSize);
    localStorage.setItem('qpg_instructions_font_size', instructionsFontSize);
    localStorage.setItem('qpg_spacing', questionSpacing);
    localStorage.setItem('qpg_theme_variant', academicThemeVariant);
    localStorage.setItem('qpg_font_family', fontFamilyPreset);
    localStorage.setItem('qpg_telugu_font', teluguFont);
    localStorage.setItem('qpg_hindi_font', hindiFont);
    localStorage.setItem('qpg_content_padding', contentPaddingMm);
    localStorage.setItem('qpg_show_header', String(showHeader));
    localStorage.setItem('qpg_header_mode', headerMode);
    localStorage.setItem('qpg_banner_show_meta', String(bannerShowMetaRow));
    try {
      if (headerBannerBase64) localStorage.setItem('qpg_header_banner_b64', headerBannerBase64);
      else localStorage.removeItem('qpg_header_banner_b64');
    } catch {
      // Ignore quota errors on large custom banner images
    }
    localStorage.setItem('qpg_show_instructions', String(showInstructionsBox));
    localStorage.setItem('qpg_show_footer', String(showFooterMessage));
    localStorage.setItem('qpg_footer_text', footerText);
    localStorage.setItem('qpg_hide_marks_badge_v2', String(hideQuestionMarksBadge));
    localStorage.setItem('qpg_show_border', String(showPageBorder));
    localStorage.setItem('qpg_border_padding', pageBorderPadding);
    localStorage.setItem('qpg_border_thickness', pageBorderThickness);
    localStorage.setItem('qpg_border_style', pageBorderStyle);
    localStorage.setItem('qpg_watermark_text', watermarkText);
    localStorage.setItem('qpg_watermark_opacity', String(watermarkOpacity));
    localStorage.setItem('qpg_show_page_guides', String(showPageGuides));
    localStorage.setItem('qpg_section_heading_style_v2', sectionHeadingStyle);
    localStorage.setItem('qpg_show_section_headings', String(showSectionHeadings));
    localStorage.setItem('qpg_section_header_boxed', String(sectionHeaderBoxed));
    localStorage.setItem('qpg_show_section_marks', String(showSectionMarks));
    localStorage.setItem('qpg_section_instr_roman', String(sectionInstructionRoman));
    localStorage.setItem('qpg_paper_code', paperCode);
    localStorage.setItem('qpg_academic_year', academicYear);
    localStorage.setItem('qpg_difficulty', difficultyLevel);
    localStorage.setItem('qpg_language', paperLanguage);
  };

  const resetDesignDefaults = () => {
    const b = getSchoolBranding();
    setSchoolName(b.schoolName);
    setSchoolSubtitle(b.tagline);
    setSchoolAddress(b.address);
    setAcademicThemeVariant('boxed');
    setFontFamilyPreset('schola');
    setTeluguFont('Mandali');
    setHindiFont('Tiro Devanagari Hindi');
    setFontSize('xlarge');
    setHeaderFontSize('xlarge');
    setInstructionsFontSize('xlarge');
    setQuestionSpacing('normal');
    setContentPaddingMm('standard');
    setShowHeader(true);
    setHeaderMode('standard');
    setBannerShowMetaRow(true);
    setSectionHeadingStyle('alpha');
    setShowSectionHeadings(true);
    localStorage.setItem('qpg_show_section_headings', 'true');
    setSectionHeaderBoxed(false);
    setShowSectionMarks(false);
    setSectionInstructionRoman(true);
    setPaperCode('');
    setAcademicYear('');
    setDifficultyLevel('Balanced Board Standard');
    setPaperLanguage('English');
    setShowInstructionsBox(true);
    setShowFooterMessage(true);
    setFooterText('*** ALL THE BEST ***');
    setHideQuestionMarksBadge(true);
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
            if (parsed.headerFontSize) setHeaderFontSize(parsed.headerFontSize);
            if (parsed.instructionsFontSize) setInstructionsFontSize(parsed.instructionsFontSize);
            if (parsed.questionSpacing) setQuestionSpacing(parsed.questionSpacing);
            if (parsed.schoolName) setSchoolName(parsed.schoolName);
            if (parsed.schoolSubtitle !== undefined) setSchoolSubtitle(parsed.schoolSubtitle);
            if (parsed.schoolAddress !== undefined) setSchoolAddress(parsed.schoolAddress);
            if (parsed.logoBase64) setLogoBase64(parsed.logoBase64);
            if (parsed.academicThemeVariant) setAcademicThemeVariant(parsed.academicThemeVariant);
            if (parsed.fontFamilyPreset) setFontFamilyPreset(parsed.fontFamilyPreset);
            if (parsed.teluguFont) setTeluguFont(parsed.teluguFont);
            if (parsed.hindiFont) setHindiFont(parsed.hindiFont);
            if (parsed.contentPaddingMm) setContentPaddingMm(parsed.contentPaddingMm);
            if (typeof parsed.showHeader === 'boolean') setShowHeader(parsed.showHeader);
            if (parsed.headerMode === 'standard' || parsed.headerMode === 'banner') {
              setHeaderMode(parsed.headerMode);
            }
            if (typeof parsed.headerBannerBase64 === 'string') {
              setHeaderBannerBase64(parsed.headerBannerBase64);
            }
            if (typeof parsed.bannerShowMetaRow === 'boolean') {
              setBannerShowMetaRow(parsed.bannerShowMetaRow);
            }
            if (typeof parsed.showInstructionsBox === 'boolean') setShowInstructionsBox(parsed.showInstructionsBox);
            if (typeof parsed.showFooterMessage === 'boolean') setShowFooterMessage(parsed.showFooterMessage);
            if (parsed.footerText !== undefined) setFooterText(parsed.footerText);
            if (Number(parsed.designVersion || 1) >= 2) {
              if (typeof parsed.hideQuestionMarksBadge === 'boolean') setHideQuestionMarksBadge(parsed.hideQuestionMarksBadge);
              if (parsed.sectionHeadingStyle) setSectionHeadingStyle(parsed.sectionHeadingStyle);
              if (typeof parsed.showSectionHeadings === 'boolean') setShowSectionHeadings(parsed.showSectionHeadings);
              if (typeof parsed.sectionHeaderBoxed === 'boolean') setSectionHeaderBoxed(parsed.sectionHeaderBoxed);
              if (typeof parsed.showSectionMarks === 'boolean') setShowSectionMarks(parsed.showSectionMarks);
              if (typeof parsed.sectionInstructionRoman === 'boolean') setSectionInstructionRoman(parsed.sectionInstructionRoman);
            }
            if (typeof parsed.showPageBorder === 'boolean') {
              setShowPageBorder(parsed.showPageBorder);
            }
            if (parsed.pageBorderPadding) setPageBorderPadding(parsed.pageBorderPadding);
            if (parsed.pageBorderThickness) setPageBorderThickness(parsed.pageBorderThickness);
            if (parsed.pageBorderStyle) setPageBorderStyle(parsed.pageBorderStyle);
            if (parsed.watermarkText !== undefined) setWatermarkText(parsed.watermarkText);
            if (typeof parsed.watermarkOpacity === 'number') setWatermarkOpacity(parsed.watermarkOpacity);
            if (parsed.paperCode !== undefined) setPaperCode(parsed.paperCode);
            if (parsed.academicYear !== undefined) setAcademicYear(parsed.academicYear);
            if (parsed.difficultyLevel) setDifficultyLevel(parsed.difficultyLevel);
            if (parsed.paperLanguage) setPaperLanguage(parsed.paperLanguage);
            if (Array.isArray(parsed.selectedQuestionTypes)) setSelectedQuestionTypes(parsed.selectedQuestionTypes);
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

  // Fetch Saved Papers list whenever Dedicated Templates Page opens
  useEffect(() => {
    if (!isTemplatesOpen) return;
    let cancelled = false;
    setLoadingSavedPapers(true);
    api
      .get('/api/generated-papers')
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res.data) ? res.data : res.data?.data || [];
        setSavedPapersForTemplates(list.slice(0, 16));
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingSavedPapers(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isTemplatesOpen]);

  const persistTemplatesList = (next: PaperDesignTemplate[]) => {
    const builtIns = buildBuiltInTemplates();
    const builtInIds = new Set(builtIns.map((t) => t.id));
    const userOnly = next.filter((t) => t && !builtInIds.has(t.id));
    const merged = [...builtIns, ...userOnly];
    setSavedTemplates(merged);
    try {
      localStorage.setItem(TEMPLATES_STORAGE_KEY, JSON.stringify(userOnly));
    } catch {
      toast.error('Browser storage full — could not persist template.');
    }
  };

  const handleSaveCurrentAsTemplate = () => {
    const cleanName =
      templateNameDraft.trim() ||
      `${examClass || 'Exam'} ${examSubject || 'Subject'} (${maxMarks || '80'}M)`;

    const blueprintSkeleton = includeStructureInTemplate
      ? sections.map((s) => ({
          ...s,
          content: '',
        }))
      : undefined;

    const newTpl: PaperDesignTemplate = {
      id: `tpl-${Date.now()}`,
      name: cleanName,
      createdAt: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
      examClass,
      examSubject,
      maxMarks,
      examName,
      time,
      paperCode,
      academicYear,
      schoolName,
      schoolSubtitle,
      schoolAddress,
      logoBase64,
      instructions,
      footerText,
      selectedQuestionTypes,
      difficultyLevel,
      paperLanguage,
      academicThemeVariant,
      fontFamilyPreset,
      teluguFont,
      hindiFont,
      fontSize,
      headerFontSize,
      instructionsFontSize,
      questionSpacing,
      contentPaddingMm,
      sectionHeadingStyle,
      showSectionHeadings,
      sectionHeaderBoxed,
      showSectionMarks,
      sectionInstructionRoman,
      showHeader,
      headerMode,
      headerBannerBase64,
      bannerShowMetaRow,
      showInstructionsBox,
      showFooterMessage,
      hideQuestionMarksBadge,
      showPageBorder,
      pageBorderPadding,
      pageBorderThickness,
      pageBorderStyle,
      watermarkText,
      watermarkOpacity,
      showPageGuides,
      sectionBlueprint: blueprintSkeleton,
    };

    const next = [newTpl, ...savedTemplates.filter((t) => t.name !== cleanName)];
    persistTemplatesList(next);
    setTemplateNameDraft('');
    toast.success(`Template "${cleanName}" saved!`);
  };

  const handleCreateTemplateFromSavedPaper = (paper: any) => {
    const raw: string = paper?.content || '';
    const jsonMatch = raw.match(/^<!--BOARD_EXAM_JSON:([\s\S]*?)-->$/);
    let parsed: any = {};
    if (jsonMatch) {
      try {
        parsed = JSON.parse(jsonMatch[1]);
      } catch {
        parsed = {};
      }
    }

    let instText = paper?.instructions || instructions;
    if (typeof instText === 'string' && instText.trim().startsWith('[')) {
      try {
        const arr = JSON.parse(instText);
        if (Array.isArray(arr)) instText = arr.join('\n');
      } catch {
        // keep string
      }
    }

    const blueprintSkeleton = Array.isArray(parsed.sections)
      ? parsed.sections.map((s: any) => ({ ...s, content: '' }))
      : undefined;

    const tplName = `${paper.examName || 'Saved Format'} — ${paper.examSubject || examSubject}`;
    const newTpl: PaperDesignTemplate = {
      id: `tpl-${Date.now()}`,
      name: tplName,
      createdAt: new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
      examClass: parsed.examClass || paper.examClass || examClass,
      examSubject: paper.examSubject || examSubject,
      maxMarks: String(parsed.maxMarks || maxMarks || '80'),
      examName: paper.examName || examName,
      time: paper.time || time,
      paperCode: parsed.paperCode ?? '',
      academicYear: parsed.academicYear ?? '',
      schoolName: parsed.schoolName || schoolName,
      schoolSubtitle: parsed.schoolSubtitle ?? schoolSubtitle,
      schoolAddress: parsed.schoolAddress ?? schoolAddress,
      logoBase64: parsed.logoBase64 || logoBase64,
      instructions: instText || instructions,
      footerText: parsed.footerText ?? footerText,
      selectedQuestionTypes: Array.isArray(parsed.selectedQuestionTypes)
        ? parsed.selectedQuestionTypes
        : selectedQuestionTypes,
      difficultyLevel: parsed.difficultyLevel || difficultyLevel,
      paperLanguage: parsed.paperLanguage || paperLanguage,
      academicThemeVariant: parsed.academicThemeVariant || academicThemeVariant,
      fontFamilyPreset: parsed.fontFamilyPreset || fontFamilyPreset,
      teluguFont: parsed.teluguFont || teluguFont,
      hindiFont: parsed.hindiFont || hindiFont,
      fontSize: parsed.fontSize || fontSize,
      headerFontSize: parsed.headerFontSize || headerFontSize,
      instructionsFontSize: parsed.instructionsFontSize || instructionsFontSize,
      questionSpacing: parsed.questionSpacing || questionSpacing,
      contentPaddingMm: parsed.contentPaddingMm || contentPaddingMm,
      sectionHeadingStyle: parsed.sectionHeadingStyle || sectionHeadingStyle,
      showSectionHeadings: typeof parsed.showSectionHeadings === 'boolean' ? parsed.showSectionHeadings : showSectionHeadings,
      sectionHeaderBoxed: typeof parsed.sectionHeaderBoxed === 'boolean' ? parsed.sectionHeaderBoxed : sectionHeaderBoxed,
      showSectionMarks: typeof parsed.showSectionMarks === 'boolean' ? parsed.showSectionMarks : showSectionMarks,
      sectionInstructionRoman: typeof parsed.sectionInstructionRoman === 'boolean' ? parsed.sectionInstructionRoman : sectionInstructionRoman,
      showHeader: typeof parsed.showHeader === 'boolean' ? parsed.showHeader : showHeader,
      showInstructionsBox: typeof parsed.showInstructionsBox === 'boolean' ? parsed.showInstructionsBox : showInstructionsBox,
      showFooterMessage: typeof parsed.showFooterMessage === 'boolean' ? parsed.showFooterMessage : showFooterMessage,
      hideQuestionMarksBadge: typeof parsed.hideQuestionMarksBadge === 'boolean' ? parsed.hideQuestionMarksBadge : hideQuestionMarksBadge,
      showPageBorder: typeof parsed.showPageBorder === 'boolean' ? parsed.showPageBorder : showPageBorder,
      pageBorderPadding: parsed.pageBorderPadding || pageBorderPadding,
      pageBorderThickness: parsed.pageBorderThickness || pageBorderThickness,
      pageBorderStyle: parsed.pageBorderStyle || pageBorderStyle,
      watermarkText: parsed.watermarkText ?? watermarkText,
      watermarkOpacity: typeof parsed.watermarkOpacity === 'number' ? parsed.watermarkOpacity : watermarkOpacity,
      showPageGuides,
      sectionBlueprint: blueprintSkeleton,
    };

    const next = [newTpl, ...savedTemplates.filter((t) => t.name !== tplName)];
    persistTemplatesList(next);
    toast.success(`Template created from "${paper.examName || 'Saved Paper'}"!`);
  };

  const handleApplyTemplate = (tpl: PaperDesignTemplate, closeAfter = false) => {
    setExamClass(tpl.examClass || examClass);
    setExamSubject(tpl.examSubject || examSubject);
    setMaxMarks(tpl.maxMarks || maxMarks);
    setExamName(tpl.examName || examName);
    setTime(tpl.time || time);
    setPaperCode(tpl.paperCode ?? '');
    setAcademicYear(tpl.academicYear ?? '');
    if (tpl.schoolName) {
      setSchoolName(tpl.schoolName);
      localStorage.setItem('qpg_school_customized', 'true');
    }
    setSchoolSubtitle(tpl.schoolSubtitle ?? '');
    setSchoolAddress(tpl.schoolAddress ?? '');
    if (tpl.logoBase64) setLogoBase64(tpl.logoBase64);
    setInstructions(tpl.instructions || instructions);
    setFooterText(tpl.footerText ?? '*** ALL THE BEST ***');
    if (Array.isArray(tpl.selectedQuestionTypes)) setSelectedQuestionTypes(tpl.selectedQuestionTypes);
    if (tpl.difficultyLevel) setDifficultyLevel(tpl.difficultyLevel);
    if (tpl.paperLanguage) setPaperLanguage(tpl.paperLanguage);
    setAcademicThemeVariant(tpl.academicThemeVariant || 'boxed');
    setFontFamilyPreset(tpl.fontFamilyPreset || 'schola');
    if (tpl.teluguFont) setTeluguFont(tpl.teluguFont);
    if (tpl.hindiFont) setHindiFont(tpl.hindiFont);
    setFontSize(tpl.fontSize || 'medium');
    setHeaderFontSize(tpl.headerFontSize || 'medium');
    setInstructionsFontSize(tpl.instructionsFontSize || 'medium');
    setQuestionSpacing(tpl.questionSpacing || 'normal');
    setContentPaddingMm(tpl.contentPaddingMm || 'standard');
    setSectionHeadingStyle(tpl.sectionHeadingStyle || 'alpha');
    setShowSectionHeadings(tpl.showSectionHeadings !== false);
    setSectionHeaderBoxed(Boolean(tpl.sectionHeaderBoxed));
    setShowSectionMarks(Boolean(tpl.showSectionMarks));
    setSectionInstructionRoman(tpl.sectionInstructionRoman !== false);
    setShowHeader(tpl.showHeader !== false);
    setHeaderMode(tpl.headerMode === 'banner' ? 'banner' : 'standard');
    if (typeof tpl.headerBannerBase64 === 'string' && tpl.headerBannerBase64) {
      setHeaderBannerBase64(tpl.headerBannerBase64);
    }
    if (typeof tpl.bannerShowMetaRow === 'boolean') {
      setBannerShowMetaRow(tpl.bannerShowMetaRow);
    }
    setShowInstructionsBox(tpl.showInstructionsBox !== false);
    setShowFooterMessage(tpl.showFooterMessage !== false);
    setHideQuestionMarksBadge(Boolean(tpl.hideQuestionMarksBadge));
    setShowPageBorder(Boolean(tpl.showPageBorder));
    setPageBorderPadding(tpl.pageBorderPadding || 'medium');
    setPageBorderThickness(tpl.pageBorderThickness || 'medium');
    setPageBorderStyle(tpl.pageBorderStyle || 'solid');
    setWatermarkText(tpl.watermarkText || '');
    setWatermarkOpacity(typeof tpl.watermarkOpacity === 'number' ? tpl.watermarkOpacity : 0.06);
    setShowPageGuides(tpl.showPageGuides !== false);

    if (Array.isArray(tpl.sectionBlueprint) && tpl.sectionBlueprint.length > 0) {
      setSections(
        tpl.sectionBlueprint.map((s, idx) => ({
          ...s,
          id: `sec-tpl-${Date.now()}-${idx}`,
          content: s.content || `1. [Ready for AI generation or click Edit] [MARKS:${s.marksPerQuestion || '1'}]`,
        })),
      );
      setPreviewSource('ai-sections');
    }

    toast.success(`Applied template "${tpl.name}"!`);
    if (closeAfter) {
      closeSettingsPage();
    }
  };

  const handleDeleteTemplate = (tplId: string) => {
    if (tplId.startsWith('builtin-')) {
      toast.error('Built-in permanent template cannot be deleted.');
      return;
    }
    const next = savedTemplates.filter((t) => t.id !== tplId);
    persistTemplatesList(next);
    toast.success('Template deleted');
  };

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
      name: s.name || `SECTION - ${String.fromCharCode(65 + idx)}`,
      sectionType: s.sectionType || 'MIXED',
      instructions: (s.instructions || 'Answer all questions.').replace(/^\s*Note\s*:\s*/i, ''),
      marksPerQuestion: String(s.marksPerQuestion || '1'),
      totalQuestions: String(s.totalQuestions || '5'),
      attemptCount: String(s.attemptCount || s.totalQuestions || '5'),
      layout: '1-col',
      numberingMode: idx === 0 ? 'restart' : s.numberingMode || 'continue',
      marksMode: s.marksMode || 'uniform',
      content: s.content || '',
    }));
  };

  const splitSectionContentBlocks = (raw: string): string[] => {
    if (!raw || !raw.trim()) return [];
    let normalized = raw.replace(/\r\n/g, '\n').trim();
    normalized = normalized.replace(/(\|[^\n]*\n)\n+([^\n]*\|)/g, '$1$2');
    normalized = normalized.replace(
      /(\n\s*)\n+(\s*(?:\([A-Da-d]\)|\([ivxlcdm]+\)|\[OR\]|\(Note\s*:))/gi,
      '$1$2',
    );
    normalized = normalized.replace(
      /([^\n])\n+(\s*(?:\d+|[IVXLCDM]+)\.\s+(?![^\n]*\|))/gi,
      '$1\n\n$2',
    );
    return normalized
      .split(/\n{2,}/)
      .map((b) => b.trim())
      .filter(Boolean);
  };

  const romanStrToNumber = (r: string): number => {
    const map: Record<string, number> = { I: 1, V: 5, X: 10, L: 50 };
    const s = r.toUpperCase();
    let total = 0;
    for (let i = 0; i < s.length; i++) {
      const cur = map[s[i]] || 0;
      const nxt = map[s[i + 1]] || 0;
      total += cur < nxt ? -cur : cur;
    }
    return total;
  };

  /**
   * Detects when a teacher asks for ONLY specific question(s) in a section
   * (e.g. "section 1 lo 4th question kavali" or "section A q4, q5")
   * so we ONLY generate those question(s) instead of regenerating the entire paper.
   */
  const detectTargetedQuestionRequest = (
    rawPrompt: string,
    currentSecs: PaperSection[],
  ): { sectionId: string; questionNumbers: number[] } | null => {
    if (!rawPrompt.trim() || currentSecs.length === 0) return null;
    const text = rawPrompt.trim();

    if (/\b(whole paper|full paper|all sections|create\s+\d+\s+sections)\b/i.test(text)) {
      return null;
    }

    const qNums: number[] = [];
    const ordPairMatch = text.match(
      /\b(\d+)(?:st|nd|rd|th)\s*(?:(?:\b(?:and|or)\b|,|&)\s*(\d+)(?:st|nd|rd|th))?\s*(?:q|qn|ques|question|questions)?\b/i,
    );
    const qWordMatch = text.match(
      /\b(?:questions?|ques|qn|q\.?|q#)\s*(?:no\.?\s*)?#?(\d+)(?:\s*(?:\b(?:and|or)\b|,|&)\s*#?(\d+))?\b/i,
    );

    const ordIsClass =
      ordPairMatch &&
      new RegExp(`\\b${ordPairMatch[1]}(?:st|nd|rd|th)\\s*(?:class|std|grade|board)\\b`, 'i').test(
        text,
      );

    if (ordPairMatch && !ordIsClass) {
      const n1 = Number(ordPairMatch[1]);
      if (n1 >= 1 && n1 <= 100) qNums.push(n1);
      if (ordPairMatch[2]) {
        const n2 = Number(ordPairMatch[2]);
        const usedOr = /\bor\b/i.test(ordPairMatch[0]) && !/\bquestions\b/i.test(ordPairMatch[0]);
        if (!usedOr && n2 >= 1 && n2 <= 100 && n2 !== n1) qNums.push(n2);
      }
    } else if (qWordMatch) {
      const n1 = Number(qWordMatch[1]);
      if (n1 >= 1 && n1 <= 100) qNums.push(n1);
      if (qWordMatch[2]) {
        const n2 = Number(qWordMatch[2]);
        const usedOr = /\bor\b/i.test(qWordMatch[0]) && !/\bquestions\b/i.test(qWordMatch[0]);
        if (!usedOr && n2 >= 1 && n2 <= 100 && n2 !== n1) qNums.push(n2);
      }
    }

    if (qNums.length === 0) return null;

    const secMatch = text.match(/\b(?:section|sec)\s*[-–:#]?\s*(\d+|[A-Z]|[IVXLCDM]+)\b/i);
    let targetSec: PaperSection | undefined;
    if (secMatch) {
      const token = secMatch[1].trim();
      if (/^\d+$/.test(token)) {
        targetSec = currentSecs[Number(token) - 1];
      } else if (
        /^[IVXLCDM]+$/i.test(token) &&
        token.length <= 4 &&
        (token.length > 1 || token.toUpperCase() === 'I')
      ) {
        targetSec = currentSecs[romanStrToNumber(token) - 1];
      }
      if (!targetSec && /^[A-Za-z]$/.test(token)) {
        const upper = token.toUpperCase();
        targetSec =
          currentSecs.find((s) => new RegExp(`[-–:\\s]${upper}\\b`, 'i').test(s.name)) ||
          currentSecs[upper.charCodeAt(0) - 65];
      }
    }

    if (!targetSec) {
      const targetN = qNums[0];
      let cursor = 0;
      for (let i = 0; i < currentSecs.length; i++) {
        const sec = currentSecs[i];
        if (i === 0 || sec.numberingMode === 'restart') cursor = 0;
        const blocks = splitSectionContentBlocks(sec.content);
        const startN = cursor + 1;
        const endN = cursor + blocks.length;
        if (targetN >= startN && targetN <= endN) {
          targetSec = sec;
          break;
        }
        cursor = endN;
      }
      if (!targetSec) targetSec = currentSecs[0];
    }

    return targetSec ? { sectionId: targetSec.id, questionNumbers: qNums } : null;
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

    if (!opts?.starterSections && sections.length > 0 && promptVal) {
      const targeted = detectTargetedQuestionRequest(promptVal, sections);
      if (targeted) {
        await runTargetedQuestionGeneration(targeted.sectionId, targeted.questionNumbers, promptVal);
        return;
      }
    }

    // If screenshots/PDFs are attached or raw numbered questions are pasted, extract strictly verbatim (zero extra words!)
    const wantsInventNew =
      /\b(invent|generate new|create new|model paper|sample paper|new questions|similar questions)\b/i.test(
        promptVal,
      );
    const looksLikePastedQuestions =
      /(?:^|\n)\s*\d+[\.\)]\s+\S+[\s\S]*\n\s*\d+[\.\)]\s+\S+/.test(promptVal);

    if (!opts?.starterSections && ((aiAttachments.length > 0 && !wantsInventNew) || looksLikePastedQuestions)) {
      await runParsePastedOrUploaded({ rawInputOverride: promptVal || undefined });
      return;
    }

    const explicitMarksMatch = promptVal.match(/\b(\d+)\s*(?:m|marks?)\b/i);
    const targetMarks = opts?.targetMarksOverride || explicitMarksMatch?.[1] || '';
    if (opts?.targetMarksOverride) {
      setMaxMarks(opts.targetMarksOverride);
      localStorage.setItem('qpg_max_marks', opts.targetMarksOverride);
    }

    setIsGenerating(true);
    setGenerationStatus('Planning custom paper layout...');
    const toastId = toast.loading(
      targetMarks ? `Planning ${targetMarks}M paper...` : 'Preparing custom question paper...',
      { id: 'parallel-ai' },
    );

    try {
      const typesText =
        selectedQuestionTypes.length > 0
          ? `Default Fallback Types (use ONLY if Teacher Instructions below do not already specify what questions/types to include): ${selectedQuestionTypes.join(', ')}.`
          : 'Balanced school exam questions.';

      const fullPrompt = [
        promptVal
          ? `PRIMARY TEACHER INSTRUCTIONS (Follow strictly above everything else):\n${promptVal}`
          : `Create a balanced paper covering core topics of ${examClass} ${examSubject}.`,
        typesText,
        `Difficulty Level: ${difficultyLevel}. Paper Language / Medium: ${paperLanguage}.`,
      ].join('\n\n');

      const attachmentPayload =
        aiAttachments.length > 0
          ? aiAttachments.map(({ base64, mimeType, name }) => ({ base64, mimeType, name }))
          : undefined;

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
            paperLanguage,
            provider: activeAiModel,
            apiKey: getSelectedApiKey(),
            imageBase64: attachmentPayload?.[0]?.base64 || undefined,
            imageMimeType: attachmentPayload?.[0]?.mimeType || undefined,
            attachments: attachmentPayload,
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
          paperLanguage,
          provider: activeAiModel,
          apiKey: getSelectedApiKey(),
          imageBase64: attachmentPayload?.[0]?.base64 || undefined,
          imageMimeType: attachmentPayload?.[0]?.mimeType || undefined,
          attachments: attachmentPayload,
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

      setAiAttachments([]);
      toast.success('Question Paper & Answer Key ready!', { id: toastId });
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
   * Parse Pasted Raw Paper / LaTeX / Images / PDFs into clean structured sections
   */
  const runParsePastedOrUploaded = async (opts?: {
    rawInputOverride?: string;
    attachmentsOverride?: PromptAttachment[];
  }) => {
    const rawText = (opts?.rawInputOverride ?? aiPrompt).trim();
    const activeAtts = opts?.attachmentsOverride ?? aiAttachments;

    if (!rawText && activeAtts.length === 0) {
      toast.error('Please paste paper text / LaTeX code or attach PDFs / Photos first.');
      return;
    }

    setIsGenerating(true);
    setGenerationStatus('Converting input into clean A4 paper...');
    const toastId = toast.loading(
      activeAtts.length > 1
        ? `AI is extracting questions from ${activeAtts.length} attached files...`
        : 'AI is structuring every question onto the A4 sheet...',
    );

    try {
      const attachmentPayload =
        activeAtts.length > 0
          ? activeAtts.map(({ base64, mimeType, name }) => ({ base64, mimeType, name }))
          : undefined;
      const res = await api.post(
        '/api/questions/generate-academic-paper',
        {
          mode: 'parse-pasted-paper',
          promptText: rawText || 'Extract ALL questions, options, formulas, tables, and marks cleanly from every attached image/document in order.',
          subject: examSubject,
          examClass,
          totalMarks: '',
          paperLanguage,
          includeSvgDiagrams: false,
          provider: activeAiModel,
          apiKey: getSelectedApiKey(),
          imageBase64: attachmentPayload?.[0]?.base64 || undefined,
          imageMimeType: attachmentPayload?.[0]?.mimeType || undefined,
          attachments: attachmentPayload,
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
        setAiAttachments([]);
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
   * Generate ONLY specific question number(s) inside ONE section (leaves entire rest of paper untouched!)
   */
  const runTargetedQuestionGeneration = async (
    sectionId: string,
    questionNumbers: number[],
    customPrompt: string,
    clearPromptAfter = true,
  ) => {
    const targetSec = sections.find((s) => s.id === sectionId);
    if (!targetSec) {
      toast.error('Please select a target section first.');
      return;
    }

    const reqNums = Array.from(
      new Set(
        questionNumbers
          .map((n) => Number(n))
          .filter((n) => Number.isFinite(n) && n >= 1 && n <= 200),
      ),
    );
    if (reqNums.length === 0) {
      toast.error('Enter valid question number(s), e.g. 4 or 4, 5.');
      return;
    }

    const existingBlocks = splitSectionContentBlocks(targetSec.content);
    setIsGenerating(true);
    setGeneratingSectionIds([targetSec.id]);
    setGenerationStatus(
      `Generating ONLY Q#${reqNums.join(', #')} in ${targetSec.name} (rest of paper untouched)...`,
    );
    const toastId = toast.loading(
      `🎯 Generating ONLY Q#${reqNums.join(', #')} in ${targetSec.name}...`,
    );

    try {
      const attachmentPayload =
        aiAttachments.length > 0
          ? aiAttachments.map(({ base64, mimeType, name }) => ({ base64, mimeType, name }))
          : undefined;

      const res = await api.post(
        '/api/questions/generate-academic-paper',
        {
          mode: 'targeted-questions',
          activeSection: {
            name: targetSec.name,
            sectionType: targetSec.sectionType,
            marksPerQuestion: targetSec.marksPerQuestion,
            instructions: targetSec.instructions,
          },
          targetQuestionNumbers: reqNums,
          existingQuestionsContext: existingBlocks.slice(0, 14).join('\n\n'),
          promptText:
            customPrompt.trim() ||
            `Generate high-quality question(s) #${reqNums.join(', #')} matching ${targetSec.name}.`,
          subject: examSubject,
          examClass,
          paperLanguage,
          includeSvgDiagrams:
            targetSec.sectionType === 'DIAGRAM' ||
            /\b(diagram|svg|figure|sketch)\b/i.test(customPrompt),
          provider: activeAiModel,
          apiKey: getSelectedApiKey(),
          imageBase64: attachmentPayload?.[0]?.base64 || undefined,
          imageMimeType: attachmentPayload?.[0]?.mimeType || undefined,
          attachments: attachmentPayload,
        },
        { timeout: 60000 },
      );

      const generatedList: Array<{ questionNumber: number; block: string; answerKey?: string }> =
        Array.isArray(res.data?.questions) ? res.data.questions : [];
      if (generatedList.length === 0) {
        throw new Error('AI returned no targeted question.');
      }

      setPreviewSource('ai-sections');
      setSections((prev) =>
        renumberPaperSections(
          prev.map((sec) => {
            if (sec.id !== targetSec.id) return sec;
            const blocks = splitSectionContentBlocks(sec.content);
            for (const item of generatedList) {
              const qNum = Number(item.questionNumber);
              const cleanBlock = (item.block || '').trim();
              if (!cleanBlock) continue;
              const formattedBlock = /^\d+[\.\)]\s+/.test(cleanBlock)
                ? cleanBlock.replace(/^(\d+)\)\s+/, '$1. ')
                : `${qNum || blocks.length + 1}. ${cleanBlock}`;

              const exactIdx = blocks.findIndex((b) => {
                const m = b.match(/^(\d+)\.\s+/);
                return m && Number(m[1]) === qNum;
              });
              if (exactIdx !== -1) {
                blocks[exactIdx] = formattedBlock;
              } else if (qNum >= 1 && qNum <= blocks.length) {
                blocks[qNum - 1] = formattedBlock;
              } else {
                blocks.push(formattedBlock);
              }
            }
            return { ...sec, content: blocks.join('\n\n') };
          }),
        ),
      );

      const addedKeys = generatedList
        .map((q) => q.answerKey)
        .filter(Boolean)
        .join('\n');
      if (addedKeys) {
        setAnswerKeyText((prev) =>
          prev ? `${prev}\n• ${targetSec.name}: ${addedKeys}` : `${targetSec.name}:\n${addedKeys}`,
        );
      }

      if (clearPromptAfter) {
        setAiPrompt('');
        setAiAttachments([]);
      }
      toast.success(
        `Generated ONLY Q#${reqNums.join(', #')} in ${targetSec.name} — rest of paper untouched!`,
        { id: toastId },
      );
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Targeted generation failed.', {
        id: toastId,
      });
    } finally {
      setIsGenerating(false);
      setGenerationStatus('');
      setGeneratingSectionIds([]);
    }
  };

  /**
   * AI Edit scoped strictly to ONE selected section (never touches any other section)
   */
  const runTargetedSectionEdit = async (sectionId: string, instructionPrompt: string) => {
    const targetSec = sections.find((s) => s.id === sectionId);
    if (!targetSec) {
      toast.error('Please select a target section first.');
      return;
    }
    if (!instructionPrompt.trim() && aiAttachments.length === 0) {
      toast.error(`Describe what to update inside ${targetSec.name}.`);
      return;
    }

    setIsGenerating(true);
    setGeneratingSectionIds([targetSec.id]);
    setGenerationStatus(`Updating ONLY ${targetSec.name}...`);
    const toastId = toast.loading(`Updating ONLY ${targetSec.name} with AI...`);

    try {
      const attachmentPayload =
        aiAttachments.length > 0
          ? aiAttachments.map(({ base64, mimeType, name }) => ({ base64, mimeType, name }))
          : undefined;
      const res = await api.post(
        '/api/questions/generate-academic-paper',
        {
          mode: 'ai-edit-paper',
          promptText: instructionPrompt.trim() || 'Update this section cleanly.',
          currentSections: [targetSec],
          subject: examSubject,
          examClass,
          totalMarks: String(
            Number(targetSec.attemptCount || targetSec.totalQuestions || 1) *
              Number(targetSec.marksPerQuestion || 1),
          ),
          paperLanguage,
          includeSvgDiagrams: /\b(diagram|svg|figure|sketch)\b/i.test(instructionPrompt),
          provider: activeAiModel,
          apiKey: getSelectedApiKey(),
          imageBase64: attachmentPayload?.[0]?.base64 || undefined,
          imageMimeType: attachmentPayload?.[0]?.mimeType || undefined,
          attachments: attachmentPayload,
        },
        { timeout: 120000 },
      );

      const updatedArr = Array.isArray(res.data?.sections) ? res.data.sections : [];
      if (updatedArr.length === 0) {
        throw new Error('AI returned no updated section.');
      }
      const updatedOne = updatedArr[0];
      setPreviewSource('ai-sections');
      setSections((prev) =>
        renumberPaperSections(
          prev.map((sec) =>
            sec.id === targetSec.id
              ? {
                  ...sec,
                  name: updatedOne.name || sec.name,
                  instructions: updatedOne.instructions || sec.instructions,
                  content: updatedOne.content ?? sec.content,
                }
              : sec,
          ),
        ),
      );
      if (res.data?.answerKey) {
        setAnswerKeyText((prev) =>
          prev ? `${prev}\n\n${targetSec.name}:\n${res.data.answerKey}` : res.data.answerKey,
        );
      }
      setAiPrompt('');
      setAiAttachments([]);
      toast.success(`Updated ONLY ${targetSec.name} (other sections untouched)!`, { id: toastId });
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Section AI edit failed.', {
        id: toastId,
      });
    } finally {
      setIsGenerating(false);
      setGenerationStatus('');
      setGeneratingSectionIds([]);
    }
  };

  /**
   * Conversational AI Edit across the existing paper
   */
  const runConversationalEdit = async () => {
    if (!aiPrompt.trim() && aiAttachments.length === 0) {
      toast.error('Type what you want to change or attach a reference photo.');
      return;
    }

    if (editScope === 'question' && resolvedEditSection) {
      const parsedNums = editTargetQInput
        .split(/[\s,;&]+/)
        .map((s) => Number(s.replace(/[^0-9]/g, '')))
        .filter((n) => Number.isFinite(n) && n >= 1);
      const qList =
        parsedNums.length > 0
          ? parsedNums
          : [splitSectionContentBlocks(resolvedEditSection.content).length + 1];
      await runTargetedQuestionGeneration(resolvedEditSection.id, qList, aiPrompt);
      return;
    }

    if (editScope === 'section' && resolvedEditSection) {
      await runTargetedSectionEdit(resolvedEditSection.id, aiPrompt);
      return;
    }

    const autoTargeted = detectTargetedQuestionRequest(aiPrompt, sections);
    if (autoTargeted) {
      await runTargetedQuestionGeneration(
        autoTargeted.sectionId,
        autoTargeted.questionNumbers,
        aiPrompt,
      );
      return;
    }

    setIsGenerating(true);
    setGenerationStatus('Applying AI edit to your paper...');
    const toastId = toast.loading('Updating paper with AI...');

    try {
      const attachmentPayload =
        aiAttachments.length > 0
          ? aiAttachments.map(({ base64, mimeType, name }) => ({ base64, mimeType, name }))
          : undefined;
      const res = await api.post(
        '/api/questions/generate-academic-paper',
        {
          mode: 'ai-edit-paper',
          promptText: aiPrompt.trim() || 'Apply updates from the attached reference images cleanly.',
          currentSections: sections,
          subject: examSubject,
          examClass,
          totalMarks: maxMarks,
          paperLanguage,
          includeSvgDiagrams: /\b(diagram|svg|figure|sketch)\b/i.test(aiPrompt),
          provider: activeAiModel,
          apiKey: getSelectedApiKey(),
          imageBase64: attachmentPayload?.[0]?.base64 || undefined,
          imageMimeType: attachmentPayload?.[0]?.mimeType || undefined,
          attachments: attachmentPayload,
        },
        { timeout: 180000 },
      );

      const data = res.data;
      if (Array.isArray(data?.sections) && data.sections.length > 0) {
        setSections(normalizeAiSections(data.sections));
        setPreviewSource('ai-sections');
        if (data.answerKey) setAnswerKeyText(data.answerKey);
        setAiPrompt('');
        setAiAttachments([]);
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
          paperLanguage,
          includeSvgDiagrams:
            targetSec.sectionType === 'DIAGRAM' || /\[SVG\]|\bdiagram\b/i.test(originalBlock),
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

  const renumberPaperSections = (secs: PaperSection[]): PaperSection[] => {
    let runningNum = 0;
    return secs.map((sec, sIdx) => {
      if (sIdx === 0 || sec.numberingMode === 'restart') {
        runningNum = 0;
      }
      const blocks = splitSectionContentBlocks(sec.content || '');
      const renumberedBlocks = blocks.map((blk) => {
        if (/^\d+\.\s+/.test(blk)) {
          runningNum += 1;
          return blk.replace(/^\d+\.\s+/, `${runningNum}. `);
        }
        return blk;
      });
      if (renumberedBlocks.length === 0) {
        return {
          ...sec,
          totalQuestions: sec.totalQuestions || '0',
          attemptCount: '0',
          content: '',
        };
      }
      return {
        ...sec,
        totalQuestions: String(renumberedBlocks.length),
        attemptCount: String(
          Math.min(
            Number(sec.attemptCount || renumberedBlocks.length || 0),
            renumberedBlocks.length,
          ) || renumberedBlocks.length,
        ),
        content: renumberedBlocks.join('\n\n'),
      };
    });
  };

  const handleDeleteSingleQuestion = (sectionId: string, originalBlock: string) => {
    setSections((prev) =>
      renumberPaperSections(
        prev.map((sec) => {
          if (sec.id !== sectionId) return sec;
          const updated = sec.content
            .replace(originalBlock, '')
            .replace(/\n{3,}/g, '\n\n')
            .trim();
          return { ...sec, content: updated };
        }),
      ),
    );
    if (editingTarget?.originalBlock === originalBlock && editingTarget?.sectionId === sectionId) {
      setEditingTarget(null);
    }
    toast.success('Question removed & paper renumbered!');
  };

  const handleSaveInlineQuestionEdit = () => {
    if (!editingTarget) return;
    const { sectionId, originalBlock, draftText } = editingTarget;
    const cleanDraft = draftText.trim();
    const isNewQuestion = originalBlock === '__NEW_QUESTION__';
    if (!cleanDraft) {
      if (isNewQuestion) {
        setEditingTarget(null);
        return;
      }
      handleDeleteSingleQuestion(sectionId, originalBlock);
      return;
    }
    setSections((prev) =>
      renumberPaperSections(
        prev.map((sec) => {
          if (sec.id !== sectionId) return sec;
          if (isNewQuestion) {
            const withNumber = /^\d+[\.\)]\s+/.test(cleanDraft)
              ? cleanDraft
              : `1. ${cleanDraft}`;
            return {
              ...sec,
              content: sec.content ? `${sec.content.trimEnd()}\n\n${withNumber}` : withNumber,
            };
          }
          const updatedContent = sec.content.includes(originalBlock)
            ? sec.content.replace(originalBlock, cleanDraft)
            : `${sec.content}\n\n${cleanDraft}`;
          return { ...sec, content: updatedContent };
        }),
      ),
    );
    setEditingTarget(null);
    toast.success(isNewQuestion ? 'New question added to A4 paper!' : 'Question updated on A4 paper!');
  };

  const handleSelectSectionBuilderType = (typeId: SectionTypeId) => {
    const meta = SECTION_TYPE_META[typeId];
    setSectionBuilderType(typeId);
    setSectionBuilderCount(meta.defaultCount);
    setSectionBuilderMarks(meta.defaultMarks);
    setSectionBuilderInstr(meta.defaultInstructions);
  };

  const handleClearPaperForFreshStart = () => {
    setSections([]);
    setPreviewSource('ai-sections');
    setSectionBuilderTargetId('__new__');
    toast.success('Paper cleared — select a question type to start building Section A!');
  };

  const handleRemoveSectionById = (secId: string) => {
    setSections((prev) => renumberPaperSections(prev.filter((s) => s.id !== secId)));
    if (sectionBuilderTargetId === secId) {
      setSectionBuilderTargetId('__new__');
    }
    if (manualSelectedSectionId === secId) {
      setManualSelectedSectionId('');
    }
    toast.success('Section removed & paper renumbered!');
  };

  // Zero-AI Manual Section Creation (either blank ready-to-type or with N editable starter slots)
  const handleCreateManualSection = (withStarterSlots = false) => {
    const reqCount = Math.max(1, Number(sectionBuilderCount || 5));
    const reqMarks = Math.max(0.5, Number(sectionBuilderMarks || 1));
    const meta = SECTION_TYPE_META[sectionBuilderType];
    const nextLetter = String.fromCharCode(65 + sections.length);
    const chosenName = manualNewSecName.trim() || `SECTION - ${nextLetter}`;
    const newId = `sec-man-${Date.now()}`;

    let initialContent = '';
    if (withStarterSlots) {
      const slotLines: string[] = [];
      for (let i = 1; i <= reqCount; i++) {
        if (sectionBuilderType === 'MCQ') {
          slotLines.push(
            `${i}. [Type Question ${i} here]\n(A) Option A\n(B) Option B\n(C) Option C\n(D) Option D`,
          );
        } else if (sectionBuilderType === 'ASSERTION_REASON') {
          slotLines.push(
            `${i}. Assertion (A): [Write Assertion]\nReason (R): [Write Reason]\n(A) Both A and R are true and R is the correct explanation of A.\n(B) Both A and R are true but R is not the correct explanation of A.\n(C) A is true but R is false.\n(D) A is false but R is true.`,
          );
        } else if (sectionBuilderType === 'FILL_BLANKS') {
          slotLines.push(`${i}. [Write fill in the blank sentence with _____ here]`);
        } else if (sectionBuilderType === 'MATCH') {
          slotLines.push(
            `${i}. Match the following:\nList - A | List - B\n1. Item 1 | (a) Choice A\n2. Item 2 | (b) Choice B\n3. Item 3 | (c) Choice C\n4. Item 4 | (d) Choice D`,
          );
        } else {
          slotLines.push(`${i}. [Type Question ${i} here] [MARKS:${reqMarks}]`);
        }
      }
      initialContent = slotLines.join('\n\n');
    }

    const newSec: PaperSection = {
      id: newId,
      name: chosenName,
      sectionType: sectionBuilderType,
      instructions: (sectionBuilderInstr || meta.defaultInstructions).replace(/^\s*Note\s*:\s*/i, ''),
      totalQuestions: withStarterSlots ? String(reqCount) : '0',
      attemptCount: withStarterSlots ? String(reqCount) : '0',
      marksPerQuestion: String(reqMarks),
      layout: '1-col',
      numberingMode: sections.length === 0 ? 'restart' : 'continue',
      marksMode: 'uniform',
      content: initialContent,
    };

    setPreviewSource('ai-sections');
    setSections((prev) => renumberPaperSections([...prev, newSec]));
    setManualSelectedSectionId(newId);
    setEditTargetSectionId(newId);
    setManualNewSecName('');
    setManualShowNewSectionForm(false);
    setCommandMode('manual');
    toast.success(
      withStarterSlots
        ? `Created ${chosenName} with ${reqCount} editable question slots (Zero AI)!`
        : `Created blank ${chosenName} (Zero AI) — add questions manually or ask AI per slot!`,
    );
  };

  const handleMoveSection = (secId: string, dir: -1 | 1) => {
    setSections((prev) => {
      const idx = prev.findIndex((s) => s.id === secId);
      const nextIdx = idx + dir;
      if (idx === -1 || nextIdx < 0 || nextIdx >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, moved);
      return renumberPaperSections(copy);
    });
  };

  // Zero-AI Manual Question Addition inside Manual Studio
  const handleAddManualQuestionToSection = () => {
    const targetSec = resolvedManualSection;
    if (!targetSec) {
      toast.error('Create or select a section first.');
      return;
    }

    let formattedBlock = '';
    const existingCount = splitSectionContentBlocks(targetSec.content).length;
    const nextNum = existingCount + 1;
    const secType = targetSec.sectionType || 'MIXED';

    if (manualInputMode === 'form' && secType === 'MCQ') {
      if (!manualQStem.trim()) {
        toast.error('Please enter the question text.');
        return;
      }
      const opts = [
        manualOptA.trim() ? `(A) ${manualOptA.trim()}` : '',
        manualOptB.trim() ? `(B) ${manualOptB.trim()}` : '',
        manualOptC.trim() ? `(C) ${manualOptC.trim()}` : '',
        manualOptD.trim() ? `(D) ${manualOptD.trim()}` : '',
      ].filter(Boolean);
      const cleanStem = manualQStem.trim().replace(/^\d+[\.\)]\s+/, '');
      formattedBlock = [`${nextNum}. ${cleanStem}`, ...opts].join('\n');
    } else if (manualInputMode === 'form' && secType === 'ASSERTION_REASON') {
      if (!manualQStem.trim() || !manualQReason.trim()) {
        toast.error('Please enter both Assertion (A) and Reason (R).');
        return;
      }
      const aText =
        manualOptA.trim() || 'Both A and R are true and R is the correct explanation of A.';
      const bText =
        manualOptB.trim() || 'Both A and R are true but R is not the correct explanation of A.';
      const cText = manualOptC.trim() || 'A is true but R is false.';
      const dText = manualOptD.trim() || 'A is false but R is true.';
      formattedBlock = `${nextNum}. Assertion (A): ${manualQStem.trim()}\nReason (R): ${manualQReason.trim()}\n(A) ${aText}\n(B) ${bText}\n(C) ${cText}\n(D) ${dText}`;
    } else {
      const raw = manualQStem.trim();
      if (!raw) {
        toast.error('Please type or paste your question first.');
        return;
      }
      formattedBlock = /^\d+[\.\)]\s+/.test(raw)
        ? raw.replace(/^(\d+)\)\s+/, '$1. ')
        : `${nextNum}. ${raw}`;
    }

    setPreviewSource('ai-sections');
    setSections((prev) =>
      renumberPaperSections(
        prev.map((sec) => {
          if (sec.id !== targetSec.id) return sec;
          return {
            ...sec,
            content: sec.content
              ? `${sec.content.trimEnd()}\n\n${formattedBlock}`
              : formattedBlock,
          };
        }),
      ),
    );

    setManualQStem('');
    setManualQReason('');
    setManualOptA('');
    setManualOptB('');
    setManualOptC('');
    setManualOptD('');
    toast.success(`Added question manually to ${targetSec.name} (Zero AI)!`);
  };

  // Single-Question AI inside the Question Editor / AI Add Modal (never touches rest of paper)
  const handleGenerateInsideQuestionModal = async () => {
    if (isDemoSandbox) {
      toast.error('AI Question Generation is locked in the Live Demo Sandbox. It does not work in Demo mode.');
      return;
    }
    if (!editingTarget) return;
    const targetSec = sections.find((s) => s.id === editingTarget.sectionId);
    if (!targetSec) return;

    const slotNum =
      editingTarget.targetSlotNum ||
      (() => {
        const m = editingTarget.draftText.trim().match(/^(\d+)\.\s*/);
        return m ? Number(m[1]) : splitSectionContentBlocks(targetSec.content).length + 1;
      })();

    setIsSingleQAiLoading(true);
    const toastId = toast.loading(`✨ Generating ONLY Q#${slotNum} for ${targetSec.name}...`);
    try {
      const existingBlocks = splitSectionContentBlocks(targetSec.content);
      const res = await api.post(
        '/api/questions/generate-academic-paper',
        {
          mode: 'targeted-questions',
          activeSection: {
            name: targetSec.name,
            sectionType: targetSec.sectionType,
            marksPerQuestion: targetSec.marksPerQuestion,
            instructions: targetSec.instructions,
          },
          targetQuestionNumbers: [slotNum],
          existingQuestionsContext: existingBlocks.slice(0, 14).join('\n\n'),
          promptText:
            singleQAiPrompt.trim() ||
            `Generate one high-quality ${targetSec.sectionType || 'question'} for Question #${slotNum} (${targetSec.marksPerQuestion || '1'} Marks).`,
          subject: examSubject,
          examClass,
          paperLanguage,
          includeSvgDiagrams:
            targetSec.sectionType === 'DIAGRAM' ||
            /\b(diagram|svg|figure|sketch)\b/i.test(singleQAiPrompt),
          provider: activeAiModel,
          apiKey: getSelectedApiKey(),
        },
        { timeout: 60000 },
      );

      const qItem = Array.isArray(res.data?.questions) ? res.data.questions[0] : null;
      const newBlock = (qItem?.block || '').trim();
      if (!newBlock) throw new Error('AI returned an empty question.');

      const formatted = /^\d+[\.\)]\s+/.test(newBlock)
        ? newBlock.replace(/^(\d+)\)\s+/, '$1. ')
        : `${slotNum}. ${newBlock}`;
      setEditingTarget((prev) => (prev ? { ...prev, draftText: formatted } : null));
      if (qItem?.answerKey) {
        setAnswerKeyText((prev) =>
          prev ? `${prev}\n• ${targetSec.name} Q#${slotNum}: ${qItem.answerKey}` : qItem.answerKey,
        );
      }
      toast.success(`Generated ONLY Q#${slotNum}! Review & click Save below.`, { id: toastId });
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Single-question AI failed.', {
        id: toastId,
      });
    } finally {
      setIsSingleQAiLoading(false);
    }
  };

  /**
   * Generate ONE Section at a time (either adding next SECTION - A/B/C... or appending to an existing section)
   */
  const runGenerateSingleSection = async () => {
    const reqCount = Math.max(1, Number(sectionBuilderCount || 5));
    const reqMarks = Math.max(0.5, Number(sectionBuilderMarks || 1));
    const meta = SECTION_TYPE_META[sectionBuilderType];
    const isAppending =
      sectionBuilderTargetId !== '__new__' &&
      sections.some((s) => s.id === sectionBuilderTargetId);
    const targetSec = isAppending
      ? sections.find((s) => s.id === sectionBuilderTargetId)!
      : null;

    const existingQuestionsTotal = sections.reduce((acc, s) => {
      const cnt = (s.content || '')
        .split(/\n{2,}/)
        .map((b) => b.trim())
        .filter((b) => /^\d+\.\s+/.test(b)).length;
      return acc + cnt;
    }, 0);

    const startNum = targetSec
      ? (() => {
          const idx = sections.findIndex((s) => s.id === targetSec.id);
          let sum = 0;
          for (let j = 0; j <= idx; j++) {
            sum += (sections[j].content || '')
              .split(/\n{2,}/)
              .map((b) => b.trim())
              .filter((b) => /^\d+\.\s+/.test(b)).length;
          }
          return sum + 1;
        })()
      : existingQuestionsTotal + 1;

    const newSecLetter = String.fromCharCode(65 + sections.length);
    const activeSectionName = targetSec ? targetSec.name : `SECTION - ${newSecLetter}`;
    const newSectionId = targetSec ? targetSec.id : `sec-${Date.now()}`;

    const sectionPayload: PaperSection = targetSec
      ? {
          ...targetSec,
          sectionType: sectionBuilderType,
          totalQuestions: String(reqCount),
          attemptCount: String(reqCount),
          marksPerQuestion: String(reqMarks),
          layout: '1-col',
        }
      : {
          id: newSectionId,
          name: activeSectionName,
          sectionType: sectionBuilderType,
          instructions: (sectionBuilderInstr || meta.defaultInstructions).replace(/^\s*Note\s*:\s*/i, ''),
          totalQuestions: String(reqCount),
          attemptCount: String(reqCount),
          marksPerQuestion: String(reqMarks),
          layout: '1-col',
          numberingMode: sections.length === 0 ? 'restart' : 'continue',
          marksMode: 'uniform',
          content: '',
        };

    const promptVal = aiPrompt.trim();
    if (sections.length > 0 && promptVal) {
      const targeted = detectTargetedQuestionRequest(promptVal, sections);
      if (targeted) {
        await runTargetedQuestionGeneration(targeted.sectionId, targeted.questionNumbers, promptVal);
        return;
      }
    }

    setIsGenerating(true);
    setGenerationStatus(`Generating ${reqCount} ${meta.shortLabel} questions for ${activeSectionName}...`);
    setGeneratingSectionIds([newSectionId]);
    const toastId = toast.loading(`⚡ Writing ${activeSectionName} (${meta.shortLabel})...`, {
      id: 'single-sec-ai',
    });
    const looksLikePastedQuestions =
      /(?:^|\n)\s*\d+[\.\)]\s+\S+[\s\S]*\n\s*\d+[\.\)]\s+\S+/.test(promptVal) ||
      promptVal.split(/\n{2,}/).filter((b) => b.trim().length > 0).length >= 2;
    const explicitVerbatimHint = /\b(exact|verbatim|only these|no enhance|don'?t enhance|without diagram|no diagram|as it is|same questions)\b/i.test(
      promptVal,
    );
    const shouldKeepVerbatim = looksLikePastedQuestions || explicitVerbatimHint;
    const explicitWantsDiagram = /\b(svg|ray diagram|circuit diagram|labelled diagram|draw a diagram|with diagram)\b/i.test(
      promptVal,
    );
    const combinedPrompt = shouldKeepVerbatim
      ? promptVal
      : [
          `Generate ONLY ${reqCount} ${meta.label} questions for ${activeSectionName} (${reqMarks} mark(s) each).`,
          `Difficulty Level: ${difficultyLevel}. Paper Language / Medium: ${paperLanguage}.`,
          promptVal
            ? `Topics / Teacher Instructions:\n${promptVal}`
            : `Cover core curriculum topics of ${examClass} ${examSubject}.`,
        ].join('\n\n');

    try {
      const attachmentPayload =
        aiAttachments.length > 0
          ? aiAttachments.map(({ base64, mimeType, name }) => ({ base64, mimeType, name }))
          : undefined;
      const res = await api.post(
        '/api/questions/generate-academic-paper',
        {
          mode: 'active-section',
          activeSection: sectionPayload,
          questionStartNumber: startNum,
          verbatimOnly: shouldKeepVerbatim,
          includeSvgDiagrams:
            !shouldKeepVerbatim &&
            (sectionBuilderType === 'DIAGRAM' || explicitWantsDiagram),
          promptText: combinedPrompt,
          subject: examSubject,
          examClass,
          totalMarks: String(reqCount * reqMarks),
          paperLanguage,
          provider: activeAiModel,
          apiKey: getSelectedApiKey(),
          imageBase64: attachmentPayload?.[0]?.base64 || undefined,
          imageMimeType: attachmentPayload?.[0]?.mimeType || undefined,
          attachments: attachmentPayload,
        },
        { timeout: 120000 },
      );

      const newContent = (res.data?.content || '').trim();
      const newKey = res.data?.answerKey || '';
      if (!newContent) throw new Error('AI returned no questions for this section.');

      setPreviewSource('ai-sections');
      setSections((prev) => {
        if (targetSec) {
          return renumberPaperSections(
            prev.map((sec) => {
              if (sec.id !== targetSec.id) return sec;
              const prevAttempt = Number(sec.attemptCount || 0);
              return {
                ...sec,
                attemptCount: String(prevAttempt + reqCount),
                totalQuestions: String(prevAttempt + reqCount),
                content: sec.content ? `${sec.content.trim()}\n\n${newContent}` : newContent,
              };
            }),
          );
        }
        return renumberPaperSections([
          ...prev,
          { ...sectionPayload, content: newContent },
        ]);
      });

      if (newKey) {
        setAnswerKeyText((prev) =>
          prev ? `${prev}\n\n${activeSectionName}:\n${newKey}` : `${activeSectionName}:\n${newKey}`,
        );
      }

      setAiPrompt('');
      setAiAttachments([]);
      setSectionBuilderTargetId('__new__');
      toast.success(
        targetSec
          ? `Added ${reqCount} more questions to ${activeSectionName}!`
          : `${activeSectionName} added to paper! Pick next section type anytime.`,
        { id: toastId },
      );
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Section generation failed.', {
        id: toastId,
      });
    } finally {
      setIsGenerating(false);
      setGenerationStatus('');
      setGeneratingSectionIds([]);
    }
  };

  // Zero-AI Exact Copy-Paste into the currently selected "+ Section" (never enhances, never adds diagrams)
  const applyExactTextToSection = () => {
    const raw = aiPrompt.replace(/\r\n/g, '\n').trim();
    if (!raw) {
      toast.error('Paste or type your exact questions first.');
      return;
    }

    const reqMarks = Math.max(0.5, Number(sectionBuilderMarks || 1));
    const meta = SECTION_TYPE_META[sectionBuilderType];
    const isAppending =
      sectionBuilderTargetId !== '__new__' &&
      sections.some((s) => s.id === sectionBuilderTargetId);
    const targetSec = isAppending
      ? sections.find((s) => s.id === sectionBuilderTargetId)!
      : null;

    // Keep pipe rows, (A)-(D), (i)-(iv), [OR], and (Note:...) attached cleanly; split numbered/blank-separated questions verbatim
    let normalized = raw;
    normalized = normalized.replace(/(\|[^\n]*\n)\n+([^\n]*\|)/g, '$1$2');
    normalized = normalized.replace(/(\n)\n+(\s*(?:\([A-Da-d]\)|\([ivxlcdm]+\)|\[OR\]|\(Note\s*:))/gi, '$1$2');
    normalized = normalized.replace(/([^\n])\n+(\s*\d+[\.\)]\s+(?![^\n]*\|))/g, '$1\n\n$2');

    let blocks = normalized
      .split(/\n{2,}/)
      .map((b) => b.trim())
      .filter(Boolean);

    // If the user pasted multiple unnumbered single-line questions without blank lines (and no sub-parts/pipes), keep multi-line intact OR split lines cleanly only when none are sub-items
    if (
      blocks.length === 1 &&
      !/\|/.test(blocks[0]) &&
      !/^\s*\d+[\.\)]\s+/.test(blocks[0])
    ) {
      const rawLines = blocks[0].split('\n').map((l) => l.trim()).filter(Boolean);
      const hasSubParts = rawLines.some((l) =>
        /^(?:\([A-Za-z0-9ivx]+\)|[A-Da-d][\.\)]|\[OR\]|\(Note\s*:)/i.test(l),
      );
      if (rawLines.length > 1 && !hasSubParts) {
        blocks = rawLines;
      }
    }

    const newSecLetter = String.fromCharCode(65 + sections.length);
    const activeSectionName = targetSec ? targetSec.name : `SECTION - ${newSecLetter}`;
    const newSectionId = targetSec ? targetSec.id : `sec-${Date.now()}`;

    const formattedBlocks = blocks.map((blk, i) =>
      /^\d+[\.\)]\s+/.test(blk)
        ? blk.replace(/^(\d+)\)\s+/, '$1. ')
        : `${i + 1}. ${blk}`,
    );
    const exactContent = formattedBlocks.join('\n\n');

    setPreviewSource('ai-sections');
    setSections((prev) => {
      if (targetSec) {
        return renumberPaperSections(
          prev.map((sec) => {
            if (sec.id !== targetSec.id) return sec;
            return {
              ...sec,
              content: sec.content ? `${sec.content.trim()}\n\n${exactContent}` : exactContent,
            };
          }),
        );
      }
      return renumberPaperSections([
        ...prev,
        {
          id: newSectionId,
          name: activeSectionName,
          sectionType: sectionBuilderType,
          instructions: (sectionBuilderInstr || meta.defaultInstructions).replace(/^\s*Note\s*:\s*/i, ''),
          totalQuestions: String(formattedBlocks.length),
          attemptCount: String(formattedBlocks.length),
          marksPerQuestion: String(reqMarks),
          layout: '1-col',
          numberingMode: prev.length === 0 ? 'restart' : 'continue',
          marksMode: 'uniform',
          content: exactContent,
        },
      ]);
    });

    setAiPrompt('');
    setSectionBuilderTargetId('__new__');
    toast.success(`Added ${formattedBlocks.length} exact question(s) to ${activeSectionName} (Zero AI edits)!`);
  };

  // Zero-AI direct structured rendering from pasted LaTeX / JSON / plain exam code
  const applyRawCodeWithoutAi = (rawCode: string, closeModal = false) => {
    const clean = (rawCode || '').trim();
    if (!clean) {
      toast.error('Please paste paper text or LaTeX code first.');
      return;
    }
    const parsedSections = parseRawCodeToSections(clean);
    if (parsedSections && parsedSections.length > 0) {
      setSections(parsedSections);
      setPreviewSource('ai-sections');
      const totalM = calculatePaperTotalMarks(parsedSections);
      if (totalM > 0) setMaxMarks(String(totalM));
      if (closeModal) setIsCodeModalOpen(false);
      toast.success(
        `Applied ${parsedSections.length} section${parsedSections.length > 1 ? 's' : ''} (${totalM} Marks) instantly without AI!`,
      );
    } else {
      setRawLatexFallback(clean);
      setPreviewSource('latex');
      if (closeModal) setIsCodeModalOpen(false);
      toast.success('Rendered raw LaTeX onto A4 sheet!');
    }
  };

  // Continue / append next questions to the last existing section WITHOUT regenerating from Q1
  const runContinueFromExistingPaper = async () => {
    if (isGenerating) return;
    if (isDemoSandbox) {
      toast.error('AI Paper Generation is locked in the Live Demo Sandbox. It does not work in Demo mode.');
      return;
    }
    const promptVal = aiPrompt.trim();
    if (!promptVal && aiAttachments.length === 0) {
      toast.error('Please enter the next question(s) topic or attach a photo/PDF to continue.');
      return;
    }
    const targetSec = resolvedManualSection || sections[sections.length - 1];
    if (!targetSec) {
      runParallelPaperBuilder();
      return;
    }
    const targetIdx = sections.findIndex((s) => s.id === targetSec.id);
    let questionsUpToTarget = 0;
    for (let j = 0; j <= targetIdx; j++) {
      if (j === 0 || sections[j].numberingMode === 'restart') {
        questionsUpToTarget = 0;
      }
      const cnt = (sections[j].content || '')
        .split(/\n{2,}/)
        .map((b) => b.trim())
        .filter((b) => /^\d+\.\s+/.test(b)).length;
      questionsUpToTarget += cnt;
    }
    const startNum = questionsUpToTarget + 1;

    // 1. If the teacher names specific question number(s) (e.g. "4th question", "Q9"),
    //    generate ONLY those question(s) — never the whole section!
    if (promptVal) {
      const targeted = detectTargetedQuestionRequest(promptVal, sections);
      if (targeted) {
        await runTargetedQuestionGeneration(targeted.sectionId, targeted.questionNumbers, promptVal);
        return;
      }

      // 2. If the teacher requests an explicit count (e.g. "1 question", "one mcq",
      //    "oka question", "another question", "2 questions"), use targeted-questions mode
      //    so the backend generates EXACTLY that many question(s) instead of the full section!
      const wordNumMap: Record<string, number> = {
        a: 1,
        an: 1,
        one: 1,
        oka: 1,
        okati: 1,
        single: 1,
        another: 1,
        two: 2,
        rendu: 2,
        three: 3,
        moodu: 3,
        four: 4,
        nalugu: 4,
        five: 5,
        aidu: 5,
        six: 6,
        aaru: 6,
      };
      let requestedCount: number | null = null;
      const digitCountMatch = promptVal.match(
        /\b(?:only\s+|add\s+|generate\s+|create\s+)?(\d{1,2})\s+(?:more\s+|new\s+|extra\s+|another\s+|similar\s+|practice\s+|sample\s+)?(?:mcqs?|questions?(?!\s*paper\b)|ques|qn|q\.?s?|problems?|sums?)\b/i,
      );
      const wordCountMatch = promptVal.match(
        /\b(?:only\s+|add\s+|generate\s+|create\s+)?(one|oka|okati|single|another|two|rendu|three|moodu|four|nalugu|five|aidu|six|aaru|a|an)\s+(?:more\s+|new\s+|extra\s+|similar\s+|practice\s+|sample\s+)?(?:mcqs?|questions?(?!\s*paper\b)|ques|qn|problems?|sums?)\b/i,
      );
      if (digitCountMatch) {
        const n = Number(digitCountMatch[1]);
        if (Number.isFinite(n) && n >= 1 && n <= 15) requestedCount = n;
      } else if (wordCountMatch) {
        const n = wordNumMap[wordCountMatch[1].toLowerCase()];
        if (n >= 1 && n <= 15) requestedCount = n;
      }

      if (requestedCount !== null) {
        const reqNums = Array.from({ length: requestedCount }, (_, i) => startNum + i);
        await runTargetedQuestionGeneration(targetSec.id, reqNums, promptVal);
        return;
      }
    }

    setIsGenerating(true);
    setGenerationStatus(`Generating into ${targetSec.name} (from Q#${startNum})...`);
    setGeneratingSectionIds([targetSec.id]);
    const toastId = toast.loading(`Generating into ${targetSec.name} from Q#${startNum}...`, { id: 'continue-ai' });

    try {
      const attachmentPayload =
        aiAttachments.length > 0
          ? aiAttachments.map(({ base64, mimeType, name }) => ({ base64, mimeType, name }))
          : undefined;
      const existingInTarget = (targetSec.content || '').trim();
      const combinedPrompt = [
        `GENERATE questions strictly inside ${targetSec.name} starting at Question #${startNum}.`,
        existingInTarget
          ? `Do NOT repeat or regenerate existing questions in ${targetSec.name} (currently ending at Q#${questionsUpToTarget}).`
          : `This section (${targetSec.name}) is currently empty; start strictly at Question #${startNum}.`,
        `Do NOT create new sections or touch any other section.`,
        `Paper Language / Medium: ${paperLanguage}. Difficulty Level: ${difficultyLevel}.`,
        promptVal ? `Teacher Instructions / Next Questions:\n${promptVal}` : 'Extract and continue the next questions from the attached file(s).',
      ].join('\n\n');

      const res = await api.post(
        '/api/questions/generate-academic-paper',
        {
          mode: 'active-section',
          activeSection: targetSec,
          questionStartNumber: startNum,
          promptText: combinedPrompt,
          subject: examSubject,
          examClass,
          totalMarks: String(targetSec.marksPerQuestion || 1),
          paperLanguage,
          provider: activeAiModel,
          apiKey: getSelectedApiKey(),
          imageBase64: attachmentPayload?.[0]?.base64 || undefined,
          imageMimeType: attachmentPayload?.[0]?.mimeType || undefined,
          attachments: attachmentPayload,
        },
        { timeout: 120000 },
      );

      const newContent = (res.data?.content || '').trim();
      const newKey = res.data?.answerKey || '';
      if (!newContent) throw new Error('AI returned no questions for this section.');

      setPreviewSource('ai-sections');
      setSections((prev) =>
        renumberPaperSections(
          prev.map((sec) => {
            if (sec.id !== targetSec.id) return sec;
            const merged = sec.content?.trim()
              ? `${sec.content.trim()}\n\n${newContent}`
              : newContent;
            return { ...sec, content: merged };
          }),
        ),
      );
      if (newKey) {
        setAnswerKeyText((prev) =>
          prev ? `${prev}\n\n${targetSec.name}:\n${newKey}` : `${targetSec.name}:\n${newKey}`,
        );
      }
      setAiPrompt('');
      setAiAttachments([]);
      setManualSelectedSectionId(targetSec.id);
      toast.success(`Added AI questions into ${targetSec.name} starting at Q#${startNum}!`, { id: toastId });
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || 'Failed to continue paper with AI.', {
        id: toastId,
      });
    } finally {
      setIsGenerating(false);
      setGenerationStatus('');
      setGeneratingSectionIds([]);
    }
  };

  // Handle Unified Bottom Bar Submit
  const handleCommandBarSubmit = () => {
    if (isGenerating || commandMode === 'manual') return;
    if (isDemoSandbox && (commandMode === 'new' || commandMode === 'section' || commandMode === 'edit')) {
      toast.error('AI Paper Generation & Editing are locked in the Live Demo Sandbox. It does not work in Demo mode.');
      return;
    }
    if (commandMode === 'new') {
      if (sections.some((s) => (s.content || '').trim().length > 0)) {
        runContinueFromExistingPaper();
        return;
      }
      runParallelPaperBuilder();
      return;
    }
    if (commandMode === 'section') {
      runGenerateSingleSection();
      return;
    }
    if (commandMode === 'edit') {
      runConversationalEdit();
      return;
    }
    runParsePastedOrUploaded();
  };

  const readFileAsAttachment = (file: File, fallbackName?: string): Promise<PromptAttachment | null> =>
    new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const result = ev.target?.result as string;
        if (!result || !result.includes(',')) {
          resolve(null);
          return;
        }
        const [prefix, base64] = result.split(',');
        const mime = prefix.split(':')[1]?.split(';')[0] || file.type || 'image/jpeg';
        resolve({
          id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name || fallbackName || 'Screenshot.png',
          mimeType: mime,
          base64,
        });
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });

  // File upload handler (Word .docx, single/multiple Photos, PDFs, or .tex/.txt)
  const processIncomingMediaFiles = async (files: File[]) => {
    const validMedia: File[] = [];
    for (const file of files) {
      if (file.size > 15 * 1024 * 1024) {
        toast.error(`${file.name} is too large (Max 15MB).`);
        continue;
      }
      const ext = '.' + (file.name.split('.').pop()?.toLowerCase() || '');
      if (ext === '.doc') {
        toast.error(`${file.name}: Old .doc format unsupported. Save as .docx first.`);
        continue;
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
        return;
      }

      validMedia.push(file);
    }

    if (validMedia.length === 0) return;
    const loaded = (await Promise.all(validMedia.map((f) => readFileAsAttachment(f)))).filter(
      Boolean,
    ) as PromptAttachment[];
    if (loaded.length === 0) return;

    setAiAttachments((prev) => {
      const merged = [...prev, ...loaded].slice(0, 10);
      toast.success(
        `Attached ${loaded.length} ${loaded.length === 1 ? 'file' : 'files'} (${merged.length} ready)! Click Generate / Extract below.`,
      );
      return merged;
    });
  };

  const handleFileAttached = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files || []);
    e.target.value = '';
    if (fileList.length === 0) return;
    await processIncomingMediaFiles(fileList);
  };

  // Multi-image clipboard paste inside command box (Ctrl+V appends screenshots instead of overwriting!)
  const handleCommandBarPaste = async (e: React.ClipboardEvent<HTMLElement>) => {
    const items = Array.from(e.clipboardData?.items || []);
    const imageFiles: File[] = [];
    for (const item of items) {
      if (item.type.indexOf('image') !== -1) {
        const blob = item.getAsFile();
        if (blob) imageFiles.push(blob);
      }
    }
    if (imageFiles.length === 0) return;

    e.preventDefault();
    const timestamp = new Date().toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    const loaded = (
      await Promise.all(
        imageFiles.map((blob, idx) =>
          readFileAsAttachment(
            blob,
            imageFiles.length > 1
              ? `Screenshot (${timestamp} #${idx + 1})`
              : `Screenshot (${timestamp})`,
          ),
        ),
      )
    ).filter(Boolean) as PromptAttachment[];

    if (loaded.length === 0) return;
    setAiAttachments((prev) => {
      const merged = [...prev, ...loaded].slice(0, 10);
      toast.success(`Screenshot #${merged.length} attached! (${merged.length} ready)`);
      return merged;
    });
  };

  const handleCommandBarDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOverPrompt(false);
    const droppedFiles = Array.from(e.dataTransfer?.files || []);
    if (droppedFiles.length > 0) {
      await processIncomingMediaFiles(droppedFiles);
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

  // Print clean A4 via isolated iframe (awaits full CSS stylesheet, font & image load before opening print dialog)
  const handlePrintElement = async (elementId: string, docTitle: string) => {
    if (isDemoSandbox) {
      toast.error('Print & PDF Export are locked in the Live Demo Sandbox. It does not work in Demo mode.');
      return;
    }
    const paperEl = document.getElementById(elementId);
    if (!paperEl) {
      window.print();
      return;
    }

    const activePaperFontFamily = window.getComputedStyle(paperEl).fontFamily || '';
    const cloneEl = paperEl.cloneNode(true) as HTMLElement;
    cloneEl.classList.remove('shadow-2xl', 'min-h-[297mm]', 'w-[210mm]');
    cloneEl.style.boxShadow = 'none';
    cloneEl.style.minHeight = '0';
    cloneEl.style.width = '210mm';
    if (activePaperFontFamily) {
      cloneEl.style.fontFamily = activePaperFontFamily;
    }

    // Strip all screen-only controls (Edit/Swap/Delete, +Type, Page-Break guides, Diagram placeholders) before printing
    cloneEl.querySelectorAll('.print\\:hidden').forEach((el) => el.remove());

    const oldIframe = document.getElementById('qpg-print-iframe');
    if (oldIframe) oldIframe.remove();

    const toastId = 'qpg-print-prepare';
    toast.loading('Preparing A4 print preview...', { id: toastId });

    const iframe = document.createElement('iframe');
    iframe.id = 'qpg-print-iframe';
    iframe.style.cssText =
      'position:fixed;top:0;left:0;width:210mm;height:100vh;border:0;opacity:0;pointer-events:none;z-index:-9999;';
    document.body.appendChild(iframe);

    const printDoc = iframe.contentDocument;
    const printWin = iframe.contentWindow;
    if (!printDoc || !printWin) {
      toast.dismiss(toastId);
      iframe.remove();
      window.print();
      return;
    }

    const safeTitle = docTitle.replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const inlineStylesMarkup = Array.from(document.querySelectorAll('style'))
      .map((s) => s.outerHTML)
      .join('\n');
    const stylesheetLinks = Array.from(
      document.querySelectorAll('link[rel="stylesheet"]'),
    ) as HTMLLinkElement[];

    printDoc.open();
    printDoc.write(`<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="color-scheme" content="light" />
  <title>${safeTitle}</title>
  ${inlineStylesMarkup}
  <meta id="qpg-print-style-anchor" />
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
      font-synthesis: weight style !important;
    }
    #${elementId} * {
      font-synthesis: weight style !important;
    }
    .print\\:hidden { display: none !important; }
    .question-block:not(.allow-print-break) { break-inside: avoid !important; page-break-inside: avoid !important; }
    .question-block.allow-print-break { break-inside: auto !important; page-break-inside: auto !important; }
  </style>
</head>
<body>${cloneEl.outerHTML}</body>
</html>`);
    printDoc.close();

    const waitWithTimeout = (promise: Promise<unknown>, ms: number) =>
      Promise.race([promise, new Promise<void>((resolve) => setTimeout(resolve, ms))]);

    // Insert <link rel="stylesheet"> dynamically before override anchor so onload listeners cannot be missed
    const anchorEl = printDoc.getElementById('qpg-print-style-anchor');
    const pendingFallbackInjections: Array<() => void> = [];
    const linkLoadPromises = stylesheetLinks.map(
      (srcLink) =>
        new Promise<void>((resolve) => {
          const href = srcLink.href || srcLink.getAttribute('href');
          if (!href) {
            resolve();
            return;
          }
          const clonedLink = printDoc.createElement('link');
          clonedLink.rel = 'stylesheet';
          if (srcLink.crossOrigin) clonedLink.crossOrigin = srcLink.crossOrigin;
          if (srcLink.media) clonedLink.media = srcLink.media;

          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            resolve();
          };
          const injectFallbackIfMissing = () => {
            if (!clonedLink.sheet) {
              try {
                if (srcLink.sheet?.cssRules) {
                  const fallbackStyle = printDoc.createElement('style');
                  fallbackStyle.textContent = Array.from(srcLink.sheet.cssRules)
                    .map((r) => r.cssText)
                    .join('\n');
                  if (anchorEl && anchorEl.parentNode) {
                    anchorEl.parentNode.insertBefore(fallbackStyle, anchorEl);
                  } else {
                    printDoc.head.appendChild(fallbackStyle);
                  }
                }
              } catch {
                // Cross-origin stylesheet cannot read cssRules; ignore
              }
            }
          };
          pendingFallbackInjections.push(injectFallbackIfMissing);

          clonedLink.onload = finish;
          clonedLink.onerror = () => {
            injectFallbackIfMissing();
            finish();
          };
          clonedLink.href = href;

          if (anchorEl && anchorEl.parentNode) {
            anchorEl.parentNode.insertBefore(clonedLink, anchorEl);
          } else {
            printDoc.head.appendChild(clonedLink);
          }

          if (clonedLink.sheet) {
            finish();
          }
        }),
    );

    // Ensure Google Fonts stylesheet for Telugu/Hindi/Schola is always present inside the print iframe
    const indicFontsHref =
      'https://fonts.googleapis.com/css2?family=Barlow:wght@500;600;700;800&family=STIX+Two+Text:ital,wght@0,400;0,500;0,600;0,700;1,400;1,700&family=Mandali&family=Ramabhadra&family=Suranna&family=Timmana&family=Tiro+Devanagari+Hindi:ital,wght@0,400;1,400&display=swap';
    const hasIndicFontLink = stylesheetLinks.some((l) =>
      String(l.href || '').includes('Mandali')
    );
    if (!hasIndicFontLink) {
      linkLoadPromises.push(
        new Promise<void>((resolve) => {
          const fl = printDoc.createElement('link');
          fl.rel = 'stylesheet';
          fl.crossOrigin = 'anonymous';
          fl.onload = () => resolve();
          fl.onerror = () => resolve();
          fl.href = indicFontsHref;
          if (anchorEl && anchorEl.parentNode) {
            anchorEl.parentNode.insertBefore(fl, anchorEl);
          } else {
            printDoc.head.appendChild(fl);
          }
        })
      );
    }

    await waitWithTimeout(Promise.all(linkLoadPromises), 6000);
    pendingFallbackInjections.forEach((fn) => fn());

    // Wait for all images inside the paper (school logo + diagrams) to decode cleanly
    const imgElements = Array.from(printDoc.querySelectorAll('img'));
    const imgLoadPromises = imgElements.map(
      (img) =>
        new Promise<void>((resolve) => {
          if (img.complete) {
            if (typeof img.decode === 'function') {
              img.decode().then(() => resolve()).catch(() => resolve());
            } else {
              resolve();
            }
            return;
          }
          const done = () => resolve();
          img.addEventListener('load', done, { once: true });
          img.addEventListener('error', done, { once: true });
        }),
    );
    await waitWithTimeout(Promise.all(imgLoadPromises), 4000);

    // Explicitly force-load Telugu, Hindi & body web fonts inside the print iframe
    // (Chromium does NOT activate unicode-range subsets on fonts.ready alone!)
    if (printDoc.fonts) {
      try {
        const teluguSample = 'అఆఇఈఉఊఎఏఐఒఓఔకఖగఘచఛజఝటఠడఢణతథదధనపఫబభమయరలవశషసహళక్షఱ 0123456789';
        const hindiSample = 'अआइईउऊएऐओऔकखगघचछजझटठडढणतथदधनपफबभमयरलवशषसह';
        const activeTelugu = teluguFont || 'Mandali';
        const fontFamiliesToForce = [
          { fam: activeTelugu, sample: teluguSample },
          { fam: 'Mandali', sample: teluguSample },
          { fam: 'Timmana', sample: teluguSample },
          { fam: 'Suranna', sample: teluguSample },
          { fam: 'Ramabhadra', sample: teluguSample },
          { fam: hindiFont || 'Tiro Devanagari Hindi', sample: hindiSample },
          { fam: 'STIX Two Text', sample: 'ABCxyz0123456789' },
        ];

        const uniqueFams = new Map<string, string>();
        fontFamiliesToForce.forEach(({ fam, sample }) => {
          if (fam && !uniqueFams.has(fam)) uniqueFams.set(fam, sample);
        });

        await waitWithTimeout(
          Promise.allSettled([
            ...Array.from(uniqueFams.entries()).map(([fam, sample]) =>
              printDoc.fonts.load(`400 16px "${fam}"`, sample)
            ),
            printDoc.fonts.load(`700 16px "${activeTelugu}"`, teluguSample),
            printDoc.fonts.ready,
          ]),
          5000,
        );
      } catch {
        // ignore
      }
    }

    // Re-trigger font layout inside iframe before print dialog opens
    void printDoc.body.offsetHeight;

    // Allow 2 animation frames for CSS layout and KaTeX equations to settle before printing
    await waitWithTimeout(
      new Promise<void>((resolve) => {
        printWin.requestAnimationFrame(() => {
          printWin.requestAnimationFrame(() => resolve());
        });
      }),
      250,
    );

    toast.dismiss(toastId);

    if (!iframe.isConnected) return;

    const cleanupIframe = () => {
      setTimeout(() => {
        if (iframe.parentNode) iframe.remove();
      }, 300);
    };
    printWin.addEventListener('afterprint', cleanupIframe, { once: true });
    setTimeout(cleanupIframe, 60000);

    printWin.focus();
    printWin.print();
  };

  // Smart Auto-Fit Solver: tunes fontSize, questionSpacing & side margins to fill exact target A4 pages
  const handleAutoFitToPages = async (targetOverride?: number) => {
    if (isAutoFittingPages) return;
    const el = document.getElementById('a4-preview-paper');
    if (!el || el.offsetWidth <= 0) {
      toast.error('Preview is not ready yet');
      return;
    }

    const measurePaper = () => {
      const node = document.getElementById('a4-preview-paper');
      if (!node || node.offsetWidth <= 0) return { pages: 1, heightPx: 0, pageHeightPx: 1000, fillRatio: 1 };
      const pxPerMm = node.offsetWidth / 210;
      const pageHeightPx = 277 * pxPerMm; // matches @page { size: A4; margin: 10mm 0; }
      const heightPx = node.scrollHeight;
      const pages = Math.max(1, Math.ceil((heightPx - 14) / pageHeightPx));
      const rem = heightPx - (pages - 1) * pageHeightPx;
      const fillRatio = Math.min(1, Math.max(0, rem / pageHeightPx));
      return { pages, heightPx, pageHeightPx, fillRatio };
    };

    const waitTwoFrames = () =>
      new Promise<void>((resolve) => {
        requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
      });

    const initial = measurePaper();
    // Smart Auto mode: if last page is less than 45% full, pull content up into (pages - 1); otherwise fill current page count
    const targetPages =
      targetOverride && targetOverride >= 1
        ? targetOverride
        : initial.pages > 1 && initial.fillRatio < 0.45
          ? initial.pages - 1
          : initial.pages;

    const combos: Array<{
      fontSize: string;
      questionSpacing: string;
      contentPaddingMm: 'narrow' | 'standard' | 'wide';
      label: string;
    }> = [
      { fontSize: 'large', questionSpacing: 'relaxed', contentPaddingMm: 'wide', label: '12pt Relaxed' },
      { fontSize: 'large', questionSpacing: 'normal', contentPaddingMm: 'standard', label: '12pt Normal' },
      { fontSize: 'medium', questionSpacing: 'relaxed', contentPaddingMm: 'standard', label: '11pt Relaxed' },
      { fontSize: 'medium', questionSpacing: 'normal', contentPaddingMm: 'standard', label: '11pt Normal' },
      { fontSize: 'medium', questionSpacing: 'compact', contentPaddingMm: 'standard', label: '11pt Compact' },
      { fontSize: 'medium', questionSpacing: 'tight', contentPaddingMm: 'standard', label: '11pt Tight' },
      { fontSize: 'medium', questionSpacing: 'none', contentPaddingMm: 'standard', label: '11pt Zero Gap' },
      { fontSize: 'medium', questionSpacing: 'none', contentPaddingMm: 'narrow', label: '11pt Zero/Narrow' },
      { fontSize: 'small', questionSpacing: 'normal', contentPaddingMm: 'standard', label: '10pt Normal' },
      { fontSize: 'small', questionSpacing: 'compact', contentPaddingMm: 'standard', label: '10pt Compact' },
      { fontSize: 'small', questionSpacing: 'tight', contentPaddingMm: 'narrow', label: '10pt Tight' },
      { fontSize: 'small', questionSpacing: 'none', contentPaddingMm: 'narrow', label: '10pt Zero/Narrow' },
      { fontSize: 'xsmall', questionSpacing: 'compact', contentPaddingMm: 'narrow', label: '9pt Compact' },
      { fontSize: 'xsmall', questionSpacing: 'tight', contentPaddingMm: 'narrow', label: '9pt Tight' },
      { fontSize: 'xsmall', questionSpacing: 'none', contentPaddingMm: 'narrow', label: '9pt Zero/Narrow' },
    ];

    setIsAutoFittingPages(true);
    const toastId = toast.loading(`Auto-fitting paper to ${targetPages} A4 page(s)...`);
    try {
      let bestFit: (typeof combos)[number] | null = null;
      let bestFill = -1;
      let tightestPages = 999;

      for (const combo of combos) {
        setFontSize(combo.fontSize);
        setQuestionSpacing(combo.questionSpacing);
        setContentPaddingMm(combo.contentPaddingMm);
        await waitTwoFrames();

        const m = measurePaper();
        if (m.pages < tightestPages) tightestPages = m.pages;

        if (m.heightPx <= targetPages * m.pageHeightPx - 8) {
          // Prefer the MOST READABLE (earliest) combo that achieves exact targetPages (or fills highest if <= targetPages)
          if (m.pages === targetPages) {
            bestFit = combo;
            bestFill = m.fillRatio;
            break;
          }
          if (!bestFit || m.fillRatio > bestFill) {
            bestFit = combo;
            bestFill = m.fillRatio;
          }
        }
      }

      if (bestFit) {
        setFontSize(bestFit.fontSize);
        setQuestionSpacing(bestFit.questionSpacing);
        setContentPaddingMm(bestFit.contentPaddingMm);
        await waitTwoFrames();
        const finalM = measurePaper();
        toast.success(
          `Fitted to ${finalM.pages} page(s) — ${bestFit.label} (${Math.round(finalM.fillRatio * 100)}% last page fill)`,
          { id: toastId },
        );
      } else {
        toast.success(
          `Closest compact fit is ${tightestPages} page(s). Reduce content slightly for ${targetPages}P.`,
          { id: toastId },
        );
      }
    } catch {
      toast.error('Auto-fit failed. Please try adjusting spacing manually.', { id: toastId });
    } finally {
      setIsAutoFittingPages(false);
    }
  };

  // Save / Update Paper
  const serializePaperContent = (): string => {
    const payload = {
      designVersion: 2,
      previewSource,
      sections: previewSource === 'ai-sections' ? sections : undefined,
      latexText: previewSource === 'latex' ? rawLatexFallback : sectionsToReadableLatex(sections),
      inlineImages,
      examClass,
      maxMarks: String(computedTotalMarks || maxMarks),
      answerKey: answerKeyText,
      fontSize,
      headerFontSize,
      instructionsFontSize,
      questionSpacing,
      schoolName,
      schoolSubtitle,
      schoolAddress,
      academicThemeVariant,
      fontFamilyPreset,
      teluguFont,
      hindiFont,
      contentPaddingMm,
      showHeader,
      headerMode,
      headerBannerBase64,
      bannerShowMetaRow,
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
      showSectionHeadings,
      sectionHeaderBoxed,
      showSectionMarks,
      sectionInstructionRoman,
      paperCode,
      academicYear,
      difficultyLevel,
      paperLanguage,
      selectedQuestionTypes,
      logoBase64,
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
        navigate(`/question-bank/question-paper-generator?id=${res.data.id}`, { replace: true });
      }
    } catch {
      toast.error('Failed to save paper.', { id: 'save-qpg' });
    } finally {
      setIsSaving(false);
    }
  };

  const sheetCount = Math.ceil(pageCount / 2);

  // DEDICATED FULL-SCREEN REUSABLE PAPER DESIGN TEMPLATES PAGE (?view=templates)
  if (isTemplatesOpen) {
    return (
      <div className="flex flex-col min-h-[calc(100vh-64px)] bg-[#F4F7FC] print:hidden">
        <PageHeader
          title="Paper Design Templates Studio"
          icon={<Layers className="w-5 h-5 text-white" />}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={openSettingsPage}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-bold cursor-pointer transition-all"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Paper Settings</span>
              </button>
              <button
                type="button"
                onClick={closeSettingsPage}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-white text-[#5B21B6] hover:bg-[#F5F3FF] text-xs font-extrabold shadow-md cursor-pointer transition-all"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Back to Studio</span>
              </button>
            </div>
          }
        />

        <div className="flex-1 overflow-y-auto custom-scrollbar p-3 sm:p-5 lg:p-6">
          <div className="w-full space-y-6">
            {/* TOP BANNER: Save Current Paper Settings as Reusable Template */}
            <div className="rounded-3xl p-5 sm:p-6 bg-gradient-to-r from-[#FDF2F8] via-white to-[#EDE9FE] border border-[#FBCFE8] shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#EC4899] to-[#7C3AED] text-white flex items-center justify-center shadow-md shrink-0">
                  <Sparkles className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-800">
                    Save Current Paper Design as Template
                  </h2>
                  <p className="text-xs font-semibold text-fuchsia-700 mt-0.5">
                    Active config: {examClass || 'Class'} • {examSubject || 'Subject'} •{' '}
                    {maxMarks || '80'}M • {sectionHeadingStyle === 'alpha' ? 'SECTION - A, B, C' : sectionHeadingStyle === 'roman' ? 'SECTION - I, II, III' : 'Custom'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 bg-white px-3.5 py-2 rounded-xl border border-fuchsia-200 cursor-pointer shadow-sm">
                  <input
                    type="checkbox"
                    checked={includeStructureInTemplate}
                    onChange={(e) => setIncludeStructureInTemplate(e.target.checked)}
                    className="w-4 h-4 text-fuchsia-600 rounded"
                  />
                  <span>Include Section Blueprint</span>
                </label>
                <input
                  type="text"
                  value={templateNameDraft}
                  onChange={(e) => setTemplateNameDraft(e.target.value)}
                  placeholder="Enter template name (e.g. 10th SA-1 Format)"
                  className="px-3.5 py-2 rounded-xl border border-fuchsia-200 bg-white text-xs sm:text-sm font-semibold text-slate-800 w-64 focus:outline-none focus:border-fuchsia-500 shadow-sm"
                />
                <button
                  type="button"
                  onClick={handleSaveCurrentAsTemplate}
                  className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#EC4899] to-[#7C3AED] hover:from-[#DB2777] hover:to-[#6D28D9] text-white text-xs sm:text-sm font-extrabold flex items-center gap-2 shadow-md cursor-pointer transition-all"
                >
                  <Save className="w-4 h-4" />
                  <span>+ Save Current as Template</span>
                </button>
              </div>
            </div>

            {/* MY SAVED REUSABLE TEMPLATES GRID */}
            <div className="rounded-3xl p-5 sm:p-6 bg-white border border-[#DDD6FE] shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-extrabold text-slate-800">
                    My Saved Design Templates ({savedTemplates.length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Click &quot;Use &amp; Open&quot; to apply the complete layout, typography, school header, and section structure immediately.
                  </p>
                </div>
              </div>

              {savedTemplates.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {savedTemplates.map((tpl) => (
                    <div
                      key={tpl.id}
                      className="rounded-2xl p-4 bg-gradient-to-br from-[#F5F3FF]/60 via-white to-[#F0F9FF]/60 border border-indigo-200/80 shadow-sm hover:shadow-md hover:border-indigo-400 transition-all flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="text-sm font-extrabold text-slate-800 leading-snug line-clamp-2">
                            {tpl.name}
                          </h4>
                          <span className="text-[10px] font-bold text-slate-400 shrink-0 mt-0.5">
                            {tpl.createdAt}
                          </span>
                        </div>
                        <div className="text-[11px] font-semibold text-indigo-700 truncate">
                          {tpl.examName}
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <span className="px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-200 text-[10px] font-bold">
                            {tpl.examClass || 'Class'}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200 text-[10px] font-bold">
                            {tpl.examSubject || 'Subject'}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                            {tpl.maxMarks || '80'}M
                          </span>
                          {tpl.sectionBlueprint && tpl.sectionBlueprint.length > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                              {tpl.sectionBlueprint.length} Sections
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 pt-2.5 border-t border-indigo-100">
                        <button
                          type="button"
                          onClick={() => handleApplyTemplate(tpl, false)}
                          className="flex-1 py-2 px-2.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-800 text-xs font-extrabold cursor-pointer transition-colors"
                        >
                          Apply Only
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApplyTemplate(tpl, true)}
                          className="flex-1 py-2 px-2.5 rounded-xl bg-gradient-to-r from-[#5B21B6] to-[#4F46E5] hover:from-[#4C1D95] hover:to-[#4338CA] text-white text-xs font-extrabold shadow-sm cursor-pointer transition-all"
                        >
                          Use &amp; Open
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTemplate(tpl.id)}
                          className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 cursor-pointer transition-colors"
                          title="Delete template"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-indigo-200 bg-slate-50/70 px-5 py-8 text-center text-xs sm:text-sm text-slate-600 font-semibold">
                  No custom templates saved yet. Use the bar above to save your current paper design as a template, or convert any Saved Paper below.
                </div>
              )}
            </div>

            {/* CONVERT EXISTING SAVED PAPERS TO REUSABLE TEMPLATES */}
            <div className="rounded-3xl p-5 sm:p-6 bg-gradient-to-br from-[#F0F9FF]/70 via-white to-[#ECFDF5]/60 border border-[#BAE6FD] shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-extrabold text-slate-800">
                    Create Template From Saved Papers
                  </h3>
                  <p className="text-xs text-slate-500">
                    Pick any previously saved paper to clone its formatting &amp; section structure into a reusable template.
                  </p>
                </div>
                {loadingSavedPapers && (
                  <span className="text-xs font-bold text-indigo-600">Loading saved papers...</span>
                )}
              </div>

              {savedPapersForTemplates.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                  {savedPapersForTemplates.map((sp) => (
                    <div
                      key={sp.id}
                      className="rounded-2xl bg-white border border-sky-200/80 p-3.5 flex items-center justify-between gap-3 shadow-sm hover:border-sky-400 transition-all"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-extrabold text-slate-800 truncate">
                          {sp.examName || 'Untitled Paper'}
                        </div>
                        <div className="text-[11px] font-semibold text-slate-500 truncate mt-0.5">
                          {sp.examClass || 'Class'} • {sp.examSubject || 'Subject'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleCreateTemplateFromSavedPaper(sp)}
                        className="px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-[11px] font-extrabold cursor-pointer whitespace-nowrap transition-colors shrink-0"
                      >
                        + Save Template
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-sky-200 bg-white/70 px-4 py-5 text-center text-xs text-slate-500 font-semibold">
                  {loadingSavedPapers
                    ? 'Fetching saved papers...'
                    : 'No saved papers found yet. Save any paper from the studio to reuse its settings as a template.'}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // DEDICATED FULL-SCREEN SETUP, QUESTION TYPES & PAPER DESIGN PAGE (?view=settings)
  if (isSettingsOpen) {
    return (
      <div className="flex flex-col min-h-[calc(100vh-64px)] bg-[#F4F7FC] print:hidden">
        <PageHeader
          title="Paper Setup, Question Types & Design"
          icon={<Settings className="w-5 h-5 text-white" />}
          action={
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={openTemplatesPage}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-fuchsia-500/35 hover:bg-fuchsia-500/55 text-white border border-fuchsia-200/40 text-xs font-extrabold cursor-pointer transition-all"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Templates ({savedTemplates.length})</span>
              </button>
              <button
                type="button"
                onClick={resetDesignDefaults}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-bold cursor-pointer transition-all"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Defaults</span>
              </button>
              <button
                type="button"
                onClick={closeSettingsPage}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/25 text-xs font-bold cursor-pointer transition-all"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Back to Studio</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  persistAllDesignSettings();
                  closeSettingsPage();
                  toast.success('Setup & paper design applied!');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-white text-[#5B21B6] hover:bg-[#F5F3FF] text-xs font-extrabold shadow-md cursor-pointer transition-all"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Apply &amp; Open Paper</span>
              </button>
            </div>
          }
        />

        {/* Hidden inputs for Diagram inside full-screen tools */}
        <input
          ref={diagramInputRef}
          type="file"
          accept="image/*"
          onChange={(e) => {
            handleDiagramUpload(e);
            closeSettingsPage();
          }}
          className="hidden"
        />

        <div className="flex-1 overflow-y-auto custom-scrollbar p-3 sm:p-4 lg:p-5">
          <div className="w-full space-y-5">
            {/* SCHOOL HEADER & BRANDING BAR (Editable + 1-Click Global Sync) */}
            <div className="rounded-3xl p-5 bg-gradient-to-r from-[#EEF2FF] via-white to-[#ECFDF5] border border-[#C7D2FE] shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#4F46E5] to-[#2563EB] text-white flex items-center justify-center shadow-md">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-extrabold text-slate-800">
                      School Header &amp; Branding
                    </h2>
                    <p className="text-xs font-semibold text-indigo-700">
                      Pre-filled from Global Settings — customize School Name, Subtitle, Address or Logo anytime
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => syncSchoolFromGlobalSettings(true)}
                  className="px-3 py-1.5 rounded-xl bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-extrabold flex items-center gap-1.5 shadow-sm cursor-pointer transition-all"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Sync from School Settings</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-end">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    School Name (Shown on Paper)
                  </label>
                  <input
                    type="text"
                    value={schoolName}
                    onChange={(e) => {
                      setSchoolName(e.target.value);
                      localStorage.setItem('qpg_school_name', e.target.value);
                      localStorage.setItem('qpg_school_customized', 'true');
                    }}
                    className="w-full px-3.5 py-2 rounded-xl border border-indigo-200 bg-white text-xs sm:text-sm font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    School Tagline / Subtitle
                  </label>
                  <input
                    type="text"
                    value={schoolSubtitle}
                    onChange={(e) => {
                      setSchoolSubtitle(e.target.value);
                      localStorage.setItem('qpg_school_subtitle', e.target.value);
                      localStorage.setItem('qpg_school_customized', 'true');
                    }}
                    className="w-full px-3.5 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    School Address / Campus
                  </label>
                  <input
                    type="text"
                    value={schoolAddress}
                    onChange={(e) => {
                      setSchoolAddress(e.target.value);
                      localStorage.setItem('qpg_school_address', e.target.value);
                      localStorage.setItem('qpg_school_customized', 'true');
                    }}
                    className="w-full px-3.5 py-2 rounded-xl border border-indigo-200 bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    School Logo Override
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const reader = new FileReader();
                        reader.onload = (ev) => {
                          const dataUrl = ev.target?.result;
                          if (typeof dataUrl === 'string') {
                            setLogoBase64(dataUrl);
                            localStorage.setItem('jy_school_logo', dataUrl);
                            localStorage.setItem('qpg_school_customized', 'true');
                            toast.success('School logo updated!');
                          }
                        };
                        reader.readAsDataURL(file);
                      }}
                      className="w-full text-[11px] text-slate-600 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100 cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* TOP ROW: Card 1 (Exam Setup & Quick Build) + Card 2 (Question Types & Tools) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* CARD 1: Exam Setup & 1-Click Quick AI Launchers */}
              <div className="rounded-3xl p-6 bg-gradient-to-br from-[#EDE9FE] via-[#F5F3FF] to-white border border-[#DDD6FE] shadow-sm space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#7C3AED] to-[#5B21B6] text-white flex items-center justify-center shadow-md">
                      <Building2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-base font-extrabold text-slate-800">
                        Exam Setup &amp; Quick Build
                      </h2>
                      <p className="text-xs font-semibold text-violet-700">
                        Enter class, subject &amp; marks manually or launch 1-click AI generation
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-extrabold bg-white text-[#5B21B6] border border-[#DDD6FE]">
                    Manual Entry
                  </span>
                </div>

                <datalist id="qpg-class-suggestions">
                  {CLASS_OPTIONS.map((c) => (
                    <option key={c} value={c} />
                  ))}
                </datalist>
                <datalist id="qpg-subject-suggestions">
                  {SUBJECT_OPTIONS.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Class (Manual Input)
                    </label>
                    <input
                      type="text"
                      list="qpg-class-suggestions"
                      value={examClass}
                      onChange={(e) => {
                        setExamClass(e.target.value);
                        localStorage.setItem('qpg_exam_class', e.target.value);
                      }}
                      placeholder="e.g. 10th Class / Grade 9"
                      className="w-full px-3 py-2.5 rounded-xl border border-violet-200 bg-white text-xs sm:text-sm font-bold text-slate-800 focus:outline-none focus:border-violet-500 shadow-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Subject (Manual Input)
                    </label>
                    <input
                      type="text"
                      list="qpg-subject-suggestions"
                      value={examSubject}
                      onChange={(e) => {
                        setExamSubject(e.target.value);
                        localStorage.setItem('qpg_exam_subject', e.target.value);
                      }}
                      placeholder="e.g. Science / Physical Sci."
                      className="w-full px-3 py-2.5 rounded-xl border border-violet-200 bg-white text-xs sm:text-sm font-bold text-slate-800 focus:outline-none focus:border-violet-500 shadow-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Target Marks (Manual)
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={maxMarks}
                      onChange={(e) => {
                        setMaxMarks(e.target.value);
                        localStorage.setItem('qpg_max_marks', e.target.value);
                      }}
                      placeholder="e.g. 80"
                      className="w-full px-3 py-2.5 rounded-xl border border-violet-200 bg-white text-xs sm:text-sm font-extrabold text-indigo-800 focus:outline-none focus:border-violet-500 shadow-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                      <label className="text-[11px] font-bold text-slate-600">
                        Examination Title
                      </label>
                      <div className="flex flex-wrap gap-1">
                        {[
                          'UNIT TEST',
                          'MID-TERM EXAMINATION',
                          'SUMMATIVE ASSESSMENT - I',
                          'SUMMATIVE ASSESSMENT - II',
                          'PRE-BOARD EXAMINATION',
                        ].map((presetTitle) => (
                          <button
                            key={presetTitle}
                            type="button"
                            onClick={() => setExamName(presetTitle)}
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border cursor-pointer transition-colors ${
                              examName === presetTitle
                                ? 'bg-violet-600 text-white border-violet-600'
                                : 'bg-white text-violet-700 border-violet-200 hover:bg-violet-50'
                            }`}
                          >
                            {presetTitle.replace(' EXAMINATION', '').replace('SUMMATIVE ASSESSMENT', 'SA')}
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      type="text"
                      value={examName}
                      onChange={(e) => setExamName(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-violet-200 bg-white text-xs sm:text-sm font-bold text-slate-800 focus:outline-none focus:border-violet-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Exam Date
                    </label>
                    <input
                      type="text"
                      value={examDate}
                      onChange={(e) => setExamDate(e.target.value)}
                      placeholder="DD/MM/YYYY"
                      className="w-full px-3 py-2 rounded-xl border border-violet-200 bg-white text-xs font-semibold focus:outline-none focus:border-violet-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Time Allowed
                    </label>
                    <input
                      type="text"
                      value={time}
                      onChange={(e) => setTime(e.target.value)}
                      placeholder="e.g. 3 Hours"
                      className="w-full px-3 py-2 rounded-xl border border-violet-200 bg-white text-xs font-semibold focus:outline-none focus:border-violet-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Paper Set / Code (Optional)
                    </label>
                    <select
                      value={paperCode}
                      onChange={(e) => setPaperCode(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-violet-200 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-violet-500"
                    >
                      <option value="">None</option>
                      <option value="SET - A">SET - A</option>
                      <option value="SET - B">SET - B</option>
                      <option value="SET - C">SET - C</option>
                      <option value="SET - D">SET - D</option>
                    </select>
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Academic Year (Optional — shown on header if filled)
                    </label>
                    <input
                      type="text"
                      value={academicYear}
                      onChange={(e) => setAcademicYear(e.target.value)}
                      placeholder="e.g. 2025-26"
                      className="w-full px-3 py-2 rounded-xl border border-violet-200 bg-white text-xs font-semibold focus:outline-none focus:border-violet-500"
                    />
                  </div>
                </div>

                <div className="pt-2 border-t border-violet-200/70">
                  <p className="text-[11px] font-semibold text-violet-700">
                    Sections and marks are completely flexible — add any questions first and customize section or total marks anytime later.
                  </p>
                </div>
              </div>

              {/* CARD 2: Question Types & Studio Tools */}
              <div className="rounded-3xl p-6 bg-gradient-to-br from-[#E0F2FE] via-[#F0F9FF] to-white border border-[#BAE6FD] shadow-sm flex flex-col justify-between space-y-4">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#0284C7] to-[#0369A1] text-white flex items-center justify-center shadow-md">
                        <Layers className="w-5 h-5" />
                      </div>
                      <div>
                        <h2 className="text-base font-extrabold text-slate-800">
                          Question Types &amp; Tools
                        </h2>
                        <p className="text-xs font-semibold text-sky-700">
                          Select sections AI should include ({selectedQuestionTypes.length} active)
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    {QUESTION_TYPE_PILLS.map((pill) => {
                      const active = selectedQuestionTypes.includes(pill.id);
                      return (
                        <button
                          key={pill.id}
                          type="button"
                          onClick={() => toggleQuestionTypePill(pill.id)}
                          className={`px-3.5 py-2.5 rounded-2xl text-xs font-extrabold border text-left flex items-center justify-between transition-all cursor-pointer ${
                            active
                              ? 'bg-gradient-to-r from-[#0284C7] to-[#2563EB] text-white border-transparent shadow-sm'
                              : 'bg-white text-slate-700 border-sky-200 hover:bg-sky-50'
                          }`}
                        >
                          <span>{pill.label}</span>
                          <span className="text-xs">{active ? '✓' : '+'}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Difficulty & Medium Controls for AI Builder */}
                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-sky-200/80">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Difficulty Standard
                    </label>
                    <select
                      value={difficultyLevel}
                      onChange={(e) => setDifficultyLevel(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-sky-200 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-sky-500"
                    >
                      <option value="Easy / Foundational">Easy / Foundational</option>
                      <option value="Balanced Board Standard">Balanced Board Standard</option>
                      <option value="Conceptual & HOTS">Conceptual &amp; HOTS</option>
                      <option value="IIT / NEET Olympiad">IIT / NEET Olympiad</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Paper Language
                    </label>
                    <select
                      value={paperLanguage}
                      onChange={(e) => {
                        setPaperLanguage(e.target.value);
                        localStorage.setItem('qpg_language', e.target.value);
                      }}
                      className="w-full px-3 py-2 rounded-xl border border-sky-200 bg-white text-xs font-bold text-slate-800 focus:outline-none focus:border-sky-500"
                    >
                      <option value="English">English Medium</option>
                      <option value="Telugu">Telugu Medium</option>
                      <option value="Hindi">Hindi Medium</option>
                      <option value="Bilingual (English + Telugu)">Bilingual (Eng + Telugu)</option>
                      <option value="Bilingual (English + Hindi)">Bilingual (Eng + Hindi)</option>
                    </select>
                  </div>
                </div>

                {/* Contextual Regional Script Font Picker inside Card 2 */}
                {(paperLanguage.toLowerCase().includes('telugu') ||
                  examSubject.toLowerCase().includes('telugu')) && (
                  <div className="rounded-2xl bg-white/90 border border-sky-200 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-extrabold text-sky-900 uppercase tracking-wider">
                        Telugu Print Font
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 border border-sky-200">
                        Active: {teluguFont}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {TELUGU_FONT_OPTIONS.map((f) => {
                        const active = teluguFont === f.id;
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => {
                              setTeluguFont(f.id);
                              localStorage.setItem('qpg_telugu_font', f.id);
                              toast.success(`Telugu font set to ${f.label}`);
                            }}
                            style={{ fontFamily: `'${f.id}', sans-serif` }}
                            className={`px-2.5 py-1.5 rounded-xl border text-left transition-all cursor-pointer ${
                              active
                                ? 'bg-gradient-to-r from-[#0284C7] to-[#2563EB] text-white border-transparent shadow-sm'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-sky-50'
                            }`}
                          >
                            <div className="text-xs font-bold truncate">{f.label}</div>
                            <div
                              className={`text-[9px] truncate ${
                                active ? 'text-sky-100' : 'text-slate-400'
                              }`}
                            >
                              {f.styleTag}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {(paperLanguage.toLowerCase().includes('hindi') ||
                  examSubject.toLowerCase().includes('hindi')) && (
                  <div className="rounded-2xl bg-white/90 border border-amber-200 px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-extrabold text-amber-900 uppercase tracking-wider">
                        Hindi Print Font
                      </div>
                      <div className="text-[10px] font-semibold text-slate-500">
                        Classical Devanagari book &amp; exam print typography
                      </div>
                    </div>
                    <span
                      style={{ fontFamily: "'Tiro Devanagari Hindi', serif" }}
                      className="px-3 py-1 rounded-xl bg-amber-50 text-amber-900 border border-amber-300 text-xs font-extrabold shadow-xs"
                    >
                      {hindiFont}
                    </span>
                  </div>
                )}

                {/* Dedicated Tools Row */}
                <div className="pt-3 border-t border-sky-200/80 space-y-2">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-sky-800">
                    Paper Insertion &amp; Export Tools
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => diagramInputRef.current?.click()}
                      className="py-2.5 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer transition-all"
                    >
                      <ImagePlus className="w-4 h-4" />
                      <span>Upload Diagram to Paper</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCodeDraft(
                          previewSource === 'latex'
                            ? rawLatexFallback
                            : sectionsToReadableLatex(sections),
                        );
                        closeSettingsPage();
                        setIsCodeModalOpen(true);
                      }}
                      className="py-2.5 px-3 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-extrabold flex items-center justify-center gap-2 cursor-pointer transition-all"
                    >
                      <Code2 className="w-4 h-4" />
                      <span>Import / View LaTeX</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* MIDDLE ROW: Card 3 (Executive Paper Layout, Typography Sizing & Borders Studio) */}
            <div className="rounded-3xl p-6 bg-gradient-to-br from-[#FFFBEB]/60 via-white to-[#EEF2FF]/70 border border-[#C7D2FE] shadow-sm space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#F59E0B] to-[#D97706] text-white flex items-center justify-center shadow-md">
                    <Palette className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="text-base sm:text-lg font-extrabold text-slate-800">
                      Paper Layout, Typography Sizing &amp; Borders Studio
                    </h2>
                    <p className="text-xs font-medium text-slate-500">
                      Scale Header, General Instructions, Section Headings &amp; Questions independently or in sync
                    </p>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-extrabold">
                  Live A4 Typography
                </span>
              </div>

              {/* Group 1: Visual Section & Header Style Cards */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Section Format Visual Picker */}
                <div className="rounded-2xl bg-white border border-slate-200/90 p-4 space-y-2.5 shadow-sm">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-700">
                    Section Heading Format
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { id: 'alpha' as const, label: 'SECTION - A', sub: 'Letters' },
                      { id: 'roman' as const, label: 'SECTION - I', sub: 'Roman' },
                      { id: 'custom' as const, label: 'Custom', sub: 'As Written' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setShowSectionHeadings(true);
                          localStorage.setItem('qpg_show_section_headings', 'true');
                          setSectionHeadingStyle(opt.id);
                        }}
                        className={`p-2 rounded-xl border text-center cursor-pointer transition-all ${
                          showSectionHeadings && sectionHeadingStyle === opt.id
                            ? 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white border-transparent shadow-md'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-indigo-50/50'
                        }`}
                      >
                        <div className="text-[10.5px] font-extrabold">{opt.label}</div>
                        <div
                          className={`text-[9.5px] mt-0.5 ${
                            showSectionHeadings && sectionHeadingStyle === opt.id ? 'text-indigo-100' : 'text-slate-400'
                          }`}
                        >
                          {opt.sub}
                        </div>
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        setShowSectionHeadings(false);
                        localStorage.setItem('qpg_show_section_headings', 'false');
                      }}
                      className={`p-2 rounded-xl border text-center cursor-pointer transition-all ${
                        !showSectionHeadings
                          ? 'bg-gradient-to-br from-rose-600 to-pink-600 text-white border-transparent shadow-md'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-rose-50/50'
                      }`}
                    >
                      <div className="text-[10.5px] font-extrabold">No Sections</div>
                      <div
                        className={`text-[9.5px] mt-0.5 ${
                          !showSectionHeadings ? 'text-rose-100' : 'text-slate-400'
                        }`}
                      >
                        Hide Titles
                      </div>
                    </button>
                  </div>
                </div>

                {/* Section Title Look Picker */}
                <div className="rounded-2xl bg-white border border-slate-200/90 p-4 space-y-2.5 shadow-sm">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-violet-700">
                    Section Title Appearance
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setSectionHeaderBoxed(false)}
                      className={`p-2.5 rounded-xl border text-center cursor-pointer transition-all ${
                        !sectionHeaderBoxed
                          ? 'bg-gradient-to-br from-violet-600 to-purple-600 text-white border-transparent shadow-md'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-violet-50/50'
                      }`}
                    >
                      <div className="text-[11px] font-extrabold underline underline-offset-2">
                        Bold &amp; Underline
                      </div>
                      <div
                        className={`text-[10px] mt-0.5 ${
                          !sectionHeaderBoxed ? 'text-violet-100' : 'text-slate-400'
                        }`}
                      >
                        Clean No-Box Style
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setSectionHeaderBoxed(true)}
                      className={`p-2.5 rounded-xl border text-center cursor-pointer transition-all ${
                        sectionHeaderBoxed
                          ? 'bg-gradient-to-br from-violet-600 to-purple-600 text-white border-transparent shadow-md'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-violet-50/50'
                      }`}
                    >
                      <div className="text-[11px] font-extrabold">Banner Box</div>
                      <div
                        className={`text-[10px] mt-0.5 ${
                          sectionHeaderBoxed ? 'text-violet-100' : 'text-slate-400'
                        }`}
                      >
                        Ruled Full Width
                      </div>
                    </button>
                  </div>
                </div>

                {/* Header Frame Style Picker */}
                <div className="rounded-2xl bg-white border border-slate-200/90 p-4 space-y-2.5 shadow-sm">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-amber-700">
                    School Header Theme
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { id: 'boxed' as const, label: 'Boxed', sub: 'Board' },
                      { id: 'classic-rule' as const, label: 'Classic', sub: 'Open Rule' },
                      { id: 'minimal' as const, label: 'Minimal', sub: 'Light' },
                      { id: 'ap-board' as const, label: 'AP Board', sub: 'Cream Print' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setAcademicThemeVariant(opt.id)}
                        className={`p-2.5 rounded-xl border text-center cursor-pointer transition-all ${
                          academicThemeVariant === opt.id
                            ? 'bg-gradient-to-br from-amber-500 to-orange-500 text-white border-transparent shadow-md'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-amber-50/50'
                        }`}
                      >
                        <div className="text-[11px] font-extrabold">{opt.label}</div>
                        <div
                          className={`text-[10px] mt-0.5 ${
                            academicThemeVariant === opt.id ? 'text-amber-50' : 'text-slate-400'
                          }`}
                        >
                          {opt.sub}
                        </div>
                      </button>
                    ))}
                  </div>

                  {/* Custom Header Banner Image Upload */}
                  <div className="pt-3 border-t border-slate-100 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-700">
                        Custom Header Mode
                      </span>
                      <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5">
                        <button
                          type="button"
                          onClick={() => setHeaderMode('standard')}
                          className={`px-2.5 py-1 rounded-md text-[10px] font-extrabold cursor-pointer transition-all ${
                            headerMode === 'standard'
                              ? 'bg-white text-indigo-700 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Standard
                        </button>
                        <button
                          type="button"
                          onClick={() => setHeaderMode('banner')}
                          className={`px-2.5 py-1 rounded-md text-[10px] font-extrabold cursor-pointer transition-all ${
                            headerMode === 'banner'
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Banner Image
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        ref={headerBannerInputRef}
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (!file) return;
                          const readAsDataUrl = (target: File) =>
                            new Promise<string>((resolve, reject) => {
                              const reader = new FileReader();
                              reader.onload = () =>
                                typeof reader.result === 'string'
                                  ? resolve(reader.result)
                                  : reject(new Error('Failed to read image'));
                              reader.onerror = () => reject(new Error('Failed to read image'));
                              reader.readAsDataURL(target);
                            });
                          try {
                            const compressedFile = await compressImageToWebp(
                              file,
                              1800,
                              420,
                              0.92,
                              'paper-header-banner',
                            );
                            const dataUrl = await readAsDataUrl(compressedFile);
                            setHeaderBannerBase64(dataUrl);
                            setHeaderMode('banner');
                            toast.success('Custom header banner uploaded');
                          } catch {
                            try {
                              const dataUrl = await readAsDataUrl(file);
                              setHeaderBannerBase64(dataUrl);
                              setHeaderMode('banner');
                              toast.success('Custom header banner uploaded');
                            } catch {
                              toast.error('Failed to read header banner image');
                            }
                          }
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => headerBannerInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 text-[11px] font-extrabold cursor-pointer transition-all"
                      >
                        <ImagePlus className="w-3.5 h-3.5" />
                        <span>{headerBannerBase64 ? 'Change Banner Image' : 'Upload Header Image'}</span>
                      </button>
                      {headerBannerBase64 && (
                        <button
                          type="button"
                          onClick={() => {
                            setHeaderBannerBase64('');
                            setHeaderMode('standard');
                            try {
                              localStorage.removeItem('qpg_header_banner_b64');
                            } catch {}
                            toast.success('Custom header banner removed');
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 text-[11px] font-bold cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>

                    {headerBannerBase64 && (
                      <div className="space-y-2">
                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-1.5 overflow-hidden">
                          <img
                            src={headerBannerBase64}
                            alt="Custom Header Banner Preview"
                            className="w-full h-auto max-h-24 object-contain rounded-lg bg-white"
                          />
                        </div>
                        <label className="inline-flex items-center gap-2 text-[11px] font-bold text-slate-700 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={bannerShowMetaRow}
                            onChange={(e) => setBannerShowMetaRow(e.target.checked)}
                            className="rounded border-slate-300 text-indigo-600"
                          />
                          <span>Show Class / Subject / Marks / Date / Time bar below banner</span>
                        </label>
                      </div>
                    )}
                    <p className="text-[10px] font-medium text-slate-400">
                      Recommended: full-width horizontal banner (e.g., 1600×260 px PNG/JPG/WebP).
                    </p>
                  </div>
                </div>
              </div>

              {/* Group 2: Dedicated Font Sizing Bars (Header + General Instructions + Paper Body & Section Headings) */}
              <div className="rounded-2xl bg-gradient-to-r from-[#EEF2FF]/70 via-white to-[#ECFDF5]/60 border border-indigo-200/80 p-4 sm:p-5 space-y-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-indigo-900">
                    Proportional Text Size Controls
                  </div>
                  <span className="text-[11px] font-semibold text-slate-500">
                    Increasing Question Text Size automatically scales Section Headings &amp; Roman Instructions proportionally
                  </span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                  {/* School & Exam Header Size */}
                  <div className="bg-white rounded-2xl border border-indigo-100 p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-slate-700">Header Text Size</span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 capitalize">
                        {headerFontSize}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(
                        [
                          { id: 'small', label: 'Small' },
                          { id: 'medium', label: 'Medium' },
                          { id: 'large', label: 'Large' },
                          { id: 'xlarge', label: 'XL' },
                        ] as const
                      ).map((sz) => (
                        <button
                          key={sz.id}
                          type="button"
                          onClick={() => setHeaderFontSize(sz.id)}
                          className={`py-2 px-1.5 rounded-xl border text-[11px] font-extrabold cursor-pointer transition-all ${
                            headerFontSize === sz.id
                              ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-indigo-50'
                          }`}
                        >
                          {sz.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* General Instructions Font Size */}
                  <div className="bg-white rounded-2xl border border-emerald-100 p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-slate-700">
                        General Instructions Size
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 capitalize">
                        {instructionsFontSize}
                      </span>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(
                        [
                          { id: 'small', label: 'Small' },
                          { id: 'medium', label: 'Medium' },
                          { id: 'large', label: 'Large' },
                          { id: 'xlarge', label: 'XL' },
                        ] as const
                      ).map((sz) => (
                        <button
                          key={sz.id}
                          type="button"
                          onClick={() => setInstructionsFontSize(sz.id)}
                          className={`py-2 px-1.5 rounded-xl border text-[11px] font-extrabold cursor-pointer transition-all ${
                            instructionsFontSize === sz.id
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-emerald-50'
                          }`}
                        >
                          {sz.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Questions + Section Headings Size */}
                  <div className="bg-white rounded-2xl border border-violet-100 p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-extrabold text-slate-700">
                        Questions &amp; Headings Size
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-50 text-violet-700">
                        {fontSize === 'xsmall'
                          ? '9pt'
                          : fontSize === 'small'
                            ? '10pt'
                            : fontSize === 'large'
                              ? '12pt'
                              : fontSize === 'xlarge'
                                ? '14pt'
                                : '11pt'}
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-1">
                      {[
                        { id: 'xsmall', label: '9pt' },
                        { id: 'small', label: '10pt' },
                        { id: 'medium', label: '11pt' },
                        { id: 'large', label: '12pt' },
                        { id: 'xlarge', label: '14pt' },
                      ].map((sz) => (
                        <button
                          key={sz.id}
                          type="button"
                          onClick={() => setFontSize(sz.id)}
                          className={`py-2 px-1 rounded-xl border text-[11px] font-extrabold cursor-pointer transition-all ${
                            fontSize === sz.id
                              ? 'bg-violet-600 text-white border-violet-600 shadow-sm'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-violet-50'
                          }`}
                        >
                          {sz.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Font Style, Spacing, Page Fit & Margins Row */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                  <div className="bg-white rounded-xl border border-slate-200 p-3">
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">
                      Paper Font Family
                    </label>
                    <select
                      value={fontFamilyPreset}
                      onChange={(e) =>
                        setFontFamilyPreset(e.target.value as PaperFontFamilyPreset)
                      }
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                    >
                      <option value="schola">Academic Serif (TeX Gyre Schola)</option>
                      <option value="times">Classic Serif (Times New Roman)</option>
                      <option value="sans">Clean Modern Sans-Serif</option>
                      <option value="mandali">Telugu — Mandali</option>
                      <option value="timmana">Telugu — Timmana</option>
                      <option value="suranna">Telugu — Suranna</option>
                      <option value="ramabhadra">Telugu — Ramabhadra</option>
                      <option value="tiro-hindi">Hindi — Tiro Devanagari Hindi</option>
                    </select>
                  </div>

                  <div className="bg-white rounded-xl border border-slate-200 p-3">
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">
                      Question Gap / Spacing
                    </label>
                    <select
                      value={questionSpacing}
                      onChange={(e) => setQuestionSpacing(e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                    >
                      <option value="none">None (Zero Gap)</option>
                      <option value="tight">Tight (Save Paper)</option>
                      <option value="compact">Compact</option>
                      <option value="normal">Normal (Balanced)</option>
                      <option value="relaxed">Relaxed</option>
                    </select>
                  </div>

                  <div className="bg-white rounded-xl border border-slate-200 p-3">
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">
                      A4 Side Margins
                    </label>
                    <select
                      value={contentPaddingMm}
                      onChange={(e) =>
                        setContentPaddingMm(e.target.value as 'narrow' | 'standard' | 'wide')
                      }
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                    >
                      <option value="narrow">Narrow (5.5mm)</option>
                      <option value="standard">Standard (8mm)</option>
                      <option value="wide">Wide (11.5mm)</option>
                    </select>
                  </div>

                  <div className="bg-white rounded-xl border border-slate-200 p-3">
                    <label className="block text-[11px] font-bold text-slate-500 mb-1">
                      1-Click Print Density
                    </label>
                    <div className="grid grid-cols-3 gap-1">
                      {(['normal', 'compact', 'tight'] as DensityMode[]).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => applyDensityMode(m)}
                          className={`py-1.5 px-1.5 rounded-lg border text-[11px] font-extrabold capitalize cursor-pointer transition-all ${
                            currentDensity === m
                              ? 'bg-indigo-600 text-white border-indigo-600 shadow-sm'
                              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-indigo-50'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Regional Script Typography: Telugu & Hindi Print Fonts */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-1">
                  <div className="lg:col-span-8 bg-white rounded-2xl border border-indigo-100 p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-xs font-extrabold text-slate-800">
                          Telugu Script Font
                        </span>
                        <p className="text-[10px] font-medium text-slate-500">
                          Applied automatically to all Telugu &amp; Bilingual Telugu text on preview and A4 print
                        </p>
                      </div>
                      <span className="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                        {teluguFont}
                      </span>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {TELUGU_FONT_OPTIONS.map((f) => {
                        const active = teluguFont === f.id;
                        return (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => {
                              setTeluguFont(f.id);
                              localStorage.setItem('qpg_telugu_font', f.id);
                            }}
                            style={{ fontFamily: `'${f.id}', sans-serif` }}
                            className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                              active
                                ? 'bg-gradient-to-br from-indigo-600 to-violet-600 text-white border-transparent shadow-md'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-indigo-50/70'
                            }`}
                          >
                            <div className="text-xs font-extrabold">{f.label}</div>
                            <div
                              className={`text-[10px] mt-0.5 ${
                                active ? 'text-indigo-100' : 'text-slate-400'
                              }`}
                            >
                              {f.styleTag}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="lg:col-span-4 bg-white rounded-2xl border border-amber-200/80 p-3.5 flex flex-col justify-between space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-800">
                        Hindi Script Font
                      </span>
                      <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                        Active
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setHindiFont('Tiro Devanagari Hindi');
                        localStorage.setItem('qpg_hindi_font', 'Tiro Devanagari Hindi');
                        toast.success('Hindi print font: Tiro Devanagari Hindi');
                      }}
                      style={{ fontFamily: "'Tiro Devanagari Hindi', serif" }}
                      className="w-full p-2.5 rounded-xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-300 text-left shadow-xs cursor-pointer"
                    >
                      <div className="text-xs font-extrabold text-amber-950">
                        Tiro Devanagari Hindi
                      </div>
                      <div className="text-[10px] font-semibold text-amber-800 mt-0.5">
                        Best Classical Devanagari Exam Print
                      </div>
                    </button>
                  </div>
                </div>
              </div>

              {/* Group 3: Clean Visibility Checkboxes */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                <label className="flex items-center gap-2.5 p-3 rounded-2xl bg-white border border-slate-200 hover:border-indigo-300 text-xs font-bold text-slate-700 cursor-pointer shadow-sm transition-colors">
                  <input
                    type="checkbox"
                    checked={showHeader}
                    onChange={(e) => setShowHeader(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 rounded"
                  />
                  <span>Show School &amp; Exam Header</span>
                </label>
                <label className="flex items-center gap-2.5 p-3 rounded-2xl bg-white border border-slate-200 hover:border-indigo-300 text-xs font-bold text-slate-700 cursor-pointer shadow-sm transition-colors">
                  <input
                    type="checkbox"
                    checked={showInstructionsBox}
                    onChange={(e) => setShowInstructionsBox(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 rounded"
                  />
                  <span>Show General Instructions Box</span>
                </label>
                <label className="flex items-center gap-2.5 p-3 rounded-2xl bg-white border border-slate-200 hover:border-indigo-300 text-xs font-bold text-slate-700 cursor-pointer shadow-sm transition-colors">
                  <input
                    type="checkbox"
                    checked={showFooterMessage}
                    onChange={(e) => setShowFooterMessage(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 rounded"
                  />
                  <span>Show Closing Footer Text</span>
                </label>
                <label className="flex items-center gap-2.5 p-3 rounded-2xl bg-white border border-slate-200 hover:border-indigo-300 text-xs font-bold text-slate-700 cursor-pointer shadow-sm transition-colors">
                  <input
                    type="checkbox"
                    checked={showPageGuides}
                    onChange={(e) => setShowPageGuides(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 rounded"
                  />
                  <span>Show Page-Break Lines in Preview</span>
                </label>
                <label className="flex items-center gap-2.5 p-3 rounded-2xl bg-white border border-slate-200 hover:border-indigo-300 text-xs font-bold text-slate-700 cursor-pointer shadow-sm transition-colors">
                  <input
                    type="checkbox"
                    checked={hideQuestionMarksBadge}
                    onChange={(e) => setHideQuestionMarksBadge(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 rounded"
                  />
                  <span>Hide per-question [Marks] badges</span>
                </label>
                <label className="flex items-center gap-2.5 p-3 rounded-2xl bg-white border border-slate-200 hover:border-indigo-300 text-xs font-bold text-slate-700 cursor-pointer shadow-sm transition-colors">
                  <input
                    type="checkbox"
                    checked={sectionInstructionRoman}
                    onChange={(e) => setSectionInstructionRoman(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 rounded"
                  />
                  <span>Roman Numerals (I, II, III) Instead of &quot;Note:&quot;</span>
                </label>
                <label className="flex items-center gap-2.5 p-3 rounded-2xl bg-white border border-slate-200 hover:border-indigo-300 text-xs font-bold text-slate-700 cursor-pointer shadow-sm transition-colors">
                  <input
                    type="checkbox"
                    checked={showSectionHeadings}
                    onChange={(e) => {
                      setShowSectionHeadings(e.target.checked);
                      localStorage.setItem('qpg_show_section_headings', String(e.target.checked));
                    }}
                    className="w-4 h-4 text-indigo-600 rounded"
                  />
                  <span>Show Section Headings (SECTION - A, B...)</span>
                </label>
                <label className="flex items-center gap-2.5 p-3 rounded-2xl bg-white border border-slate-200 hover:border-indigo-300 text-xs font-bold text-slate-700 cursor-pointer shadow-sm transition-colors">
                  <input
                    type="checkbox"
                    checked={showSectionMarks}
                    onChange={(e) => setShowSectionMarks(e.target.checked)}
                    className="w-4 h-4 text-indigo-600 rounded"
                  />
                  <span>Show Marks on Section Heading</span>
                </label>
              </div>

              {/* Group 4: Border & Watermark Controls */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-sm">
                  <label className="flex items-center justify-between text-xs font-extrabold text-slate-800 cursor-pointer">
                    <span>A4 Page Border Frame</span>
                    <input
                      type="checkbox"
                      checked={showPageBorder}
                      onChange={(e) => setShowPageBorder(e.target.checked)}
                      className="w-4 h-4 text-indigo-600 rounded"
                    />
                  </label>
                  {showPageBorder && (
                    <div className="grid grid-cols-3 gap-2">
                      <select
                        value={pageBorderStyle}
                        onChange={(e) => setPageBorderStyle(e.target.value)}
                        className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold"
                      >
                        <option value="solid">Solid</option>
                        <option value="double">Double</option>
                        <option value="dashed">Dashed</option>
                      </select>
                      <select
                        value={pageBorderThickness}
                        onChange={(e) => setPageBorderThickness(e.target.value)}
                        className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold"
                      >
                        <option value="thin">Thin</option>
                        <option value="medium">Medium</option>
                        <option value="thick">Thick</option>
                      </select>
                      <select
                        value={pageBorderPadding}
                        onChange={(e) => setPageBorderPadding(e.target.value)}
                        className="rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold"
                      >
                        <option value="small">4mm</option>
                        <option value="medium">8mm</option>
                        <option value="large">12mm</option>
                      </select>
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-2xl border border-slate-200 p-4 grid grid-cols-3 gap-3 items-center shadow-sm">
                  <div className="col-span-2">
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Diagonal Watermark Text
                    </label>
                    <input
                      type="text"
                      value={watermarkText}
                      onChange={(e) => setWatermarkText(e.target.value)}
                      placeholder="Optional watermark text..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3 py-1.5 text-xs font-semibold"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">
                      Opacity
                    </label>
                    <select
                      value={String(watermarkOpacity)}
                      onChange={(e) => setWatermarkOpacity(Number(e.target.value))}
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold"
                    >
                      <option value="0.04">4%</option>
                      <option value="0.06">6%</option>
                      <option value="0.1">10%</option>
                      <option value="0.15">15%</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* BOTTOM ROW: Card 4 (Instructions, Footer & AI Engine Override) */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-8">
              <div className="rounded-3xl p-6 bg-gradient-to-br from-[#D1FAE5]/60 via-[#ECFDF5] to-white border border-[#A7F3D0] shadow-sm space-y-3">
                <div className="text-sm font-extrabold text-emerald-900">
                  General Instructions &amp; Footer Text
                </div>
                <textarea
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  rows={3}
                  className="w-full rounded-xl border border-emerald-200 bg-white p-3 text-xs sm:text-sm focus:outline-none focus:border-emerald-500"
                />
                <input
                  type="text"
                  value={footerText}
                  onChange={(e) => setFooterText(e.target.value)}
                  placeholder="Closing footer text (e.g. *** ALL THE BEST ***)"
                  className="w-full rounded-xl border border-emerald-200 bg-white px-3.5 py-2 text-xs font-bold"
                />
              </div>

              <div className="rounded-3xl p-6 bg-gradient-to-br from-indigo-50/70 to-white border border-indigo-200 shadow-sm space-y-3">
                <div className="flex items-center gap-2 text-sm font-extrabold text-indigo-900">
                  <Cpu className="w-4 h-4 text-indigo-600" />
                  <span>AI Engine &amp; Key Override</span>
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
                      className={`py-2 px-3 rounded-xl border text-xs font-extrabold uppercase cursor-pointer transition-all ${
                        activeAiModel === m
                          ? 'border-indigo-500 bg-indigo-600 text-white shadow-sm'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                {activeAiModel === 'gemini' ? (
                  <div className="space-y-1.5">
                    <textarea
                      rows={3}
                      value={geminiApiKey}
                      onChange={(e) => {
                        setGeminiApiKey(e.target.value);
                        localStorage.setItem('jy_gemini_api_key', e.target.value);
                      }}
                      placeholder="Optional extra Gemini API keys (comma or newline separated — leave blank to use server key pool automatically)"
                      className="w-full rounded-xl border border-indigo-200 bg-white px-3.5 py-2 text-xs font-mono text-slate-700 focus:outline-none focus:border-indigo-500"
                    />
                    <p className="text-[11px] font-semibold text-indigo-700">
                      Server key pool auto-rotates automatically when any key hits Free Tier quota.
                    </p>
                  </div>
                ) : (
                  <input
                    type="password"
                    value={
                      activeAiModel === 'chatgpt'
                        ? chatgptApiKey
                        : activeAiModel === 'claude'
                          ? claudeApiKey
                          : deepseekApiKey
                    }
                    onChange={(e) => {
                      const val = e.target.value;
                      if (activeAiModel === 'chatgpt') {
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
                    placeholder={`Optional ${activeAiModel.toUpperCase()} API Key Override`}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs"
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="flex flex-col h-full lg:h-[100dvh] lg:overflow-hidden bg-[#F4F7FC] print:h-auto print:overflow-visible print:block relative"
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
              onClick={openTemplatesPage}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-fuchsia-500/35 hover:bg-fuchsia-500/55 text-white border border-fuchsia-200/45 text-xs font-extrabold cursor-pointer transition-all shadow-sm"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Templates ({savedTemplates.length})</span>
            </button>

            <button
              type="button"
              onClick={openSettingsPage}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-violet-500/40 hover:bg-violet-500/60 text-white border border-violet-200/50 text-xs font-extrabold cursor-pointer transition-all shadow-sm"
            >
              <Settings className="w-3.5 h-3.5" />
              <span>Setup, Types &amp; Settings</span>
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
              title={isDemoSandbox ? 'Locked in Demo Sandbox' : 'Print / Save A4 PDF'}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white text-[#5B21B6] hover:bg-[#F5F3FF] text-xs font-extrabold shadow-md cursor-pointer transition-all ${isDemoSandbox ? 'opacity-85' : ''}`}
            >
              {isDemoSandbox ? <Lock className="w-4 h-4 text-amber-500" /> : <Printer className="w-4 h-4" />}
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
        {/* LEFT SIDE: Ultra-Clean Focused AI Prompt / Paste Studio (Exact 40% Width on Desktop) */}
        <aside className="w-full lg:w-[40%] flex-shrink-0 bg-[#F4F7FC] border-b lg:border-b-0 lg:border-r border-[#DDD6FE] p-3 sm:px-4 sm:pt-3.5 sm:pb-2.5 overflow-y-auto custom-scrollbar print:hidden flex flex-col gap-3">
          {/* 2-Mode Switcher: Manual Sections & Editor | Full AI (like MCQ Generator) */}
          <div className="grid grid-cols-2 p-1 bg-white rounded-2xl border border-[#DDD6FE] shadow-sm gap-1">
            <button
              type="button"
              onClick={() => setCommandMode('manual')}
              className={`py-2.5 px-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                commandMode === 'manual'
                  ? 'bg-gradient-to-r from-[#059669] to-[#0D9488] text-white shadow-md'
                  : 'text-slate-600 hover:text-emerald-700 hover:bg-emerald-50/60'
              }`}
              title="Add sections manually, type questions, attach images, or generate individual questions with AI"
            >
              <Pencil className="w-3.5 h-3.5 shrink-0" />
              <span>Manual &amp; Sections</span>
            </button>
            <button
              type="button"
              onClick={() => setCommandMode('new')}
              className={`py-2.5 px-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                commandMode === 'new'
                  ? 'bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] text-white shadow-md'
                  : 'text-slate-600 hover:text-indigo-700 hover:bg-indigo-50/50'
              }`}
              title="Generate full question paper via AI"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Full AI Generator</span>
            </button>
          </div>

          {/* 100% ZERO-AI MANUAL SECTION & QUESTION ENTRY STUDIO */}
          {commandMode === 'manual' && (
            <div className="flex-1 flex flex-col gap-3">
              {/* Step 1: Compact Section Switcher & New Section Controls */}
              <div className="rounded-2xl p-3 bg-white border border-emerald-200/90 shadow-xs space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                    <span className="w-4 h-4 rounded-full bg-emerald-600 text-white text-[10px] font-black inline-flex items-center justify-center">
                      1
                    </span>
                    <span>Select Section</span>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setManualShowNewSectionForm((v) => !v)}
                      className="px-2.5 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold flex items-center gap-1 shadow-xs cursor-pointer transition-colors"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>New Section</span>
                    </button>
                    {sections.length > 0 && (
                      <button
                        type="button"
                        onClick={handleClearPaperForFreshStart}
                        className="px-2.5 py-1 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-extrabold cursor-pointer transition-colors"
                        title="Clear all sections and start fresh"
                      >
                        Clear All
                      </button>
                    )}
                  </div>
                </div>

                {sections.length > 0 && resolvedManualSection && (
                  <div className="flex items-center gap-1.5">
                    <select
                      value={resolvedManualSection.id}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        setManualSelectedSectionId(nextId);
                        setEditTargetSectionId(nextId);
                        setSectionBuilderTargetId(nextId);
                      }}
                      className="flex-1 min-w-0 rounded-xl border border-indigo-200 bg-[#F8FAFF] px-3 py-2 text-xs font-extrabold text-slate-800 focus:outline-none focus:border-indigo-500 cursor-pointer"
                    >
                      {sections.map((sec, idx) => {
                        const cnt = splitSectionContentBlocks(sec.content).length;
                        return (
                          <option key={sec.id} value={sec.id}>
                            {idx + 1}. {sec.name} ({cnt}Q • {sec.marksPerQuestion}M each)
                          </option>
                        );
                      })}
                    </select>
                    <button
                      type="button"
                      onClick={() => handleMoveSection(resolvedManualSection.id, -1)}
                      className="p-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
                      title="Move Section Up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveSection(resolvedManualSection.id, 1)}
                      className="p-2 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
                      title="Move Section Down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingSectionMeta({
                          sectionId: resolvedManualSection.id,
                          name: resolvedManualSection.name,
                          instructions: (resolvedManualSection.instructions || '').replace(
                            /^\s*Note\s*:\s*/i,
                            '',
                          ),
                          attemptCount: String(
                            resolvedManualSection.attemptCount ||
                              resolvedManualSection.totalQuestions ||
                              '1',
                          ),
                          marksPerQuestion: String(resolvedManualSection.marksPerQuestion || '1'),
                        })
                      }
                      className="px-2.5 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-[11px] font-extrabold text-indigo-700 hover:bg-indigo-100 cursor-pointer shrink-0"
                      title="Edit section title, instruction & marks"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveSectionById(resolvedManualSection.id)}
                      className="p-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 hover:bg-rose-100 cursor-pointer shrink-0"
                      title="Delete Section"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Create New Manual Section Card (Collapsible) */}
              {(manualShowNewSectionForm || sections.length === 0) && (
                <div className="rounded-2xl p-3.5 bg-gradient-to-br from-[#ECFDF5]/70 via-white to-white border border-emerald-300 shadow-xs space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800">
                      Create New Section
                    </span>
                    {sections.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setManualShowNewSectionForm(false)}
                        className="text-slate-400 hover:text-slate-600 cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1">
                    {(Object.keys(SECTION_TYPE_META) as SectionTypeId[]).map((tid) => {
                      const meta = SECTION_TYPE_META[tid];
                      const active = sectionBuilderType === tid;
                      return (
                        <button
                          key={tid}
                          type="button"
                          onClick={() => handleSelectSectionBuilderType(tid)}
                          className={`px-2 py-1 rounded-lg text-[10.5px] font-extrabold border cursor-pointer transition-all ${
                            active
                              ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-emerald-50'
                          }`}
                        >
                          {meta.shortLabel}
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-12 gap-2">
                    <div className="col-span-6">
                      <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                        Section Title
                      </label>
                      <input
                        type="text"
                        value={manualNewSecName}
                        onChange={(e) => setManualNewSecName(e.target.value)}
                        placeholder={`SECTION - ${String.fromCharCode(65 + sections.length)}`}
                        className="w-full rounded-xl border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div className="col-span-3">
                      <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                        Questions
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={40}
                        value={sectionBuilderCount}
                        onChange={(e) => setSectionBuilderCount(e.target.value)}
                        className="w-full rounded-xl border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-extrabold text-slate-800 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                    <div className="col-span-3">
                      <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                        Marks Each
                      </label>
                      <input
                        type="number"
                        min={0.5}
                        step={0.5}
                        value={sectionBuilderMarks}
                        onChange={(e) => setSectionBuilderMarks(e.target.value)}
                        className="w-full rounded-xl border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-extrabold text-indigo-800 focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  <input
                    type="text"
                    value={sectionBuilderInstr}
                    onChange={(e) => setSectionBuilderInstr(e.target.value)}
                    placeholder="Section instruction (e.g. Answer the following questions)..."
                    className="w-full rounded-xl border border-emerald-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-emerald-500"
                  />

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => handleCreateManualSection(false)}
                      className="py-2 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-extrabold shadow-xs cursor-pointer"
                    >
                      + Empty Section
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCreateManualSection(true)}
                      className="py-2 px-2.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 border border-teal-300 text-[11px] font-extrabold cursor-pointer"
                    >
                      + With {sectionBuilderCount || 5} Blank Slots
                    </button>
                  </div>
                </div>
              )}

              {/* Step 2: Full Live Section Code Editor (like MCQ Paper Generator) */}
              {sections.length > 0 && resolvedManualSection && (
                <div className="flex-1 flex flex-col rounded-2xl p-3.5 bg-white border border-indigo-200 shadow-xs space-y-2.5 min-h-[360px]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-900 flex items-center gap-1.5">
                      <span className="w-4 h-4 rounded-full bg-indigo-600 text-white text-[10px] font-black inline-flex items-center justify-center">
                        2
                      </span>
                      <span>
                        {resolvedManualSection.name} — Live Code Editor
                      </span>
                    </span>

                    <div className="flex flex-wrap items-center gap-1">
                      <label
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[10.5px] font-extrabold cursor-pointer transition-colors"
                        title="Upload diagram or image into this section"
                      >
                        <ImagePlus className="w-3.5 h-3.5" />
                        <span>+ Image</span>
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            e.target.value = '';
                            if (!file) return;
                            const tid = toast.loading('Adding image...');
                            try {
                              const optimized = await compressImageToWebp(file, 900, 600, 0.88, 'question-diagram');
                              const dataUrl = await new Promise<string>((resolve, reject) => {
                                const reader = new FileReader();
                                reader.onload = () => resolve(String(reader.result || ''));
                                reader.onerror = reject;
                                reader.readAsDataURL(optimized);
                              });
                              if (!dataUrl) throw new Error('Failed to read image');
                              // Keep the image data out of the section code (mirrors the MCQ
                              // paper generator): store it under a short id and insert only a
                              // tiny [IMAGE:id] token so the editor stays readable and the
                              // saved paper stays small.
                              const imgId = `img_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
                              setInlineImages((prev) => ({ ...prev, [imgId]: dataUrl }));
                              setPreviewSource('ai-sections');
                              setSections((prev) =>
                                prev.map((sec) =>
                                  sec.id === resolvedManualSection.id
                                    ? {
                                        ...sec,
                                        content: sec.content?.trim()
                                          ? `${sec.content.trimEnd()}\n[IMAGE:${imgId}]\n`
                                          : `[IMAGE:${imgId}]\n`,
                                      }
                                    : sec
                                )
                              );
                              toast.success('Image added to section!', { id: tid });
                            } catch {
                              toast.error('Failed to add image', { id: tid });
                            }
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => setShowImageManager(true)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-violet-50 hover:bg-violet-100 text-violet-700 border border-violet-200 text-[10.5px] font-extrabold cursor-pointer transition-colors"
                        title="Resize, align or move images inside this section"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        <span>Image Sizes &amp; Move</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSections((prev) =>
                            prev.map((sec) =>
                              sec.id === resolvedManualSection.id
                                ? { ...sec, content: `${sec.content || ''} _____ ` }
                                : sec
                            )
                          )
                        }
                        className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[10.5px] font-bold text-slate-600 hover:bg-indigo-50 cursor-pointer"
                      >
                        + Blank
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSections((prev) =>
                            prev.map((sec) =>
                              sec.id === resolvedManualSection.id
                                ? { ...sec, content: `${sec.content || ''}\n[OR]\n(b) ` }
                                : sec
                            )
                          )
                        }
                        className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[10.5px] font-bold text-slate-600 hover:bg-indigo-50 cursor-pointer"
                      >
                        + [OR]
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSections((prev) =>
                            prev.map((sec) =>
                              sec.id === resolvedManualSection.id
                                ? {
                                    ...sec,
                                    content: `${(sec.content || '').trimEnd()}\nList - A | List - B\n1. Item 1 | (a) Match A\n2. Item 2 | (b) Match B\n3. Item 3 | (c) Match C\n4. Item 4 | (d) Match D`.trim(),
                                  }
                                : sec
                            )
                          )
                        }
                        className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[10.5px] font-bold text-teal-700 hover:bg-teal-50 cursor-pointer"
                      >
                        + Match Table
                      </button>
                    </div>
                  </div>

                  <textarea
                    value={resolvedManualSection.content || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setPreviewSource('ai-sections');
                      setSections((prev) =>
                        prev.map((sec) =>
                          sec.id === resolvedManualSection.id ? { ...sec, content: val } : sec
                        )
                      );
                    }}
                    onKeyDown={(e) => {
                      const key = e.key.toLowerCase();
                      const isMod = e.ctrlKey || e.metaKey;
                      if (!isMod || (key !== 'b' && key !== 'u')) {
                        if (e.key === 'Tab') {
                          e.preventDefault();
                          const ta = e.currentTarget;
                          const start = ta.selectionStart ?? 0;
                          const end = ta.selectionEnd ?? 0;
                          const curr = resolvedManualSection.content || '';
                          if (e.shiftKey) {
                            // Outdent: remove one leading tab from the current line
                            const lineStart = curr.lastIndexOf('\n', start - 1) + 1;
                            if (curr[lineStart] === '\t') {
                              const updated = curr.slice(0, lineStart) + curr.slice(lineStart + 1);
                              setPreviewSource('ai-sections');
                              setSections((prev) =>
                                prev.map((sec) =>
                                  sec.id === resolvedManualSection.id ? { ...sec, content: updated } : sec
                                )
                              );
                              requestAnimationFrame(() => {
                                ta.focus();
                                ta.setSelectionRange(lineStart, lineStart);
                              });
                            }
                            return;
                          }
                          const tabChar = '\t';
                          const updated = curr.slice(0, start) + tabChar + curr.slice(end);
                          setPreviewSource('ai-sections');
                          setSections((prev) =>
                            prev.map((sec) =>
                              sec.id === resolvedManualSection.id ? { ...sec, content: updated } : sec
                            )
                          );
                          const caret = start + tabChar.length;
                          requestAnimationFrame(() => {
                            ta.focus();
                            ta.setSelectionRange(caret, caret);
                          });
                        }
                        return;
                      }
                      e.preventDefault();
                      const ta = e.currentTarget;
                      const start = ta.selectionStart ?? 0;
                      const end = ta.selectionEnd ?? 0;
                      const curr = resolvedManualSection.content || '';
                      const open = key === 'b' ? '\\textbf{' : '\\underline{';
                      const selected = curr.slice(start, end);
                      const updated = curr.slice(0, start) + open + selected + '}' + curr.slice(end);
                      setPreviewSource('ai-sections');
                      setSections((prev) =>
                        prev.map((sec) =>
                          sec.id === resolvedManualSection.id ? { ...sec, content: updated } : sec
                        )
                      );
                      const caretStart = start + open.length;
                      const caretEnd = caretStart + selected.length;
                      requestAnimationFrame(() => {
                        ta.focus();
                        ta.setSelectionRange(caretStart, caretEnd);
                      });
                    }}
                    onPaste={async (e) => {
                      const items = e.clipboardData?.items;
                      if (!items) return;
                      let imageFile: File | null = null;
                      for (let i = 0; i < items.length; i++) {
                        if (items[i].type.startsWith('image/')) {
                          imageFile = items[i].getAsFile();
                          break;
                        }
                      }
                      if (!imageFile) return;

                      e.preventDefault();
                      const ta = e.currentTarget;
                      const start = ta.selectionStart ?? (resolvedManualSection.content || '').length;
                      const end = ta.selectionEnd ?? start;
                      const secId = resolvedManualSection.id;
                      const tid = toast.loading('Adding pasted image...');
                      try {
                        const optimized = await compressImageToWebp(imageFile, 900, 600, 0.88, 'pasted-diagram');
                        const dataUrl = await new Promise<string>((resolve, reject) => {
                          const reader = new FileReader();
                          reader.onload = () => resolve(String(reader.result || ''));
                          reader.onerror = reject;
                          reader.readAsDataURL(optimized);
                        });
                        if (!dataUrl) throw new Error('Failed to read image');
                        // Store the pasted image separately (like the MCQ generator) and
                        // insert a compact token so the live code editor stays readable.
                        const imgId = `img_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
                        setInlineImages((prev) => ({ ...prev, [imgId]: dataUrl }));
                        const tag = `\n[IMAGE:${imgId}]\n`;
                        setPreviewSource('ai-sections');
                        setSections((prev) =>
                          prev.map((sec) => {
                            if (sec.id !== secId) return sec;
                            const curr = sec.content || '';
                            const updated = curr.slice(0, start) + tag + curr.slice(end);
                            return { ...sec, content: updated };
                          })
                        );
                        toast.success('Pasted image added!', { id: tid });
                      } catch {
                        toast.error('Failed to paste image', { id: tid });
                      }
                    }}
                    placeholder={`Type, paste text, or Ctrl+V an image for ${resolvedManualSection.name}...\nExample:\n1. Question text ($x^2 + y^2 = r^2$)\n(A) Option 1   (B) Option 2\n(C) Option 3   (D) Option 4`}
                    style={{ tabSize: 3, MozTabSize: 3 }}
                    className="flex-1 w-full min-h-[290px] rounded-xl border border-slate-200 bg-[#F8FAFF] focus:bg-white p-3 text-xs font-mono text-slate-800 leading-relaxed focus:outline-none focus:border-indigo-500 resize-none custom-scrollbar"
                  />
                </div>
              )}
            </div>
          )}

          {/* Section-by-Section Incremental Controls (when "+ Section" mode active) */}
          {commandMode === 'section' && (
            <div className="rounded-2xl p-3.5 bg-gradient-to-br from-[#E0F2FE]/80 via-white to-[#EEF2FF] border border-[#BAE6FD] shadow-sm space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-sky-800">
                  1. Pick Section Type ({SECTION_TYPE_META[sectionBuilderType].shortLabel})
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleCreateManualSection(false)}
                    className="px-2 py-0.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-[10px] font-extrabold cursor-pointer transition-colors"
                    title="Create this section immediately without AI so you can type manually"
                  >
                    + Empty (No AI)
                  </button>
                  {sections.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearPaperForFreshStart}
                      className="px-2 py-0.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[10px] font-extrabold cursor-pointer transition-colors"
                      title="Clear all existing sections and start fresh from SECTION - A"
                    >
                      Clear Paper
                    </button>
                  )}
                </div>
              </div>

              {/* Quick Section Type Pills */}
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(SECTION_TYPE_META) as SectionTypeId[]).map((tid) => {
                  const meta = SECTION_TYPE_META[tid];
                  const active = sectionBuilderType === tid;
                  return (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => handleSelectSectionBuilderType(tid)}
                      className={`px-2.5 py-1 rounded-xl text-[11px] font-extrabold border cursor-pointer transition-all ${
                        active
                          ? 'bg-gradient-to-r from-[#0284C7] to-[#2563EB] text-white border-transparent shadow-sm'
                          : 'bg-white text-slate-700 border-sky-200 hover:bg-sky-50'
                      }`}
                    >
                      {meta.shortLabel}
                    </button>
                  );
                })}
              </div>

              {/* Target Section + Count + Marks */}
              <div className="grid grid-cols-12 gap-2 items-end">
                <div className="col-span-6">
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">
                    Add To
                  </label>
                  <select
                    value={sectionBuilderTargetId}
                    onChange={(e) => setSectionBuilderTargetId(e.target.value)}
                    className="w-full rounded-xl border border-sky-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-800 focus:outline-none focus:border-sky-500"
                  >
                    <option value="__new__">
                      + New SECTION - {String.fromCharCode(65 + sections.length)}
                    </option>
                    {sections.map((sec, idx) => (
                      <option key={sec.id} value={sec.id}>
                        Append to SECTION - {String.fromCharCode(65 + idx)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-span-3">
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">
                    Questions
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={40}
                    value={sectionBuilderCount}
                    onChange={(e) => setSectionBuilderCount(e.target.value)}
                    className="w-full rounded-xl border border-sky-200 bg-white px-2.5 py-1.5 text-xs font-extrabold text-slate-800 focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div className="col-span-3">
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">
                    Marks Each
                  </label>
                  <input
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={sectionBuilderMarks}
                    onChange={(e) => setSectionBuilderMarks(e.target.value)}
                    className="w-full rounded-xl border border-sky-200 bg-white px-2.5 py-1.5 text-xs font-extrabold text-indigo-800 focus:outline-none focus:border-sky-500"
                  />
                </div>
              </div>

              {sectionBuilderTargetId === '__new__' && (
                <div>
                  <label className="block text-[10px] font-bold text-slate-600 mb-1">
                    Roman Row Instruction ({Number(sectionBuilderCount || 0)} × {Number(sectionBuilderMarks || 0)} ={' '}
                    {Number(sectionBuilderCount || 0) * Number(sectionBuilderMarks || 0)} Marks)
                  </label>
                  <input
                    type="text"
                    value={sectionBuilderInstr}
                    onChange={(e) => setSectionBuilderInstr(e.target.value)}
                    placeholder="Section instruction..."
                    className="w-full rounded-xl border border-sky-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 focus:outline-none focus:border-sky-500"
                  />
                </div>
              )}

              {/* Current Sections Quick Strip (for easy overview or deletion) */}
              {sections.length > 0 && (
                <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-sky-100">
                  <span className="text-[10px] font-bold text-slate-500 mr-1">Active:</span>
                  {sections.map((sec, idx) => {
                    const secLetter = String.fromCharCode(65 + idx);
                    const qCount = (sec.content || '')
                      .split(/\n{2,}/)
                      .map((b) => b.trim())
                      .filter((b) => /^\d+\.\s+/.test(b)).length;
                    const secM =
                      Number(sec.attemptCount || sec.totalQuestions || 0) *
                      Number(sec.marksPerQuestion || 0);
                    return (
                      <span
                        key={sec.id}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-extrabold transition-colors ${
                          sectionBuilderTargetId === sec.id
                            ? 'bg-sky-600 text-white border-sky-600 shadow-xs'
                            : 'bg-white border-sky-200 text-sky-800 hover:bg-sky-50'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setSectionBuilderTargetId((cur) => (cur === sec.id ? '__new__' : sec.id))
                          }
                          className="cursor-pointer"
                          title={`Click to add/append questions directly into SECTION - ${secLetter}`}
                        >
                          {secLetter} ({qCount}Q{secM > 0 ? ` · ${secM}M` : ''})
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveSectionById(sec.id)}
                          className={
                            sectionBuilderTargetId === sec.id
                              ? 'text-sky-100 hover:text-white cursor-pointer'
                              : 'text-slate-400 hover:text-rose-600 cursor-pointer'
                          }
                          title={`Remove SECTION - ${secLetter}`}
                        >
                          ×
                        </button>
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Targeted Scope Controls (when "AI Edit" mode active) */}
          {commandMode === 'edit' && (
            <div className="rounded-2xl p-3.5 bg-gradient-to-br from-[#FDF2F8]/80 via-white to-[#F5F3FF] border border-[#FBCFE8] shadow-sm space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-fuchsia-800">
                  AI Target Scope
                </span>
                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                  Never overwrites rest of paper
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ['question', '1 Question (Fast)'],
                    ['section', '1 Section Only'],
                    ['paper', 'Whole Paper'],
                  ] as const
                ).map(([scopeKey, scopeLabel]) => (
                  <button
                    key={scopeKey}
                    type="button"
                    onClick={() => setEditScope(scopeKey)}
                    className={`py-1.5 px-2 rounded-xl text-[10.5px] font-extrabold border cursor-pointer transition-all ${
                      editScope === scopeKey
                        ? 'bg-gradient-to-r from-[#EC4899] to-[#8B5CF6] text-white border-transparent shadow-xs'
                        : 'bg-white text-slate-600 border-fuchsia-200 hover:bg-fuchsia-50'
                    }`}
                  >
                    {scopeLabel}
                  </button>
                ))}
              </div>

              {(editScope === 'question' || editScope === 'section') && sections.length > 0 && resolvedEditSection && (
                <div className="space-y-2 pt-0.5">
                  <div className="grid grid-cols-12 gap-2">
                    <div className={editScope === 'question' ? 'col-span-7' : 'col-span-12'}>
                      <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                        Target Section
                      </label>
                      <select
                        value={resolvedEditSection.id}
                        onChange={(e) => {
                          setEditTargetSectionId(e.target.value);
                          const chosen = sections.find((s) => s.id === e.target.value);
                          const nextN = chosen
                            ? splitSectionContentBlocks(chosen.content).length + 1
                            : 1;
                          setEditTargetQInput(String(nextN));
                        }}
                        className="w-full rounded-xl border border-fuchsia-200 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-800 focus:outline-none focus:border-fuchsia-500"
                      >
                        {sections.map((sec, idx) => (
                          <option key={sec.id} value={sec.id}>
                            Section {idx + 1}: {sec.name} ({splitSectionContentBlocks(sec.content).length}Q)
                          </option>
                        ))}
                      </select>
                    </div>
                    {editScope === 'question' && (
                      <div className="col-span-5">
                        <label className="block text-[10px] font-bold text-slate-600 mb-0.5">
                          Question # (e.g. 4 or 4, 5)
                        </label>
                        <input
                          type="text"
                          value={editTargetQInput}
                          onChange={(e) => setEditTargetQInput(e.target.value)}
                          placeholder="e.g. 4"
                          className="w-full rounded-xl border border-fuchsia-200 bg-white px-2.5 py-1.5 text-xs font-extrabold text-fuchsia-900 focus:outline-none focus:border-fuchsia-500"
                        />
                      </div>
                    )}
                  </div>

                  {editScope === 'question' && (
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="text-[10px] font-bold text-slate-500 mr-0.5">Quick Pick:</span>
                      {splitSectionContentBlocks(resolvedEditSection.content).map((blk, idx) => {
                        const printedM = blk.match(/^(\d+)\.\s+/);
                        const numLabel = printedM ? printedM[1] : String(idx + 1);
                        const isPicked = editTargetQInput.trim() === numLabel;
                        return (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setEditTargetQInput(numLabel)}
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold border cursor-pointer ${
                              isPicked
                                ? 'bg-fuchsia-600 text-white border-fuchsia-600'
                                : 'bg-white text-slate-700 border-fuchsia-200 hover:bg-fuchsia-50'
                            }`}
                          >
                            Q{numLabel}
                          </button>
                        );
                      })}
                      {(() => {
                        const blocks = splitSectionContentBlocks(resolvedEditSection.content);
                        const lastM = blocks[blocks.length - 1]?.match(/^(\d+)\.\s+/);
                        const nextQ = lastM ? Number(lastM[1]) + 1 : blocks.length + 1;
                        return (
                          <button
                            type="button"
                            onClick={() => setEditTargetQInput(String(nextQ))}
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-extrabold border cursor-pointer ${
                              editTargetQInput.trim() === String(nextQ)
                                ? 'bg-violet-600 text-white border-violet-600'
                                : 'bg-violet-50 text-violet-700 border-violet-200 hover:bg-violet-100'
                            }`}
                          >
                            + Add Q#{nextQ}
                          </button>
                        );
                      })()}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Main Spacious AI Prompt / Upload / Paste Studio (Hidden in pure Manual mode) */}
          {commandMode !== 'manual' && (
          <div
            onPaste={handleCommandBarPaste}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingOverPrompt(true);
            }}
            onDragLeave={() => setIsDraggingOverPrompt(false)}
            onDrop={handleCommandBarDrop}
            className={`flex-1 flex flex-col rounded-2xl p-4 bg-gradient-to-br from-[#FFFBEB] via-white to-[#EEF2FF] border shadow-sm space-y-3 transition-all ${
              isDraggingOverPrompt ? 'border-indigo-500 ring-2 ring-indigo-300' : 'border-[#C7D2FE]'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#F59E0B] to-[#D97706] text-white flex items-center justify-center shadow-sm shrink-0">
                  {commandMode === 'new' ? (
                    <Sparkles className="w-4 h-4" />
                  ) : commandMode === 'section' ? (
                    <Layers className="w-4 h-4" />
                  ) : commandMode === 'edit' ? (
                    <Wand2 className="w-4 h-4" />
                  ) : (
                    <FileText className="w-4 h-4" />
                  )}
                </div>
                <span className="text-xs font-extrabold text-slate-800 truncate">
                  {commandMode === 'new'
                    ? sections.some((s) => (s.content || '').trim().length > 0) && resolvedManualSection
                      ? `AI Generate Into ${resolvedManualSection.name}`
                      : 'Topics, Chapters & Instructions'
                    : commandMode === 'section'
                      ? `Chapter / Prompt for ${
                          sectionBuilderTargetId === '__new__'
                            ? `SECTION - ${String.fromCharCode(65 + sections.length)}`
                            : `SECTION - ${String.fromCharCode(
                                65 + Math.max(0, sections.findIndex((s) => s.id === sectionBuilderTargetId)),
                              )}`
                        }`
                      : commandMode === 'edit'
                        ? editScope === 'question'
                          ? `Prompt for ONLY Q#${editTargetQInput || '1'} (${resolvedEditSection?.name || 'Section 1'})`
                          : editScope === 'section'
                            ? `Update ONLY ${resolvedEditSection?.name || 'Selected Section'}`
                            : 'Tell AI What to Update'
                        : 'Paste Paper Text, LaTeX or Photos'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => aiFileInputRef.current?.click()}
                className="px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-600 hover:to-orange-600 text-white text-[11px] font-extrabold flex items-center gap-1 shadow-sm cursor-pointer transition-all shrink-0"
                title="Upload multiple Photos, Screenshots, PDFs, Word (.docx), or .tex files"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>PDF / Word / Photos</span>
                {aiAttachments.length > 0 && (
                  <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-white text-orange-700 text-[10px] font-black">
                    {aiAttachments.length}
                  </span>
                )}
              </button>
              <input
                ref={aiFileInputRef}
                type="file"
                multiple
                accept="image/*,.pdf,.docx,.tex,.txt"
                onChange={handleFileAttached}
                className="hidden"
              />
            </div>

            {commandMode === 'new' &&
              sections.some((s) => (s.content || '').trim().length > 0) &&
              resolvedManualSection && (
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-indigo-50/90 border border-indigo-200">
                  <span className="text-[11px] font-extrabold text-indigo-800 whitespace-nowrap uppercase tracking-wide">
                    Target Section:
                  </span>
                  <select
                    value={resolvedManualSection.id}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setManualSelectedSectionId(nextId);
                      setEditTargetSectionId(nextId);
                      setSectionBuilderTargetId(nextId);
                    }}
                    className="flex-1 min-w-0 rounded-lg border border-indigo-300 bg-white px-2.5 py-1 text-xs font-extrabold text-indigo-900 focus:outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    {sections.map((sec, idx) => {
                      const cnt = splitSectionContentBlocks(sec.content).length;
                      return (
                        <option key={sec.id} value={sec.id}>
                          {idx + 1}. {sec.name} ({cnt}Q • {sec.marksPerQuestion}M each)
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}

            {aiAttachments.length > 0 && (
              <div className="rounded-xl bg-emerald-50/85 border border-emerald-200 p-2.5 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <span className="text-[11px] font-extrabold text-emerald-900 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>
                      {aiAttachments.length} {aiAttachments.length === 1 ? 'File' : 'Files'} Attached Ready
                    </span>
                    <span className="text-[10px] font-semibold text-emerald-700">
                      (Ctrl+V or upload to add more)
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setAiAttachments([])}
                    className="text-[10px] font-extrabold text-rose-700 hover:text-rose-800 hover:underline cursor-pointer"
                  >
                    Clear All
                  </button>
                </div>

                <div className="flex flex-wrap gap-2">
                  {aiAttachments.map((att, idx) => {
                    const isImg = att.mimeType.startsWith('image/');
                    return (
                      <div
                        key={att.id}
                        className="relative group rounded-xl bg-white border border-emerald-200 p-1 shadow-2xs flex flex-col items-center w-[76px]"
                      >
                        <span className="absolute top-1 left-1 z-10 px-1.5 py-0.5 rounded bg-indigo-600 text-white text-[9px] font-black leading-none">
                          #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setAiAttachments((prev) => prev.filter((item) => item.id !== att.id))
                          }
                          className="absolute -top-1.5 -right-1.5 z-10 w-4 h-4 rounded-full bg-rose-600 hover:bg-rose-700 text-white flex items-center justify-center shadow-sm cursor-pointer"
                          title={`Remove ${att.name}`}
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                        {isImg ? (
                          <button
                            type="button"
                            onClick={() => setPreviewAttachment(att)}
                            className="w-full h-14 rounded-lg overflow-hidden bg-slate-50 cursor-pointer flex items-center justify-center"
                            title="Click to inspect full screenshot"
                          >
                            <img
                              src={`data:${att.mimeType};base64,${att.base64}`}
                              alt={att.name}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ) : (
                          <div className="w-full h-14 rounded-lg bg-rose-50 border border-rose-200 flex flex-col items-center justify-center text-rose-700">
                            <FileText className="w-5 h-5" />
                            <span className="text-[9px] font-black uppercase mt-0.5">PDF</span>
                          </div>
                        )}
                        <span
                          className="mt-1 text-[9px] font-bold text-slate-600 truncate w-full text-center"
                          title={att.name}
                        >
                          {att.name}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            <textarea
              rows={commandMode === 'paste' ? 14 : commandMode === 'section' ? 4 : 9}
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                  e.preventDefault();
                  handleCommandBarSubmit();
                }
              }}
              placeholder={
                commandMode === 'new'
                  ? `Example:\n"Class 10 Science 80M — Chapters: Light, Electricity, Metals & Non-Metals. Include ray & circuit SVG diagrams."\n\n(Press Ctrl+V to paste a pattern photo or upload PDF/Word above!)`
                  : commandMode === 'section'
                    ? `Paste EXACT questions here & click "Use Exact Text (No AI)" — OR type a topic & click "Generate & Add"`
                    : commandMode === 'edit'
                      ? editScope === 'question'
                        ? `Example:\n"Quadratic equations word problem" OR "Section 1 lo 4th question about photosynthesis"`
                        : editScope === 'section'
                          ? `Example:\n"Make questions in this section more challenging" OR "Translate this section to Telugu"`
                          : `Example:\n"Make Section B questions more challenging" OR "In Section 1 generate 4th question on trigonometry"`
                      : `Paste any copied exam paper text OR raw LaTeX code here — click "Apply Exact Text (No AI)" for 100% verbatim questions.`
              }
              className={`flex-1 w-full rounded-xl border border-indigo-200 bg-white p-3 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 leading-relaxed shadow-inner resize-none ${
                commandMode === 'section' ? 'min-h-[95px]' : 'min-h-[190px]'
              }`}
            />

            {commandMode === 'new' && aiAttachments.length > 0 && (
              <div className="px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-sky-900 text-[11px] font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                <span>
                  Exact Copy Mode: Questions from your {aiAttachments.length} attached file(s) will be generated verbatim with zero extra text.
                </span>
              </div>
            )}

            {commandMode === 'paste' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => applyRawCodeWithoutAi(aiPrompt)}
                  className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#10B981] to-[#059669] hover:from-[#059669] hover:to-[#047857] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition-all"
                  title="Parse sections, Roman numerals, and marks verbatim with ZERO AI enhancements or diagrams"
                >
                  <Code2 className="w-4 h-4 shrink-0" />
                  <span>Apply Exact Text (No AI)</span>
                </button>
                <button
                  type="button"
                  onClick={handleCommandBarSubmit}
                  disabled={isGenerating}
                  className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#5B21B6] via-[#4F46E5] to-[#2563EB] hover:from-[#4C1D95] hover:to-[#1D4ED8] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-md disabled:opacity-60 cursor-pointer transition-all"
                >
                  {isGenerating ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>{isGenerating ? generationStatus || 'Working...' : 'Extract Verbatim (AI)'}</span>
                </button>
              </div>
            ) : commandMode === 'section' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={applyExactTextToSection}
                  className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#10B981] to-[#059669] hover:from-[#059669] hover:to-[#047857] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-sm cursor-pointer transition-all"
                  title="Add the exact pasted questions as-is without AI rewriting or adding diagrams"
                >
                  <FileText className="w-4 h-4 shrink-0" />
                  <span>Use Exact Text (No AI)</span>
                </button>
                <button
                  type="button"
                  onClick={handleCommandBarSubmit}
                  disabled={isGenerating}
                  className="py-2.5 px-3 rounded-xl bg-gradient-to-r from-[#5B21B6] via-[#4F46E5] to-[#2563EB] hover:from-[#4C1D95] hover:to-[#1D4ED8] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-md disabled:opacity-60 cursor-pointer transition-all"
                >
                  {isGenerating ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Send className="w-4 h-4" />
                  )}
                  <span>
                    {isGenerating
                      ? generationStatus || 'Working...'
                      : sectionBuilderTargetId === '__new__'
                        ? `⚡ Generate & Add (${sectionBuilderCount || 5}Q)`
                        : `⚡ Append (${sectionBuilderCount || 5}Q)`}
                  </span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleCommandBarSubmit}
                disabled={isGenerating}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#5B21B6] via-[#4F46E5] to-[#2563EB] hover:from-[#4C1D95] hover:to-[#1D4ED8] text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-2 shadow-md disabled:opacity-60 cursor-pointer transition-all"
              >
                {isGenerating ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : isDemoSandbox && (commandMode === 'new' || commandMode === 'section' || commandMode === 'edit') ? (
                  <Lock className="w-4 h-4 text-amber-300" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>
                  {isGenerating
                    ? generationStatus || 'Working...'
                    : commandMode === 'new'
                      ? sections.some((s) => (s.content || '').trim().length > 0) && resolvedManualSection
                        ? aiAttachments.length > 0
                          ? `Generate into ${resolvedManualSection.name} (${aiAttachments.length} ${aiAttachments.length === 1 ? 'File' : 'Files'})`
                          : `Generate into ${resolvedManualSection.name}`
                        : aiAttachments.length > 0
                          ? `Generate Exact Paper (${aiAttachments.length} ${aiAttachments.length === 1 ? 'File' : 'Files'})`
                          : 'Generate Question Paper'
                      : editScope === 'question'
                        ? `Generate Only Q#${editTargetQInput || '1'} (Not Full Paper)`
                        : editScope === 'section'
                          ? `Update Only ${resolvedEditSection?.name || 'Section'}`
                          : 'Apply AI Edit to Paper'}
                </span>
              </button>
            )}

            {isGenerating && generationStatus && (
              <div className="px-3 py-2 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs font-bold flex items-center gap-2 animate-pulse">
                <RefreshCw className="w-3.5 h-3.5 animate-spin flex-shrink-0" />
                <span>{generationStatus}</span>
              </div>
            )}
          </div>
          )}

        </aside>

        {/* RIGHT SIDE: Auto-Fitted Full-Height Live A4 Paper Preview (Exact 60% Width on Desktop) */}
        <main className="w-full lg:w-[60%] lg:flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden bg-[#EEF2F7] print:bg-white print:overflow-visible print:block">
          {/* Fixed non-overlapping Preview Bar (sits above scroll container) */}
          <div className="flex-shrink-0 z-20 bg-gradient-to-r from-[#EEF2FF] via-white to-[#ECFDF5] border-b border-indigo-200/80 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 print:hidden">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-800 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-indigo-600" />
                Live A4 Print Preview ({pageCount} {pageCount === 1 ? 'Page' : 'Pages'} • {sheetCount}{' '}
                {sheetCount === 1 ? 'Sheet' : 'Sheets'})
              </span>
              {previewSource === 'ai-sections' && (
                <button
                  type="button"
                  onClick={() => {
                    const nextVal = !showSectionHeadings;
                    setShowSectionHeadings(nextVal);
                    localStorage.setItem('qpg_show_section_headings', String(nextVal));
                  }}
                  className={`px-2.5 py-0.5 rounded-lg text-[10.5px] font-extrabold border cursor-pointer transition-all ${
                    showSectionHeadings
                      ? 'bg-indigo-50 text-indigo-700 border-indigo-200 hover:bg-indigo-100'
                      : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                  }`}
                  title="Show or hide SECTION - A, B, C headings on paper"
                >
                  {showSectionHeadings ? 'Sections: ON' : 'Sections: OFF'}
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setCodeDraft(
                    previewSource === 'latex' ? rawLatexFallback : sectionsToReadableLatex(sections),
                  );
                  setIsCodeModalOpen(true);
                }}
                className="px-2.5 py-0.5 rounded-lg text-[10.5px] font-extrabold border bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100 flex items-center gap-1 cursor-pointer transition-all"
                title="Copy full paper code or paste external LaTeX/AI paper code without using AI"
              >
                <Code2 className="w-3 h-3" />
                <span>Code</span>
              </button>
            </div>

            <div className="flex items-center gap-1 bg-white border border-indigo-100 shadow-sm rounded-xl px-1.5 py-0.5">
              <button
                type="button"
                disabled={isAutoFittingPages}
                onClick={() => handleAutoFitToPages()}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-extrabold bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 cursor-pointer transition-all disabled:opacity-50"
                title="Automatically tune font size, question gap & margins so pages fill cleanly"
              >
                <Maximize className="w-3 h-3" />
                <span>{isAutoFittingPages ? 'Fitting...' : 'Auto-Fit'}</span>
              </button>
              <select
                disabled={isAutoFittingPages}
                defaultValue=""
                onChange={(e) => {
                  const val = Number(e.target.value);
                  e.target.value = '';
                  if (val >= 1) handleAutoFitToPages(val);
                }}
                className="bg-slate-50 border border-slate-200 rounded-lg px-1 py-0.5 text-[10px] font-extrabold text-slate-700 cursor-pointer focus:outline-none disabled:opacity-50"
                title="Auto-fit paper to an exact number of A4 pages"
              >
                <option value="">Target</option>
                <option value="1">1P</option>
                <option value="2">2P</option>
                <option value="3">3P</option>
                <option value="4">4P</option>
                <option value="5">5P</option>
              </select>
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

          <div
            ref={previewPaneRef}
            className="flex-1 min-h-0 overflow-y-auto custom-scrollbar print:overflow-visible"
          >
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
                  onEditQuestion={(sectionId, rawBlock) => {
                    setSingleQAiPrompt('');
                    setEditingTarget({
                      sectionId,
                      originalBlock: rawBlock,
                      draftText: rawBlock,
                    });
                  }}
                  onAddQuestionToSection={(sectionId, nextNum) => {
                    setSingleQAiPrompt('');
                    setEditingTarget({
                      sectionId,
                      originalBlock: '__NEW_QUESTION__',
                      draftText: `${nextNum}. `,
                      targetSlotNum: nextNum,
                    });
                  }}
                  onAiAddQuestionToSection={(sectionId, nextNum) => {
                    setSingleQAiPrompt('');
                    setEditingTarget({
                      sectionId,
                      originalBlock: '__NEW_QUESTION__',
                      draftText: `${nextNum}. `,
                      targetSlotNum: nextNum,
                      focusAi: true,
                    });
                  }}
                  onRegenerateQuestion={handleRegenerateSingleQuestion}
                  onDeleteQuestion={handleDeleteSingleQuestion}
                  onEditSectionHeader={(secId) => {
                    const found = sections.find((s) => s.id === secId);
                    if (!found) return;
                    setEditingSectionMeta({
                      sectionId: secId,
                      name: found.name,
                      instructions: (found.instructions || '').replace(/^\s*Note\s*:\s*/i, ''),
                      attemptCount: String(found.attemptCount || found.totalQuestions || '1'),
                      marksPerQuestion: String(found.marksPerQuestion || '1'),
                    });
                  }}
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
                  headerMode={headerMode}
                  headerBannerBase64={headerBannerBase64}
                  bannerShowMetaRow={bannerShowMetaRow}
                  schoolName={schoolName}
                  schoolSubtitle={schoolSubtitle}
                  schoolAddress={schoolAddress}
                  academicThemeVariant={academicThemeVariant}
                  fontFamilyPreset={fontFamilyPreset}
                  teluguFont={teluguFont}
                  hindiFont={hindiFont}
                  contentPaddingMm={contentPaddingMm}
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
                  showSectionHeadings={showSectionHeadings}
                  sectionHeaderBoxed={sectionHeaderBoxed}
                  showSectionMarks={showSectionMarks}
                  sectionInstructionRoman={sectionInstructionRoman}
                  paperCode={paperCode}
                  academicYear={academicYear}
                  headerFontSize={headerFontSize}
                  instructionsFontSize={instructionsFontSize}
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
                <span>
                  {editingTarget.originalBlock === '__NEW_QUESTION__'
                    ? 'Type / Paste New Question'
                    : 'Direct Question Editor'}
                </span>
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
              {/* Single-Question Targeted AI Assistant (Never touches rest of paper) */}
              <div className="rounded-xl p-3 bg-gradient-to-r from-[#F5F3FF] via-white to-[#EEF2FF] border border-indigo-200 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-extrabold text-indigo-800 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-violet-600" />
                    <span>Ask AI for ONLY This Question (Leaves rest of paper untouched)</span>
                  </span>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    autoFocus={Boolean(editingTarget.focusAi)}
                    value={singleQAiPrompt}
                    onChange={(e) => setSingleQAiPrompt(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleGenerateInsideQuestionModal();
                      }
                    }}
                    placeholder="Topic/request for ONLY this question (e.g. 'Quadratic equation MCQ' or 'Ohm's law 2M')"
                    className="flex-1 rounded-xl border border-indigo-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    disabled={isSingleQAiLoading}
                    onClick={handleGenerateInsideQuestionModal}
                    className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#7C3AED] to-[#4F46E5] hover:from-[#6D28D9] hover:to-[#4338CA] text-white text-xs font-extrabold flex items-center justify-center gap-1.5 shadow-xs disabled:opacity-60 cursor-pointer shrink-0"
                  >
                    {isSingleQAiLoading ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {isSingleQAiLoading
                        ? 'Generating...'
                        : `Generate Only Q#${editingTarget.targetSlotNum || ''}`}
                    </span>
                  </button>
                </div>
              </div>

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
                  <button
                    type="button"
                    onClick={() =>
                      setEditingTarget((prev) =>
                        prev
                          ? {
                              ...prev,
                              draftText: `${prev.draftText.trimEnd()}\nList - A | List - B\n1. Item 1 | (a) Match A\n2. Item 2 | (b) Match B\n3. Item 3 | (c) Match C\n4. Item 4 | (d) Match D`,
                            }
                          : null,
                      )
                    }
                    className="px-2.5 py-1 rounded-lg bg-teal-50 hover:bg-teal-100 border border-teal-200 text-[11px] font-bold text-teal-700 cursor-pointer"
                  >
                    + Match Table
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingTarget((prev) =>
                        prev
                          ? {
                              ...prev,
                              draftText: `${prev.draftText.trimEnd()}\nColumn 1 | Column 2 | Column 3\nRow 1 | _____ | _____\nRow 2 | _____ | _____`,
                            }
                          : null,
                      )
                    }
                    className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 text-[11px] font-bold text-amber-800 cursor-pointer"
                  >
                    + Data Table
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
            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  if (editingTarget) {
                    handleDeleteSingleQuestion(
                      editingTarget.sectionId,
                      editingTarget.originalBlock,
                    );
                  }
                }}
                className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-xs font-bold text-rose-700 flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Question</span>
              </button>
              <div className="flex items-center gap-2">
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
                    navigator.clipboard.writeText(EXTERNAL_AI_FORMAT_PROMPT);
                    toast.success('AI format prompt copied! Paste into ChatGPT / Meta AI.');
                  }}
                  className="px-3 py-1 rounded-lg bg-amber-50 border border-amber-200 text-xs font-bold text-amber-800 hover:bg-amber-100 flex items-center gap-1 cursor-pointer"
                  title="Copy prompt instructions for ChatGPT / Meta AI"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Copy AI Prompt</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(codeDraft);
                    toast.success('Paper LaTeX code copied!');
                  }}
                  className="px-3 py-1 rounded-lg bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-1 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Code</span>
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
                onClick={() => applyRawCodeWithoutAi(codeDraft, true)}
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#10B981] to-[#059669] hover:from-[#059669] hover:to-[#047857] text-white text-xs font-extrabold shadow-sm cursor-pointer"
              >
                Render Raw LaTeX Instantly (With Roman &amp; Marks)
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

      {/* INLINE SECTION HEADER, INSTRUCTION & MARKS FORMULA MODAL */}
      {editingSectionMeta && (
        <div className="fixed inset-0 z-[200] bg-slate-500/25 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-lg shadow-2xl overflow-hidden flex flex-col">
            <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-600" />
                <span>Edit Section Instruction &amp; Marks</span>
              </h3>
              <button
                type="button"
                onClick={() => setEditingSectionMeta(null)}
                className="p-1.5 rounded-full hover:bg-slate-200 text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3.5">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Section Heading (e.g. SECTION - A)
                </label>
                <input
                  type="text"
                  value={editingSectionMeta.name}
                  onChange={(e) =>
                    setEditingSectionMeta((prev) =>
                      prev ? { ...prev, name: e.target.value } : null,
                    )
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3.5 py-2 text-sm font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">
                  Roman Row Instruction (No &quot;Note:&quot; needed)
                </label>
                <input
                  type="text"
                  value={editingSectionMeta.instructions}
                  onChange={(e) =>
                    setEditingSectionMeta((prev) =>
                      prev ? { ...prev, instructions: e.target.value } : null,
                    )
                  }
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Questions to Answer (e.g. 5)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={editingSectionMeta.attemptCount}
                    onChange={(e) =>
                      setEditingSectionMeta((prev) =>
                        prev ? { ...prev, attemptCount: e.target.value } : null,
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3.5 py-2 text-sm font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">
                    Marks Per Question (e.g. 2)
                  </label>
                  <input
                    type="number"
                    min={1}
                    step={0.5}
                    value={editingSectionMeta.marksPerQuestion}
                    onChange={(e) =>
                      setEditingSectionMeta((prev) =>
                        prev ? { ...prev, marksPerQuestion: e.target.value } : null,
                      )
                    }
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3.5 py-2 text-sm font-bold text-slate-800 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
              <div className="rounded-xl bg-indigo-50 border border-indigo-200 px-3.5 py-2 text-xs font-bold text-indigo-800 flex items-center justify-between">
                <span>Preview at end of Roman row:</span>
                <span>
                  {Number(editingSectionMeta.attemptCount || 0)} ×{' '}
                  {Number(editingSectionMeta.marksPerQuestion || 0)} ={' '}
                  {Number(editingSectionMeta.attemptCount || 0) *
                    Number(editingSectionMeta.marksPerQuestion || 0)}{' '}
                  Marks
                </span>
              </div>
            </div>
            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingSectionMeta(null)}
                className="px-4 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (!editingSectionMeta) return;
                  setSections((prev) =>
                    prev.map((sec) =>
                      sec.id === editingSectionMeta.sectionId
                        ? {
                            ...sec,
                            name: editingSectionMeta.name,
                            instructions: editingSectionMeta.instructions,
                            attemptCount: editingSectionMeta.attemptCount,
                            marksPerQuestion: editingSectionMeta.marksPerQuestion,
                          }
                        : sec,
                    ),
                  );
                  setEditingSectionMeta(null);
                  toast.success('Section instruction & marks updated!');
                }}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-xs font-bold text-white shadow-sm cursor-pointer"
              >
                Apply Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ATTACHED SCREENSHOT LIGHTBOX PREVIEW MODAL */}
      {previewAttachment && (
        <div
          onClick={() => setPreviewAttachment(null)}
          className="fixed inset-0 z-[220] bg-slate-500/30 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full max-h-[85vh] flex flex-col shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
              <span className="text-xs font-extrabold text-slate-800 truncate">
                {previewAttachment.name}
              </span>
              <button
                type="button"
                onClick={() => setPreviewAttachment(null)}
                className="p-1.5 rounded-full hover:bg-slate-200 text-slate-600 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 overflow-auto flex items-center justify-center bg-slate-50">
              <img
                src={`data:${previewAttachment.mimeType};base64,${previewAttachment.base64}`}
                alt={previewAttachment.name}
                className="max-w-full max-h-[68vh] object-contain rounded-lg border border-slate-200 bg-white shadow-sm"
              />
            </div>
          </div>
        </div>
      )}

      {/* IMAGE SIZES & MOVE MODAL — parity with MCQ Paper Generator */}
      {showImageManager && resolvedManualSection && (() => {
        const sectionImages = getSectionImages(resolvedManualSection.content || '');
        const qNums = getSectionQuestionNumbers(resolvedManualSection.content || '');
        return (
          <div className="fixed inset-0 z-[200] bg-slate-500/25 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl border border-slate-200 w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
              <div className="px-5 py-3.5 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
                <h3 className="font-extrabold text-sm text-slate-800 flex items-center gap-2">
                  <SlidersHorizontal className="w-4 h-4 text-violet-600" />
                  <span>Image Sizes &amp; Move — {resolvedManualSection.name}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setShowImageManager(false)}
                  className="p-1.5 rounded-full hover:bg-slate-200 text-slate-500 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 space-y-4 overflow-y-auto">
                {sectionImages.length === 0 ? (
                  <div className="text-center py-12 text-slate-400">
                    <ImagePlus className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                    <p className="font-semibold text-slate-700">No images in this section yet</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Click &quot;+ Image&quot; in the toolbar above, or paste an image directly (Ctrl+V).
                    </p>
                  </div>
                ) : (
                  sectionImages.map((img, idx) => {
                    const currentSize = (img.size || 'medium').toLowerCase();
                    const currentAlign = (img.align || 'center').toLowerCase();
                    const imgData = inlineImages[img.id];
                    const imgSrc = typeof imgData === 'string'
                      ? imgData
                      : imgData
                        ? (imgData as FloatingImage).dataUrl
                        : /^(data:|https?:)/i.test(img.id)
                          ? img.id
                          : '';
                    const sizeOptions = [
                      { label: 'Small (130px)', val: 'small' },
                      { label: 'Medium (240px)', val: 'medium' },
                      { label: 'Large (380px)', val: 'large' },
                      { label: 'Full Width', val: 'full' },
                    ];
                    const alignOptions = [
                      { label: 'Left', val: 'left', icon: <AlignLeft className="w-3.5 h-3.5" /> },
                      { label: 'Center', val: 'center', icon: <AlignCenter className="w-3.5 h-3.5" /> },
                      { label: 'Right', val: 'right', icon: <AlignRight className="w-3.5 h-3.5" /> },
                      { label: 'Float Right', val: 'float-right', icon: <AlignRight className="w-3.5 h-3.5" /> },
                    ];
                    return (
                      <div
                        key={`${img.id}-${idx}`}
                        className="p-4 rounded-2xl border border-slate-200 bg-white hover:border-violet-300 shadow-sm transition-all flex flex-col gap-4"
                      >
                        <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
                          {imgSrc ? (
                            <div className="w-16 h-16 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden flex-shrink-0 flex items-center justify-center p-1">
                              <img src={imgSrc} alt="Preview" className="max-w-full max-h-full object-contain" />
                            </div>
                          ) : (
                            <div className="w-16 h-16 rounded-xl border border-violet-100 bg-violet-50 flex-shrink-0 flex items-center justify-center text-violet-600 font-bold text-xs">
                              IMG #{idx + 1}
                            </div>
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[11px] font-black text-violet-800 bg-violet-100 px-2 py-0.5 rounded-lg border border-violet-200 max-w-[220px] truncate">
                                {img.fullMatch.length > 40 ? `[IMAGE:${img.id.slice(0, 18)}…]` : img.fullMatch}
                              </span>
                              <span className="text-xs font-bold text-slate-700">Image {idx + 1}</span>
                            </div>
                            <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500">
                              <span>
                                Size: <strong className="text-indigo-600 uppercase font-black">{currentSize}</strong>
                              </span>
                              <span>·</span>
                              <span>
                                Align: <strong className="text-violet-700 uppercase font-black">{currentAlign}</strong>
                              </span>
                            </div>
                          </div>
                        </div>

                        <div>
                          <span className="text-[11px] font-black uppercase text-slate-400 tracking-wider block mb-1.5">
                            1. Image Size
                          </span>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {sizeOptions.map((opt) => {
                              const isActive = currentSize === opt.val;
                              return (
                                <button
                                  key={opt.val}
                                  type="button"
                                  onClick={() => {
                                    updateImageInSection(resolvedManualSection.id, img.fullMatch, { size: opt.val });
                                    toast.success(`Image size set to ${opt.label}`);
                                  }}
                                  className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
                                    isActive
                                      ? 'bg-violet-600 text-white shadow-sm'
                                      : 'bg-slate-100 hover:bg-violet-50 text-slate-700 border border-slate-200'
                                  }`}
                                >
                                  {opt.label}
                                </button>
                              );
                            })}
                            <button
                              type="button"
                              onClick={() => {
                                const raw = window.prompt('Enter custom width (e.g. 300px or 45%):', '350px');
                                if (!raw) return;
                                let clean = raw.trim();
                                if (!clean.endsWith('px') && !clean.endsWith('%')) clean = `${clean}px`;
                                updateImageInSection(resolvedManualSection.id, img.fullMatch, { size: clean });
                                toast.success(`Image width set to ${clean}`);
                              }}
                              className="px-2.5 py-1.5 text-xs font-bold rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 cursor-pointer"
                            >
                              Custom…
                            </button>
                          </div>
                        </div>

                        <div>
                          <span className="text-[11px] font-black uppercase text-slate-400 tracking-wider block mb-1.5">
                            2. Alignment / Position
                          </span>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {alignOptions.map((opt) => {
                              const isActive = currentAlign === opt.val;
                              return (
                                <button
                                  key={opt.val}
                                  type="button"
                                  onClick={() => {
                                    updateImageInSection(resolvedManualSection.id, img.fullMatch, { align: opt.val });
                                    toast.success(`Image aligned ${opt.label}`);
                                  }}
                                  className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${
                                    isActive
                                      ? 'bg-indigo-600 text-white shadow-sm'
                                      : 'bg-slate-100 hover:bg-indigo-50 text-slate-700 border border-slate-200'
                                  }`}
                                >
                                  {opt.icon}
                                  <span>{opt.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                          <span className="text-[11px] font-black uppercase text-slate-500 tracking-wider block mb-2">
                            3. Move Image
                          </span>
                          <div className="flex items-center gap-2 flex-wrap">
                            <select
                              id={`qpg-move-img-${idx}`}
                              className="bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-violet-500 shadow-sm"
                              defaultValue=""
                            >
                              <option value="" disabled>
                                Select target…
                              </option>
                              <option value="top">⬆ Top of Section</option>
                              {qNums.map((q) => (
                                <option key={q} value={q}>
                                  📌 Under Question {q}
                                </option>
                              ))}
                              <option value="bottom">⬇ End of Section</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => {
                                const sel = document.getElementById(`qpg-move-img-${idx}`) as HTMLSelectElement | null;
                                if (!sel || !sel.value) {
                                  toast.error('Please select a target first');
                                  return;
                                }
                                const val =
                                  sel.value === 'top' || sel.value === 'bottom' ? sel.value : parseInt(sel.value, 10);
                                moveImageInSection(resolvedManualSection.id, img.fullMatch, val);
                                toast.success(`Image moved ${sel.options[sel.selectedIndex].text}`);
                              }}
                              className="px-3 py-1.5 text-xs font-bold rounded-xl bg-violet-600 hover:bg-violet-700 text-white shadow-sm cursor-pointer flex items-center gap-1.5"
                            >
                              <Move className="w-3.5 h-3.5" />
                              <span>Move</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        );
      })()}

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 7px; height: 7px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
      `}</style>
    </div>
  );
};

export default QuestionPaperGeneratorPage;
