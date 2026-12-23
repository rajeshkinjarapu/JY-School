import React, { useState, useEffect, useRef } from 'react';
import { ChevronLeft, Sparkles, Upload, Save, Printer, Download, FileText, Settings, Maximize, X, Wand2, BookOpen, ImagePlus, HelpCircle, PenTool, Eye, ZoomIn, ZoomOut, Database, Square, Menu, CheckSquare, Sliders, ArrowUp, ArrowDown, AlignLeft, AlignCenter, AlignRight, Move, Pin, Loader2, Plus, Check, Type, Lock, Shuffle } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { LiveLatexPreview } from '../../components/QuestionBank/LiveLatexPreview';
import type { FloatingImage } from '../../components/QuestionBank/LiveLatexPreview';
import { api } from '../../api/axios';
import { toCanvas, toJpeg, toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { triggerDownloadNotification } from '../../utils/downloadNotification';

import { PageHeader } from '../../components/UI/PageHeader';
import { SCHOOL_NAME, getSchoolBranding } from '../../config/branding';
import { DEMO_MPC_75_PAPER, DEMO_MPC_75_SUBJECTS } from './demoMcqPaperData';

const AVAILABLE_SUBJECTS = ['Telugu', 'Hindi', 'English', 'Maths', 'Science', 'Biology', 'Physics', 'Chemistry', 'Social'];

// A line counts as a question start only when the live preview (LiveLatexPreview) treats it as one,
// so a shuffled order and the A4 print preview can never disagree.
const MCQ_QUESTION_START_RE = /^\s*(?:\d+|[IVXLCDM]+)[.)]\s+/;
// Treat a numbered line as a real question even when it contains absolute-value bars like |1 - x| or |x - 2|.
const isMcqQuestionStartLine = (line: string): boolean => {
  if (!MCQ_QUESTION_START_RE.test(line)) return false;
  const withoutMath = line
    .replace(/\$[^$]*\$/g, '')
    .replace(/\\\([\s\S]*?\\\)/g, '');
  const pipeCount = (withoutMath.match(/\|/g) || []).length;
  if (pipeCount === 1) return false;
  return true;
};
const MCQ_LEADING_LAYOUT_TAG_RE = /^(?:[ \t]*\[(?:LAYOUT:)?(?:1x4|1\*4|4cols?|1x3|1\*3|3cols?|horizontal|2x2|2\*2|2cols?|1x1|1\*1|4x1|4\*1|vertical|1col)\][ \t]*\n?)+/i;

export async function printPaper(id = 'a4-preview-paper') {
  const el = document.getElementById(id);
  if (!el) return;

  const iframe = document.createElement('iframe');
  iframe.style.cssText = 'position:fixed;top:0;left:0;width:210mm;height:100vh;border:0;opacity:0;pointer-events:none;z-index:-9999;';
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument!;
  const win = iframe.contentWindow!;
  const inlineStyles = Array.from(document.querySelectorAll('style'))
    .map(n => n.outerHTML).join('\n');
  const stylesheetLinks = Array.from(document.querySelectorAll('link[rel="stylesheet"]')) as HTMLLinkElement[];

  doc.open();
  doc.write(`<!doctype html><html><head><meta charset="utf-8">${inlineStyles}
<meta id="mcq-print-style-anchor" />
<style>
  @page { size: A4 portrait; margin: 10mm 0; }
  html, body {
    margin: 0 !important;
    padding: 0 !important;
    background: #ffffff !important;
    width: 210mm !important;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  #${id} {
    transform: none !important;
    zoom: 1 !important;
    width: 210mm !important;
    max-width: 210mm !important;
    min-width: 210mm !important;
    min-height: 0 !important;
    margin: 0 auto !important;
    box-shadow: none !important;
  }
  .katex .hide-tail { overflow: hidden !important; }
  .katex svg { overflow: hidden !important; }
  .katex-display { overflow: visible !important; }
  .question-block { break-inside: avoid !important; page-break-inside: avoid !important; }
</style></head><body>${el.outerHTML}</body></html>`);
  doc.close();

  const waitWithTimeout = (promise: Promise<unknown>, ms: number) =>
    Promise.race([promise, new Promise<void>(resolve => setTimeout(resolve, ms))]);

  // Dynamically load each <link rel="stylesheet"> with onload + same-origin cssRules fallback so print never opens unstyled
  const anchorEl = doc.getElementById('mcq-print-style-anchor');
  const fallbackInjections: Array<() => void> = [];
  const linkPromises = stylesheetLinks.map(srcLink => new Promise<void>(resolve => {
    const href = srcLink.href || srcLink.getAttribute('href');
    if (!href) { resolve(); return; }
    const clonedLink = doc.createElement('link');
    clonedLink.rel = 'stylesheet';
    if (srcLink.crossOrigin) clonedLink.crossOrigin = srcLink.crossOrigin;
    if (srcLink.media) clonedLink.media = srcLink.media;

    let settled = false;
    const finish = () => { if (!settled) { settled = true; resolve(); } };
    const injectFallback = () => {
      if (!clonedLink.sheet) {
        try {
          if (srcLink.sheet?.cssRules) {
            const style = doc.createElement('style');
            style.textContent = Array.from(srcLink.sheet.cssRules).map(r => r.cssText).join('\n');
            if (anchorEl?.parentNode) anchorEl.parentNode.insertBefore(style, anchorEl);
            else doc.head.appendChild(style);
          }
        } catch {
          // Cross-origin stylesheet cannot read cssRules
        }
      }
    };
    fallbackInjections.push(injectFallback);

    clonedLink.onload = finish;
    clonedLink.onerror = () => { injectFallback(); finish(); };
    clonedLink.href = href;

    if (anchorEl?.parentNode) anchorEl.parentNode.insertBefore(clonedLink, anchorEl);
    else doc.head.appendChild(clonedLink);

    if (clonedLink.sheet) finish();
  }));

  await waitWithTimeout(Promise.all(linkPromises), 6000);
  fallbackInjections.forEach(fn => fn());

  // Wait for images (school logo + embedded diagrams) inside the print document
  const imgPromises = Array.from(doc.querySelectorAll('img')).map(img => new Promise<void>(resolve => {
    if (img.complete) {
      if (typeof img.decode === 'function') img.decode().then(resolve).catch(resolve);
      else resolve();
      return;
    }
    img.addEventListener('load', () => resolve(), { once: true });
    img.addEventListener('error', () => resolve(), { once: true });
  }));
  await waitWithTimeout(Promise.all(imgPromises), 4000);

  if (doc.fonts) {
    try {
      await waitWithTimeout(doc.fonts.ready, 3000);
    } catch {
      // fonts ready fallback
    }
  }

  // Let CSS layout & KaTeX settle for 2 frames before opening native print dialog
  await waitWithTimeout(new Promise<void>(resolve => {
    win.requestAnimationFrame(() => win.requestAnimationFrame(() => resolve()));
  }), 250);

  win.focus();
  win.print();
  setTimeout(() => iframe.remove(), 2500);
}

/**
 * formatMCQText
 * Formats question bank content so that:
 * 1. Options (A), (B), (C), (D) NEVER have empty lines between them.
 * 2. Between Question and Question (before a new question number like "14. "), there is ALWAYS exactly ONE empty line (\n\n).
 * 3. Multiple options written on the same line are cleanly split to individual lines.
 * 4. Lowercase or period-based option labels like (a), a., a), A. are normalized to (A).
 * 5. Simple math without $ is auto-wrapped without breaking KaTeX.
 */
export const formatMCQText = (rawText: string): string => {
  if (!rawText || !rawText.trim()) return rawText || '';

  // 1. Normalize line breaks
  let text = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  // 2. Break multiple options placed on a single line into separate lines without deleting any preceding character
  // Note: we capture charBefore to guarantee closing math signs ($) or text are NEVER eaten
  // IMPORTANT: NEVER match words ending in a., b., c., d. like "land. ", "food. ", "sound. ", "mind. "
  text = text.replace(/([^\n\s])\s+(\([B-Db-d]\))\s*/g, (match, charBefore, opt) => {
    const letter = opt.replace(/[\(\)\.\s]/g, '').toUpperCase();
    return `${charBefore}\n(${letter}) `;
  });
  text = text.replace(/([^\n\s])(?:\s{2,}|\t)([B-Db-d]\.)\s+/g, (match, charBefore, opt) => {
    if (/[a-zA-Z0-9]/.test(charBefore)) return match; // Belongs to an English word like "land."
    const letter = opt.replace(/[\.\s]/g, '').toUpperCase();
    return `${charBefore}\n(${letter}) `;
  });

  const lines = text.split('\n');
  const cleanedLines: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    let line = lines[i].trim();
    if (!line) continue; // Skip blank lines initially; spacing is controlled below

    // Standardize question numbers: "1) ", "1. ", "Q1. ", "Question 1: " -> "1. "
    line = line.replace(/^(?:Q(?:uestion)?\s*)?(\d+)[\.\:\)]\s*/i, '$1. ');

    // Standardize option prefixes: "(a)", "a.", "a)", "A.", "A)" -> "(A)"
    line = line.replace(/^\(?([a-dA-D])[\.\)]\s*/, (_, letter) => `(${letter.toUpperCase()}) `);

    // Auto-heal unclosed single dollars in this line so KaTeX doesn't fail
    const singleDollars = (line.replace(/\$\$[\s\S]*?\$\$/g, '').match(/(?<!\\)\$/g) || []).length;
    if (singleDollars % 2 !== 0) {
      line = line + '$';
    } else if (singleDollars === 0 && !/\\\(|\\\[/.test(line)) {
      // If an option contains raw LaTeX commands like \frac, \sqrt, \Delta, \ln without dollars or \(...\), auto-wrap in $
      if (/^\([A-D]\)\s+/.test(line) && /\\(?:frac|sqrt|Delta|pm|times|alpha|beta|theta|pi|le|ge|neq|ne|vec|hat|left|right|dots|ln|log|sin|cos|tan)/.test(line)) {
        line = line.replace(/^(\([A-D]\)\s+)(.+)$/, '$1$$$2$$');
      }
    }

    cleanedLines.push(line);
  }

  // 3. Reconstruct:
  // - Options and question body follow consecutively (0 blank lines)
  // - Between questions: exactly ONE blank line (\n\n)
  const resultLines: string[] = [];
  const isQuestionStart = (str: string) => /^\d+\.\s+/.test(str);

  for (let i = 0; i < cleanedLines.length; i++) {
    const line = cleanedLines[i];

    if (isQuestionStart(line)) {
      if (resultLines.length > 0) {
        resultLines.push(''); // Guarantee exactly 1 empty line before this question
      }
      resultLines.push(line);
    } else {
      resultLines.push(line);
    }
  }

  return resultLines.join('\n');
};

export const MCQPaperGeneratorPage = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const paperId = searchParams.get('id');
  const returnToPath =
    searchParams.get('returnTo') ||
    (searchParams.get('fromBank') === 'true' ? '/competitive-exams/question-bank' : '/question-bank');
  const [isSaving, setIsSaving] = useState(false);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);
  const [zoomLevel, setZoomLevel] = useState<number>(() => {
    if (typeof window !== 'undefined' && window.innerWidth <= 768) {
      return 0.52;
    }
    return 0.85;
  });
  const [leftWidth, setLeftWidth] = useState(50);

  // Paper Settings State (synced with URL ?view=settings for dedicated full-width page navigation)
  const isSettingsOpen = searchParams.get('view') === 'settings';
  const openSettingsPage = () => {
    const next = new URLSearchParams(searchParams);
    next.set('view', 'settings');
    setSearchParams(next);
  };
  const closeSettingsPage = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('view');
    setSearchParams(next);
  };
  const [isLatexHelpOpen, setIsLatexHelpOpen] = useState(false);
  const [isImageSizeModalOpen, setIsImageSizeModalOpen] = useState(false);
  const [isOptionLayoutModalOpen, setIsOptionLayoutModalOpen] = useState(false);
  const [optionLayoutSearch, setOptionLayoutSearch] = useState('');
  const [optionLayoutFilter, setOptionLayoutFilter] = useState<'all' | 'custom'>('all');
  const [isShuffleModalOpen, setIsShuffleModalOpen] = useState(false);
  const [shuffleTargets, setShuffleTargets] = useState<Record<string, boolean>>({});
  const isDemoSandbox = String(getSchoolBranding().schoolCode || '').toUpperCase() === 'DEMO';

  const [examName, setExamName] = useState<string>(() =>
    isDemoSandbox ? 'IIT-JEE & FOUNDATION GRAND TEST (75 MARKS)' : localStorage.getItem('mcq_exam_name') || 'GRAND TEST'
  );
  const [examClass, setExamClass] = useState<string>(() => localStorage.getItem('mcq_exam_class') || '10th Class');
  const [headerSubject, setHeaderSubject] = useState<string>(() => localStorage.getItem('mcq_exam_header_subject') || '');
  const [customSubjectInput, setCustomSubjectInput] = useState<string>('');
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>(() => {
    if (isDemoSandbox) return DEMO_MPC_75_SUBJECTS;
    try {
      const stored = localStorage.getItem('mcq_exam_subjects');
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });
  const [examDate, setExamDate] = useState<string>(() => localStorage.getItem('mcq_exam_date') || '');
  const [maxMarks, setMaxMarks] = useState<string>(() =>
    isDemoSandbox ? '75' : localStorage.getItem('mcq_exam_max_marks') || '100'
  );
  const [time, setTime] = useState<string>(() =>
    isDemoSandbox ? '90 Mins' : localStorage.getItem('mcq_exam_marks') || '3 Hours'
  );
  const [instructions, setInstructions] = useState<string>(() =>
    localStorage.getItem('mcq_exam_instructions') || 'Answer all questions.\nEach question carries equal marks.\nRead questions carefully before answering.'
  );

  const [fontSize, setFontSize] = useState<string>(() => localStorage.getItem('mcq_exam_font_size') || 'medium');
  const [questionSpacing, setQuestionSpacing] = useState<string>(() => localStorage.getItem('mcq_exam_spacing') || 'normal');
  const [showPaperHeader, setShowPaperHeader] = useState<boolean>(() => localStorage.getItem('mcq_exam_show_header') !== 'false');

  // Customizable School Header & Logo (per-paper when paperId is set; scratch defaults otherwise)
  const mcqBranding = getSchoolBranding();
  const DEFAULT_SCHOOL_NAME = mcqBranding.schoolName;
  const DEFAULT_SCHOOL_SUBTITLE = mcqBranding.tagline;
  const DEFAULT_SCHOOL_ADDRESS = mcqBranding.address;

  const [schoolName, setSchoolName] = useState<string>(() =>
    !paperId ? (localStorage.getItem('mcq_draft_school_name_v2') ?? DEFAULT_SCHOOL_NAME) : DEFAULT_SCHOOL_NAME
  );
  const [schoolSubtitle, setSchoolSubtitle] = useState<string>(() =>
    !paperId ? (localStorage.getItem('mcq_draft_school_subtitle_v2') ?? DEFAULT_SCHOOL_SUBTITLE) : DEFAULT_SCHOOL_SUBTITLE
  );
  const [schoolAddress, setSchoolAddress] = useState<string>(() =>
    !paperId ? (localStorage.getItem('mcq_draft_school_address_v2') ?? DEFAULT_SCHOOL_ADDRESS) : DEFAULT_SCHOOL_ADDRESS
  );
  const [logoBase64, setLogoBase64] = useState<string>(() =>
    !paperId ? (localStorage.getItem('jy_school_logo') || '') : ''
  );

  // Purge stale pre-isolation global school header keys once so cached edits never leak into other papers
  useEffect(() => {
    localStorage.removeItem('mcq_school_name');
    localStorage.removeItem('mcq_school_subtitle');
    localStorage.removeItem('mcq_school_address');
  }, []);
  const [headerTextScale, setHeaderTextScale] = useState<number>(() => !paperId ? (Number(localStorage.getItem('mcq_draft_header_text_scale')) || 100) : 100);
  const [headerLogoSize, setHeaderLogoSize] = useState<number>(() => !paperId ? (Number(localStorage.getItem('mcq_draft_header_logo_size')) || 78) : 78);
  const [headerMode, setHeaderMode] = useState<'standard' | 'banner'>(() => !paperId && localStorage.getItem('mcq_draft_header_mode') === 'banner' ? 'banner' : 'standard');
  const [headerBannerBase64, setHeaderBannerBase64] = useState<string>(() => !paperId ? (localStorage.getItem('mcq_draft_header_banner') || '') : '');
  const [bannerShowMetaRow, setBannerShowMetaRow] = useState<boolean>(() => !paperId ? localStorage.getItem('mcq_draft_banner_meta') === 'true' : false);
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const schoolLogoInputRef = useRef<HTMLInputElement>(null);

  const handleHeaderBannerUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload a valid banner image (PNG, JPG, WebP, or SVG).');
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      toast.error('Banner image must be under 8MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      if (file.type === 'image/svg+xml') {
        setHeaderBannerBase64(result);
        setHeaderMode('banner');
        if (!paperId) {
          localStorage.setItem('mcq_draft_header_banner', result);
          localStorage.setItem('mcq_draft_header_mode', 'banner');
        }
        toast.success('Full-width header banner uploaded!');
        return;
      }
      const img = new Image();
      img.onload = () => {
        const maxW = 1400;
        const scale = Math.min(1, maxW / (img.width || maxW));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        const out = ctx
          ? (ctx.fillStyle = '#FFFFFF', ctx.fillRect(0, 0, canvas.width, canvas.height), ctx.drawImage(img, 0, 0, canvas.width, canvas.height), canvas.toDataURL('image/jpeg', 0.9))
          : result;
        setHeaderBannerBase64(out);
        setHeaderMode('banner');
        if (!paperId) {
          localStorage.setItem('mcq_draft_header_banner', out);
          localStorage.setItem('mcq_draft_header_mode', 'banner');
        }
        toast.success(paperId ? 'Banner set for this paper. Click Save to keep.' : 'Full-width header banner uploaded!');
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSchoolLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      toast.error('Please upload a valid image file (PNG, JPG, WebP, or SVG).');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Logo image must be under 5MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) return;
      if (file.type === 'image/svg+xml') {
        setLogoBase64(result);
        if (!paperId) localStorage.setItem('jy_school_logo', result);
        toast.success(paperId ? 'Logo set for this paper. Click Save to keep.' : 'School logo updated!');
        return;
      }
      const img = new Image();
      img.onload = () => {
        const maxSide = 260;
        const scale = Math.min(1, maxSide / Math.max(img.width || 1, img.height || 1));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const compressed = canvas.toDataURL('image/png');
          setLogoBase64(compressed);
          if (!paperId) localStorage.setItem('jy_school_logo', compressed);
        } else {
          setLogoBase64(result);
          if (!paperId) localStorage.setItem('jy_school_logo', result);
        }
        toast.success(paperId ? 'Logo set for this paper. Click Save to keep.' : 'School logo uploaded!');
      };
      img.onerror = () => {
        setLogoBase64(result);
        if (!paperId) localStorage.setItem('jy_school_logo', result);
        toast.success(paperId ? 'Logo set for this paper. Click Save to keep.' : 'School logo uploaded!');
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleResetSchoolLogo = () => {
    setLogoBase64('');
    if (!paperId) localStorage.removeItem('jy_school_logo');
    toast.success(paperId ? 'Restored default logo for this paper.' : 'Restored default school logo.');
  };

  const handleResetSchoolHeaderText = () => {
    setSchoolName(DEFAULT_SCHOOL_NAME);
    setSchoolSubtitle(DEFAULT_SCHOOL_SUBTITLE);
    setSchoolAddress(DEFAULT_SCHOOL_ADDRESS);
    if (!paperId) {
      localStorage.setItem('mcq_draft_school_name_v2', DEFAULT_SCHOOL_NAME);
      localStorage.setItem('mcq_draft_school_subtitle_v2', DEFAULT_SCHOOL_SUBTITLE);
      localStorage.setItem('mcq_draft_school_address_v2', DEFAULT_SCHOOL_ADDRESS);
    }
    setHeaderTextScale(100);
    setHeaderLogoSize(78);
    if (!paperId) {
      localStorage.setItem('mcq_draft_header_text_scale', '100');
      localStorage.setItem('mcq_draft_header_logo_size', '78');
    }
    toast.success('Restored default school header details.');
  };

  // AI Modal State
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [aiSourceType, setAiSourceType] = useState('text');
  const [aiInput, setAiInput] = useState('');
  const [aiInstructions, setAiInstructions] = useState('Generate MCQ questions');
  const [aiImageBase64, setAiImageBase64] = useState<string>('');
  const [aiImageMimeType, setAiImageMimeType] = useState<string>('');

  // Import from Bank Modal State
  const [isBankModalOpen, setIsBankModalOpen] = useState(false);
  const [bankQuestions, setBankQuestions] = useState<any[]>([]);
  const [bankLoading, setBankLoading] = useState(false);
  const [bankFilters, setBankFilters] = useState({ classId: '', subjectId: '', difficulty: '', chapterName: '' });
  const [bankSelectedIds, setBankSelectedIds] = useState<Set<string>>(new Set());
  const [bankClasses, setBankClasses] = useState<any[]>([]);
  const [bankSubjects, setBankSubjects] = useState<any[]>([]);
  const [answerKeys, setAnswerKeys] = useState<Record<string, Record<string, string>>>({});
  const [isAnswerKeyModalOpen, setIsAnswerKeyModalOpen] = useState(false);
  const [isAiSolving, setIsAiSolving] = useState(false);

  useEffect(() => {
    if (isBankModalOpen && bankClasses.length === 0) {
      Promise.all([
        api.get('/api/classes?limit=5000'),
        api.get('/api/subjects?limit=5000')
      ]).then(([clsRes, subRes]) => {
        const allC = clsRes.data?.data || [];
        const uniqueClasses: any[] = [];
        const seen = new Set();
        for (const c of allC) {
          if (!seen.has(c.name)) {
            seen.add(c.name);
            uniqueClasses.push(c);
          }
        }
        setBankClasses(uniqueClasses);
        setBankSubjects(subRes.data?.data || []);
      }).catch(console.error);
    }
  }, [isBankModalOpen]);

  useEffect(() => {
    if (!isBankModalOpen) return;
    setBankLoading(true);
    const params = new URLSearchParams();
    if (bankFilters.classId) params.append('classId', bankFilters.classId);
    if (bankFilters.subjectId) params.append('subjectId', bankFilters.subjectId);
    if (bankFilters.difficulty) params.append('difficulty', bankFilters.difficulty);

    api.get(`/api/master-questions?${params.toString()}`)
      .then(res => setBankQuestions(res.data?.data || []))
      .catch(console.error)
      .finally(() => setBankLoading(false));
  }, [isBankModalOpen, bankFilters]);

  const toggleBankSelection = (id: string) => {
    setBankSelectedIds(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) newSet.delete(id);
      else newSet.add(id);
      return newSet;
    });
  };

  const handleImportSelected = () => {
    const selected = bankQuestions.filter(q => bankSelectedIds.has(q.id));
    if (selected.length === 0) {
      toast.error('No questions selected');
      return;
    }

    let generatedText = '\n\n';
    const currentContent = subjectContents[activeSubjectTab] || '';
    const lines = currentContent.split('\n');
    let maxQ = 0;
    for (const line of lines) {
      const match = line.match(/^(\d+)\.\s/);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num > maxQ) maxQ = num;
      }
    }

    const newAnswers = { ...(answerKeys[activeSubjectTab] || {}) };

    selected.forEach((q, i) => {
      const qNum = maxQ + i + 1;
      generatedText += `${qNum}. ${(q.questionText || '').trim()}\n`;
      if (q.imageUrl) {
        generatedText += `[IMAGE:${q.imageUrl}]\n`;
      }
      try {
        const opts = JSON.parse(q.options || '[]');
        opts.forEach((opt: string, idx: number) => {
          generatedText += `(${String.fromCharCode(65 + idx)}) ${(opt || '').trim()}\n`;
        });
      } catch (e) { }
      generatedText += '\n';

      let correctLetter = '?';
      try {
        const opts = JSON.parse(q.options || '[]');
        const cIndex = opts.findIndex((o: string) => o === q.correctAnswer);
        if (cIndex !== -1) {
          correctLetter = String.fromCharCode(65 + cIndex);
        }
      } catch (e) { }
      newAnswers[qNum.toString()] = correctLetter;
    });

    setSubjectContents(prev => ({
      ...prev,
      [activeSubjectTab]: formatMCQText((prev[activeSubjectTab] || '').trim() + generatedText)
    }));
    setAnswerKeys(prev => ({ ...prev, [activeSubjectTab]: newAnswers }));

    setIsBankModalOpen(false);
    setBankSelectedIds(new Set());
    toast.success(`Imported ${selected.length} questions from Master Bank!`);
  };

  // Settings State
  const [activeAiModel, setActiveAiModel] = useState(localStorage.getItem('jy_active_ai_model') || 'gemini');
  const [geminiApiKey, setGeminiApiKey] = useState(localStorage.getItem('jy_gemini_api_key') || '');
  const [claudeApiKey, setClaudeApiKey] = useState(localStorage.getItem('jy_claude_api_key') || '');
  const [chatgptApiKey, setChatgptApiKey] = useState(localStorage.getItem('jy_chatgpt_api_key') || '');
  const [openRouterApiKey, setOpenRouterApiKey] = useState(localStorage.getItem('jy_openrouter_api_key') || '');
  const [deepseekApiKey, setDeepseekApiKey] = useState<string>(() => localStorage.getItem('jy_deepseek_api_key') || '');

  // Editor State
  const [subjectContents, setSubjectContents] = useState<Record<string, string>>(() => {
    if (isDemoSandbox) {
      return { ...DEMO_MPC_75_PAPER };
    }
    try {
      const stored = localStorage.getItem('mcq_exam_subjects');
      const parsed = stored ? JSON.parse(stored) : [];
      const firstSubj = Array.isArray(parsed) && parsed.length > 0 ? parsed[0] : 'Maths';
      return {
        [firstSubj]: '1. What is 25% of 200?\n(A) 25\n(B) 50\n(C) 75\n(D) 100\n\n2. Solve for x: $2x + 5 = 15$\n(A) 2\n(B) 4\n(C) 5\n(D) 10\n\n3. The perimeter of a rectangle is 40 cm. If its length is 12 cm, what is its breadth?\n(A) 8 cm\n(B) 10 cm\n(C) 12 cm\n(D) 16 cm'
      };
    } catch {
      return {
        'Maths': '1. What is 25% of 200?\n(A) 25\n(B) 50\n(C) 75\n(D) 100\n\n2. Solve for x: $2x + 5 = 15$\n(A) 2\n(B) 4\n(C) 5\n(D) 10\n\n3. The perimeter of a rectangle is 40 cm. If its length is 12 cm, what is its breadth?\n(A) 8 cm\n(B) 10 cm\n(C) 12 cm\n(D) 16 cm'
      };
    }
  });
  const [activeSubjectTab, setActiveSubjectTab] = useState<string>(() => {
    if (isDemoSandbox) return 'Maths';
    try {
      const stored = localStorage.getItem('mcq_exam_subjects');
      const parsed = stored ? JSON.parse(stored) : [];
      return Array.isArray(parsed) && parsed.length > 0 ? parsed[0] : 'Maths';
    } catch {
      return 'Maths';
    }
  });
  const [previewSubjectFilter, setPreviewSubjectFilter] = useState<'all' | string>('all');
  const [isGenerating, setIsGenerating] = useState(false);
  const [mobileTab, setMobileTab] = useState<'editor' | 'preview'>('editor');
  const containerRef = React.useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Helper to extract questions from active text
  const getQuestionsInActiveSubject = () => {
    const text = subjectContents[activeSubjectTab] || '';
    const matches = Array.from(text.matchAll(/(?:^|\n)(\d+)\.\s+/g));
    const nums = matches.map(m => parseInt(m[1], 10));
    return Array.from(new Set(nums)).sort((a, b) => a - b);
  };

  const availableQuestions = getQuestionsInActiveSubject();

  type OptionLayoutChoice = 'auto' | '1x4' | '1x3' | '2x2' | '1x1';

  const stripOptionLayoutTags = (segmentRaw: string): { cleanedBody: string; trailingWS: string } => {
    const trailingWsMatch = segmentRaw.match(/\s*$/);
    const trailingWS = trailingWsMatch ? trailingWsMatch[0] : '';
    const rawBody = segmentRaw.slice(0, segmentRaw.length - trailingWS.length);
    const cleanedBody = rawBody
      .replace(/^[ \t]*\[(?:LAYOUT:)?(?:1x4|1\*4|4cols?|1x3|1\*3|3cols?|horizontal|2x2|2\*2|2cols?|1x1|1\*1|4x1|4\*1|vertical|1col)\][ \t]*\r?\n?/gim, '')
      .replace(/[ \t]*\[(?:LAYOUT:)?(?:1x4|1\*4|4cols?|1x3|1\*3|3cols?|horizontal|2x2|2\*2|2cols?|1x1|1\*1|4x1|4\*1|vertical|1col)\]/gi, '')
      .trimEnd();
    return { cleanedBody, trailingWS };
  };

  const detectSegmentOptionLayout = (segmentRaw: string): OptionLayoutChoice => {
    const tagMatches = Array.from(
      segmentRaw.matchAll(/\[(?:LAYOUT:)?(1x4|1\*4|4cols?|1x3|1\*3|3cols?|horizontal|2x2|2\*2|2cols?|1x1|1\*1|4x1|4\*1|vertical|1col)\]/gi),
    );
    if (tagMatches.length === 0) return 'auto';
    const lastVal = tagMatches[tagMatches.length - 1][1].toLowerCase().replace('*', 'x');
    if (lastVal === '1x4' || lastVal.startsWith('4col') || lastVal === 'horizontal') return '1x4';
    if (lastVal === '1x3' || lastVal.startsWith('3col')) return '1x3';
    if (lastVal === '2x2' || lastVal.startsWith('2col')) return '2x2';
    if (lastVal === '1x1' || lastVal === '4x1' || lastVal.startsWith('1col') || lastVal === 'vertical') return '1x1';
    return 'auto';
  };

  const splitQuestionSegmentsForLayout = (rawText: string) => {
    const normalized = rawText.replace(/\r\n/g, '\n');
    const lines = normalized.split('\n');
    const rawChunks: string[] = [];
    let currentLines: string[] = [];

    const hasOptionsSet = (txt: string) =>
      /(?:^|\n|\s{2,}|\t)\s*\([Aa]\)/.test(txt) &&
      /(?:^|\n|\s{2,}|\t)\s*\([Bb]\)/.test(txt) &&
      /(?:^|\n|\s{2,}|\t)\s*\([Cc]\)/.test(txt);

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const isQStart = /^\s*\d+\.\s+\S/.test(line);
      if (isQStart && currentLines.length > 0) {
        const currentJoined = currentLines.join('\n');
        const prevWasBlank = currentLines[currentLines.length - 1].trim() === '';
        const currentStartedWithQ = /^\s*\d+\.\s+\S/.test(currentLines.find((l) => l.trim() !== '') || '');
        if (prevWasBlank || hasOptionsSet(currentJoined) || !currentStartedWithQ) {
          rawChunks.push(currentJoined);
          currentLines = [line];
          continue;
        }
      }
      currentLines.push(line);
    }
    if (currentLines.length > 0) {
      rawChunks.push(currentLines.join('\n'));
    }

    return rawChunks.map((chunk, idx) => {
      const nonPipe = chunk
        .split('\n')
        .filter((l) => !l.includes('|'))
        .join('\n');
      const isMcq = hasOptionsSet(nonPipe);
      const qNumMatch = chunk.match(/^\s*(\d+)\.\s+/);
      const qNum = qNumMatch ? qNumMatch[1] : String(idx + 1);
      const layout = detectSegmentOptionLayout(chunk);

      const { cleanedBody } = stripOptionLayoutTags(chunk);
      const splitOptMatch = cleanedBody.match(/(?:^|\n|\s{2,}|\t)\s*\([Aa]\)/);
      const splitIdx = splitOptMatch && splitOptMatch.index !== undefined
        ? splitOptMatch.index + splitOptMatch[0].indexOf('(')
        : -1;
      const stemRaw = splitIdx >= 0 ? cleanedBody.slice(0, splitIdx) : cleanedBody;
      const optsRaw = splitIdx >= 0 ? cleanedBody.slice(splitIdx) : '';

      const questionPreview = stemRaw
        .replace(/^\s*\d+\.\s+/, '')
        .replace(/\[IMAGE:[^\]]+\]/gi, '[Image]')
        .replace(/\s+/g, ' ')
        .trim();
      const optionsPreview = optsRaw.replace(/\s+/g, ' ').trim();

      return {
        index: idx,
        raw: chunk,
        isMcq,
        qNum,
        questionPreview,
        optionsPreview,
        layout,
      };
    });
  };

  const optionLayoutSegments = splitQuestionSegmentsForLayout(subjectContents[activeSubjectTab] || '');
  const mcqLayoutItems = optionLayoutSegments.filter((s) => s.isMcq);
  const customLayoutCount = mcqLayoutItems.filter((s) => s.layout !== 'auto').length;

  const applyOptionLayoutToSegment = (segmentRaw: string, layout: OptionLayoutChoice): string => {
    const { cleanedBody, trailingWS } = stripOptionLayoutTags(segmentRaw);
    if (layout === 'auto') {
      return `${cleanedBody}${trailingWS}`;
    }
    return `${cleanedBody}\n[${layout}]${trailingWS}`;
  };

  const handleSetQuestionOptionLayout = (segmentIndex: number, layout: OptionLayoutChoice) => {
    const nextChunks = optionLayoutSegments.map((seg, idx) =>
      idx === segmentIndex ? applyOptionLayoutToSegment(seg.raw, layout) : seg.raw,
    );
    setSubjectContents((prev) => ({
      ...prev,
      [activeSubjectTab]: nextChunks.join('\n'),
    }));
  };

  const handleSetAllQuestionOptionLayouts = (layout: OptionLayoutChoice) => {
    const nextChunks = optionLayoutSegments.map((seg) =>
      seg.isMcq ? applyOptionLayoutToSegment(seg.raw, layout) : seg.raw,
    );
    setSubjectContents((prev) => ({
      ...prev,
      [activeSubjectTab]: nextChunks.join('\n'),
    }));
    const labelMap: Record<OptionLayoutChoice, string> = {
      auto: 'Auto (Smart Fit)',
      '1x4': '1x4 (Single Row)',
      '1x3': '1x3 (3 Columns)',
      '2x2': '2x2 (Two Rows)',
      '1x1': '1x1 (Vertical)',
    };
    toast.success(`All ${mcqLayoutItems.length} MCQs set to ${labelMap[layout]}!`);
  };

  // ---------- Subject-wise Question Shuffle ----------
  const shuffleArray = <T,>(items: T[]): T[] => {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };

  // Split one subject's raw text into blocks. A new block starts at every numbered question line
  // (same rule as the live preview), so passages, section headers and "Answer any 4" notes stay
  // in place while only real questions are re-ordered.
  const splitSubjectIntoBlocks = (rawText: string): string[] => {
    const normalized = rawText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const blocks: string[] = [];
    let current: string[] = [];

    normalized.split('\n').forEach((line) => {
      if (isMcqQuestionStartLine(line) && current.some((l) => l.trim() !== '')) {
        blocks.push(current.join('\n'));
        current = [line];
        return;
      }
      current.push(line);
    });
    if (current.some((l) => l.trim() !== '')) blocks.push(current.join('\n'));
    return blocks;
  };

  // Returns null for non-question blocks (passage, section header, instruction note)
  const parseNumberedBlock = (block: string) => {
    let rest = block.trim();
    let leadTags = '';
    const tagMatch = rest.match(MCQ_LEADING_LAYOUT_TAG_RE);
    if (tagMatch) {
      leadTags = tagMatch[0].trim();
      rest = rest.slice(tagMatch[0].length).trim();
    }
    if (/^\(?[A-Da-d][.)]\s/.test(rest)) return null; // an option line is never a question start
    const numMatch = rest.match(/^(\d+|[IVXLCDM]+)[.)]\s+/i);
    if (!numMatch) return null;
    return { body: rest.slice(numMatch[0].length).trim(), leadTags, number: numMatch[1] };
  };

  const countQuestionsInSubject = (subject: string): number =>
    splitSubjectIntoBlocks(subjectContents[subject] || '').filter((block) => parseNumberedBlock(block) !== null).length;

  // Shuffle the question order of ONE subject and re-number 1..N. Only the leading question number
  // and the block position change — stem, options (A)-(D), LaTeX, [IMAGE:] and [LAYOUT:] tags all
  // travel with their own question, so the A4 print output stays identical except for the order.
  const shuffleSubjectQuestions = (subject: string): { total: number; shuffled: boolean } => {
    const blocks = splitSubjectIntoBlocks(subjectContents[subject] || '');
    const parsed = blocks.map((block) => parseNumberedBlock(block));
    const questionSlots: number[] = [];
    parsed.forEach((info, idx) => { if (info) questionSlots.push(idx); });

    if (questionSlots.length < 2) return { total: questionSlots.length, shuffled: false };
    const numericStarts = questionSlots.map((idx) => parseInt(parsed[idx]!.number, 10)).filter((n) => !Number.isNaN(n) && n > 0);
    const startNumber = numericStarts.length > 0 ? Math.min(...numericStarts) : 1;

    const shuffledSlots = shuffleArray(questionSlots);
    const oldKeys = answerKeys[subject] || {};
    const nextKeys: Record<string, string> = {};
    const nextBlocks = [...blocks];

    questionSlots.forEach((slotIdx, order) => {
      const sourceIdx = shuffledSlots[order];
      const source = parsed[sourceIdx]!;
      const oldKey = oldKeys[source.number] ?? oldKeys[String(sourceIdx + 1)];
      if (oldKey) nextKeys[String(startNumber + order)] = oldKey;
      nextBlocks[slotIdx] = `${startNumber + order}. ${source.body}${source.leadTags ? `\n${source.leadTags}` : ''}`;
    });

    setSubjectContents((prev) => ({
      ...prev,
      [subject]: nextBlocks.map((block) => block.trim()).join('\n\n'),
    }));
    if (Object.keys(nextKeys).length > 0) {
      setAnswerKeys((prev) => ({ ...prev, [subject]: nextKeys }));
    }
    return { total: questionSlots.length, shuffled: true };
  };

  const openShuffleModal = () => {
    const list = selectedSubjects.length > 0 ? selectedSubjects : [activeSubjectTab];
    const initialTarget = list.includes(activeSubjectTab) ? activeSubjectTab : list[0];
    const targets: Record<string, boolean> = {};
    list.forEach((subj) => { targets[subj] = subj === initialTarget; });
    setShuffleTargets(targets);
    setIsShuffleModalOpen(true);
  };

  const handleApplyShuffle = () => {
    const chosen = Object.keys(shuffleTargets).filter((subj) => shuffleTargets[subj]);
    if (chosen.length === 0) {
      toast.error('Select at least one subject to shuffle');
      return;
    }

    let totalQuestions = 0;
    const done: string[] = [];
    const skipped: string[] = [];
    chosen.forEach((subj) => {
      const result = shuffleSubjectQuestions(subj);
      if (result.shuffled) {
        done.push(subj);
        totalQuestions += result.total;
      } else {
        skipped.push(subj);
      }
    });

    if (done.length === 0) {
      toast.error('A subject needs at least 2 numbered questions to shuffle');
      return;
    }

    setIsShuffleModalOpen(false);
    toast.success(`Shuffled ${totalQuestions} questions in ${done.join(', ')}!`);
    if (skipped.length > 0) {
      toast(`Skipped (less than 2 questions): ${skipped.join(', ')}`, { icon: 'ℹ️' });
    }
  };

  // Helper to parse image parameters (size & alignment)
  const parseImageParams = (fullMatch: string) => {
    const clean = fullMatch.replace(/^\[IMAGE:/, '').replace(/\]$/, '').trim();
    const parts = clean.split(/[|:,]/).map(s => s.trim());
    let size = 'medium';
    let align = 'center';

    for (let i = 1; i < parts.length; i++) {
      const p = parts[i].toLowerCase();
      if (['small', 'medium', 'large', 'full', 'xlarge', 's', 'm', 'l', 'xl'].includes(p) || p.endsWith('px') || p.endsWith('%') || p.startsWith('w=') || p.startsWith('h=')) {
        size = parts[i];
      } else if (['left', 'center', 'right', 'float-right', 'float-left'].includes(p)) {
        align = p;
      }
    }
    return { size, align };
  };

  // Helper to get all inline images in active subject
  const getActiveSubjectImages = () => {
    const activeText = subjectContents[activeSubjectTab] || '';
    return Array.from(activeText.matchAll(/\[IMAGE:([a-zA-Z0-9_\-\.\/]+)(?:\|([^\]]+))?\]/g)).map(m => {
      const parsed = parseImageParams(m[0]);
      return {
        fullMatch: m[0],
        id: m[1],
        size: parsed.size,
        align: parsed.align
      };
    });
  };

  const activeImages = getActiveSubjectImages();

  // Helper to update image tag with new size or alignment
  const updateImageTag = (fullMatch: string, id: string, updates: { size?: string; align?: string }) => {
    const clean = fullMatch.replace(/^\[IMAGE:/, '').replace(/\]$/, '').trim();
    const parts = clean.split(/[|:,]/).map(s => s.trim());
    let size = '';
    let align = '';

    for (let i = 1; i < parts.length; i++) {
      const p = parts[i].toLowerCase();
      if (['small', 'medium', 'large', 'full', 'xlarge', 's', 'm', 'l', 'xl'].includes(p) || p.endsWith('px') || p.endsWith('%') || p.startsWith('w=') || p.startsWith('h=')) {
        size = parts[i];
      } else if (['left', 'center', 'right', 'float-right', 'float-left'].includes(p)) {
        align = p;
      }
    }

    if (updates.size !== undefined) {
      size = updates.size === 'medium' ? '' : updates.size;
    }
    if (updates.align !== undefined) {
      align = updates.align === 'center' ? '' : updates.align;
    }

    const newParams = [id];
    if (size) newParams.push(size);
    if (align) newParams.push(align);

    const replacement = `[IMAGE:${newParams.join('|')}]`;
    const text = subjectContents[activeSubjectTab] || '';
    const newContent = text.replace(fullMatch, replacement);
    setSubjectContents(prev => ({ ...prev, [activeSubjectTab]: newContent }));
    return replacement;
  };

  // Helper to move an image tag to under a specific question
  const moveImageToQuestion = (imgMatch: string, targetQNum: number | 'top' | 'bottom') => {
    let text = subjectContents[activeSubjectTab] || '';
    if (!text.includes(imgMatch)) return;

    // Remove the image tag from current text
    text = text.replace(imgMatch, '').replace(/\n{3,}/g, '\n\n').trim();

    if (targetQNum === 'top') {
      text = `${imgMatch}\n\n${text}`;
    } else if (targetQNum === 'bottom') {
      text = `${text}\n\n${imgMatch}`;
    } else {
      // Find question regex e.g. "32. "
      const qRegex = new RegExp(`(^|\\n)(${targetQNum}\\.\\s+[\\s\\S]*?)(?=(?:\\n\\d+\\.\\s+)|$)`, 'i');
      const match = text.match(qRegex);
      if (match) {
        const fullQBlock = match[0];
        const replacement = `${fullQBlock.trim()}\n${imgMatch}\n`;
        text = text.replace(fullQBlock, replacement);
      } else {
        text = `${text}\n\n${imgMatch}`;
      }
    }

    setSubjectContents(prev => ({
      ...prev,
      [activeSubjectTab]: text
    }));
  };

  // Helper to shift image up or down relative to questions
  const shiftImagePosition = (imgMatch: string, direction: 'up' | 'down') => {
    const text = subjectContents[activeSubjectTab] || '';
    const imgIndex = text.indexOf(imgMatch);
    if (imgIndex === -1) return;

    const questions = getQuestionsInActiveSubject();
    if (questions.length === 0) return;

    const textBefore = text.substring(0, imgIndex);
    const beforeMatches = Array.from(textBefore.matchAll(/(?:^|\n)(\d+)\.\s+/g));
    const lastQBefore = beforeMatches.length > 0 ? parseInt(beforeMatches[beforeMatches.length - 1][1], 10) : null;

    if (direction === 'up') {
      if (lastQBefore === null) return;
      const prevQIdx = questions.indexOf(lastQBefore);
      if (prevQIdx > 0) {
        moveImageToQuestion(imgMatch, questions[prevQIdx - 1]);
        toast.success(`Image moved up to Question ${questions[prevQIdx - 1]} !`);
      } else {
        moveImageToQuestion(imgMatch, 'top');
        toast.success('Image moved to top of paper!');
      }
    } else {
      if (lastQBefore === null) {
        if (questions.length > 0) {
          moveImageToQuestion(imgMatch, questions[0]);
          toast.success(`Image moved to Question ${questions[0]} !`);
        }
        return;
      }
      const nextQIdx = questions.indexOf(lastQBefore) + 1;
      if (nextQIdx < questions.length) {
        moveImageToQuestion(imgMatch, questions[nextQIdx]);
        toast.success(`Image moved down to Question ${questions[nextQIdx]} !`);
      } else {
        moveImageToQuestion(imgMatch, 'bottom');
        toast.success('Image moved to end of paper!');
      }
    }
  };

  // Helper to convert inline image to free-floating on paper
  const convertToFreeFloating = (fullMatch: string, id: string) => {
    const imgData = inlineImages[id];
    const src = typeof imgData === 'string' ? imgData : (imgData ? imgData.dataUrl : id);

    const text = (subjectContents[activeSubjectTab] || '').replace(fullMatch, '').replace(/\n{3,}/g, '\n\n').trim();
    setSubjectContents(prev => ({ ...prev, [activeSubjectTab]: text }));

    setInlineImages(prev => ({
      ...prev,
      [id]: {
        dataUrl: src,
        x: 100,
        y: 280,
        width: 320,
        height: 220
      }
    }));
    toast.success(`Image[${id}] converted to Free Drag! You can now drag it anywhere on the preview paper.`);
  };

  // Helper to convert free-floating image back to inline text
  const convertToInline = (id: string) => {
    const imgData = inlineImages[id];
    const src = typeof imgData === 'string' ? imgData : (imgData ? imgData.dataUrl : id);

    setInlineImages(prev => ({
      ...prev,
      [id]: src
    }));

    const textToInsert = `\n[IMAGE:${id}]\n`;
    setSubjectContents(prev => ({
      ...prev,
      [activeSubjectTab]: (prev[activeSubjectTab] || '').trim() + '\n' + textToInsert
    }));
    toast.success(`Image[${id}] placed back as inline in text!`);
  };

  // Inline Images State: { id: FloatingImage | string }
  const [inlineImages, setInlineImages] = useState<Record<string, FloatingImage | string>>({});
  const imageInputRef = useRef<HTMLInputElement>(null);

  const generateImageId = () => Math.random().toString(36).substring(2, 8);

  const uploadImageToServer = async (fileOrBlob: Blob): Promise<string | null> => {
    try {
      const formData = new FormData();
      formData.append('image', fileOrBlob, 'paper_image.png');
      const res = await api.post('/api/questions/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      if (res.data?.imageUrl) {
        return res.data.imageUrl;
      }
    } catch (err) {
      console.warn('Server image upload failed, falling back to base64', err);
    }
    return null;
  };

  const insertImageAtCursor = (dataUrl: string) => {
    const id = generateImageId();
    setInlineImages(prev => ({
      ...prev,
      [id]: dataUrl
    }));

    const textToInsert = `\n[IMAGE:${id}]\n`;
    const textarea = textareaRef.current;

    if (textarea) {
      const startPos = textarea.selectionStart;
      const endPos = textarea.selectionEnd;
      const text = subjectContents[activeSubjectTab] || '';

      const newText = text.substring(0, startPos) + textToInsert + text.substring(endPos);

      setSubjectContents(prev => ({
        ...prev,
        [activeSubjectTab]: newText
      }));

      setTimeout(() => {
        textarea.focus();
        textarea.setSelectionRange(startPos + textToInsert.length, startPos + textToInsert.length);
      }, 10);
    } else {
      setSubjectContents(prev => ({
        ...prev,
        [activeSubjectTab]: (prev[activeSubjectTab] || '') + textToInsert
      }));
    }

    toast.success('Image added! Click "Image Sizes" button to change size or position.');
  };

  const handleEditorPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        e.preventDefault();
        const blob = items[i].getAsFile();
        if (blob) {
          const reader = new FileReader();
          reader.onload = async (ev) => {
            const dataUrl = ev.target?.result as string;
            const serverUrl = await uploadImageToServer(blob);
            insertImageAtCursor(serverUrl || dataUrl);
          };
          reader.readAsDataURL(blob);
        }
        return;
      }
    }

    // Auto-clean pasted questions text so options are not separated by unwanted empty lines
    const pastedText = e.clipboardData.getData('text');
    if (pastedText && (/\([A-D]\)|[a-d]\)|\d+\.\s+/i.test(pastedText))) {
      e.preventDefault();
      const formattedPaste = formatMCQText(pastedText);
      const textarea = textareaRef.current;
      if (textarea) {
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const currentVal = subjectContents[activeSubjectTab] || '';
        let prefix = '';
        if (start > 0 && currentVal[start - 1] !== '\n') {
          prefix = '\n\n';
        }
        const toInsert = prefix + formattedPaste;
        const newVal = currentVal.substring(0, start) + toInsert + currentVal.substring(end);
        setSubjectContents(prev => ({
          ...prev,
          [activeSubjectTab]: newVal
        }));
        setTimeout(() => {
          textarea.focus();
          textarea.selectionStart = textarea.selectionEnd = start + toInsert.length;
        }, 0);
      }
    }
  };

  const handleEditorKeyDown = (
    e: React.KeyboardEvent<HTMLTextAreaElement>,
    value: string,
    setValue: (val: string) => void
  ) => {
    const key = e.key.toLowerCase();
    if ((e.ctrlKey || e.metaKey) && (key === 'b' || key === 'u')) {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const open = key === 'b' ? '\\textbf{' : '\\underline{';
      const selected = value.substring(start, end);
      const newValue = value.substring(0, start) + open + selected + '}' + value.substring(end);
      setValue(newValue);
      const caretStart = start + open.length;
      setTimeout(() => {
        target.focus();
        target.setSelectionRange(caretStart, caretStart + selected.length);
      }, 0);
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      if (e.shiftKey) {
        // Outdent: remove one leading tab from the current line
        const lineStart = value.lastIndexOf('\n', start - 1) + 1;
        if (value[lineStart] === '\t') {
          const newValue = value.substring(0, lineStart) + value.substring(lineStart + 1);
          setValue(newValue);
          setTimeout(() => {
            target.selectionStart = target.selectionEnd = lineStart;
          }, 0);
        }
        return;
      }
      const tabCharacter = '\t';
      const newValue = value.substring(0, start) + tabCharacter + value.substring(end);
      setValue(newValue);
      setTimeout(() => {
        target.selectionStart = target.selectionEnd = start + tabCharacter.length;
      }, 0);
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
    reader.onload = async (ev) => {
      const dataUrl = ev.target?.result as string;
      const serverUrl = await uploadImageToServer(file);
      insertImageAtCursor(serverUrl || dataUrl);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const serializeContent = (): string => {
    // Only serialize subjects that are actually selected/active for this paper
    const filteredContents: Record<string, string> = {};
    const activeSubs = selectedSubjects.length > 0 ? selectedSubjects : Object.keys(subjectContents);
    activeSubs.forEach(s => {
      if (subjectContents[s] !== undefined) {
        filteredContents[s] = subjectContents[s];
      }
    });

    const data = {
      subjectContents: filteredContents,
      inlineImages,
      answerKeys,
      settings: {
        fontSize,
        questionSpacing,
        showPaperHeader,
        maxMarks,
        time,
        headerSubject,
        schoolName,
        schoolSubtitle,
        schoolAddress,
        logoBase64,
        headerTextScale,
        headerLogoSize,
        headerMode,
        headerBannerBase64,
        bannerShowMetaRow,
      }
    };
    return "<!--MCQ_DATA_V2-->\n" + JSON.stringify(data);
  };

  const deserializeContent = (raw: string): { textData: Record<string, string>; images: Record<string, FloatingImage | string>; keys: Record<string, Record<string, string>>; settings?: any } => {
    if (raw.startsWith("<!--MCQ_DATA_V2-->\n")) {
      try {
        const jsonStr = raw.replace("<!--MCQ_DATA_V2-->\n", "");
        const parsed = JSON.parse(jsonStr);
        return {
          textData: parsed.subjectContents || {},
          images: parsed.inlineImages || {},
          keys: parsed.answerKeys || {},
          settings: parsed.settings
        };
      } catch (e) {
        console.error("Failed to parse V2 data", e);
      }
    }

    const imgMatch = raw.match(/\n<!--INLINE_IMAGES:(.*?)-->$/);
    let migratedImages: Record<string, FloatingImage | string> = {};
    let textContent = raw;

    if (imgMatch) {
      try {
        const parsed = JSON.parse(imgMatch[1]);
        for (const [id, val] of Object.entries(parsed)) {
          if (typeof val === 'string') {
            migratedImages[id] = { dataUrl: val, x: 50, y: 50, width: 200, height: 200 };
          } else {
            migratedImages[id] = val as FloatingImage;
          }
        }
        textContent = raw.substring(0, raw.indexOf('\n<!--INLINE_IMAGES:'));
      } catch { }
    }

    textContent = textContent.replace(/\[IMG:([a-z0-9]+)\]/g, '');

    return { textData: { 'General': textContent }, images: migratedImages, keys: {}, settings: undefined };
  };

  const handleDownloadPdf = async () => {
    if (isDemoSandbox) {
      toast.error('PDF Download is locked in the Live Demo Sandbox. It does not work in Demo mode.');
      return;
    }
    const paperEl = document.getElementById('a4-preview-paper');
    if (!paperEl) {
      toast.error('Preview not loaded yet. Please wait.');
      return;
    }

    setIsDownloadingPdf(true);
    toast.success('⚡ Opening instant PDF export! Select "Save as PDF" to save directly.', {
      id: 'pdf-export',
      duration: 5000,
      icon: '📄'
    });

    try {
      await printPaper('a4-preview-paper');
    } catch (err: any) {
      console.error('PDF export error:', err);
      toast.error('Failed to open PDF exporter: ' + (err.message || 'Unknown error'));
    } finally {
      setIsDownloadingPdf(false);
    }
  };

  const handlePrint = async () => {
    if (isDemoSandbox) {
      toast.error('Print A4 is locked in the Live Demo Sandbox. It does not work in Demo mode.');
      return;
    }
    await printPaper('a4-preview-paper');
  };

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      if (containerRef.current) {
        containerRef.current.requestFullscreen().catch((err) => {
          toast.error(`Error attempting to enable fullscreen: ${err.message} `);
        });
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen();
      }
    }
  };

  const handleAiPaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const blob = items[i].getAsFile();
        if (blob) {
          const reader = new FileReader();
          reader.onload = (event) => {
            const result = event.target?.result as string;
            const [prefix, base64] = result.split(',');
            const mime = prefix.split(':')[1].split(';')[0];
            setAiImageBase64(base64);
            setAiImageMimeType(mime);
            toast.success("Image pasted successfully! You can now generate.");
          };
          reader.readAsDataURL(blob);
        }
      }
    }
  };

  const handleAiFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      toast.error('File too large! Maximum size is 10MB.');
      return;
    }

    const fileExt = '.' + file.name.split('.').pop()?.toLowerCase();
    if (fileExt === '.doc') {
      toast.error('Old Word documents (.doc) are not supported. Please save as .docx and try again.');
      return;
    }

    if (fileExt === '.docx') {
      const toastId = toast.loading('Uploading Word document to AI... Please wait.');
      try {
        const formData = new FormData();
        formData.append('file', file);
        formData.append('subject', selectedSubjects.join(', '));
        if (activeAiModel === 'gemini' && geminiApiKey) {
          formData.append('apiKey', geminiApiKey);
        }

        const response = await api.post('/api/questions/import-docx', formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 120000,
        });

        const questions = response.data.questions;
        if (!questions || questions.length === 0) {
          toast.error('No questions found in document.', { id: toastId });
          return;
        }

        let generatedText = '\n\n';
        const currentContent = subjectContents[activeSubjectTab] || '';
        const lines = currentContent.split('\n');
        let maxQ = 0;
        for (const line of lines) {
          const match = line.match(/^(\d+)\.\s/);
          if (match) {
            const num = parseInt(match[1], 10);
            if (num > maxQ) maxQ = num;
          }
        }

        questions.forEach((q: any, i: number) => {
          generatedText += `${maxQ + i + 1}. ${(q.questionText || '').trim()}\n`;
          if (q.optionA) generatedText += `(A) ${(q.optionA || '').trim()}\n`;
          if (q.optionB) generatedText += `(B) ${(q.optionB || '').trim()}\n`;
          if (q.optionC) generatedText += `(C) ${(q.optionC || '').trim()}\n`;
          if (q.optionD) generatedText += `(D) ${(q.optionD || '').trim()}\n`;
          generatedText += '\n';
        });

        setSubjectContents(prev => ({
          ...prev,
          [activeSubjectTab]: formatMCQText((prev[activeSubjectTab] || '').trim() + generatedText)
        }));
        toast.success(`✅ ${questions.length} questions extracted from Word document!`, { id: toastId });
        setIsAiModalOpen(false);
      } catch (err: any) {
        console.error(err);
        toast.error('Failed to process Word document: ' + (err.response?.data?.message || err.message), { id: toastId });
      }
      return;
    }
    const textTypes = ['.tex', '.txt', '.csv', '.md'];
    const ext = '.' + file.name.split('.').pop()?.toLowerCase();
    if (textTypes.includes(ext) || file.type.startsWith('text/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result as string;
        setAiInput(text);
        setAiSourceType('text');
        toast.success(`${file.name} loaded as text! You can now add instructions and generate.`);
      };
      reader.readAsText(file);
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      const [prefix, base64] = result.split(',');
      const mime = prefix.split(':')[1].split(';')[0];
      setAiImageBase64(base64);
      setAiImageMimeType(mime);
      setAiSourceType('text');
      toast.success(`${file.name} uploaded! You can now add text instructions and generate.`);
    };
    reader.readAsDataURL(file);
  };

  const handleAiGenerate = async () => {
    if (aiSourceType === 'file') {
      toast.error("Please select an image file first.");
      return;
    }

    if (!aiInput.trim() && !aiImageBase64) {
      toast.error("Please enter some text, paste an image, or provide a URL.");
      return;
    }

    setIsGenerating(true);
    toast.loading("AI is analyzing and generating...", { id: 'ai-gen' });

    try {
      const finalPrompt = aiInstructions
        ? `Instructions: ${aiInstructions} \n\nContent: \n${aiInput} `
        : aiInput;

      let selectedKey = undefined;
      if (activeAiModel === 'gemini') selectedKey = geminiApiKey;
      else if (activeAiModel === 'claude') selectedKey = claudeApiKey;
      else if (activeAiModel === 'chatgpt') selectedKey = chatgptApiKey;
      else if (activeAiModel === 'deepseek') selectedKey = deepseekApiKey;

      const payload: any = {
        text: finalPrompt,
        subject: selectedSubjects.join(', '),
        apiKey: selectedKey || undefined,
        aiModel: activeAiModel
      };

      if (aiImageBase64) {
        payload.imageBase64 = aiImageBase64;
        payload.imageMimeType = aiImageMimeType;
      }

      const response = await api.post('/api/questions/import-ai', payload, { timeout: 90000 });

      const questions = response.data.questions || [];

      if (questions.length === 0) {
        toast.error("No questions could be generated. Try different text.", { id: 'ai-gen' });
        setIsGenerating(false);
        return;
      }

      let generatedText = '\n\n';
      const currentContent = subjectContents[activeSubjectTab] || '';
      const lines = currentContent.split('\n');
      let maxQ = 0;
      for (const line of lines) {
        const match = line.match(/^(\d+)\.\s/);
        if (match) {
          const num = parseInt(match[1], 10);
          if (num > maxQ) maxQ = num;
        }
      }

      questions.forEach((q: any, i: number) => {
        generatedText += `${maxQ + i + 1}. ${(q.questionText || '').trim()}\n`;
        if (q.optionA) generatedText += `(A) ${(q.optionA || '').trim()}\n`;
        if (q.optionB) generatedText += `(B) ${(q.optionB || '').trim()}\n`;
        if (q.optionC) generatedText += `(C) ${(q.optionC || '').trim()}\n`;
        if (q.optionD) generatedText += `(D) ${(q.optionD || '').trim()}\n`;
        generatedText += '\n';
      });

      setSubjectContents(prev => ({
        ...prev,
        [activeSubjectTab]: formatMCQText((prev[activeSubjectTab] || '').trim() + generatedText)
      }));
      setIsGenerating(false);
      setAiImageBase64('');
      setAiImageMimeType('');
      toast.success(`${questions.length} questions generated successfully!`, { id: 'ai-gen' });
    } catch (error: any) {
      console.error(error);
      setIsGenerating(false);
      toast.error("AI Generation failed: " + (error.response?.data?.message || error.message), { id: 'ai-gen' });
    }
  };

  const handleAiSolve = async () => {
    setIsAiSolving(true);
    const toastId = toast.loading('AI is solving the question paper... Please wait.');
    try {
      let selectedKey = undefined;
      if (activeAiModel === 'gemini') selectedKey = geminiApiKey;
      else if (activeAiModel === 'claude') selectedKey = claudeApiKey;
      else if (activeAiModel === 'chatgpt') selectedKey = chatgptApiKey;
      else if (activeAiModel === 'openrouter') selectedKey = openRouterApiKey;

      const payload = {
        subjectContents,
        provider: activeAiModel,
        apiKey: selectedKey || undefined
      };
      const response = await api.post('/api/questions/solve-ai', payload);
      const generatedKey = response.data.answerKey;

      if (generatedKey && Object.keys(generatedKey).length > 0) {
        setAnswerKeys(prev => ({
          ...prev,
          ...generatedKey
        }));
        toast.success('AI successfully generated the answer key!', { id: toastId });
      } else {
        toast.error('AI failed to generate answers.', { id: toastId });
      }
    } catch (error: any) {
      console.error(error);
      toast.error("AI Solve failed: " + (error.response?.data?.message || error.message), { id: toastId });
    } finally {
      setIsAiSolving(false);
    }
  };

  const autoFormatText = () => {
    const currentContent = subjectContents[activeSubjectTab] || '';
    const formatted = formatMCQText(currentContent);
    setSubjectContents(prev => ({
      ...prev,
      [activeSubjectTab]: formatted
    }));
    toast.success("Auto-formatted text with clean option & question spacing! ✨");
  };

  useEffect(() => {
    if (!paperId) {
      const importedRaw = localStorage.getItem('mcq_imported_from_bank');
      if (searchParams.get('fromBank') === 'true' && importedRaw) {
        try {
          const imported = JSON.parse(importedRaw);
          if (Array.isArray(imported?.subjects) && imported.subjects.length > 0 && imported?.subjectContents) {
            setSelectedSubjects(imported.subjects);
            setSubjectContents(imported.subjectContents);
            setActiveSubjectTab(imported.subjects[0]);
            setAnswerKeys(imported.answerKeys || {});
            setInlineImages({});
            localStorage.removeItem('mcq_imported_from_bank');
            const next = new URLSearchParams(searchParams);
            next.delete('fromBank');
            setSearchParams(next, { replace: true });
            return;
          }
        } catch {
          // fallback to default initialization
        }
      }
      if (isDemoSandbox) {
        setExamName('IIT-JEE & FOUNDATION GRAND TEST (75 MARKS)');
        setExamClass('10th Class');
        setHeaderSubject('Maths • Physics • Chemistry');
        setSelectedSubjects(DEMO_MPC_75_SUBJECTS);
        setExamDate(localStorage.getItem('mcq_exam_date') || '');
        setMaxMarks('75');
        setTime('90 Mins');
        setSubjectContents({ ...DEMO_MPC_75_PAPER });
        setAnswerKeys({});
        setActiveSubjectTab('Maths');
        return;
      }
      setExamName(localStorage.getItem('mcq_exam_name') || 'GRAND TEST');
      setExamClass(localStorage.getItem('mcq_exam_class') || '10th Class');
      setHeaderSubject(localStorage.getItem('mcq_exam_header_subject') || '');
      let currentSubjs: string[] = [];
      try {
        const stored = localStorage.getItem('mcq_exam_subjects');
        currentSubjs = stored ? JSON.parse(stored) : [];
      } catch {
        currentSubjs = [];
      }
      setSelectedSubjects(currentSubjs);
      const firstSubj = currentSubjs.length > 0 ? currentSubjs[0] : 'Maths';
      setExamDate(localStorage.getItem('mcq_exam_date') || '');
      setMaxMarks(localStorage.getItem('mcq_exam_max_marks') || '100');
      setTime(localStorage.getItem('mcq_exam_marks') || '3 Hours');
      setInstructions(localStorage.getItem('mcq_exam_instructions') || 'Answer all questions.\nEach question carries equal marks.\nRead questions carefully before answering.');
      setFontSize(localStorage.getItem('mcq_exam_font_size') || 'medium');
      setQuestionSpacing(localStorage.getItem('mcq_exam_spacing') || 'normal');
      setShowPaperHeader(localStorage.getItem('mcq_exam_show_header') !== 'false');
      setSchoolName(localStorage.getItem('mcq_draft_school_name_v2') ?? DEFAULT_SCHOOL_NAME);
      setSchoolSubtitle(localStorage.getItem('mcq_draft_school_subtitle_v2') ?? DEFAULT_SCHOOL_SUBTITLE);
      setSchoolAddress(localStorage.getItem('mcq_draft_school_address_v2') ?? DEFAULT_SCHOOL_ADDRESS);
      setLogoBase64(localStorage.getItem('jy_school_logo') || '');
      setHeaderTextScale(Number(localStorage.getItem('mcq_draft_header_text_scale')) || 100);
      setHeaderLogoSize(Number(localStorage.getItem('mcq_draft_header_logo_size')) || 78);
      setHeaderMode(localStorage.getItem('mcq_draft_header_mode') === 'banner' ? 'banner' : 'standard');
      setHeaderBannerBase64(localStorage.getItem('mcq_draft_header_banner') || '');
      setBannerShowMetaRow(localStorage.getItem('mcq_draft_banner_meta') === 'true');
      setSubjectContents({
        [firstSubj]: '1. What is 25% of 200?\n(A) 25\n(B) 50\n(C) 75\n(D) 100\n\n2. Solve for x: $2x + 5 = 15$\n(A) 2\n(B) 4\n(C) 5\n(D) 10\n\n3. The perimeter of a rectangle is 40 cm. If its length is 12 cm, what is its breadth?\n(A) 8 cm\n(B) 10 cm\n(C) 12 cm\n(D) 16 cm'
      });
      setAnswerKeys({});
      setActiveSubjectTab(firstSubj);
      setInlineImages({});
      return;
    }
    const loadPaper = async () => {
      try {
        toast.loading('Loading paper...', { id: 'load' });
        const res = await api.get(`/api/generated-papers/${paperId}`);
        const p = res.data;
        setExamName(p.examName || '');
        setExamClass(p.examClass ?? '');
        let loadedSubjects: string[] = [];
        if (p.examSubject) {
          loadedSubjects = p.examSubject.split(',').map((s: string) => s.trim()).filter(Boolean);
        }
        const { textData, images, keys, settings } = deserializeContent(p.content || '');
        setExamDate(p.examDate || '');
        setTime(p.time || settings?.time || '3 Hours');
        setMaxMarks(settings?.maxMarks || (p.time && !isNaN(Number(p.time)) ? p.time : '100'));
        setInstructions(p.instructions || '');

        // 1. Synonym matching: normalize "Mathematics" and "Maths" so they share the same content
        if (textData['Mathematics'] && !textData['Maths']) {
          textData['Maths'] = textData['Mathematics'];
        } else if (textData['Maths'] && !textData['Mathematics']) {
          textData['Mathematics'] = textData['Maths'];
        }

        // 2. Determine subjects:
        // If p.examSubject is present in DB, that is the definitive list of subjects chosen for this paper!
        // Never force-resurrect old unselected subjects from textData.
        const normalizedDbSubjects = loadedSubjects.map(s => s === 'Mathematics' ? 'Maths' : s);
        const contentSubjects = Object.keys(textData).filter(s => s && textData[s]?.trim() !== '');
        const normalizedContentSubjects = contentSubjects.map(s => s === 'Mathematics' ? 'Maths' : s);

        let finalSubjects: string[] = [];
        if (normalizedDbSubjects.length > 0) {
          finalSubjects = normalizedDbSubjects;
        } else if (normalizedContentSubjects.length > 0) {
          finalSubjects = normalizedContentSubjects;
        } else {
          finalSubjects = ['Physics'];
        }

        // 3. Keep only subjects that are in finalSubjects so unselected subjects are purged
        const cleanedTextData: Record<string, string> = {};
        finalSubjects.forEach(s => {
          cleanedTextData[s] = textData[s] || (s === 'Maths' && textData['Mathematics'] ? textData['Mathematics'] : '');
        });

        setSelectedSubjects(finalSubjects);
        setActiveSubjectTab(finalSubjects[0]);
        setSubjectContents(cleanedTextData);
        setAnswerKeys(keys);

        if (settings) {
          setFontSize(settings.fontSize || 'medium');
          setQuestionSpacing(settings.questionSpacing || 'normal');
          setShowPaperHeader(settings.showPaperHeader !== undefined ? settings.showPaperHeader : true);
          setMaxMarks(settings.maxMarks || (p.time && !isNaN(Number(p.time)) ? p.time : '100'));
          setTime(p.time || settings.time || '3 Hours');
          setHeaderSubject(settings.headerSubject ?? '');
          setSchoolName(settings.schoolName !== undefined ? settings.schoolName : DEFAULT_SCHOOL_NAME);
          setSchoolSubtitle(settings.schoolSubtitle !== undefined ? settings.schoolSubtitle : DEFAULT_SCHOOL_SUBTITLE);
          setSchoolAddress(settings.schoolAddress !== undefined ? settings.schoolAddress : DEFAULT_SCHOOL_ADDRESS);
          setLogoBase64(settings.logoBase64 !== undefined ? settings.logoBase64 : '');
          setHeaderTextScale(Number(settings.headerTextScale) || 100);
          setHeaderLogoSize(Number(settings.headerLogoSize) || 78);
          setHeaderMode(settings.headerMode === 'banner' ? 'banner' : 'standard');
          setHeaderBannerBase64(settings.headerBannerBase64 || '');
          setBannerShowMetaRow(Boolean(settings.bannerShowMetaRow));
        } else {
          setFontSize('medium');
          setQuestionSpacing('normal');
          setShowPaperHeader(true);
          setHeaderSubject('');
          setSchoolName(DEFAULT_SCHOOL_NAME);
          setSchoolSubtitle(DEFAULT_SCHOOL_SUBTITLE);
          setSchoolAddress(DEFAULT_SCHOOL_ADDRESS);
          setLogoBase64('');
          setHeaderTextScale(100);
          setHeaderLogoSize(78);
          setHeaderMode('standard');
          setHeaderBannerBase64('');
          setBannerShowMetaRow(false);
        }

        setInlineImages(images);
        toast.success('Paper loaded!', { id: 'load' });
      } catch (loadErr) {
        console.error('Failed to load paper error:', loadErr);
        toast.error('Failed to load paper.', { id: 'load' });
      }
    };
    loadPaper();
  }, [paperId]);

  // Safely sync activeSubjectTab with selectedSubjects
  useEffect(() => {
    if (selectedSubjects.length > 0) {
      if (!selectedSubjects.includes(activeSubjectTab)) {
        const withContent = selectedSubjects.find(s => (subjectContents[s] || '').trim() !== '');
        setActiveSubjectTab(withContent || selectedSubjects[0]);
      }
      if (previewSubjectFilter !== 'all' && !selectedSubjects.includes(previewSubjectFilter)) {
        setPreviewSubjectFilter('all');
      }
      setSubjectContents(prev => {
        let changed = false;
        const updated = { ...prev };
        selectedSubjects.forEach(s => {
          if (updated[s] === undefined) {
            updated[s] = '';
            changed = true;
          }
        });
        return changed ? updated : prev;
      });
    }
  }, [selectedSubjects]);

  // Auto-scroll Live Preview to active subject when tab changes
  useEffect(() => {
    if (activeSubjectTab) {
      const el = document.getElementById(`preview-subject-${activeSubjectTab}`);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  }, [activeSubjectTab]);

  const handleSave = async () => {
    let finalExamName = examName;
    if (!paperId) {
      const userTitle = window.prompt("Enter a Title/Name for this MCQ Paper to save:", examName);
      if (userTitle === null) return;
      if (userTitle.trim()) {
        finalExamName = userTitle.trim();
        setExamName(finalExamName);
      }
    }

    setIsSaving(true);
    toast.loading(paperId ? 'Updating paper...' : 'Saving paper...', { id: 'save' });
    try {
      const serializedContent = serializeContent();
      const payload = {
        examName: finalExamName,
        examClass,
        examSubject: selectedSubjects.join(', '),
        examDate,
        time,
        instructions,
        content: serializedContent
      };

      if (paperId) {
        await api.put(`/api/generated-papers/${paperId}`, payload);
        toast.success('Paper updated successfully!', { id: 'save' });
      } else {
        const res = await api.post('/api/generated-papers', payload);
        toast.success('Paper saved! You can now find it in Saved Papers.', { id: 'save' });
        navigate(`/question-bank/mcq-generator?id=${res.data.id}`, { replace: true });
      }
    } catch (err) {
      toast.error('Failed to save paper.', { id: 'save' });
    } finally {
      setIsSaving(false);
    }
  };

  const toggleSubject = (subj: string) => {
    setSelectedSubjects(prev =>
      prev.includes(subj) ? prev.filter(s => s !== subj) : [...prev, subj]
    );
  };

  const handleRemoveSubject = (subjToRemove: string) => {
    if (selectedSubjects.length <= 1) {
      toast.error('Cannot remove the only subject in the paper. Change the subject in Paper Settings instead.');
      return;
    }
    const confirmed = window.confirm(`Are you sure you want to remove "${subjToRemove}" from this paper?`);
    if (!confirmed) return;

    const nextSubjs = selectedSubjects.filter(s => s !== subjToRemove);
    setSelectedSubjects(nextSubjs);
    if (!paperId) {
      localStorage.setItem('mcq_exam_subjects', JSON.stringify(nextSubjs));
    }

    setSubjectContents(prev => {
      const updated = { ...prev };
      delete updated[subjToRemove];
      if (subjToRemove === 'Maths') delete updated['Mathematics'];
      if (subjToRemove === 'Mathematics') delete updated['Maths'];
      return updated;
    });

    if (activeSubjectTab === subjToRemove) {
      setActiveSubjectTab(nextSubjs[0] || 'Physics');
    }

    toast.success(`Removed ${subjToRemove} from this paper!`);
  };

  // Get list of floating images (not inline)
  const floatingImagesList = Object.entries(inlineImages).filter(([_, val]) => typeof val !== 'string');

  const allSelectableSubjects = Array.from(new Set([...AVAILABLE_SUBJECTS, ...selectedSubjects]));

  const handleAddCustomSubject = () => {
    const clean = customSubjectInput.trim();
    if (!clean) return;
    if (!selectedSubjects.includes(clean)) {
      setSelectedSubjects(prev => [...prev, clean]);
    }
    setCustomSubjectInput('');
    toast.success(`Added subject tab "${clean}"`);
  };

  const handleSaveSettingsPage = async () => {
    // Only persist draft preferences to browser localStorage when NOT editing a saved exam paper
    if (!paperId) {
      localStorage.setItem('mcq_exam_name', examName);
      localStorage.setItem('mcq_exam_class', examClass);
      localStorage.setItem('mcq_exam_header_subject', headerSubject);
      localStorage.setItem('mcq_exam_subjects', JSON.stringify(selectedSubjects));
      localStorage.setItem('mcq_exam_date', examDate);
      localStorage.setItem('mcq_exam_max_marks', maxMarks);
      localStorage.setItem('mcq_exam_marks', time);
      localStorage.setItem('mcq_exam_instructions', instructions);
      localStorage.setItem('mcq_exam_font_size', fontSize);
      localStorage.setItem('mcq_exam_spacing', questionSpacing);
      localStorage.setItem('mcq_exam_show_header', showPaperHeader ? 'true' : 'false');
      localStorage.setItem('mcq_draft_school_name_v2', schoolName);
      localStorage.setItem('mcq_draft_school_subtitle_v2', schoolSubtitle);
      localStorage.setItem('mcq_draft_school_address_v2', schoolAddress);
      localStorage.setItem('mcq_draft_header_text_scale', String(headerTextScale));
      localStorage.setItem('mcq_draft_header_logo_size', String(headerLogoSize));
      localStorage.setItem('mcq_draft_header_mode', headerMode);
      localStorage.setItem('mcq_draft_banner_meta', bannerShowMetaRow ? 'true' : 'false');
      if (headerBannerBase64) localStorage.setItem('mcq_draft_header_banner', headerBannerBase64);
      else localStorage.removeItem('mcq_draft_header_banner');
      if (logoBase64) {
        localStorage.setItem('jy_school_logo', logoBase64);
      } else {
        localStorage.removeItem('jy_school_logo');
      }
    }

    const nextContents: Record<string, string> = {};
    if (selectedSubjects.length > 0) {
      selectedSubjects.forEach(s => {
        nextContents[s] =
          subjectContents[s] ??
          (s === 'Maths' && subjectContents['Mathematics']
            ? subjectContents['Mathematics']
            : s === 'Mathematics' && subjectContents['Maths']
              ? subjectContents['Maths']
              : '');
      });
      if (!selectedSubjects.includes(activeSubjectTab)) {
        setActiveSubjectTab(selectedSubjects[0]);
      }
      setSubjectContents(nextContents);
    }

    if (paperId) {
      setIsSaving(true);
      toast.loading('Saving paper settings...', { id: 'save-settings' });
      try {
        const activeSubs = selectedSubjects.length > 0 ? selectedSubjects : Object.keys(subjectContents);
        const filteredContents: Record<string, string> = {};
        activeSubs.forEach(s => {
          const val = nextContents[s] ?? subjectContents[s];
          if (val !== undefined) {
            filteredContents[s] = val;
          }
        });

        const serializedContent =
          '<!--MCQ_DATA_V2-->\n' +
          JSON.stringify({
            subjectContents: filteredContents,
            inlineImages,
            answerKeys,
            settings: {
              fontSize,
              questionSpacing,
              showPaperHeader,
              maxMarks,
              time,
              headerSubject,
              schoolName,
              schoolSubtitle,
              schoolAddress,
              logoBase64,
              headerTextScale,
              headerLogoSize,
              headerMode,
              headerBannerBase64,
              bannerShowMetaRow,
            },
          });

        await api.put(`/api/generated-papers/${paperId}`, {
          examName,
          examClass,
          examSubject: selectedSubjects.join(', '),
          examDate,
          time,
          instructions,
          content: serializedContent,
        });
        toast.success('Paper settings saved permanently!', { id: 'save-settings' });
      } catch (err) {
        toast.error('Failed to save settings to server.', { id: 'save-settings' });
        setIsSaving(false);
        return;
      } finally {
        setIsSaving(false);
      }
    } else {
      toast.success('Paper settings applied! Click Save in the editor to keep in Saved Papers.');
    }

    closeSettingsPage();
  };

  return (
    <div ref={containerRef} className="flex flex-col h-full bg-slate-50 print:block" style={{ minHeight: 'calc(100vh - 64px)' }}>
      <PageHeader
        title={isSettingsOpen ? 'Paper Settings' : 'MCQ Paper Generator'}
        icon={isSettingsOpen ? <Settings className="w-5 h-5 text-white" /> : <FileText className="w-5 h-5 text-white" />}
        action={isSettingsOpen ? (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={closeSettingsPage}
              className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white border border-white/20 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back to Paper</span>
            </button>
            <button
              type="button"
              onClick={handleSaveSettingsPage}
              disabled={isSaving}
              className="px-4 py-2 rounded-xl bg-white hover:bg-indigo-50 text-indigo-900 font-black text-xs shadow-sm flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60"
            >
              <Check className="w-4 h-4" />
              <span>{isSaving ? 'Saving...' : 'Save & Open Paper'}</span>
            </button>
          </div>
        ) : undefined}
      />

      {/* FULL-WIDTH BALANCED 2-COLUMN PAPER SETTINGS STUDIO */}
      {isSettingsOpen && (
        <div className="w-full flex-1 bg-[#F4F7FC] px-4 sm:px-6 py-4 pb-10 print:hidden overflow-y-auto custom-scrollbar">
          <div className="w-full space-y-4">
            {/* Main 12-Column Responsive Grid */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
              {/* Left 8 Columns: Branding, Header Info, Subjects, Instructions */}
              <div className="xl:col-span-8 space-y-4">
                {/* Card 0: School Branding Header & Logo Customization */}
                <div className="bg-white rounded-2xl border border-indigo-200/80 p-4 sm:p-5 shadow-xs space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                        <span className="p-1.5 rounded-lg bg-indigo-50 text-indigo-600"><ImagePlus className="w-4 h-4" /></span>
                        School Header &amp; Logo Branding
                      </h3>
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${paperId ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                        {paperId ? 'Applies to This Paper Only' : 'Draft Default'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleResetSchoolHeaderText}
                      className="text-[11px] font-bold text-slate-500 hover:text-indigo-700 cursor-pointer"
                    >
                      Reset Default Text
                    </button>
                  </div>

                  {/* Header Type Switcher */}
                  <div className="flex flex-wrap items-center justify-between gap-3 p-2 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setHeaderMode('standard')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${headerMode === 'standard'
                          ? 'bg-indigo-600 text-white shadow-2xs'
                          : 'bg-white text-slate-700 border border-slate-200 hover:bg-indigo-50'
                          }`}
                      >
                        Standard Text + Logo
                      </button>
                      <button
                        type="button"
                        onClick={() => setHeaderMode('banner')}
                        className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${headerMode === 'banner'
                          ? 'bg-indigo-600 text-white shadow-2xs'
                          : 'bg-white text-slate-700 border border-slate-200 hover:bg-indigo-50'
                          }`}
                      >
                        Full Banner Image (Custom Design)
                      </button>
                    </div>
                    {headerMode === 'banner' && (
                      <label className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 cursor-pointer select-none pr-1">
                        <input
                          type="checkbox"
                          checked={bannerShowMetaRow}
                          onChange={(e) => setBannerShowMetaRow(e.target.checked)}
                          className="rounded border-slate-300 text-indigo-600"
                        />
                        Show Class / Date / Marks Row Below Banner
                      </label>
                    )}
                  </div>

                  {headerMode === 'banner' && (
                    <div className="p-3.5 rounded-2xl bg-indigo-50/40 border border-dashed border-indigo-300 space-y-2.5">
                      <input
                        ref={bannerInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleHeaderBannerUpload}
                        className="hidden"
                      />
                      {headerBannerBase64 ? (
                        <div className="space-y-2.5">
                          <div className="bg-white rounded-xl border border-slate-200 p-2 overflow-hidden shadow-2xs">
                            <img
                              src={headerBannerBase64}
                              alt="Full Header Banner Preview"
                              className="w-full h-auto max-h-32 object-contain mx-auto"
                            />
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold text-emerald-700">
                              Full-Width Banner Active (Prints crisp on A4 Header)
                            </span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => bannerInputRef.current?.click()}
                                className="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer"
                              >
                                <Upload className="w-3.5 h-3.5" />
                                Change Banner Image
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setHeaderBannerBase64('');
                                  setHeaderMode('standard');
                                }}
                                className="px-3 py-1.5 rounded-xl bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 text-xs font-bold cursor-pointer"
                              >
                                Remove Banner
                              </button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div
                          onClick={() => bannerInputRef.current?.click()}
                          className="py-6 text-center cursor-pointer space-y-1.5"
                        >
                          <Upload className="w-7 h-7 text-indigo-500 mx-auto" />
                          <div className="text-sm font-black text-slate-800">
                            Click to Upload Full-Width Header Banner Image
                          </div>
                          <p className="text-xs font-medium text-slate-500">
                            Recommended: Wide horizontal banner (PNG/JPG, e.g., 1400×320px). Replaces entire header text &amp; logo.
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {headerMode === 'standard' && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
                      {/* Logo Upload Box */}
                      <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-3 flex flex-col items-center text-center gap-2">
                        <div className="w-16 h-16 rounded-xl bg-white border border-slate-200 p-1.5 flex items-center justify-center overflow-hidden shadow-2xs">
                          <img
                            src={logoBase64 || '/logo.png'}
                            alt="School Header Logo"
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${logoBase64 ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
                          {logoBase64 ? 'Custom Uploaded Logo' : 'Default School Logo Active'}
                        </span>
                        <input
                          ref={schoolLogoInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleSchoolLogoUpload}
                          className="hidden"
                        />
                        <div className="flex flex-wrap items-center justify-center gap-1.5 w-full">
                          <button
                            type="button"
                            onClick={() => schoolLogoInputRef.current?.click()}
                            className="flex-1 px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition shadow-2xs"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>{logoBase64 ? 'Change Logo' : 'Upload Logo'}</span>
                          </button>
                          {logoBase64 && (
                            <button
                              type="button"
                              onClick={handleResetSchoolLogo}
                              className="px-2.5 py-1.5 rounded-xl bg-white hover:bg-rose-50 text-rose-600 border border-slate-200 hover:border-rose-200 text-[11px] font-bold cursor-pointer transition"
                              title="Revert back to default school logo"
                            >
                              Reset
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Editable School Details */}
                      <div className="lg:col-span-8 space-y-2.5">
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">
                            School / Institution Name
                          </label>
                          <input
                            type="text"
                            value={schoolName}
                            onChange={(e) => setSchoolName(e.target.value)}
                            placeholder={`e.g., ${SCHOOL_NAME}`}
                            className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3 py-1.5 text-sm font-bold text-slate-900 focus:border-indigo-400 outline-none"
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">
                              Subtitle / Wing Line (Optional)
                            </label>
                            <input
                              type="text"
                              value={schoolSubtitle}
                              onChange={(e) => setSchoolSubtitle(e.target.value)}
                              placeholder="e.g., (IIT-JEE/NEET Foundation)"
                              className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-indigo-400 outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-bold text-slate-600 mb-1">
                              Campus Address / Tagline (Optional)
                            </label>
                            <input
                              type="text"
                              value={schoolAddress}
                              onChange={(e) => setSchoolAddress(e.target.value)}
                              placeholder="Campus address or tagline"
                              className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus:border-indigo-400 outline-none"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Header Text Size & Logo Size Sliders */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700">Header Text Size</span>
                        <span className="text-[11px] font-black text-indigo-700 bg-white px-2 py-0.5 rounded-md border border-indigo-200">
                          {headerTextScale}%
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setHeaderTextScale((v) => Math.max(70, v - 5))}
                          className="w-7 h-7 rounded-lg bg-white hover:bg-indigo-50 border border-slate-200 text-slate-700 font-black text-sm flex items-center justify-center cursor-pointer"
                          title="Decrease Header Text Size"
                        >
                          -
                        </button>
                        <input
                          type="range"
                          min={70}
                          max={150}
                          step={5}
                          value={headerTextScale}
                          onChange={(e) => setHeaderTextScale(Number(e.target.value))}
                          className="flex-1 accent-indigo-600 cursor-pointer"
                        />
                        <button
                          type="button"
                          onClick={() => setHeaderTextScale((v) => Math.min(150, v + 5))}
                          className="w-7 h-7 rounded-lg bg-white hover:bg-indigo-50 border border-slate-200 text-slate-700 font-black text-sm flex items-center justify-center cursor-pointer"
                          title="Increase Header Text Size"
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-700">Logo Size</span>
                        <span className="text-[11px] font-black text-indigo-700 bg-white px-2 py-0.5 rounded-md border border-indigo-200">
                          {headerLogoSize}px
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setHeaderLogoSize((v) => Math.max(40, v - 4))}
                          className="w-7 h-7 rounded-lg bg-white hover:bg-indigo-50 border border-slate-200 text-slate-700 font-black text-sm flex items-center justify-center cursor-pointer"
                          title="Decrease Logo Size"
                        >
                          -
                        </button>
                        <input
                          type="range"
                          min={40}
                          max={130}
                          step={4}
                          value={headerLogoSize}
                          onChange={(e) => setHeaderLogoSize(Number(e.target.value))}
                          className="flex-1 accent-indigo-600 cursor-pointer"
                        />
                        <button
                          type="button"
                          onClick={() => setHeaderLogoSize((v) => Math.min(130, v + 4))}
                          className="w-7 h-7 rounded-lg bg-white hover:bg-indigo-50 border border-slate-200 text-slate-700 font-black text-sm flex items-center justify-center cursor-pointer"
                          title="Increase Logo Size"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Card 1: Exam & Paper Header Details */}
                <div className="bg-white rounded-2xl border border-blue-200/80 p-4 sm:p-5 shadow-xs space-y-3.5">
                  <h3 className="text-sm font-black text-slate-900 flex items-center gap-2 pb-2.5 border-b border-slate-100">
                    <span className="p-1.5 rounded-lg bg-blue-50 text-blue-600"><FileText className="w-4 h-4" /></span>
                    1. Paper Header Info
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-slate-600 mb-1">Exam Name</label>
                      <input
                        type="text"
                        value={examName}
                        onChange={(e) => setExamName(e.target.value)}
                        placeholder="e.g., BOARD OBJECTIVE EXAMINATION"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 focus:border-blue-400 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">Class</label>
                      <input
                        type="text"
                        value={examClass}
                        onChange={(e) => setExamClass(e.target.value)}
                        placeholder="e.g., 6th"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 focus:border-blue-400 outline-none"
                      />
                    </div>

                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-bold text-slate-600">Date</label>
                        <button
                          type="button"
                          onClick={() => {
                            const d = new Date();
                            const formatted = `${String(d.getDate()).padStart(2, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}-${d.getFullYear()}`;
                            setExamDate(formatted);
                          }}
                          className="text-[11px] font-bold text-indigo-600 hover:underline cursor-pointer"
                        >
                          Today
                        </button>
                      </div>
                      <input
                        type="text"
                        value={examDate}
                        onChange={(e) => setExamDate(e.target.value)}
                        placeholder="DD-MM-YYYY"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 focus:border-blue-400 outline-none"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-xs font-bold text-slate-600">
                          Header Subject (Optional)
                        </label>
                        {headerSubject.trim() && (
                          <button
                            type="button"
                            onClick={() => setHeaderSubject('')}
                            className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={headerSubject}
                        onChange={(e) => setHeaderSubject(e.target.value)}
                        placeholder="Leave blank to hide Subject on header"
                        className="w-full rounded-xl border border-indigo-200 bg-indigo-50/30 focus:bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 focus:border-indigo-400 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">Total Marks</label>
                      <input
                        type="text"
                        value={maxMarks}
                        onChange={(e) => setMaxMarks(e.target.value)}
                        placeholder="100"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 focus:border-blue-400 outline-none"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-slate-600 mb-1">Time / Duration</label>
                      <input
                        type="text"
                        value={time}
                        onChange={(e) => setTime(e.target.value)}
                        placeholder="3 Hours"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 focus:border-blue-400 outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Card 2: Subject Tabs */}
                <div className="bg-white rounded-2xl border border-purple-200/80 p-4 sm:p-5 shadow-xs space-y-3.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                    <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                      <span className="p-1.5 rounded-lg bg-purple-50 text-purple-600"><BookOpen className="w-4 h-4" /></span>
                      2. Subjects
                    </h3>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={customSubjectInput}
                        onChange={(e) => setCustomSubjectInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddCustomSubject();
                          }
                        }}
                        placeholder="Add custom subject..."
                        className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 focus:bg-white outline-none w-40 sm:w-48"
                      />
                      <button
                        type="button"
                        onClick={handleAddCustomSubject}
                        className="px-3 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> Add
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-2">
                    {allSelectableSubjects.map((subj) => {
                      const isChecked = selectedSubjects.includes(subj);
                      return (
                        <label
                          key={subj}
                          className={`flex items-center gap-2 cursor-pointer px-2.5 py-2 rounded-xl border transition-all select-none ${isChecked
                            ? 'bg-indigo-50/85 border-indigo-400 text-indigo-900'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-white'
                            }`}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleSubject(subj)}
                            className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500 shrink-0"
                          />
                          <span className="text-xs font-bold truncate">{subj}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>

                {/* Card 3: Instructions */}
                <div className="bg-white rounded-2xl border border-amber-200/80 p-4 sm:p-5 shadow-xs space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                    <h3 className="text-sm font-black text-slate-900">3. Instructions (One per line)</h3>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {[
                        { label: '+ OMR Rule', text: 'Fill only with Blue / Black Ball Pen. Fill the circle completely black.' },
                        { label: '+ No Negative', text: 'Each question carries 1 Mark. There is no negative marking.' },
                        { label: '+ JEE (+4/-1)', text: 'Each correct answer carries +4 marks and -1 mark for each wrong answer.' },
                      ].map((chip) => (
                        <button
                          key={chip.label}
                          type="button"
                          onClick={() => setInstructions(prev => (prev.trim() ? `${prev.trim()}\n${chip.text}` : chip.text))}
                          className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 transition cursor-pointer"
                        >
                          {chip.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <textarea
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                    rows={3}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white p-3 text-sm font-medium text-slate-800 focus:border-amber-400 outline-none resize-y"
                    placeholder="Enter instructions..."
                  />
                </div>
              </div>

              {/* Right 4 Columns (Sticky Live Preview + Typography & Save) */}
              <div className="xl:col-span-4 space-y-4 xl:sticky xl:top-0">
                {/* Live Mini Header Preview */}
                <div className="bg-gradient-to-br from-white to-emerald-50/50 rounded-2xl border border-emerald-200/80 p-4 sm:p-5 shadow-xs space-y-3">
                  <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                    <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-600"><Eye className="w-4 h-4" /></span>
                    Live Header Preview
                  </h3>

                  {showPaperHeader ? (
                    headerMode === 'banner' && headerBannerBase64 ? (
                      <div className="bg-white border border-slate-300 rounded-xl p-2 space-y-1.5">
                        <img
                          src={headerBannerBase64}
                          alt="Banner Header Preview"
                          className="w-full h-auto max-h-28 object-contain rounded-lg"
                        />
                        {bannerShowMetaRow && (
                          <div className="flex justify-between items-center text-[10px] font-semibold px-1 pt-1 border-t border-slate-300">
                            <span><strong>Class:</strong> {examClass || '___'}</span>
                            <span><strong>Marks:</strong> {maxMarks || '100'}</span>
                            <span><strong>Date:</strong> {examDate || '___'}</span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="bg-white border border-slate-300 rounded-xl p-3 text-black space-y-1.5">
                        <div className="flex items-center gap-2.5 border-b border-black pb-1.5">
                          <img
                            src={logoBase64 || '/logo.png'}
                            alt="Logo Preview"
                            className="object-contain shrink-0" style={{ width: `${Math.round(headerLogoSize * 0.46)}px`, height: `${Math.round(headerLogoSize * 0.46)}px` }}
                          />
                          <div className="flex-1 text-center min-w-0">
                            <div className="font-black uppercase truncate" style={{ fontSize: `${(11 * (headerTextScale / 100)).toFixed(1)}px` }}>
                              {schoolName || SCHOOL_NAME}
                            </div>
                            {schoolSubtitle && (
                              <div className="font-semibold truncate" style={{ fontSize: `${(9.5 * (headerTextScale / 100)).toFixed(1)}px` }}>{schoolSubtitle}</div>
                            )}
                            {schoolAddress && (
                              <div className="text-slate-700 truncate" style={{ fontSize: `${(9 * (headerTextScale / 100)).toFixed(1)}px` }}>{schoolAddress}</div>
                            )}
                            <div className="font-bold uppercase mt-0.5" style={{ fontSize: `${(10.5 * (headerTextScale / 100)).toFixed(1)}px` }}>{examName || 'EXAMINATION'}</div>
                          </div>
                          <div className="w-9 shrink-0" />
                        </div>
                        <div className="text-[11px] font-semibold space-y-0.5">
                          <div className="flex justify-between items-center gap-2 flex-wrap">
                            <span><strong>Class:</strong> {examClass || '___'}</span>
                            {headerSubject.trim() && (
                              <span className="text-indigo-700"><strong>Subject:</strong> {headerSubject.trim()}</span>
                            )}
                            <span><strong>Marks:</strong> {maxMarks || '100'}</span>
                          </div>
                          <div className="flex justify-between items-center">
                            <span><strong>Date:</strong> {examDate || '___/___/20__'}</span>
                            {time && <span><strong>Time:</strong> {time}</span>}
                          </div>
                        </div>
                      </div>
                    )
                  ) : (
                    <div className="p-4 text-center text-xs font-semibold text-slate-400 bg-white rounded-xl border border-slate-200">
                      Header is OFF
                    </div>
                  )}
                </div>

                {/* Font Size, Spacing & Header Toggle */}
                <div className="bg-white rounded-2xl border border-teal-200/80 p-4 sm:p-5 shadow-xs space-y-3.5">
                  <h3 className="text-sm font-black text-slate-900 flex items-center gap-2 pb-2.5 border-b border-slate-100">
                    <span className="p-1.5 rounded-lg bg-teal-50 text-teal-600"><Type className="w-4 h-4" /></span>
                    4. Font &amp; Spacing
                  </h3>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1.5">Font Size</label>
                    <div className="grid grid-cols-2 gap-2">
                      {[
                        { val: 'small', label: 'Small (10pt)' },
                        { val: 'medium', label: 'Medium (11pt)' },
                        { val: 'large', label: 'Large (12pt)' },
                        { val: 'xlarge', label: 'XL (14pt)' },
                      ].map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() => setFontSize(opt.val)}
                          className={`p-2 rounded-xl border text-xs font-bold transition cursor-pointer ${fontSize === opt.val
                            ? 'bg-indigo-50 border-indigo-400 text-indigo-800'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-white'
                            }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-600 mb-1.5">Question Spacing</label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { val: 'compact', label: 'Compact' },
                        { val: 'normal', label: 'Normal' },
                        { val: 'relaxed', label: 'Relaxed' },
                      ].map((opt) => (
                        <button
                          key={opt.val}
                          type="button"
                          onClick={() => setQuestionSpacing(opt.val)}
                          className={`py-2 px-2 rounded-xl border text-xs font-bold transition cursor-pointer ${questionSpacing === opt.val
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-white'
                            }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-3">
                    <span className="text-xs font-bold text-slate-700">Show Paper Header</span>
                    <label className="relative inline-flex items-center cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        className="sr-only peer"
                        checked={showPaperHeader}
                        onChange={(e) => {
                          setShowPaperHeader(e.target.checked);
                          if (!paperId) {
                            localStorage.setItem('mcq_exam_show_header', e.target.checked ? 'true' : 'false');
                          }
                        }}
                      />
                      <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
                    </label>
                  </div>

                  <div className="pt-2 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={closeSettingsPage}
                      className="flex-1 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer transition"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveSettingsPage}
                      disabled={isSaving}
                      className="flex-1 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-black cursor-pointer transition shadow-xs disabled:opacity-60"
                    >
                      {isSaving ? 'Saving...' : 'Save Settings'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Bottom AI Configuration Card (Full 12 Columns) */}
              <div className="xl:col-span-12 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-3.5">
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-2 pb-2.5 border-b border-slate-100">
                  <span className="p-1.5 rounded-lg bg-purple-50 text-purple-600"><Sparkles className="w-4 h-4" /></span>
                  5. AI Model Configuration
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3.5">
                  <div className={`p-3.5 rounded-xl border transition-all ${activeAiModel === 'gemini' ? 'border-purple-400 bg-purple-50/50' : 'border-slate-200 bg-slate-50/50'}`}>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="ai_model"
                        checked={activeAiModel === 'gemini'}
                        onChange={() => {
                          setActiveAiModel('gemini');
                          localStorage.setItem('jy_active_ai_model', 'gemini');
                        }}
                        className="w-4 h-4 text-purple-600"
                      />
                      <span className="text-sm font-bold text-slate-800">Google Gemini</span>
                    </label>
                    {activeAiModel === 'gemini' && (
                      <input
                        type="password"
                        value={geminiApiKey}
                        onChange={(e) => {
                          setGeminiApiKey(e.target.value);
                          localStorage.setItem('jy_gemini_api_key', e.target.value);
                        }}
                        className="mt-2.5 w-full rounded-lg border-slate-200 bg-white border p-2 text-xs outline-none"
                        placeholder="Gemini API Key (optional)"
                      />
                    )}
                  </div>

                  <div className={`p-3.5 rounded-xl border transition-all ${activeAiModel === 'claude' ? 'border-orange-400 bg-orange-50/50' : 'border-slate-200 bg-slate-50/50'}`}>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="ai_model"
                        checked={activeAiModel === 'claude'}
                        onChange={() => {
                          setActiveAiModel('claude');
                          localStorage.setItem('jy_active_ai_model', 'claude');
                        }}
                        className="w-4 h-4 text-orange-600"
                      />
                      <span className="text-sm font-bold text-slate-800">Anthropic Claude</span>
                    </label>
                    {activeAiModel === 'claude' && (
                      <input
                        type="password"
                        value={claudeApiKey}
                        onChange={(e) => {
                          setClaudeApiKey(e.target.value);
                          localStorage.setItem('jy_claude_api_key', e.target.value);
                        }}
                        className="mt-2.5 w-full rounded-lg border-slate-200 bg-white border p-2 text-xs outline-none"
                        placeholder="Claude API Key"
                      />
                    )}
                  </div>

                  <div className={`p-3.5 rounded-xl border transition-all ${activeAiModel === 'chatgpt' ? 'border-emerald-400 bg-emerald-50/50' : 'border-slate-200 bg-slate-50/50'}`}>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="ai_model"
                        checked={activeAiModel === 'chatgpt'}
                        onChange={() => {
                          setActiveAiModel('chatgpt');
                          localStorage.setItem('jy_active_ai_model', 'chatgpt');
                        }}
                        className="w-4 h-4 text-emerald-600"
                      />
                      <span className="text-sm font-bold text-slate-800">OpenAI ChatGPT</span>
                    </label>
                    {activeAiModel === 'chatgpt' && (
                      <input
                        type="password"
                        value={chatgptApiKey}
                        onChange={(e) => {
                          setChatgptApiKey(e.target.value);
                          localStorage.setItem('jy_chatgpt_api_key', e.target.value);
                        }}
                        className="mt-2.5 w-full rounded-lg border-slate-200 bg-white border p-2 text-xs outline-none"
                        placeholder="OpenAI API Key"
                      />
                    )}
                  </div>

                  <div className={`p-3.5 rounded-xl border transition-all ${activeAiModel === 'openrouter' ? 'border-blue-400 bg-blue-50/50' : 'border-slate-200 bg-slate-50/50'}`}>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="ai_model"
                        checked={activeAiModel === 'openrouter'}
                        onChange={() => {
                          setActiveAiModel('openrouter');
                          localStorage.setItem('jy_active_ai_model', 'openrouter');
                        }}
                        className="w-4 h-4 text-blue-600"
                      />
                      <span className="text-sm font-bold text-slate-800">OpenRouter</span>
                    </label>
                    {activeAiModel === 'openrouter' && (
                      <input
                        type="password"
                        value={openRouterApiKey}
                        onChange={(e) => {
                          setOpenRouterApiKey(e.target.value);
                          localStorage.setItem('jy_openrouter_api_key', e.target.value);
                        }}
                        className="mt-2.5 w-full rounded-lg border-slate-200 bg-white border p-2 text-xs outline-none"
                        placeholder="sk-or-v1-..."
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

          {/* Actions Toolbar (Editor & Preview View) */}
          {!isSettingsOpen && (
            <div className="bg-white border-b border-slate-200 px-4 py-3 flex items-center gap-2 md:gap-3 print:hidden shadow-sm z-10 overflow-x-auto whitespace-nowrap custom-scrollbar">
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  onClick={() => window.dispatchEvent(new CustomEvent('toggleDesktopSidebar'))}
                  className="p-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 rounded-xl transition-colors hidden lg:flex items-center justify-center border border-indigo-200 cursor-pointer"
                  title="Toggle Sidebar"
                >
                  <Menu className="w-5 h-5" />
                </button>
                <button
                  onClick={() => navigate(returnToPath)}
                  className="p-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors flex items-center justify-center cursor-pointer"
                  title={returnToPath.includes('competitive-exams') ? 'Back to Master Question Bank' : 'Go Back'}
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              </div>

              <div className="flex items-center gap-3 flex-shrink-0">
                <button
                  onClick={() => navigate('/question-bank/saved-papers')}
                  className="p-2 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 transition-all flex items-center gap-2 text-sm font-medium cursor-pointer"
                  title="Saved Papers"
                >
                  <BookOpen className="w-4 h-4" />
                  <span className="hidden sm:inline">Saved Papers</span>
                </button>
                <button
                  onClick={toggleFullScreen}
                  className="p-2 bg-slate-100 text-slate-700 rounded-xl hover:bg-slate-200 transition-all flex items-center gap-2 cursor-pointer"
                  title="Full Screen"
                >
                  <Maximize className="w-5 h-5" />
                </button>
                <div className="w-px h-6 bg-slate-200 mx-1 hidden md:block"></div>
                <button
                  onClick={openSettingsPage}
                  className="px-4 py-2 bg-white border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-xl font-medium transition-all items-center gap-2 hidden md:flex cursor-pointer"
                >
                  <Settings className="w-4 h-4" />
                  Paper Settings
                </button>

                <button
                  onClick={() => setIsBankModalOpen(true)}
                  className="px-3 py-1.5 md:px-4 md:py-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-lg md:rounded-xl hover:shadow-lg hover:shadow-blue-500/30 font-bold text-xs md:text-sm md:font-medium transition-all flex items-center gap-1.5 md:gap-2 shadow-sm cursor-pointer"
                >
                  <Database className="w-3.5 h-3.5 md:w-4 md:h-4" />
                  <span className="hidden sm:inline">Import from Bank</span>
                </button>

                <button
                  onClick={() => {
                    if (isDemoSandbox) {
                      toast.error('AI Question Generation is locked in the Live Demo Sandbox. It does not work in Demo mode.');
                      return;
                    }
                    setIsAiModalOpen(true);
                  }}
                  title={isDemoSandbox ? 'Locked in Demo Sandbox' : 'Generate questions with AI'}
                  className={`px-3 py-1.5 md:px-4 md:py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white rounded-lg md:rounded-xl hover:shadow-lg hover:shadow-purple-500/30 font-bold text-xs md:text-sm md:font-medium transition-all flex items-center gap-1.5 md:gap-2 shadow-sm cursor-pointer ${isDemoSandbox ? 'opacity-80' : ''}`}
                >
                  {isDemoSandbox ? <Lock className="w-3.5 h-3.5 md:w-4 md:h-4 text-amber-300" /> : <Sparkles className="w-3.5 h-3.5 md:w-4 md:h-4" />}
                  <span className="hidden sm:inline">AI Gen</span>
                </button>

                <button
                  onClick={handleDownloadPdf}
                  disabled={isDownloadingPdf}
                  title={isDemoSandbox ? 'Locked in Demo Sandbox' : 'Download PDF'}
                  className={`px-3 py-1.5 md:hidden bg-gradient-to-r from-emerald-600 to-teal-600 text-white rounded-lg shadow-sm font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-60 active:scale-95 ${isDemoSandbox ? 'opacity-80' : ''}`}
                >
                  {isDownloadingPdf ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : isDemoSandbox ? (
                    <Lock className="w-3.5 h-3.5 text-amber-200" />
                  ) : (
                    <Download className="w-3.5 h-3.5" />
                  )}
                  <span>{isDownloadingPdf ? 'Wait...' : 'PDF'}</span>
                </button>

                <button
                  onClick={handleSave}
                  disabled={isSaving}
                  className="px-3 py-1.5 md:px-4 md:py-2 bg-indigo-600 text-white rounded-lg md:rounded-xl hover:bg-indigo-700 font-bold text-xs md:text-sm md:font-medium transition-all flex items-center gap-1.5 md:gap-2 disabled:opacity-60 shadow-sm cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5 md:w-4 md:h-4" />
                  <span className="hidden sm:inline">{isSaving ? 'Saving...' : paperId ? 'Update' : 'Save'}</span>
                </button>

                <button
                  onClick={handleDownloadPdf}
                  disabled={isDownloadingPdf}
                  className={`px-4 py-2 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-700 hover:to-teal-700 text-white rounded-xl font-bold text-sm shadow-md shadow-emerald-500/20 hover:shadow-lg hover:shadow-emerald-500/30 transition-all items-center gap-2 hidden md:flex disabled:opacity-60 cursor-pointer active:scale-95 ${isDemoSandbox ? 'opacity-80' : ''}`}
                  title={isDemoSandbox ? 'Locked in Demo Sandbox' : 'Download PDF directly to device (Instant Vector PDF)'}
                >
                  {isDownloadingPdf ? (
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                  ) : isDemoSandbox ? (
                    <Lock className="w-4 h-4 text-amber-200" />
                  ) : (
                    <Download className="w-4 h-4" />
                  )}
                  <span>{isDownloadingPdf ? 'Opening PDF...' : 'Download PDF'}</span>
                </button>

                <button
                  onClick={handlePrint}
                  disabled={isDownloadingPdf}
                  title={isDemoSandbox ? 'Locked in Demo Sandbox' : 'Print A4'}
                  className={`px-4 py-2 bg-slate-800 text-white rounded-xl hover:bg-slate-900 font-medium transition-all items-center gap-2 hidden md:flex cursor-pointer ${isDemoSandbox ? 'opacity-80' : ''}`}
                >
                  {isDemoSandbox ? <Lock className="w-4 h-4 text-amber-300" /> : <Printer className="w-4 h-4" />}
                  Print A4
                </button>
              </div>
            </div>
          )}

          {/* Main Dual Layout Content */}
          {!isSettingsOpen && (
            <div className="flex-1 flex overflow-hidden print:overflow-visible h-[calc(100vh-80px)] print:h-auto print:block">
              <style>{`
  @media screen and (min-width: 768px) {
    .split-left { width: ${leftWidth}% !important; }
    .split-right { width: ${100 - leftWidth}% !important; }
  }
`}</style>
              {/* Left Side: Editor (Hidden on Print) */}
              <div className={`w-full split-left p-4 md:p-6 overflow-y-auto border-slate-200 bg-white print:hidden custom-scrollbar pb-24 md:pb-6 ${mobileTab === 'editor' ? 'block' : 'hidden md:block'}`}>
                <div className="h-full flex flex-col pb-20">

                  {/* Desktop Editor Header Toolbar */}
                  <div className="border-b border-slate-100 pb-3 mb-3 hidden md:flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <input
                        type="file"
                        ref={imageInputRef}
                        accept="image/*"
                        onChange={handleImageUploadForEditor}
                        className="hidden"
                      />

                      {/* 1. Insert Image Button */}
                      <button
                        type="button"
                        onClick={() => imageInputRef.current?.click()}
                        className="px-3.5 py-2 bg-gradient-to-r from-purple-600 via-purple-700 to-indigo-700 hover:from-purple-700 hover:to-indigo-800 text-white text-xs font-bold rounded-xl transition-all duration-200 flex items-center gap-2 shadow-sm shadow-purple-500/25 hover:shadow-md hover:shadow-purple-500/35 hover:scale-[1.02] active:scale-95 cursor-pointer border border-purple-400/30"
                        title="Insert or Upload Image"
                      >
                        <div className="w-5 h-5 rounded-lg bg-white/20 flex items-center justify-center">
                          <ImagePlus className="w-3.5 h-3.5 text-white" />
                        </div>
                        <span>Insert Image</span>
                      </button>

                      {/* 2. Image Sizes & Move Button */}
                      <button
                        type="button"
                        onClick={() => setIsImageSizeModalOpen(true)}
                        className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all duration-200 flex items-center gap-2 border shadow-sm cursor-pointer hover:scale-[1.02] active:scale-95 ${(activeImages.length > 0 || floatingImagesList.length > 0)
                          ? 'bg-gradient-to-r from-indigo-600 via-indigo-700 to-pink-600 hover:from-indigo-700 hover:to-pink-700 text-white border-indigo-400/30 shadow-indigo-500/25 hover:shadow-md'
                          : 'bg-white hover:bg-slate-50 text-slate-700 hover:text-indigo-600 border-slate-200 hover:border-indigo-300 shadow-slate-200/50 hover:shadow-xs'
                          }`}
                        title="Change Image Sizes, Alignments & Question Positions"
                      >
                        <div className={`w-5 h-5 rounded-lg flex items-center justify-center ${(activeImages.length > 0 || floatingImagesList.length > 0)
                          ? 'bg-white/20 text-white'
                          : 'bg-indigo-50 text-indigo-600'
                          }`}>
                          <Sliders className="w-3.5 h-3.5" />
                        </div>
                        <span>Image Sizes & Move</span>
                        {(activeImages.length + floatingImagesList.length) > 0 ? (
                          <span className="bg-white text-indigo-700 font-black rounded-full px-2 py-0.5 text-[10px] leading-tight shadow-xs">
                            {activeImages.length + floatingImagesList.length}
                          </span>
                        ) : (
                          <span className="bg-slate-100 text-slate-500 font-semibold rounded-full px-1.5 py-0.5 text-[10px]">
                            0
                          </span>
                        )}
                      </button>

                      {/* 3. Auto-Align Format Button */}
                      <button
                        type="button"
                        onClick={autoFormatText}
                        className="px-3.5 py-2 bg-gradient-to-r from-blue-600 via-cyan-600 to-teal-600 hover:from-blue-700 hover:to-teal-700 text-white text-xs font-bold rounded-xl transition-all duration-200 flex items-center gap-2 shadow-sm shadow-blue-500/25 hover:shadow-md hover:shadow-blue-500/35 hover:scale-[1.02] active:scale-95 cursor-pointer border border-cyan-400/30"
                        title="Auto-align Options (A), (B), (C), (D) and Clean Formatting"
                      >
                        <div className="w-5 h-5 rounded-lg bg-white/20 flex items-center justify-center">
                          <Wand2 className="w-3.5 h-3.5 text-white" />
                        </div>
                        <span>Auto-Align Format</span>
                      </button>

                      {/* 4. Option Layouts Button (1x4 / 2x2 / 1x1 Visual Manager) */}
                      <button
                        type="button"
                        onClick={() => setIsOptionLayoutModalOpen(true)}
                        className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all duration-200 flex items-center gap-2 border shadow-sm cursor-pointer hover:scale-[1.02] active:scale-95 ${customLayoutCount > 0
                          ? 'bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:from-emerald-700 hover:to-cyan-700 text-white border-emerald-400/30 shadow-emerald-500/25 hover:shadow-md'
                          : 'bg-white hover:bg-emerald-50/60 text-slate-700 hover:text-emerald-700 border-slate-200 hover:border-emerald-300 shadow-slate-200/50 hover:shadow-xs'
                          }`}
                        title="Choose 1x4, 2x2, 1x1, or Auto option layout for any question without typing tags"
                      >
                        <div className={`w-5 h-5 rounded-lg flex items-center justify-center ${customLayoutCount > 0
                          ? 'bg-white/20 text-white'
                          : 'bg-emerald-50 text-emerald-600'
                          }`}>
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                            <rect width="7" height="7" x="3" y="3" rx="1.5" />
                            <rect width="7" height="7" x="14" y="3" rx="1.5" />
                            <rect width="7" height="7" x="14" y="14" rx="1.5" />
                            <rect width="7" height="7" x="3" y="14" rx="1.5" />
                          </svg>
                        </div>
                        <span>Option Layouts</span>
                        {customLayoutCount > 0 && (
                          <span className="bg-white text-emerald-700 font-black rounded-full px-2 py-0.5 text-[10px] leading-tight shadow-xs">
                            {customLayoutCount}
                          </span>
                        )}
                      </button>

                      {/* 5. Shuffle Questions Button (subject-wise) */}
                      <button
                        type="button"
                        onClick={openShuffleModal}
                        className="px-3.5 py-2 bg-gradient-to-r from-violet-600 via-fuchsia-600 to-pink-600 hover:from-violet-700 hover:to-pink-700 text-white text-xs font-bold rounded-xl transition-all duration-200 flex items-center gap-2 shadow-sm shadow-fuchsia-500/25 hover:shadow-md hover:shadow-fuchsia-500/35 hover:scale-[1.02] active:scale-95 cursor-pointer border border-fuchsia-400/30"
                        title="Shuffle question order subject-wise (options, LaTeX, images and answer key stay correct)"
                      >
                        <div className="w-5 h-5 rounded-lg bg-white/20 flex items-center justify-center">
                          <Shuffle className="w-3.5 h-3.5 text-white" />
                        </div>
                        <span>Shuffle Questions</span>
                      </button>
                    </div>

                    {/* Status / Question Count indicator */}
                    <div className="text-[11px] font-semibold text-slate-400 hidden xl:flex items-center gap-2">
                      <span className="bg-slate-100 px-2.5 py-1 rounded-lg text-slate-700 font-bold border border-slate-200/70">{availableQuestions.length} Questions</span>
                      <span className="text-slate-300">•</span>
                      <span className="bg-emerald-50 text-emerald-700 border border-emerald-200/60 px-2.5 py-1 rounded-lg font-bold flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                        LaTeX & Math Supported
                      </span>
                    </div>
                  </div>

                  {/* Mobile Quick Action Buttons Bar */}
                  <div className="md:hidden flex items-center justify-between gap-1.5 pb-2.5 border-b border-slate-100 mb-2.5 flex-wrap">
                    <span className="text-xs font-bold text-slate-700">Questions Editor</span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        onClick={() => imageInputRef.current?.click()}
                        className="px-2.5 py-1.5 bg-gradient-to-r from-purple-600 to-indigo-600 text-white text-xs font-bold rounded-lg shadow-xs flex items-center gap-1"
                      >
                        <ImagePlus className="w-3 h-3" /> Image
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsImageSizeModalOpen(true)}
                        className={`px-2.5 py-1.5 text-xs font-bold rounded-lg shadow-xs flex items-center gap-1 ${(activeImages.length + floatingImagesList.length) > 0
                          ? 'bg-gradient-to-r from-indigo-600 to-pink-600 text-white'
                          : 'bg-white text-slate-700 border border-slate-200'
                          }`}
                      >
                        <Sliders className="w-3 h-3" /> Sizes {(activeImages.length + floatingImagesList.length) > 0 && `(${activeImages.length + floatingImagesList.length})`}
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsOptionLayoutModalOpen(true)}
                        className={`px-2.5 py-1.5 text-xs font-bold rounded-lg shadow-xs flex items-center gap-1 ${customLayoutCount > 0
                          ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white'
                          : 'bg-white text-slate-700 border border-slate-200'
                          }`}
                      >
                        <span>Layouts {customLayoutCount > 0 && `(${customLayoutCount})`}</span>
                      </button>
                      <button
                        onClick={autoFormatText}
                        className="px-2.5 py-1.5 bg-gradient-to-r from-blue-600 to-teal-600 text-white text-xs font-bold rounded-lg shadow-xs flex items-center gap-1"
                      >
                        <Wand2 className="w-3 h-3" /> Align
                      </button>
                      <button
                        type="button"
                        onClick={openShuffleModal}
                        className="px-2.5 py-1.5 bg-gradient-to-r from-violet-600 to-pink-600 text-white text-xs font-bold rounded-lg shadow-xs flex items-center gap-1"
                      >
                        <Shuffle className="w-3 h-3" /> Shuffle
                      </button>
                    </div>
                  </div>

                  {/* Subject Buttons Bar - Premium Executive Styling */}
                  <div className="flex items-center gap-2 mt-1 mb-3.5 p-1.5 bg-slate-100/80 border border-slate-200/80 rounded-2xl overflow-x-auto custom-scrollbar flex-shrink-0 shadow-inner">
                    <div className="flex items-center gap-1.5 px-2 py-1 text-slate-500 text-[11px] font-black uppercase tracking-wider flex-shrink-0 select-none">
                      <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Subjects:</span>
                    </div>

                    {(selectedSubjects.length > 0 ? selectedSubjects : ['General']).map(subj => {
                      const content = subjectContents[subj] || '';
                      const hasContent = content.trim() !== '';
                      const subjQuestions = (content.match(/^\s*(?:\d+|Q\d+|Question\s*\d+)[\.\)]/gim) || []).length;
                      const isActive = activeSubjectTab === subj;

                      return (
                        <button
                          key={subj}
                          onClick={() => setActiveSubjectTab(subj)}
                          type="button"
                          className={`px-4 py-2 rounded-xl font-bold text-xs md:text-sm transition-all duration-200 whitespace-nowrap flex-shrink-0 flex items-center gap-2 cursor-pointer ${isActive
                            ? 'bg-gradient-to-r from-blue-600 via-indigo-600 to-indigo-700 text-white shadow-md shadow-blue-500/25 border border-indigo-400/40 scale-[1.02]'
                            : hasContent
                              ? 'bg-white text-slate-800 border border-slate-200 hover:border-indigo-300 hover:text-indigo-600 shadow-2xs hover:shadow-xs'
                              : 'bg-slate-50/80 text-slate-500 hover:text-slate-800 hover:bg-white border border-transparent hover:border-slate-200'
                            }`}
                        >
                          <span className="tracking-wide">{subj}</span>

                          {/* Question Count or Status Badge */}
                          {subjQuestions > 0 ? (
                            <span className={`text-[10px] font-black px-2 py-0.5 rounded-full ${isActive
                              ? 'bg-white/20 text-white border border-white/30'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              }`}>
                              {subjQuestions} Qs
                            </span>
                          ) : hasContent ? (
                            <span className={`w-2 h-2 rounded-full ${isActive ? 'bg-white animate-pulse' : 'bg-emerald-500'
                              }`} />
                          ) : null}

                          {/* Remove Subject Button (X) if multiple subjects exist */}
                          {selectedSubjects.length > 1 && (
                            <span
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveSubject(subj);
                              }}
                              className={`ml-1 p-0.5 rounded-md transition-colors hover:bg-rose-500 hover:text-white ${isActive ? 'text-white/70 hover:text-white' : 'text-slate-400 hover:text-white'
                                }`}
                              title={`Remove ${subj} from paper`}
                            >
                              <X className="w-3.5 h-3.5" />
                            </span>
                          )}
                        </button>
                      );
                    })}

                    {/* Add / Manage Subjects Button */}
                    <button
                      type="button"
                      onClick={openSettingsPage}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold bg-white hover:bg-indigo-50 text-slate-600 hover:text-indigo-600 border border-dashed border-slate-300 hover:border-indigo-400 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shadow-2xs flex-shrink-0"
                      title="Add or manage subjects in Paper Settings"
                    >
                      <Plus className="w-3.5 h-3.5 text-indigo-500" />
                      <span>Manage Subjects</span>
                    </button>
                  </div>

                  {/* Clean Editor Textarea - Full vertical space */}
                  <textarea
                    ref={textareaRef}
                    value={subjectContents[activeSubjectTab] || ''}
                    onChange={(e) => setSubjectContents({ ...subjectContents, [activeSubjectTab]: e.target.value })}
                    onPaste={handleEditorPaste}
                    onKeyDown={(e) => handleEditorKeyDown(e, subjectContents[activeSubjectTab] || '', (val) => setSubjectContents({ ...subjectContents, [activeSubjectTab]: val }))}
                    className="w-full flex-1 rounded-2xl border border-slate-200 bg-slate-50 p-5 font-mono text-sm leading-relaxed focus:ring-2 focus:ring-blue-500/20 outline-none min-h-[450px] resize-none shadow-inner"
                    placeholder={`Enter questions for ${activeSubjectTab}...\n1.Question text\n(A) Option A\n(B) Option B\n(C) Option C\n(D) Option D`}
                  />
                </div>
              </div>

              {/* Resizer */}
              <div
                className="w-2.5 bg-slate-100 hover:bg-blue-100 active:bg-blue-200 cursor-col-resize flex flex-col justify-center items-center group transition-colors print:hidden hidden md:flex border-l border-r border-slate-200 z-10"
                onPointerDown={(e) => {
                  e.preventDefault();
                  const startX = e.clientX;
                  const startWidth = leftWidth;
                  const containerWidth = containerRef.current?.offsetWidth || window.innerWidth;

                  const onMove = (eMove: PointerEvent) => {
                    const deltaX = eMove.clientX - startX;
                    const deltaPct = (deltaX / containerWidth) * 100;
                    let newWidth = startWidth + deltaPct;
                    if (newWidth < 20) newWidth = 20;
                    if (newWidth > 80) newWidth = 80;
                    setLeftWidth(newWidth);
                  };

                  const onUp = () => {
                    window.removeEventListener('pointermove', onMove);
                    window.removeEventListener('pointerup', onUp);
                  };

                  window.addEventListener('pointermove', onMove);
                  window.addEventListener('pointerup', onUp);
                }}
              >
                <div className="flex flex-col gap-1 items-center justify-center h-8 w-4 rounded-full bg-white shadow-sm border border-slate-300 text-slate-400 group-hover:text-blue-500 group-hover:border-blue-400 transition-colors">
                  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18-6-6 6-6" /><path d="m15 6 6 6-6 6" /></svg>
                </div>
              </div>

              {/* Right Side: Live Preview */}
              <div className={`w-full split-right h-full bg-slate-100 print:w-full print:h-auto print:bg-white flex-col relative overflow-hidden print:overflow-visible print:block ${mobileTab === 'preview' ? 'flex' : 'hidden md:flex'}`}>

                {/* Dedicated Non-Scrolling Executive Header Toolbar (Separated from Paper Scroll Area) */}
                <div className="flex-shrink-0 relative z-30 bg-white border-b border-slate-200 print:hidden shadow-xs">
                  <div className="px-3 md:px-5 py-2 flex justify-between items-center gap-2 flex-nowrap">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="relative flex h-2.5 w-2.5 flex-shrink-0">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                      </span>
                      <h3 className="font-bold text-slate-800 text-xs md:text-sm tracking-wide whitespace-nowrap">
                        Live Preview
                      </h3>
                      <span className="text-[11px] text-slate-400 font-medium hidden xl:inline whitespace-nowrap">
                        • A4 Page Layout
                      </span>
                    </div>

                    {/* Professional Zoom Control Toolbar */}
                    <div className="flex items-center gap-1 md:gap-1.5 bg-slate-100/90 p-1 rounded-xl border border-slate-200 shadow-inner flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => setZoomLevel(z => Math.max(0.3, Number((z - 0.1).toFixed(2))))}
                        className="p-1.5 bg-white hover:bg-slate-50 text-slate-600 hover:text-blue-600 rounded-lg transition-all cursor-pointer shadow-2xs border border-slate-200/80 disabled:opacity-30 disabled:cursor-not-allowed active:scale-95"
                        title="Zoom Out (-10%)"
                        disabled={zoomLevel <= 0.3}
                      >
                        <ZoomOut className="w-3.5 h-3.5 md:w-4 md:h-4" />
                      </button>

                      <span className="text-xs font-black text-slate-800 min-w-[48px] text-center bg-white py-1 px-2 rounded-lg border border-slate-200/90 shadow-2xs select-none font-mono">
                        {Math.round(zoomLevel * 100)}%
                      </span>

                      <button
                        type="button"
                        onClick={() => setZoomLevel(z => Math.min(1.8, Number((z + 0.1).toFixed(2))))}
                        className="p-1.5 bg-white hover:bg-slate-50 text-slate-600 hover:text-blue-600 rounded-lg transition-all cursor-pointer shadow-2xs border border-slate-200/80 disabled:opacity-30 disabled:cursor-not-allowed active:scale-95"
                        title="Zoom In (+10%)"
                        disabled={zoomLevel >= 1.8}
                      >
                        <ZoomIn className="w-3.5 h-3.5 md:w-4 md:h-4" />
                      </button>

                      <div className="h-5 w-[1px] bg-slate-200 mx-0.5 md:mx-1" />

                      {/* Dedicated 100% Button */}
                      <button
                        type="button"
                        onClick={() => setZoomLevel(1.0)}
                        className={`px-2.5 md:px-3 py-1.5 text-xs font-bold rounded-lg transition-all duration-200 cursor-pointer flex items-center gap-1 shadow-2xs active:scale-95 whitespace-nowrap ${Math.round(zoomLevel * 100) === 100
                          ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-xs border border-indigo-500/50'
                          : 'bg-white hover:bg-indigo-50/50 text-slate-700 hover:text-indigo-600 border border-slate-200 hover:border-indigo-300'
                          }`}
                        title="Actual 100% A4 Print Size"
                      >
                        <span>100%</span>
                      </button>

                      {/* Dedicated Fit Button */}
                      <button
                        type="button"
                        onClick={() => setZoomLevel(window.innerWidth <= 768 ? 0.52 : 0.85)}
                        className={`px-2.5 md:px-3 py-1.5 text-xs font-bold rounded-lg transition-all duration-200 cursor-pointer flex items-center gap-1 shadow-2xs active:scale-95 whitespace-nowrap ${(window.innerWidth <= 768 ? Math.round(zoomLevel * 100) === 52 : Math.round(zoomLevel * 100) === 85)
                          ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-xs border border-blue-500/50'
                          : 'bg-blue-50/80 hover:bg-blue-100/80 text-blue-700 hover:text-blue-800 border border-blue-200/80'
                          }`}
                        title="Fit to Screen Width"
                      >
                        <Maximize className="w-3 h-3" />
                        <span>Fit</span>
                      </button>
                    </div>
                  </div>

                  {/* Clean Subject Filter Strip (Always readable without overlapping Zoom or Title) */}
                  {selectedSubjects.length > 1 && (
                    <div className="px-3 md:px-5 py-1.5 bg-slate-50/90 border-t border-slate-200/70 flex items-center gap-1.5 overflow-x-auto custom-scrollbar">
                      <button
                        type="button"
                        onClick={() => setPreviewSubjectFilter('all')}
                        className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer whitespace-nowrap flex-shrink-0 ${previewSubjectFilter === 'all'
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'text-slate-600 hover:text-blue-600 bg-white border border-slate-200/80'
                          }`}
                        title="Preview and Print ALL subjects combined"
                      >
                        All ({selectedSubjects.length})
                      </button>
                      {selectedSubjects.map(subj => {
                        const count = (subjectContents[subj]?.match(/^\s*(?:\d+|Q\d+)[\.\)]/gim) || []).length;
                        const isFilterActive = previewSubjectFilter === subj;
                        return (
                          <button
                            key={subj}
                            type="button"
                            onClick={() => setPreviewSubjectFilter(subj)}
                            className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer flex items-center gap-1.5 whitespace-nowrap flex-shrink-0 ${isFilterActive
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : 'text-slate-600 hover:text-indigo-600 bg-white border border-slate-200/80'
                              }`}
                            title={`Preview and Print ONLY ${subj} paper`}
                          >
                            <span>{subj}</span>
                            {count > 0 && (
                              <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${isFilterActive ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-700'
                                }`}>
                                {count}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto overflow-x-auto custom-scrollbar print:p-0 print:block print:overflow-visible">
                  <div className="min-w-full w-fit flex justify-center items-start p-2 md:p-8 pb-40 md:pb-10 print:p-0 print:block">
                    <div
                      className="dynamic-paper-scale origin-top transition-all duration-150 print:!transform-none"
                      style={{
                        zoom: zoomLevel,
                        ['--paper-zoom' as any]: zoomLevel,
                      }}
                    >
                      <LiveLatexPreview
                        subjectContents={subjectContents}
                        examName={examName}
                        examDate={examDate}
                        examClass={examClass}
                        realSubject={headerSubject.trim()}
                        hideHeaderSubjectIfEmpty={true}
                        examSubject={selectedSubjects.join(', ')}
                        selectedSubjects={
                          previewSubjectFilter !== 'all'
                            ? [previewSubjectFilter]
                            : selectedSubjects.length > 0
                              ? selectedSubjects
                              : Object.keys(subjectContents).length > 0
                                ? Object.keys(subjectContents)
                                : ['General']
                        }
                        logoBase64={logoBase64}
                        schoolName={schoolName}
                        schoolSubtitle={schoolSubtitle}
                        schoolAddress={schoolAddress}
                        headerTextScale={headerTextScale}
                        headerLogoSize={headerLogoSize}
                        headerMode={headerMode}
                        headerBannerBase64={headerBannerBase64}
                        bannerShowMetaRow={bannerShowMetaRow}
                        maxMarks={maxMarks}
                        time={time}
                        instructions={instructions.split('\n').filter(i => i.trim() !== '')}
                        isDoubleColumn={false}
                        inlineImages={inlineImages}
                        onImageUpdate={(id, updates) => setInlineImages(prev => ({ ...prev, [id]: { ...(prev[id] as FloatingImage), ...updates } }))}
                        onImageDelete={(id) => {
                          setInlineImages(prev => {
                            const newImgs = { ...prev };
                            delete newImgs[id];
                            return newImgs;
                          });
                        }}
                        fontSize={fontSize}
                        questionSpacing={questionSpacing}
                        showHeader={showPaperHeader}
                      />
                    </div>
                  </div>
                </div>
              </div>

            </div>
          )}

          {/* Mobile Bottom Navigation */}
          {!isSettingsOpen && (
            <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 flex justify-between items-center px-4 py-3 pb-[max(20px,env(safe-area-inset-bottom))] z-50 shadow-[0_-10px_40px_rgba(0,0,0,0.08)] rounded-t-3xl print:hidden">
              <button
                onClick={() => setMobileTab('editor')}
                className={`flex-1 flex flex-col items-center justify-center p-2 rounded-2xl transition-all ${mobileTab === 'editor' ? 'text-blue-600 bg-blue-50 scale-105' : 'text-slate-500 hover:bg-slate-50'}`}
              >
                <div className="w-6 h-6 mb-1"><PenTool className="w-full h-full" /></div>
                <span className="text-[11px] font-black tracking-wide">Edit</span>
              </button>
              <button
                onClick={() => setMobileTab('preview')}
                className={`flex-1 flex flex-col items-center justify-center p-2 rounded-2xl transition-all ${mobileTab === 'preview' ? 'text-emerald-600 bg-emerald-50 scale-105' : 'text-slate-500 hover:bg-slate-50'}`}
              >
                <div className="w-6 h-6 mb-1"><Eye className="w-full h-full" /></div>
                <span className="text-[11px] font-black tracking-wide">Preview</span>
              </button>
              <button
                onClick={openSettingsPage}
                className="flex-1 flex flex-col items-center justify-center p-2 rounded-2xl transition-all text-slate-500 hover:bg-slate-50 hover:text-indigo-600"
              >
                <div className="w-6 h-6 mb-1"><Settings className="w-full h-full" /></div>
                <span className="text-[11px] font-black tracking-wide">Settings</span>
              </button>
            </div>
          )}

          {/* Dedicated Image Size, Position & Move Modal */}
          {isImageSizeModalOpen && (
            <div className="fixed inset-0 z-[200] bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 md:p-6 animate-in fade-in duration-200">
              <div className="bg-white rounded-3xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-200">
                {/* Modal Header */}
                <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-purple-600 via-indigo-600 to-blue-600 text-white flex-shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-white/20 rounded-xl backdrop-blur-md">
                      <Sliders className="w-5 h-5 text-white" />
                    </div>
                    <div>
                      <h2 className="font-bold text-base md:text-lg text-white">
                        Image Sizes &amp; Position Controls
                      </h2>
                      <p className="text-xs text-purple-100">
                        Subject: <span className="font-bold underline">{activeSubjectTab}</span> • {activeImages.length} inline images {floatingImagesList.length > 0 && `• ${floatingImagesList.length} free drag`}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => setIsImageSizeModalOpen(false)}
                    className="p-2 hover:bg-white/20 rounded-full transition-colors text-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Quick Bulk Actions Bar */}
                {activeImages.length > 1 && (
                  <div className="px-6 py-3 bg-indigo-50/80 border-b border-indigo-100 flex items-center justify-between flex-wrap gap-2 flex-shrink-0">
                    <span className="text-xs font-bold text-indigo-900">
                      Apply to All Images:
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          let content = subjectContents[activeSubjectTab] || '';
                          activeImages.forEach(img => {
                            content = content.replace(img.fullMatch, `[IMAGE:${img.id}| large]`);
                          });
                          setSubjectContents(prev => ({ ...prev, [activeSubjectTab]: content }));
                          toast.success('All images set to Large (380px)! ⭐');
                        }}
                        className="px-3 py-1 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-lg shadow-xs transition-all cursor-pointer"
                      >
                        All Large (380px) ⭐
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          let content = subjectContents[activeSubjectTab] || '';
                          activeImages.forEach(img => {
                            content = content.replace(img.fullMatch, `[IMAGE:${img.id}| full]`);
                          });
                          setSubjectContents(prev => ({ ...prev, [activeSubjectTab]: content }));
                          toast.success('All images set to Full Width (100%)!');
                        }}
                        className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-xs transition-all cursor-pointer"
                      >
                        All Full Width (100%)
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          let content = subjectContents[activeSubjectTab] || '';
                          activeImages.forEach(img => {
                            content = content.replace(img.fullMatch, `[IMAGE:${img.id}]`);
                          });
                          setSubjectContents(prev => ({ ...prev, [activeSubjectTab]: content }));
                          toast.success('All images reset to Medium (240px)!');
                        }}
                        className="px-3 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold rounded-lg transition-all cursor-pointer"
                      >
                        Reset All (Medium)
                      </button>
                    </div>
                  </div>
                )}

                {/* Modal Body: List of Images */}
                <div className="p-4 md:p-6 overflow-y-auto flex-1 custom-scrollbar space-y-5">

                  {/* Free-Floating Images List if any */}
                  {floatingImagesList.length > 0 && (
                    <div className="space-y-3 p-4 bg-purple-50/70 border border-purple-200 rounded-2xl">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-purple-900 flex items-center gap-1.5">
                          <Move className="w-4 h-4 text-purple-600" />
                          Free-Floating Images on Paper:
                        </span>
                        <span className="text-[11px] text-purple-700">
                          (Drag anywhere on the preview paper using your mouse)
                        </span>
                      </div>
                      {floatingImagesList.map(([id, imgObj]) => {
                        const fImg = imgObj as FloatingImage;
                        return (
                          <div key={id} className="flex items-center justify-between bg-white p-3 rounded-xl border border-purple-100 shadow-xs flex-wrap gap-2">
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-12 rounded-lg border border-slate-200 bg-slate-50 overflow-hidden flex-shrink-0 flex items-center justify-center p-1">
                                <img src={fImg.dataUrl} alt="Floating" className="max-w-full max-h-full object-contain" />
                              </div>
                              <div>
                                <span className="font-mono text-xs font-bold text-purple-800 bg-purple-100 px-2 py-0.5 rounded-md">
                                  [IMG:{id}]
                                </span>
                                <span className="text-xs text-slate-500 ml-2">X: {Math.round(fImg.x)}px, Y: {Math.round(fImg.y)}px</span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => convertToInline(id)}
                              className="px-3 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold rounded-lg border border-indigo-200 transition-colors cursor-pointer"
                            >
                              📌 Convert Back to Inline Text
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {activeImages.length === 0 && floatingImagesList.length === 0 ? (
                    <div className="text-center py-12 text-slate-400">
                      <ImagePlus className="w-12 h-12 mx-auto mb-3 text-slate-300" />
                      <p className="font-semibold text-slate-700">No images found in this subject</p>
                      <p className="text-xs text-slate-400 mt-1">
                        Click &quot;Insert Image&quot; in the toolbar above or paste an image directly (Ctrl+V).
                      </p>
                    </div>
                  ) : (
                    activeImages.map((img, idx) => {
                      const currentSize = (img.size || '').toLowerCase();
                      const currentAlign = (img.align || 'center').toLowerCase();
                      const imgData = inlineImages[img.id];
                      const imgSrc = typeof imgData === 'string' ? imgData : (imgData ? (imgData as FloatingImage).dataUrl : '');

                      return (
                        <div
                          key={idx}
                          className="p-4 md:p-5 rounded-2xl border border-slate-200 bg-white hover:border-purple-300 shadow-sm transition-all flex flex-col gap-4"
                        >
                          {/* Top Row: Thumbnail + Info + Free Drag Toggle */}
                          <div className="flex items-center justify-between flex-wrap gap-3 pb-3 border-b border-slate-100">
                            <div className="flex items-center gap-3">
                              {imgSrc ? (
                                <div className="w-16 h-16 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden flex-shrink-0 flex items-center justify-center p-1">
                                  <img src={imgSrc} alt="Preview" className="max-w-full max-h-full object-contain" />
                                </div>
                              ) : (
                                <div className="w-16 h-16 rounded-xl border border-purple-100 bg-purple-50 flex-shrink-0 flex items-center justify-center text-purple-600 font-bold text-xs">
                                  IMG #{idx + 1}
                                </div>
                              )}
                              <div>
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-xs font-black text-purple-800 bg-purple-100 px-2.5 py-0.5 rounded-lg border border-purple-200">
                                    [IMAGE:{img.id}]
                                  </span>
                                  <span className="text-xs font-bold text-slate-700">
                                    Image {idx + 1}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500">
                                  <span>Size: <strong className="text-indigo-600 uppercase font-black">{img.size || 'medium'}</strong></span>
                                  <span>•</span>
                                  <span>Align: <strong className="text-purple-700 uppercase font-black">{currentAlign || 'center'}</strong></span>
                                </div>
                              </div>
                            </div>

                            {/* Free Drag on Paper Toggle */}
                            <button
                              type="button"
                              onClick={() => convertToFreeFloating(img.fullMatch, img.id)}
                              className="px-3 py-1.5 text-xs font-bold rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                              title="Convert to mouse draggable anywhere on preview paper"
                            >
                              <Move className="w-3.5 h-3.5" />
                              <span>Enable Free Drag</span>
                            </button>
                          </div>

                          {/* Control Section 1: Size Options */}
                          <div>
                            <span className="text-[11px] font-black uppercase text-slate-400 tracking-wider block mb-1.5">
                              1. Image Size:
                            </span>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {[
                                { label: 'Small (130px)', val: 'small' },
                                { label: 'Medium (240px)', val: 'medium' },
                                { label: 'Large (380px) ⭐', val: 'large' },
                                { label: 'Full Width (100%)', val: 'full' },
                              ].map((opt) => {
                                const isActive = (currentSize === opt.val) || (opt.val === 'medium' && (!img.size || currentSize === 'medium'));
                                return (
                                  <button
                                    key={opt.val}
                                    type="button"
                                    onClick={() => {
                                      updateImageTag(img.fullMatch, img.id, { size: opt.val });
                                      toast.success(`Image[${img.id}] size set to ${opt.label}!`);
                                    }}
                                    className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${isActive
                                      ? 'bg-purple-600 text-white shadow-xs scale-105'
                                      : 'bg-slate-100 hover:bg-purple-50 text-slate-700 border border-slate-200'
                                      }`}
                                  >
                                    {opt.label}
                                  </button>
                                );
                              })}

                              <button
                                type="button"
                                onClick={() => {
                                  const customWidth = window.prompt('Enter custom pixel width (e.g. 300px, 400px):', '350px');
                                  if (customWidth) {
                                    const cleanWidth = customWidth.trim().toLowerCase().endsWith('px') ? customWidth.trim() : `${customWidth.trim()}px`;
                                    updateImageTag(img.fullMatch, img.id, { size: cleanWidth });
                                    toast.success(`Image[${img.id}] width set to ${cleanWidth}!`);
                                  }
                                }}
                                className="px-2.5 py-1.5 text-xs font-bold rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 cursor-pointer"
                              >
                                Custom px...
                              </button>
                            </div>
                          </div>

                          {/* Control Section 2: Horizontal Alignment */}
                          <div>
                            <span className="text-[11px] font-black uppercase text-slate-400 tracking-wider block mb-1.5">
                              2. Alignment / Position:
                            </span>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {[
                                { label: 'Left', val: 'left', icon: <AlignLeft className="w-3.5 h-3.5" /> },
                                { label: 'Center', val: 'center', icon: <AlignCenter className="w-3.5 h-3.5" /> },
                                { label: 'Right', val: 'right', icon: <AlignRight className="w-3.5 h-3.5" /> },
                                { label: 'Float Right (Beside Text)', val: 'float-right', icon: <AlignRight className="w-3.5 h-3.5" /> },
                              ].map((alignOpt) => {
                                const isAlignActive = (currentAlign === alignOpt.val) || (alignOpt.val === 'center' && (!img.align || currentAlign === 'center'));
                                return (
                                  <button
                                    key={alignOpt.val}
                                    type="button"
                                    onClick={() => {
                                      updateImageTag(img.fullMatch, img.id, { align: alignOpt.val });
                                      toast.success(`Image[${img.id}] aligned ${alignOpt.label}!`);
                                    }}
                                    className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer flex items-center gap-1.5 ${isAlignActive
                                      ? 'bg-indigo-600 text-white shadow-xs scale-105'
                                      : 'bg-slate-100 hover:bg-indigo-50 text-slate-700 border border-slate-200'
                                      }`}
                                  >
                                    {alignOpt.icon}
                                    <span>{alignOpt.label}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Control Section 3: Move to Any Question */}
                          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
                            <span className="text-[11px] font-black uppercase text-slate-500 tracking-wider block mb-2">
                              3. Move Image to Any Question:
                            </span>
                            <div className="flex items-center gap-2 flex-wrap">
                              <select
                                id={`move-select-${img.id}`}
                                className="bg-white border border-slate-300 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 outline-none focus:ring-2 focus:ring-indigo-500 shadow-xs"
                                defaultValue=""
                              >
                                <option value="" disabled>Select Question...</option>
                                <option value="top">⬆️ Top of Paper</option>
                                {availableQuestions.map((qNum) => (
                                  <option key={qNum} value={qNum}>
                                    📌 Under Question {qNum}
                                  </option>
                                ))}
                                <option value="bottom">⬇️ End of Paper</option>
                              </select>

                              <button
                                type="button"
                                onClick={() => {
                                  const sel = document.getElementById(`move-select-${img.id}`) as HTMLSelectElement;
                                  if (!sel || !sel.value) {
                                    toast.error('Please select a target question');
                                    return;
                                  }
                                  const val = sel.value === 'top' || sel.value === 'bottom' ? sel.value : parseInt(sel.value, 10);
                                  moveImageToQuestion(img.fullMatch, val);
                                  toast.success(`Image[${img.id}] moved ${sel.options[sel.selectedIndex].text}!`);
                                }}
                                className="px-3 py-1.5 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-1.5 cursor-pointer"
                              >
                                <Pin className="w-3.5 h-3.5" />
                                <span>Move Here</span>
                              </button>

                              <div className="flex items-center gap-1 ml-auto">
                                <button
                                  type="button"
                                  onClick={() => shiftImagePosition(img.fullMatch, 'up')}
                                  className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl border border-slate-200 flex items-center gap-1 transition-all cursor-pointer shadow-xs"
                                  title="Move Up"
                                >
                                  <ArrowUp className="w-3.5 h-3.5 text-indigo-600" />
                                  <span>Up</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => shiftImagePosition(img.fullMatch, 'down')}
                                  className="px-2.5 py-1.5 bg-white hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl border border-slate-200 flex items-center gap-1 transition-all cursor-pointer shadow-xs"
                                  title="Move Down"
                                >
                                  <ArrowDown className="w-3.5 h-3.5 text-indigo-600" />
                                  <span>Down</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Modal Footer */}
                <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-between items-center flex-shrink-0">
                  <span className="text-xs text-slate-500">
                    Changes reflect immediately in the live preview
                  </span>
                  <button
                    onClick={() => setIsImageSizeModalOpen(false)}
                    className="px-6 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Option Layouts Manager Modal (1x4 / 1x3 / 2x2 / 1x1 / Auto) */}
          {isOptionLayoutModalOpen && (
            <div className="fixed inset-0 z-[200] bg-slate-900/35 backdrop-blur-xs flex items-center justify-center p-3 md:p-4">
              <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[88vh] flex flex-col shadow-2xl overflow-hidden border border-slate-200 animate-in zoom-in-95 duration-200">
                {/* Modal Header */}
                <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 text-white flex-shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
                        <rect width="7" height="7" x="3" y="3" rx="1.5" />
                        <rect width="7" height="7" x="14" y="3" rx="1.5" />
                        <rect width="7" height="7" x="14" y="14" rx="1.5" />
                        <rect width="7" height="7" x="3" y="14" rx="1.5" />
                      </svg>
                    </div>
                    <div>
                      <h2 className="font-bold text-base md:text-lg">
                        Option Layouts Manager
                      </h2>
                      <p className="text-xs text-emerald-50">
                        Subject: <span className="font-bold underline">{activeSubjectTab}</span> • {mcqLayoutItems.length} MCQs • {customLayoutCount} custom overrides
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsOptionLayoutModalOpen(false)}
                    className="p-2 hover:bg-white/20 rounded-full transition-colors text-white cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Bulk Apply + Search/Filter Toolbar */}
                {mcqLayoutItems.length > 0 && (
                  <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 space-y-2.5 flex-shrink-0">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <span className="text-xs font-bold text-slate-700">
                        Apply to All ({mcqLayoutItems.length} Questions):
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => handleSetAllQuestionOptionLayouts('auto')}
                          className="px-3 py-1.5 bg-white hover:bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold rounded-lg shadow-2xs transition-all cursor-pointer"
                        >
                          All Auto (Smart)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSetAllQuestionOptionLayouts('1x4')}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-xs transition-all cursor-pointer"
                        >
                          All 1x4 (1 Row)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSetAllQuestionOptionLayouts('2x2')}
                          className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-lg shadow-xs transition-all cursor-pointer"
                        >
                          All 2x2 (2 Rows)
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSetAllQuestionOptionLayouts('1x1')}
                          className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 text-xs font-bold rounded-lg shadow-2xs transition-all cursor-pointer"
                        >
                          All 1x1 (Vertical)
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      <input
                        type="text"
                        value={optionLayoutSearch}
                        onChange={(e) => setOptionLayoutSearch(e.target.value)}
                        placeholder="Filter by question number or text (e.g. 51, periodic)..."
                        className="flex-1 min-w-[200px] bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/15 outline-none"
                      />
                      <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200">
                        <button
                          type="button"
                          onClick={() => setOptionLayoutFilter('all')}
                          className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${optionLayoutFilter === 'all'
                            ? 'bg-emerald-600 text-white shadow-2xs'
                            : 'text-slate-600 hover:bg-slate-50'
                            }`}
                        >
                          All ({mcqLayoutItems.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setOptionLayoutFilter('custom')}
                          className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all cursor-pointer ${optionLayoutFilter === 'custom'
                            ? 'bg-indigo-600 text-white shadow-2xs'
                            : 'text-slate-600 hover:bg-slate-50'
                            }`}
                        >
                          Custom ({customLayoutCount})
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Modal Body: Question Cards */}
                <div className="p-4 md:p-5 overflow-y-auto flex-1 custom-scrollbar space-y-2.5 bg-slate-50/50">
                  {mcqLayoutItems.length === 0 ? (
                    <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 text-slate-500">
                      <p className="font-semibold text-slate-700">No MCQ questions with (A)-(C)/(D) options found in {activeSubjectTab}</p>
                      <p className="text-xs text-slate-400 mt-1">
                        Add numbered MCQ questions with options (A), (B), (C), (D) to configure their grid layout here.
                      </p>
                    </div>
                  ) : (
                    (() => {
                      const qSearch = optionLayoutSearch.trim().toLowerCase();
                      const filtered = mcqLayoutItems.filter((item) => {
                        if (optionLayoutFilter === 'custom' && item.layout === 'auto') return false;
                        if (!qSearch) return true;
                        return (
                          item.qNum.toLowerCase().includes(qSearch) ||
                          item.questionPreview.toLowerCase().includes(qSearch) ||
                          item.optionsPreview.toLowerCase().includes(qSearch)
                        );
                      });

                      if (filtered.length === 0) {
                        return (
                          <div className="text-center py-10 bg-white rounded-2xl border border-slate-200 text-slate-400 text-sm font-medium">
                            No matching questions found.
                          </div>
                        );
                      }

                      const layoutChoices: { val: OptionLayoutChoice; label: string; hint: string }[] = [
                        { val: 'auto', label: 'Auto', hint: 'Auto-fit based on option length' },
                        { val: '1x4', label: '1x4', hint: 'All 4 options in 1 horizontal row' },
                        { val: '1x3', label: '1x3', hint: '3 options in 1 horizontal row' },
                        { val: '2x2', label: '2x2', hint: '2 options per row (2 rows)' },
                        { val: '1x1', label: '1x1', hint: '1 option per line (vertical)' },
                      ];

                      return filtered.map((item) => (
                        <div
                          key={`${item.index}-${item.qNum}`}
                          className="p-3.5 rounded-xl border border-slate-200 bg-white hover:border-emerald-300 shadow-2xs transition-all flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                        >
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-start gap-2">
                              <span className={`px-2 py-0.5 rounded-md text-xs font-black flex-shrink-0 ${item.layout !== 'auto'
                                ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                                : 'bg-slate-100 text-slate-700 border border-slate-200'
                                }`}>
                                Q{item.qNum}
                              </span>
                              <p className="text-xs font-semibold text-slate-800 line-clamp-2 leading-relaxed">
                                {item.questionPreview || '(Question text)'}
                              </p>
                            </div>
                            {item.optionsPreview && (
                              <p className="text-[11px] font-mono text-slate-500 truncate pl-9">
                                {item.optionsPreview}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-1 flex-shrink-0 bg-slate-50 p-1 rounded-xl border border-slate-200 self-end lg:self-center">
                            {layoutChoices.map((choice) => {
                              const isActive = item.layout === choice.val;
                              return (
                                <button
                                  key={choice.val}
                                  type="button"
                                  onClick={() => handleSetQuestionOptionLayout(item.index, choice.val)}
                                  title={choice.hint}
                                  className={`px-2.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer ${isActive
                                    ? choice.val === 'auto'
                                      ? 'bg-indigo-600 text-white shadow-xs'
                                      : 'bg-emerald-600 text-white shadow-xs'
                                    : 'bg-white text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 border border-slate-200/80'
                                    }`}
                                >
                                  {choice.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ));
                    })()
                  )}
                </div>

                {/* Modal Footer */}
                <div className="px-6 py-3.5 border-t border-slate-200 bg-white flex justify-between items-center gap-3 flex-shrink-0">
                  <span className="text-xs text-slate-500 font-medium">
                    1x4 = 1 Row • 2x2 = 2x2 Grid • 1x1 = Vertical • Updates Live Preview immediately
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsOptionLayoutModalOpen(false)}
                    className="px-6 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* AI Generate Modal */}
          {isAiModalOpen && (
            <div className="fixed inset-0 z-[200] bg-black/50 flex items-center justify-center p-0 md:p-4">
              <div className="bg-white md:rounded-2xl w-full h-full md:h-auto md:max-w-2xl flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50 flex-shrink-0">
                  <h2 className="font-bold text-lg text-slate-800 flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-purple-600" /> AI Generate
                  </h2>
                  <button onClick={() => setIsAiModalOpen(false)} className="p-2 hover:bg-slate-200 rounded-full transition-colors cursor-pointer">
                    <X className="w-5 h-5 text-slate-500" />
                  </button>
                </div>

                <div className="p-4 md:p-6 space-y-6 overflow-y-auto flex-1 custom-scrollbar pb-24 md:pb-6">
                  {/* Source Tabs */}
                  <div className="flex gap-2 p-1 bg-slate-100 rounded-lg">
                    <button
                      onClick={() => setAiSourceType('text')}
                      className={`flex-1 py-2 text-sm font-medium rounded-md transition-all cursor-pointer ${aiSourceType === 'text' ? 'bg-white shadow text-blue-600' : 'text-slate-600 hover:text-slate-800'}`}
                    >
                      📝 Text Prompt
                    </button>
                    <button
                      onClick={() => setAiSourceType('file')}
                      className={`flex-1 py-2 text-sm font-medium rounded-md transition-all cursor-pointer ${aiSourceType === 'file' ? 'bg-white shadow text-blue-600' : 'text-slate-600 hover:text-slate-800'}`}
                    >
                      📄 Upload File
                    </button>
                    <button
                      onClick={() => setAiSourceType('url')}
                      className={`flex-1 py-2 text-sm font-medium rounded-md transition-all cursor-pointer ${aiSourceType === 'url' ? 'bg-white shadow text-blue-600' : 'text-slate-600 hover:text-slate-800'}`}
                    >
                      🔗 Website Link
                    </button>
                  </div>

                  {/* Dynamic Input Area */}
                  {aiSourceType === 'text' && (
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Paste text, or <span className="text-blue-600 font-bold">Paste an Image (Ctrl+V)</span></label>
                      <textarea
                        value={aiInput}
                        onChange={(e) => setAiInput(e.target.value)}
                        onPaste={handleAiPaste}
                        className="w-full rounded-lg border-slate-200 bg-white border p-3 text-sm focus:ring-2 focus:ring-purple-500/20 outline-none resize-none h-32 transition-all custom-scrollbar"
                        placeholder="E.g., Generate 10 MCQ Model questions..."
                      />
                      {aiImageBase64 && (
                        <div className="mt-3 relative inline-block">
                          <img src={`data:${aiImageMimeType};base64,${aiImageBase64}`} alt="Pasted" className="h-24 rounded-lg shadow-sm border border-slate-200 object-contain" />
                          <button onClick={() => { setAiImageBase64(''); setAiImageMimeType(''); }} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 shadow-md cursor-pointer">
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                  {aiSourceType === 'file' && (
                    <div className="border-2 border-dashed border-slate-300 rounded-xl p-8 flex flex-col items-center justify-center bg-slate-50 hover:bg-slate-100 transition-colors relative cursor-pointer group">
                      <input type="file" accept="image/*,application/pdf,.tex,.txt,.csv,.md,.doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onChange={handleAiFileUpload} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
                      <div className="p-3 bg-white rounded-full shadow-sm mb-3 group-hover:scale-110 transition-transform">
                        <Upload className="w-6 h-6 text-blue-500" />
                      </div>
                      <p className="text-sm font-medium text-slate-700">Click to upload a file</p>
                      <p className="text-xs text-slate-500 mt-1">Supports JPG, PNG, PDF, <strong className="text-purple-600">DOCX (Word with Equations)</strong>, TEX and more (Max 20MB)</p>
                    </div>
                  )}
                  {aiSourceType === 'url' && (
                    <div>
                      <label className="block text-sm font-medium text-slate-700 mb-1">Website URL</label>
                      <input
                        type="url"
                        value={aiInput}
                        onChange={(e) => setAiInput(e.target.value)}
                        className="w-full rounded-lg border-slate-200 bg-white border p-3 text-sm focus:ring-2 focus:ring-purple-500/20 outline-none transition-all"
                        placeholder="https://example.com/article"
                      />
                    </div>
                  )}

                  {/* Specific Instructions */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Custom AI Instructions (Optional)</label>
                    <input
                      type="text"
                      value={aiInstructions}
                      onChange={(e) => setAiInstructions(e.target.value)}
                      className="w-full rounded-lg border-slate-200 bg-white border p-3 text-sm focus:ring-2 focus:ring-purple-500/20 outline-none transition-all"
                      placeholder="E.g., Only extract multiple choice questions, ignore theory..."
                    />
                  </div>
                </div>

                <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3 flex-shrink-0 pb-[max(1rem,env(safe-area-inset-bottom,0px))]">
                  <button
                    onClick={() => setIsAiModalOpen(false)}
                    className="px-6 py-2 bg-white border border-slate-300 text-slate-700 font-medium rounded-xl hover:bg-slate-50 transition-colors shadow-sm cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={() => {
                      setIsAiModalOpen(false);
                      handleAiGenerate();
                    }}
                    disabled={isGenerating}
                    className="px-6 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white font-medium rounded-xl hover:shadow-lg transition-colors shadow-sm flex items-center gap-2 cursor-pointer"
                  >
                    <Sparkles className="w-4 h-4" />
                    Generate Now
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* LaTeX Help Modal */}
          {isLatexHelpOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setIsLatexHelpOpen(false)}></div>
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl relative z-10 overflow-hidden flex flex-col max-h-[90vh]">
                <div className="flex justify-between items-center p-6 border-b border-slate-100 bg-slate-50/50">
                  <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                    <HelpCircle className="text-amber-500 w-6 h-6" /> LaTeX Formatting Guide
                  </h2>
                  <button onClick={() => setIsLatexHelpOpen(false)} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-colors cursor-pointer">
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-6 space-y-6 overflow-y-auto custom-scrollbar text-sm text-slate-700">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                      <h3 className="font-bold text-slate-800 mb-2 border-b pb-1">Text Formatting</h3>
                      <ul className="space-y-3 font-mono">
                        <li><span className="text-blue-600">\textbf&#123;Bold Text&#125;</span> &rarr; <strong>Bold Text</strong></li>
                        <li><span className="text-blue-600">\textit&#123;Italic Text&#125;</span> &rarr; <em>Italic Text</em></li>
                        <li><span className="text-blue-600">\underline&#123;Underline&#125;</span> &rarr; <u>Underline</u></li>
                      </ul>
                    </div>

                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                      <h3 className="font-bold text-slate-800 mb-2 border-b pb-1">Math & Equations</h3>
                      <ul className="space-y-3 font-mono">
                        <li>Inline math: <span className="text-blue-600">$x^2 + y^2 = z^2$</span></li>
                        <li>Fractions: <span className="text-blue-600">$\frac&#123;1&#125;&#123;2&#125;$</span></li>
                        <li>Roots: <span className="text-blue-600">$\sqrt&#123;x&#125;$</span></li>
                        <li>Angles: <span className="text-blue-600">$45^\circ$</span></li>
                      </ul>
                    </div>
                  </div>

                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                    <h3 className="font-bold text-slate-800 mb-2 border-b pb-1">Images &amp; Resizing</h3>
                    <p className="mb-2">Click <strong>Insert Image</strong> button or paste an image (Ctrl+V). An image code like <code className="bg-white px-1.5 py-0.5 rounded text-purple-700 font-bold border border-purple-200">[IMAGE:code]</code> is inserted.</p>
                    <p className="font-semibold text-slate-800 text-xs mb-1">How to Resize &amp; Move Images:</p>
                    <ul className="text-xs space-y-1 list-disc pl-4 text-slate-600 mb-2">
                      <li>Click the <strong>[Image Sizes &amp; Move]</strong> button above the editor to adjust size, horizontal alignment, or move under any question.</li>
                      <li>Or edit the inline tag directly: <code className="bg-white px-1 py-0.5 text-blue-600 font-bold border rounded">[IMAGE:id|large|center]</code>, <code className="bg-white px-1 py-0.5 text-blue-600 font-bold border rounded">[IMAGE:id|full]</code>, or <code className="bg-white px-1 py-0.5 text-blue-600 font-bold border rounded">[IMAGE:id|380px|right]</code></li>
                    </ul>
                  </div>

                  <div className="bg-blue-50 text-blue-800 p-4 rounded-xl border border-blue-100">
                    <h3 className="font-bold mb-1">Tip: Auto-Align Format</h3>
                    <p>Use the <strong>Auto-Align Format</strong> button to automatically fix the spacing and alignment of all multiple-choice options (A, B, C, D) in your text.</p>
                  </div>
                </div>

                <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end">
                  <button
                    onClick={() => setIsLatexHelpOpen(false)}
                    className="px-6 py-2 bg-slate-800 text-white font-medium rounded-xl hover:bg-slate-900 transition-colors shadow-sm cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Import from Bank Modal */}
          {isBankModalOpen && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
              <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setIsBankModalOpen(false)}></div>
              <div className="relative bg-white w-full max-w-5xl h-[85vh] rounded-2xl shadow-2xl flex flex-col border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-200">
                <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-white">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                      <Database className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-slate-800">Import from Master Question Bank</h2>
                      <p className="text-sm text-slate-500">Select questions to add to {activeSubjectTab}</p>
                    </div>
                  </div>
                  <button onClick={() => setIsBankModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors cursor-pointer">
                    <X className="w-5 h-5 text-slate-400" />
                  </button>
                </div>

                <div className="flex flex-1 overflow-hidden">
                  {/* Left Sidebar: Filters */}
                  <div className="w-64 bg-slate-50 border-r border-slate-100 p-5 overflow-y-auto hidden md:block">
                    <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4">Filters</h3>
                    <div className="space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Class</label>
                        <select className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none" value={bankFilters.classId} onChange={e => setBankFilters({ ...bankFilters, classId: e.target.value })}>
                          <option value="">All Classes</option>
                          {bankClasses.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Subject</label>
                        <select className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none" value={bankFilters.subjectId} onChange={e => setBankFilters({ ...bankFilters, subjectId: e.target.value })}>
                          <option value="">All Subjects</option>
                          {bankSubjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1">Difficulty</label>
                        <select className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none" value={bankFilters.difficulty} onChange={e => setBankFilters({ ...bankFilters, difficulty: e.target.value })}>
                          <option value="">All Difficulties</option>
                          <option value="EASY">Easy</option>
                          <option value="MEDIUM">Medium</option>
                          <option value="HARD">Hard</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Right Side: Questions List */}
                  <div className="flex-1 bg-white flex flex-col overflow-hidden">
                    <div className="flex-1 overflow-y-auto p-5 custom-scrollbar">
                      {bankLoading ? (
                        <div className="flex items-center justify-center h-full text-slate-400">Loading questions...</div>
                      ) : bankQuestions.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-slate-400">
                          <Database className="w-12 h-12 mb-3 text-slate-200" />
                          <p>No questions found.</p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {bankQuestions.map(q => {
                            const isSelected = bankSelectedIds.has(q.id);
                            return (
                              <div
                                key={q.id}
                                onClick={() => toggleBankSelection(q.id)}
                                className={`p-4 rounded-xl border-2 cursor-pointer transition-all flex gap-4 ${isSelected ? 'border-indigo-500 bg-indigo-50/30' : 'border-slate-100 hover:border-slate-300 bg-white'}`}
                              >
                                <div className="mt-1">
                                  {isSelected ? <CheckSquare className="w-5 h-5 text-indigo-600" /> : <Square className="w-5 h-5 text-slate-300" />}
                                </div>
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-1.5">
                                    <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-bold rounded-md">{q.subject?.name}</span>
                                    <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-bold rounded-md">{q.chapterName}</span>
                                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded-md ${q.difficulty === 'HARD' ? 'bg-rose-50 text-rose-600' : q.difficulty === 'MEDIUM' ? 'bg-amber-50 text-amber-600' : 'bg-emerald-50 text-emerald-600'}`}>{q.difficulty}</span>
                                  </div>
                                  <p className="text-sm font-semibold text-slate-800 line-clamp-2">{q.questionText}</p>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Footer Action */}
                    <div className="p-4 border-t border-slate-100 bg-slate-50 flex justify-between items-center">
                      <div className="text-sm font-medium text-slate-600">
                        <span className="font-bold text-indigo-600">{bankSelectedIds.size}</span> questions selected
                      </div>
                      <div className="flex gap-3">
                        <button onClick={() => setIsBankModalOpen(false)} className="px-4 py-2 bg-white border border-slate-200 text-slate-600 font-semibold rounded-xl hover:bg-slate-50 cursor-pointer">
                          Cancel
                        </button>
                        <button onClick={handleImportSelected} disabled={bankSelectedIds.size === 0} className="px-6 py-2 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 disabled:opacity-50 transition-colors cursor-pointer">
                          Add to Paper
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Shuffle Questions Modal (subject-wise) */}
          {isShuffleModalOpen && (() => {
            const shuffleSubjectList = selectedSubjects.length > 0 ? selectedSubjects : [activeSubjectTab];
            const selectedCount = shuffleSubjectList.filter((subj) => shuffleTargets[subj]).length;
            const totalShuffleQuestions = shuffleSubjectList.reduce(
              (sum, subj) => sum + (shuffleTargets[subj] ? countQuestionsInSubject(subj) : 0),
              0,
            );

            return (
              <div className="fixed inset-0 z-[200] bg-slate-900/35 backdrop-blur-xs flex items-center justify-center p-3 md:p-4">
                <div className="bg-white rounded-2xl w-full max-w-lg flex flex-col shadow-2xl overflow-hidden border border-slate-200 animate-in zoom-in-95 duration-200">
                  {/* Modal Header */}
                  <div className="px-5 py-4 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-violet-600 via-fuchsia-600 to-pink-600 text-white flex-shrink-0">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
                        <Shuffle className="w-4 h-4" />
                      </div>
                      <div>
                        <h2 className="font-bold text-base md:text-lg">Shuffle Questions</h2>
                        <p className="text-xs text-fuchsia-50">Subject-wise random order • safe for print preview</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsShuffleModalOpen(false)}
                      className="p-2 hover:bg-white/20 rounded-full transition-colors text-white cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Subject Picker */}
                  <div className="p-5 space-y-3 overflow-y-auto flex-1 custom-scrollbar">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-600 uppercase tracking-wide">Shuffle these subjects</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            const all: Record<string, boolean> = {};
                            shuffleSubjectList.forEach((subj) => { all[subj] = true; });
                            setShuffleTargets(all);
                          }}
                          className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                          Select All
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const none: Record<string, boolean> = {};
                            shuffleSubjectList.forEach((subj) => { none[subj] = false; });
                            setShuffleTargets(none);
                          }}
                          className="px-2.5 py-1 text-[11px] font-bold rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                        >
                          Clear
                        </button>
                      </div>
                    </div>

                    <div className="space-y-2">
                      {shuffleSubjectList.map((subj) => {
                        const qCount = countQuestionsInSubject(subj);
                        const checked = !!shuffleTargets[subj];
                        const disabled = qCount < 2;
                        return (
                          <button
                            key={subj}
                            type="button"
                            disabled={disabled}
                            onClick={() => setShuffleTargets((prev) => ({ ...prev, [subj]: !prev[subj] }))}
                            className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl border text-left transition-all ${disabled
                              ? 'bg-slate-50 border-slate-100 text-slate-400 cursor-not-allowed'
                              : checked
                                ? 'bg-fuchsia-50/70 border-fuchsia-300 shadow-2xs cursor-pointer'
                                : 'bg-white border-slate-200 hover:border-fuchsia-200 cursor-pointer'
                              }`}
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <span className={`w-5 h-5 rounded-md border flex items-center justify-center flex-shrink-0 ${checked ? 'bg-fuchsia-600 border-fuchsia-600 text-white' : 'bg-white border-slate-300'
                                }`}>
                                {checked && <Check className="w-3.5 h-3.5" />}
                              </span>
                              <span className="font-bold text-sm text-slate-800 truncate">{subj}</span>
                            </span>
                            <span className={`text-[10px] font-black px-2 py-0.5 rounded-full flex-shrink-0 ${disabled ? 'bg-slate-100 text-slate-400' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              }`}>
                              {qCount} Qs
                            </span>
                          </button>
                        );
                      })}
                    </div>

                    <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 text-[11px] text-amber-800 leading-relaxed">
                      <p className="font-bold mb-0.5">What changes?</p>
                      <p>
                        Only the <strong>order</strong> of the numbered questions. Options (A)-(D), LaTeX, images and layout tags stay
                        attached to their own question, and the answer key is re-numbered to match. Passages and section headings keep
                        their position. Each subject is shuffled independently.
                      </p>
                    </div>
                  </div>

                  {/* Modal Footer */}
                  <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-3 flex-shrink-0">
                    <span className="text-[11px] font-semibold text-slate-500">
                      {selectedCount} subject{selectedCount === 1 ? '' : 's'} • {totalShuffleQuestions} questions
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setIsShuffleModalOpen(false)}
                        className="px-3.5 py-2 text-xs font-bold rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleApplyShuffle}
                        disabled={selectedCount === 0}
                        className="px-4 py-2 bg-gradient-to-r from-violet-600 via-fuchsia-600 to-pink-600 hover:from-violet-700 hover:to-pink-700 text-white text-xs font-bold rounded-xl shadow-sm flex items-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <Shuffle className="w-3.5 h-3.5" /> Shuffle Now
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Answer Key Modal */}
          {isAnswerKeyModalOpen && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 print:block print:inset-auto print:relative print:p-0">
              <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm print:hidden" onClick={() => setIsAnswerKeyModalOpen(false)}></div>
              <div className="relative bg-white w-full max-w-3xl max-h-[85vh] rounded-2xl shadow-2xl flex flex-col border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-200 print:shadow-none print:border-none print:h-auto print:max-h-none print:max-w-none">
                <div className="flex items-center justify-between p-5 border-b border-slate-100 bg-white print:hidden">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-teal-50 flex items-center justify-center text-teal-600">
                      <CheckSquare className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold text-slate-800">Answer Key</h2>
                      <p className="text-sm text-slate-500">Correct answers for imported questions</p>
                    </div>
                  </div>
                  <button onClick={() => setIsAnswerKeyModalOpen(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors cursor-pointer">
                    <X className="w-5 h-5 text-slate-400" />
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6 bg-slate-50 custom-scrollbar print:bg-white print:p-0 print:overflow-visible">
                  <div className="hidden print:block text-center mb-6">
                    <div className="flex flex-col items-center border-b-2 border-black pb-4 mb-4">
                      {logoBase64 && <img src={logoBase64} alt="School Logo" className="w-16 h-16 object-contain mb-2" />}
                      <h1 className="text-2xl font-black uppercase font-serif tracking-wide">{schoolName || mcqBranding.schoolName}</h1>
                      <h2 className="text-sm font-bold">{schoolSubtitle || mcqBranding.tagline}</h2>
                      <h3 className="text-xs font-semibold mt-1">{schoolAddress || mcqBranding.address}</h3>
                      <h2 className="text-lg font-bold mt-2 uppercase">{examName}</h2>
                      <h3 className="text-md font-bold mt-1 underline">ANSWER KEY</h3>
                    </div>
                  </div>
                  {Object.keys(answerKeys).length === 0 || Object.values(answerKeys).every(obj => Object.keys(obj).length === 0) ? (
                    <div className="flex flex-col items-center justify-center py-12 text-slate-400 print:hidden">
                      <BookOpen className="w-12 h-12 mb-3 text-slate-200" />
                      <p>No answers available. Click "AI Auto-Solve" or import questions from the bank.</p>
                    </div>
                  ) : (
                    <div className="space-y-6 print:space-y-0 print:grid print:grid-cols-3 print:gap-8">
                      {Object.entries(answerKeys).map(([subject, keys]) => {
                        if (Object.keys(keys).length === 0) return null;
                        return (
                          <div key={subject} className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm print:shadow-none print:border-none print:break-inside-avoid">
                            <div className="bg-slate-100 px-4 py-2 border-b border-slate-200 font-bold text-slate-700 print:bg-white print:border-b-2 print:border-black print:px-0 text-center print:text-lg">
                              {subject}
                            </div>
                            <div className="p-4 grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-4 print:p-0 print:mt-3 print:flex print:flex-col print:gap-1.5">
                              {Object.entries(keys).sort((a, b) => parseInt(a[0]) - parseInt(b[0])).map(([qNum, ans]) => (
                                <div key={qNum} className="flex items-center justify-between p-2 rounded-lg bg-slate-50 border border-slate-100 print:border-none print:bg-white print:p-0 print:w-3/4 print:mx-auto">
                                  <span className="text-xs font-semibold text-slate-500 print:text-black print:font-bold print:text-sm">{qNum}.</span>
                                  <span className="text-sm font-bold text-teal-600 print:text-black print:text-sm">{ans}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="p-4 border-t border-slate-100 bg-white flex justify-end print:hidden gap-3">
                  <button
                    onClick={handleAiSolve}
                    disabled={isAiSolving}
                    className="px-4 py-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white font-medium rounded-xl hover:shadow-lg hover:shadow-purple-500/30 transition-all flex items-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    <Wand2 className="w-4 h-4" /> {isAiSolving ? 'Solving...' : 'AI Auto-Solve'}
                  </button>
                  <button
                    onClick={() => window.print()}
                    className="px-4 py-2 bg-slate-800 text-white font-medium rounded-xl hover:bg-slate-900 transition-colors shadow-sm flex items-center gap-2 cursor-pointer"
                  >
                    <Printer className="w-4 h-4" /> Print Key
                  </button>
                </div>
              </div>
            </div>
          )}

          <style>{`
    .dynamic-paper-scale {
      zoom: var(--paper-zoom, 0.85);
      transform-origin: top center;
    }

    @supports not(zoom: 1) {
      .dynamic-paper-scale {
        transform: scale(var(--paper-zoom, 0.85));
        transform-origin: top center;
      }
    }

    .custom-scrollbar::-webkit-scrollbar { width: 8px; height: 8px; }
    .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
    .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 10px; }
    .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }

    @media print {
      .dynamic-paper-scale { zoom: 1 !important; transform: none !important; margin: 0 !important; }
      @page { margin: 10mm; size: A4; }
      html, body {
        -webkit-print-color-adjust: exact;
        background: white !important;
        min-height: 100% !important;
        height: auto !important;
      }
      #root { display: block !important; background: white !important; height: auto !important; min-height: 100% !important; }
    }
  `}</style>
        </div>
      );
};

      export default MCQPaperGeneratorPage;