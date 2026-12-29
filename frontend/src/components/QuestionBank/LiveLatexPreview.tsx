import React, { useEffect, useRef, useState } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

import { Rnd } from 'react-rnd';
import { getPhotoUrl } from '../../utils/photo';
import { SCHOOL_NAME, getSchoolBranding } from '../../config/branding';

export interface FloatingImage {
  dataUrl: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PaperSection {
  id: string;
  name: string; // e.g., "SECTION - I"
  instructions: string; // e.g., "Note: (i) Answer ALL the following questions.\n(ii) Each question carries 1 Mark."
  marksPerQuestion: string; // e.g., "1", "2"
  totalQuestions: string; // e.g., "12"
  attemptCount?: string; // e.g., "4" for "Answer any 4 out of 6"
  sectionType?: string; // e.g., "MCQ", "ASSERTION_REASON", "FILL_BLANKS", "MATCH", "VSA_2M", "SA_4M", "LA_8M", "DIAGRAM", "MIXED"
  layout?: 'inherit' | '1-col' | '2-col';
  numberingMode?: 'restart' | 'continue';
  marksMode?: 'uniform' | 'per-question' | 'none';
  content: string; // Markdown/LaTeX content
}

export type PaperFontFamilyPreset =
  | 'schola'
  | 'times'
  | 'sans'
  | 'mandali'
  | 'timmana'
  | 'suranna'
  | 'ramabhadra'
  | 'tiro-hindi';
export type TeluguFontFamily = 'Mandali' | 'Timmana' | 'Suranna' | 'Ramabhadra';
export type HindiFontFamily = 'Tiro Devanagari Hindi';

export interface LiveLatexPreviewProps {
  subjectContents?: Record<string, string>;
  content?: string;
  sections?: PaperSection[];
  examName: string;
  maxMarks: string;
  time: string;
  instructions: string[];
  examDate?: string;
  examClass?: string;
  examSubject?: string;
  selectedSubjects?: string[];
  logoBase64?: string;
  isDoubleColumn?: boolean;
  inlineImages?: Record<string, FloatingImage | string>;
  onImageUpdate?: (id: string, updates: Partial<FloatingImage>) => void;
  onImageDelete?: (id: string) => void;
  fontSize?: string;
  questionSpacing?: string;
  showHeader?: boolean;
  realSubject?: string;
  hideHeaderSubjectIfEmpty?: boolean;
  showSubjectHeadings?: boolean;
  parseMode?: 'smart' | 'raw';
  showPageBorder?: boolean;
  pageBorderPadding?: string;
  pageBorderThickness?: string;
  pageBorderStyle?: string;
  paperStyle?: 'classic' | 'academic';
  interactiveMode?: boolean;
  showPageGuides?: boolean;
  generatingSectionIds?: string[];
  onEditQuestion?: (sectionId: string, rawBlockText: string) => void;
  onAddQuestionToSection?: (sectionId: string, nextQuestionNumber: number) => void;
  onAiAddQuestionToSection?: (sectionId: string, nextQuestionNumber: number) => void;
  onRegenerateQuestion?: (sectionId: string, rawBlockText: string) => void;
  onDeleteQuestion?: (sectionId: string, rawBlockText: string) => void;
  onEditSectionHeader?: (sectionId: string) => void;
  onPageMetricsChange?: (pageCount: number, heightMm: number) => void;
  schoolName?: string;
  schoolSubtitle?: string;
  schoolAddress?: string;
  academicThemeVariant?: 'boxed' | 'classic-rule' | 'minimal' | 'ap-board';
  fontFamilyPreset?: PaperFontFamilyPreset;
  teluguFont?: TeluguFontFamily;
  hindiFont?: HindiFontFamily;
  contentPaddingMm?: 'narrow' | 'standard' | 'wide';
  showInstructionsBox?: boolean;
  showFooterMessage?: boolean;
  footerText?: string;
  watermarkText?: string;
  watermarkOpacity?: number;
  hideQuestionMarksBadge?: boolean;
  previewScale?: number;
  sectionHeadingStyle?: 'roman' | 'alpha' | 'custom';
  showSectionHeadings?: boolean;
  sectionHeaderBoxed?: boolean;
  showSectionMarks?: boolean;
  sectionInstructionRoman?: boolean;
  paperCode?: string;
  academicYear?: string;
  headerFontSize?: 'small' | 'medium' | 'large' | 'xlarge';
  instructionsFontSize?: 'small' | 'medium' | 'large' | 'xlarge';
  headerTextScale?: number;
  headerLogoSize?: number;
  headerMode?: 'standard' | 'banner';
  headerBannerBase64?: string;
  bannerShowMetaRow?: boolean;
}

export const LiveLatexPreview: React.FC<LiveLatexPreviewProps> = ({
  subjectContents,
  content,
  sections,
  examName,
  maxMarks,
  time,
  instructions,
  examDate = '',
  examClass = '',
  examSubject = '',
  selectedSubjects = [],
  logoBase64 = '',
  isDoubleColumn = false,
  inlineImages = {},
  onImageUpdate,
  onImageDelete,
  fontSize = 'medium',
  questionSpacing = 'normal',
  showHeader = true,
  realSubject = '',
  hideHeaderSubjectIfEmpty = false,
  showSubjectHeadings = true,
  parseMode = 'smart',
  showPageBorder = false,
  pageBorderPadding = 'medium',
  pageBorderThickness = 'medium',
  pageBorderStyle = 'solid',
  paperStyle = 'classic',
  interactiveMode = false,
  showPageGuides = false,
  generatingSectionIds = [],
  onEditQuestion,
  onAddQuestionToSection,
  onAiAddQuestionToSection,
  onRegenerateQuestion,
  onDeleteQuestion,
  onEditSectionHeader,
  onPageMetricsChange,
  schoolName = getSchoolBranding().schoolName,
  schoolSubtitle = getSchoolBranding().tagline,
  schoolAddress = getSchoolBranding().address,
  academicThemeVariant = 'boxed',
  fontFamilyPreset = 'schola',
  teluguFont = 'Mandali',
  hindiFont = 'Tiro Devanagari Hindi',
  contentPaddingMm = 'standard',
  showInstructionsBox = true,
  showFooterMessage = true,
  footerText = '*** ALL THE BEST ***',
  watermarkText = '',
  watermarkOpacity = 0.06,
  hideQuestionMarksBadge,
  previewScale = 1,
  sectionHeadingStyle = 'alpha',
  showSectionHeadings = true,
  sectionHeaderBoxed = false,
  showSectionMarks = false,
  sectionInstructionRoman = true,
  paperCode = '',
  academicYear = '',
  headerFontSize = 'medium',
  instructionsFontSize = 'medium',
  headerTextScale = 100,
  headerLogoSize = 78,
  headerMode = 'standard',
  headerBannerBase64 = '',
  bannerShowMetaRow = false,
}) => {
  const hScale = Math.min(1.6, Math.max(0.65, Number(headerTextScale || 100) / 100));
  const classicLogoPx = Math.min(140, Math.max(36, Number(headerLogoSize || 78)));
  const academicLogoPx = Math.round(classicLogoPx * 0.8);
  const paperRootRef = useRef<HTMLDivElement>(null);
  const [pageBreakOffsetsPx, setPageBreakOffsetsPx] = useState<number[]>([]);
  const onPageMetricsChangeRef = useRef(onPageMetricsChange);
  onPageMetricsChangeRef.current = onPageMetricsChange;
  const lastReportedMetricsRef = useRef<string>('');

  useEffect(() => {
    if (!showPageGuides && !onPageMetricsChangeRef.current) return;
    const el = paperRootRef.current;
    if (!el) return;

    const measure = () => {
      const widthPx = el.offsetWidth;
      const heightPx = el.scrollHeight;
      if (widthPx <= 0) return;
      const pxPerMm = widthPx / 210;
      const printablePageHeightPx = 277 * pxPerMm;
      const count = Math.max(1, Math.ceil((heightPx - 14) / printablePageHeightPx));
      const breaks: number[] = [];
      for (let p = 1; p < count; p++) {
        breaks.push(Math.round(p * printablePageHeightPx));
      }
      setPageBreakOffsetsPx((prev) =>
        prev.length === breaks.length && prev.every((v, idx) => v === breaks[idx]) ? prev : breaks,
      );
      const heightMm = Math.round(heightPx / pxPerMm);
      const sig = `${count}:${heightMm}`;
      if (lastReportedMetricsRef.current !== sig) {
        lastReportedMetricsRef.current = sig;
        onPageMetricsChangeRef.current?.(count, heightMm);
      }
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [
    showPageGuides,
    sections,
    content,
    fontSize,
    questionSpacing,
    headerFontSize,
    instructionsFontSize,
    fontFamilyPreset,
    teluguFont,
    hindiFont,
    examName,
    instructions,
    generatingSectionIds,
  ]);

  const hasIndicScript = (val?: string) =>
    Boolean(val && /[\u0900-\u097F\u0C00-\u0C7F]/.test(val));

  const paperContainsIndic =
    fontFamilyPreset === 'mandali' ||
    fontFamilyPreset === 'timmana' ||
    fontFamilyPreset === 'suranna' ||
    fontFamilyPreset === 'ramabhadra' ||
    fontFamilyPreset === 'tiro-hindi' ||
    hasIndicScript(examName) ||
    hasIndicScript(schoolName) ||
    Boolean(
      sections?.some(
        (s) =>
          hasIndicScript(s.content) ||
          hasIndicScript(s.name) ||
          hasIndicScript(s.instructions),
      ),
    ) ||
    hasIndicScript(content);
  // Helper to balance braces in math strings so KaTeX doesn't crash on bad AI output
  const balanceMath = (math: string) => {
    let m = math.trim();
    if (m.endsWith('\\')) m = m.slice(0, -1);

    let unescapedOpen = 0, unescapedClose = 0;
    let escapedOpen = 0, escapedClose = 0;

    for (let i = 0; i < m.length; i++) {
      if (m[i] === '\\') {
        if (m[i + 1] === '{') escapedOpen++;
        else if (m[i + 1] === '}') escapedClose++;
        i++;
      } else if (m[i] === '{') unescapedOpen++;
      else if (m[i] === '}') unescapedClose++;
    }

    if (escapedOpen > escapedClose) m = m + '\\}'.repeat(escapedOpen - escapedClose);
    else if (escapedClose > escapedOpen) m = '\\{'.repeat(escapedClose - escapedOpen) + m;

    if (unescapedOpen > unescapedClose) m = m + '}'.repeat(unescapedOpen - unescapedClose);
    else if (unescapedClose > unescapedOpen) m = '{'.repeat(unescapedClose - unescapedOpen) + m;

    return m;
  };

  const bodyBasePt =
    fontSize === 'xsmall'
      ? 9
      : fontSize === 'small'
        ? 10
        : fontSize === 'large'
          ? 12
          : fontSize === 'xlarge'
            ? 14
            : 11;

  const sectionHeadingPt = Math.round((bodyBasePt + 1.5) * 10) / 10;
  const sectionInstrPt = Math.round(Math.max(8.5, bodyBasePt - 1) * 10) / 10;
  const footerPt = Math.round(Math.max(8.5, bodyBasePt - 1) * 10) / 10;

  const headerSizeSpec =
    headerFontSize === 'small'
      ? { schoolPt: 15, subPt: 8.5, addrPt: 7.5, examPt: 10.5, metaPt: 9 }
      : headerFontSize === 'large'
        ? { schoolPt: 20, subPt: 10.5, addrPt: 9.5, examPt: 13, metaPt: 11 }
        : headerFontSize === 'xlarge'
          ? { schoolPt: 23, subPt: 11.5, addrPt: 10.5, examPt: 14.5, metaPt: 12 }
          : { schoolPt: 17.5, subPt: 9.5, addrPt: 8.5, examPt: 11.5, metaPt: 10 };

  const instructionsPt =
    instructionsFontSize === 'small'
      ? 9
      : instructionsFontSize === 'large'
        ? 12
        : instructionsFontSize === 'xlarge'
          ? 14
          : 10.5;

  const getFontSizeClass = () => {
    switch (fontSize) {
      case 'xsmall': return 'text-[9pt]';
      case 'small': return 'text-[10pt]';
      case 'large': return 'text-[12pt]';
      case 'xlarge': return 'text-[14pt]';
      default: return 'text-[11pt]';
    }
  };

  const getSpacingClasses = () => {
    if (paperContainsIndic) {
      switch (questionSpacing) {
        case 'none': return 'leading-[1.24]';
        case 'tight': return 'leading-[1.3]';
        case 'compact': return 'leading-[1.38]';
        case 'relaxed': return 'leading-[1.66]';
        default: return academicThemeVariant === 'ap-board' ? 'leading-[1.32]' : 'leading-[1.48]';
      }
    }
    switch (questionSpacing) {
      case 'none': return 'leading-[1.15]';
      case 'tight': return 'leading-[1.2]';
      case 'compact': return 'leading-tight';
      case 'relaxed': return 'leading-normal';
      default: return 'leading-snug';
    }
  };

  const getBlockGap = () => {
    if (questionSpacing === 'none') return 0.1;
    if (questionSpacing === 'tight') return 0.16;
    if (academicThemeVariant === 'ap-board' && questionSpacing !== 'relaxed') return 0.18;
    return questionSpacing === 'compact' ? 0.22 : questionSpacing === 'relaxed' ? 0.48 : 0.26; // rem
  };

  const renderLatex = (text: string) => {
    try {
      // Fix AI often outputting \\) instead of \)
      let fixedText = text.replace(/\\\\\)/g, '\\)');
      fixedText = fixedText.replace(/\\\\\(/g, '\\(');
      fixedText = fixedText.replace(/\\\\\]/g, '\\]');
      fixedText = fixedText.replace(/\\\\\[/g, '\\[');

      // Support for native inline images and editor-inserted images with custom sizes and positioning
      let withImages = fixedText.replace(/\[IMAGE:(.*?)\]/g, (match, inner) => {
        const cleanInner = (inner || '').trim();
        // Only "|" separates the image reference from its size/alignment params —
        // never ":" or "," because those characters are part of real URLs
        // (e.g. "data:image/webp;base64,..." or "https://...").
        const parts = cleanInner.split('|').map((s: string) => s.trim());
        const urlOrId = parts[0];
        const params = parts.slice(1);

        let src = urlOrId;
        if (inlineImages && inlineImages[urlOrId]) {
          const imgData = inlineImages[urlOrId];
          src = typeof imgData === 'string' ? imgData : imgData.dataUrl;
        }
        if (src && !src.startsWith('data:') && !src.startsWith('http')) {
          src = getPhotoUrl(src) || src;
        }

        let maxWidth = '100%';
        let maxHeight = '240px'; // Generous default (was 160px)
        let width = 'auto';
        let height = 'auto';
        let alignment = 'center';

        for (const p of params) {
          const lower = p.toLowerCase();
          if (lower === 'small' || lower === 's') {
            maxHeight = '130px';
            maxWidth = '220px';
          } else if (lower === 'medium' || lower === 'm') {
            maxHeight = '240px';
            maxWidth = '100%';
          } else if (lower === 'large' || lower === 'l') {
            maxHeight = '380px';
            maxWidth = '100%';
          } else if (lower === 'xlarge' || lower === 'xl' || lower === 'full') {
            maxHeight = '550px';
            width = '100%';
          } else if (lower === 'left') {
            alignment = 'left';
          } else if (lower === 'right') {
            alignment = 'right';
          } else if (lower === 'center') {
            alignment = 'center';
          } else if (lower === 'float-right' || lower === 'floatright') {
            alignment = 'float-right';
          } else if (lower === 'float-left' || lower === 'floatleft') {
            alignment = 'float-left';
          } else if (/^w=(\d+(?:px|%|rem)?)$/i.test(p)) {
            const val = p.match(/^w=(\d+(?:px|%|rem)?)$/i)![1];
            width = val.endsWith('%') || val.endsWith('px') || val.endsWith('rem') ? val : `${val}px`;
            maxHeight = 'none';
          } else if (/^h=(\d+(?:px|%|rem)?)$/i.test(p)) {
            const val = p.match(/^h=(\d+(?:px|%|rem)?)$/i)![1];
            height = val.endsWith('%') || val.endsWith('px') || val.endsWith('rem') ? val : `${val}px`;
            maxHeight = height;
          } else if (/^(\d+)px$/i.test(p)) {
            width = p;
            maxHeight = 'none';
          } else if (/^(\d+)%$/i.test(p)) {
            width = p;
            maxHeight = 'none';
          } else if (/^(\d+)x(\d+)$/i.test(p)) {
            const m = p.match(/^(\d+)x(\d+)$/i)!;
            width = `${m[1]}px`;
            height = `${m[2]}px`;
            maxHeight = height;
          }
        }

        let marginStyle = 'margin: 8px auto;';
        let displayStyle = 'display: block;';
        let floatStyle = '';

        if (alignment === 'center') {
          marginStyle = 'margin: 10px auto;';
          displayStyle = 'display: block;';
        } else if (alignment === 'right') {
          marginStyle = 'margin: 8px 0 8px auto;';
          displayStyle = 'display: block;';
        } else if (alignment === 'left') {
          marginStyle = 'margin: 8px auto 8px 0;';
          displayStyle = 'display: block;';
        } else if (alignment === 'float-right') {
          floatStyle = 'float: right; clear: both;';
          marginStyle = 'margin: 4px 0 12px 16px;';
          displayStyle = 'display: inline-block;';
          if (maxWidth === '100%') maxWidth = '50%';
        } else if (alignment === 'float-left') {
          floatStyle = 'float: left; clear: both;';
          marginStyle = 'margin: 4px 16px 12px 0;';
          displayStyle = 'display: inline-block;';
          if (maxWidth === '100%') maxWidth = '50%';
        }

        return `<img src="${src}" style="max-width:${maxWidth}; max-height:${maxHeight}; width:${width}; height:${height}; object-fit:contain; ${marginStyle} ${displayStyle} ${floatStyle}" />`;
      });

      // Protect rendered HTML (images, KaTeX math) from markdown/text regexes while still allowing
      // markdown formatting (e.g. `*(... $x$-axis ...)*`) to span across inline math safely.
      const protectedTokens: string[] = [];
      const protectHtml = (html: string) => {
        const token = `\uE000T${protectedTokens.length}\uE001`;
        protectedTokens.push(html);
        return token;
      };
      const withProtectedImages = withImages.replace(/<img\b[^>]*\/?>/gi, (imgTag) => protectHtml(imgTag));

      // Unwrap accidental double delimiters like $\(...\)$ before normalizing \(...\) -> $...$,
      // otherwise $\(...\)$ turns into $$...$$ (centered displayMode block) and creates big horizontal gaps in options.
      let normalized = withProtectedImages.replace(/(?<!\\)(?<!\$)\$(?!\$)([^$\n]*?)(?<!\\)(?<!\$)\$(?!\$)/g, (_m, inner) => {
        return `$${inner.replace(/\\([()])/g, '')}$`;
      });
      normalized = normalized.replace(/\\\[([\s\S]*?)\\\]/g, '$$$$$1$$$$');
      normalized = normalized.replace(/\\\(([\s\S]*?)\\\)/g, '$$$1$$');

      // Auto-balance single $ line-by-line so an unclosed $ on one line never spans into subsequent lines
      const normLines = normalized.split('\n');
      const balancedLines = normLines.map(line => {
        const withoutDouble = line.replace(/\$\$[\s\S]*?\$\$/g, '');
        const dollars = (withoutDouble.match(/(?<!\\)\$/g) || []).length;
        if (dollars % 2 !== 0) {
          return line + '$';
        }
        return line;
      });
      normalized = balancedLines.join('\n');

      const parts = normalized.split(/(\$\$[\s\S]*?\$\$)/g);
      let joinedHtml = parts.map(part => {
        if (part.startsWith('$$') && part.endsWith('$$')) {
          let math = balanceMath(part.slice(2, -2));
          // Smart Math Spacing: auto-convert 3+ spaces to \quad and 2 spaces to \ 
          math = math.replace(/ {3,}/g, ' \\quad ').replace(/ {2}/g, ' \\ ');
          return protectHtml(katex.renderToString(math, { displayMode: true, throwOnError: false }));
        }

        const inlineParts = part.split(/(\$[\s\S]*?\$)/g);
        return inlineParts.map(inlinePart => {
          if (inlinePart.startsWith('$') && inlinePart.endsWith('$')) {
            let math = balanceMath(inlinePart.slice(1, -1));
            // Smart Math Spacing: auto-convert 3+ spaces to \quad and 2 spaces to \ 
            math = math.replace(/ {3,}/g, ' \\quad ').replace(/ {2}/g, ' \\ ');
            try {
              return protectHtml(katex.renderToString(math, { displayMode: false, throwOnError: false }));
            } catch {
              return inlinePart;
            }
          }

          let textPart = inlinePart;

          // Auto-render any bare LaTeX expressions outside $ (e.g. \sqrt{2}, \frac{a}{b}, \vec{a}, \ln, \Delta)
          if (/\\(?:sqrt|frac|vec|hat|mathbf|mathrm|text|operatorname|alpha|beta|theta|pi|times|pm|le|ge|in|ln|log|sin|cos|tan|cot|sec|csc|dots|cdots|ldots|Delta|neq|ne)\b/.test(textPart)) {
            textPart = textPart.replace(/(\\(?:sqrt|frac|vec|hat|mathbf|mathrm|text|operatorname)\{[^{}]*(?:\{[^{}]*\}[^{}]*)*\}|\\(?!(?:textbf|textit|emph|underline)\b)[a-zA-Z]+(?:\^\{[^{}]*\}|_\{[^{}]*\})*)/g, (match) => {
              try {
                return protectHtml(katex.renderToString(match, { displayMode: false, throwOnError: false }));
              } catch {
                return match;
              }
            });
          }

          // Inline text markup (bold / italic / underline) — supported in every paper style
          for (let i = 0; i < 3; i++) {
            textPart = textPart.replace(/\\textbf{([^{}]*)}/g, '<b>$1</b>');
            textPart = textPart.replace(/\\textit{([^{}]*)}/g, '<i>$1</i>');
            textPart = textPart.replace(/\\emph{([^{}]*)}/g, '<i>$1</i>');
            textPart = textPart.replace(/\\underline{([^{}]*)}/g, '<u>$1</u>');
          }

          if (parseMode === 'raw' || paperStyle === 'academic') {
            if (paperStyle === 'academic') {
              textPart = textPart.replace(/\\hrule|\\hline/g, '<hr class="my-1.5 border-black/40"/>');
              textPart = textPart.replace(/\\\\/g, '\n');
            }
            if (parseMode === 'raw') {
              textPart = textPart.replace(/\\section\*{([^{}]*)}/g, '<h2 class="text-2xl font-bold mt-6 mb-3">$1</h2>');
              textPart = textPart.replace(/\\section{([^{}]*)}/g, '<h2 class="text-2xl font-bold mt-6 mb-3">$1</h2>');
              textPart = textPart.replace(/\\subsection\*{([^{}]*)}/g, '<h3 class="text-xl font-bold mt-4 mb-2">$1</h3>');
              textPart = textPart.replace(/\\subsection{([^{}]*)}/g, '<h3 class="text-xl font-bold mt-4 mb-2">$1</h3>');
              textPart = textPart.replace(/\\begin{center}([\s\S]*?)\\end{center}/g, '<div class="text-center w-full flex justify-center">$1</div>');
              textPart = textPart.replace(/\\newpage/g, '<div style="page-break-after: always" class="w-full h-8 border-b-2 border-dashed border-slate-300 my-4 print:border-0 print:h-0"></div>');
            }
          }

          // Support Academic Question Paper syntax safely outside KaTeX math blocks
          textPart = textPart.replace(
            /\[DIAGRAM_NOTE:\s*([^\]]+)\]/gi,
            '<div class="border border-dashed border-slate-400 bg-slate-50 rounded px-2.5 py-1.5 my-1.5 text-[9pt] italic text-slate-600 print:hidden">📌 Diagram Placeholder: $1 (Paste or insert image)</div>'
          );
          // Support [OPTS4: a | b | c | d] and [OPTS2: a | b | c | d] clean borderless aligned option grids (aligned to Rail 3: 36px!)
          textPart = textPart.replace(
            /\[OPTS([24]):\s*([^\]]+)\]/gi,
            (_, colsStr, inner) => {
              const cols = colsStr === '2' ? 2 : 4;
              const items = String(inner).split('|').map((s) => s.trim()).filter(Boolean);
              const cells = items
                .map((it) => `<span style="display:block;min-width:0;padding-right:10px;line-height:1.3;">${it}</span>`)
                .join('');
              return `<div style="display:grid;grid-template-columns:repeat(${cols},minmax(0,1fr));column-gap:14px;row-gap:2px;margin:2px 0 4px 36px;align-items:baseline;">${cells}</div>`;
            }
          );
          // Support [POEM]...[/POEM] left-aligned verse blocks (locked to 28px Rail 2 across ALL academic themes!)
          textPart = textPart.replace(
            /\[POEM\]([\s\S]*?)\[\/POEM\]/gi,
            (_, inner) =>
              `<div class="text-left font-medium my-1.5 pr-2 leading-[1.6] tracking-normal" style="break-inside:avoid;padding-left:${paperStyle === 'academic' ? '0px' : '24px'};">${String(inner).trim()}</div>`
          );
          // Support [OR] / (OR) / --- OR --- / (లేదా) / (या) — respects leading Tab / Spaces so user can position it ANYWHERE across ALL papers & templates!
          // With NO leading spaces/tabs, keeps clean centered default.
          textPart = textPart.replace(
            /(^|\n)([ \t]*)(?:\[OR\]|\(OR\)|---\s*OR\s*---|\(\u0C32\u0C47\u0C26\u0C3E\)|\(\u092F\u093E\))[ \t]*(?=\n|$)/gi,
            (match, _prefix, lead) => {
              const isTelugu = /[\u0C00-\u0C7F]/.test(inlinePart) || /\u0C32\u0C47\u0C26\u0C3E/.test(match);
              const isHindi = !isTelugu && (/[\u0900-\u097F]/.test(inlinePart) || /\u092F\u093E/.test(match));
              const label = isTelugu ? '(\u0C32\u0C47\u0C26\u0C3E)' : isHindi ? '(\u092F\u093E)' : '(OR)';
              const hasCustomIndent = typeof lead === 'string' && lead.length > 0;
              if (hasCustomIndent) {
                const preserved = lead.replace(/\t/g, '&#9;').replace(/ /g, '&nbsp;');
                return `<div class="text-left font-bold text-[0.94em] leading-[1.1] ${label === '(OR)' ? 'uppercase tracking-widest' : 'tracking-normal'}" style="white-space:pre;">${preserved}${label}</div>`;
              }
              return `<div class="text-center font-bold text-[0.94em] leading-[1.1] my-0.5 ${label === '(OR)' ? 'uppercase tracking-widest' : 'tracking-normal'}">${label}</div>`;
            }
          );
          textPart = textPart.replace(/(^|\n)\s*(Assertion\s*(?:\(A\))?:)/gi, '$1<strong>$2</strong>');
          textPart = textPart.replace(/(^|\n)\s*(Reason\s*(?:\(R\))?:)/gi, '$1<strong>$2</strong>');
          // Render 3+ consecutive underscores as clean printable underline blanks
          textPart = textPart.replace(/_{3,}/g, '<span class="inline-block border-b border-black min-w-[68px] mx-0.5 align-baseline">&nbsp;</span>');

          // Preserve tabs as real tab characters so CSS `tab-size` can render true tab-stop alignment
          textPart = textPart.replace(/\t/g, '&#9;');
          textPart = textPart.replace(/ {2,}/g, (match) => '&nbsp;'.repeat(match.length));
          // Prevent newlines adjacent to block <div> tags from turning into double <br/> gaps
          textPart = textPart.replace(/\n*(<div\b[^>]*>[\s\S]*?<\/div>)\n*/gi, '$1');
          return textPart.replace(/\n/g, '<br/>');
        }).join('');
      }).join('');

      // Format inline markdown (**bold**, *italic*, `letters/code`) safely while math/images are masked
      joinedHtml = joinedHtml.replace(
        /(?<!\*)\*\*([^\s*](?:(?!<br\/><br\/>)[^*])*?[^\s*]|[^\s*])\*\*(?!\*)/g,
        (match, inner) => (/<\/?(?:div|hr|table|tr|td|h[1-6]|ul|ol|li)\b/i.test(inner) ? match : `<b>${inner}</b>`)
      );
      joinedHtml = joinedHtml.replace(
        /(?<!\*)\*([^\s*](?:(?!<br\/><br\/>)[^*])*?[^\s*]|[^\s*])\*(?!\*)/g,
        (match, inner) => (/<\/?(?:div|hr|table|tr|td|h[1-6]|ul|ol|li)\b/i.test(inner) ? match : `<i>${inner}</i>`)
      );
      joinedHtml = joinedHtml.replace(
        /`([^`\n]+)`/g,
        (match, inner) => (/<\/?(?:div|hr|table|tr|td|h[1-6]|ul|ol|li|br)\b/i.test(inner) ? match : `<span class="font-semibold tracking-wide">${inner}</span>`)
      );

      // Align paired Roman sub-questions on the same line (e.g. "(i) ...   (ii) ...") into equal grid columns
      // Split around existing block <div> tags (like centered (OR)) so sub-items right after them align properly too.
      const rawHtmlSegments = joinedHtml.split(/(<div\b[^>]*>[\s\S]*?<\/div>)/gi);
      const rebuiltHtml = rawHtmlSegments.map((segment) => {
        if (/^<div\b/i.test(segment)) return segment;
        const htmlLines = segment.split('<br/>');
        let seenRomanSub = false;
        const processedLines = htmlLines.map((ln) => {
          const leadMatch = ln.match(/^((?:&nbsp;|&#9;|\s)*)/);
          const lead = leadMatch ? leadMatch[1] : '';
          const body = ln.slice(lead.length);
          const isPairedRoman =
            /^\([ivx]{1,4}\)(?:&nbsp;|&#9;|\s)+/i.test(body) &&
            /(?:&#9;|(?:&nbsp;){2,})(?:&nbsp;|&#9;|\s)*\([ivx]{1,4}\)(?:&nbsp;|&#9;|\s)+/i.test(body);
          if (isPairedRoman && !/<\/?(?:div|hr|table|tr|td)\b/i.test(body)) {
            const cols = body
              .split(/(?:(?:\s|&nbsp;)*&#9;(?:\s|&nbsp;)*|(?:&nbsp;){2,})(?=\([ivx]{1,4}\)(?:&nbsp;|&#9;|\s)+)/i)
              .map((c) => c.replace(/^(?:&nbsp;|&#9;|\s)+|(?:&nbsp;|&#9;|\s)+$/g, ''))
              .filter(Boolean);
            if (cols.length >= 2 && cols.length <= 4) {
              const firstCol = `<span class="min-w-0">${lead}${cols[0]}</span>`;
              const restCols = cols.slice(1).map((c) => `<span class="min-w-0">${c}</span>`).join('');
              return {
                isBlock: true,
                html: `<div class="grid gap-x-4 items-baseline" style="grid-template-columns: repeat(${cols.length}, minmax(0, 1fr));">${firstCol}${restCols}</div>`,
              };
            }
          }

          // MS Word-style hanging indent for Devanagari / Telugu sub-questions: अ) आ) इ) ई) उ) / అ) ఆ) ఇ) ఈ)
          // Uses generous 36px label column (+6px padding-right) so wider glyphs like आ)/डॉ. NEVER touch question text!
          // Automatically aligns trailing marks like [2 M] / [1 M] flush-right on ONE straight vertical edge!
          const indicSubMatch = body.match(/^([\u0905-\u0914\u0C05-\u0C14]\))(?:&nbsp;|&#9;|\s)+([\s\S]+)$/);
          if (indicSubMatch && !/<\/?(?:div|hr|table|tr|td)\b/i.test(body)) {
            let subText = indicSubMatch[2].trim();
            let subMark = '';
            const mTail = subText.match(/(?:&nbsp;|\s)*\[(\d+(?:\s*[×xX*]\s*\d+\s*=\s*\d+)?\s*M(?:arks?)?)\]\s*$/i);
            if (mTail) {
              subMark = mTail[1].replace(/\s+/g, ' ').trim();
              subText = subText.slice(0, mTail.index).trimEnd();
            }
            const rightCell = subMark
              ? `<span style="display:table-cell;width:1%;white-space:nowrap;text-align:right;padding-left:10px;font-weight:700;vertical-align:baseline;font-variant-numeric:tabular-nums;">${subMark}</span>`
              : '';
            return {
              isBlock: true,
              html: `<div style="display:table;width:100%;line-height:1.35;margin-top:2px;"><span style="display:table-cell;width:36px;padding-right:6px;font-weight:700;vertical-align:baseline;white-space:nowrap;">${indicSubMatch[1]}</span><span style="display:table-cell;vertical-align:baseline;">${subText}</span>${rightCell}</div>`,
            };
          }

          // MS Word-style hanging indent for Roman sub-questions: i), ii), iii), iv), v)...
          const romanSubMatch = body.match(/^([ivx]{1,4}\))(?:&nbsp;|&#9;|\s)+([\s\S]+)$/i);
          if (romanSubMatch && !/<\/?(?:div|hr|table|tr|td)\b/i.test(body)) {
            seenRomanSub = true;
            return {
              isBlock: true,
              html: `<div class="flex items-baseline" style="line-height:1.42;"><span style="width:26px;flex-shrink:0;font-weight:600;">${romanSubMatch[1]}</span><span class="flex-1 min-w-0">${romanSubMatch[2]}</span></div>`,
            };
          }

          // Align lowercase sub-options (a) ... h)):
          // - Under a Roman sub-question (i), ii)...), indent 26px to match the Roman text column.
          // - Directly inside a numbered question (Q21: "Fill in the blanks..."), stay flush at 0px!
          const subOptMatch = body.match(/^([a-h]\))(?:&nbsp;|&#9;|\s)+([\s\S]+)$/i);
          if (subOptMatch && !/<\/?(?:div|hr|table|tr|td)\b/i.test(body)) {
            return {
              isBlock: true,
              html: `<div style="${seenRomanSub ? 'padding-left:26px;' : ''}line-height:1.42;">${body}</div>`,
            };
          }

          return { isBlock: false, html: ln };
        });
        let segHtml = '';
        for (let idx = 0; idx < processedLines.length; idx++) {
          segHtml += processedLines[idx].html;
          if (idx < processedLines.length - 1 && !processedLines[idx].isBlock && !processedLines[idx + 1].isBlock) {
            segHtml += '<br/>';
          }
        }
        return segHtml;
      }).join('');

      return rebuiltHtml.replace(/\uE000T(\d+)\uE001/g, (_, idx) => protectedTokens[Number(idx)] ?? '');
    } catch (e) {
      console.error("KaTeX Error", e);
      return text.replace(/\n/g, '<br/>');
    }
  };

  // Sanitize AI-generated SVG diagrams before rendering inline
  const sanitizeSvg = (rawSvg: string): string => {
    const match = rawSvg.match(/<svg[\s\S]*?<\/svg>/i);
    if (!match) return '';
    return match[0]
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
      .replace(/\son\w+\s*=\s*(['"])[\s\S]*?\1/gi, '')
      .replace(/javascript:/gi, '');
  };

  // Helper to render text that may contain a Match-the-Following pipe table ("Left | Right") and/or inline [SVG]...[/SVG] diagrams
  const renderRichQuestionBody = (rawText: string, isMcqWithOptions = false) => {
    const svgSplitRegex = /(\[SVG\][\s\S]*?\[\/SVG\])/gi;
    if (svgSplitRegex.test(rawText)) {
      const svgParts = rawText.split(svgSplitRegex);
      return (
        <>
          {svgParts.map((part, pIdx) => {
            const svgMatch = part.match(/^\[SVG\]([\s\S]*?)\[\/SVG\]$/i);
            if (svgMatch) {
              const safeSvg = sanitizeSvg(svgMatch[1]);
              if (!safeSvg) return null;
              return (
                <div
                  key={`svg-${pIdx}`}
                  className="my-2 flex justify-center items-center bg-white border border-slate-200 rounded-md p-2 max-w-[280px] mx-auto print:border-0 print:p-0 break-inside-avoid"
                  dangerouslySetInnerHTML={{ __html: safeSvg }}
                />
              );
            }
            if (!part.trim()) return null;
            return <React.Fragment key={`svgtxt-${pIdx}`}>{renderRichQuestionBodyWithoutSvg(part, isMcqWithOptions)}</React.Fragment>;
          })}
        </>
      );
    }
    return renderRichQuestionBodyWithoutSvg(rawText, isMcqWithOptions);
  };

  const isMarkdownDividerRow = (line: string): boolean =>
    /^\s*\|?(?:\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?\s*$/.test(line);

  const splitPipeCellsOutsideMath = (line: string): string[] | null => {
    if (!line.includes('|') || isMarkdownDividerRow(line)) return null;
    let inMath = false;
    const rawCells: string[] = [];
    let cur = '';
    for (let idx = 0; idx < line.length; idx++) {
      const ch = line[idx];
      if (ch === '$' && line[idx - 1] !== '\\') {
        inMath = !inMath;
        cur += ch;
      } else if (ch === '|' && !inMath) {
        rawCells.push(cur);
        cur = '';
      } else {
        cur += ch;
      }
    }
    rawCells.push(cur);
    if (rawCells.length < 2) return null;

    let start = 0;
    let end = rawCells.length;
    if (end - start >= 3 && line.trimStart().startsWith('|') && rawCells[0].trim() === '') start = 1;
    if (end - start >= 3 && rawCells[end - 1].trim() === '') end -= 1;
    const cells = rawCells.slice(start, end).map((c) => c.trim());
    if (cells.length < 2) return null;

    const nonEmptyCount = cells.filter((c) => c.length > 0).length;
    if (nonEmptyCount < 1) return null;
    return cells;
  };

  const extractStackedMatchHeader = (line: string, kind: 'first' | 'second'): string | null => {
    let cleaned = line.trim();
    if (!cleaned || cleaned.includes('|')) return null;
    cleaned = cleaned
      .replace(/\\(?:textbf|mathbf|mathrm|underline)\{([^{}]*)\}/g, '$1')
      .replace(/^[*_`\s]+|[*_`\s]+$/g, '')
      .replace(/:\s*$/, '')
      .trim();
    const re =
      kind === 'first'
        ? /^(?:column|col\.?|list|group|part|set)\s*[-–:]?\s*(?:i|1|a)(?:\s*\([^)]+\))?$/i
        : /^(?:column|col\.?|list|group|part|set)\s*[-–:]?\s*(?:ii|2|b)(?:\s*\([^)]+\))?$/i;
    return re.test(cleaned) ? cleaned : null;
  };

  const getMatchPrefixFamily = (line: string): 'paren' | 'alpha' | 'num' | 'bullet' | null => {
    const trimmed = line.trim();
    if (!trimmed || trimmed.includes('|')) return null;
    if (/^(?:\*\*|__)?\([A-Za-z0-9]{1,5}\)(?:\*\*|__)?\s+\S/.test(trimmed)) return 'paren';
    if (/^(?:\*\*|__)?(?:[A-Za-z]|[ivxlcdmIVXLCDM]{1,5})[\.\)](?:\*\*|__)?\s+\S/.test(trimmed)) return 'alpha';
    if (/^(?:\*\*|__)?\d{1,2}[\.\)](?:\*\*|__)?\s+\S/.test(trimmed)) return 'num';
    if (/^[•\-*]\s+\S/.test(trimmed)) return 'bullet';
    return null;
  };

  const normalizeStackedMatchLines = (rawLines: string[]): string[] => {
    const out: string[] = [];
    let idx = 0;

    while (idx < rawLines.length) {
      const h1 = extractStackedMatchHeader(rawLines[idx], 'first');
      if (!h1) {
        out.push(rawLines[idx]);
        idx++;
        continue;
      }

      const leftItems: string[] = [];
      let j = idx + 1;
      while (j < rawLines.length) {
        const t = rawLines[j].trim();
        if (!t) {
          let peek = j + 1;
          while (peek < rawLines.length && !rawLines[peek].trim()) peek++;
          if (
            peek < rawLines.length &&
            (extractStackedMatchHeader(rawLines[peek], 'second') || getMatchPrefixFamily(rawLines[peek]) !== null)
          ) {
            j = peek;
            continue;
          }
          break;
        }
        if (extractStackedMatchHeader(t, 'second')) break;
        if (getMatchPrefixFamily(t) !== null) {
          leftItems.push(t);
          j++;
          continue;
        }
        break;
      }

      let h2Idx = j;
      while (h2Idx < rawLines.length && !rawLines[h2Idx].trim()) h2Idx++;
      const h2 = h2Idx < rawLines.length ? extractStackedMatchHeader(rawLines[h2Idx], 'second') : null;

      if (!h2 || leftItems.length === 0) {
        out.push(rawLines[idx]);
        idx++;
        continue;
      }

      const rightItems: string[] = [];
      let rightFamily: 'paren' | 'alpha' | 'num' | 'bullet' | null = null;
      let k = h2Idx + 1;
      while (k < rawLines.length) {
        const t = rawLines[k].trim();
        if (!t) {
          let peek = k + 1;
          while (peek < rawLines.length && !rawLines[peek].trim()) peek++;
          const nextFamily = peek < rawLines.length ? getMatchPrefixFamily(rawLines[peek]) : null;
          if (
            peek < rawLines.length &&
            nextFamily !== null &&
            (rightItems.length === 0 || nextFamily === rightFamily)
          ) {
            k = peek;
            continue;
          }
          break;
        }

        // Stop before MCQ options block like "(A) ... (B) ..."
        if (
          rightItems.length > 0 &&
          /^\s*\(A\)\s+/.test(t) &&
          /(?:^|\n|\s+)\(B\)/.test(rawLines.slice(k).join('\n'))
        ) {
          break;
        }

        const fam = getMatchPrefixFamily(t);
        if (fam !== null && (rightFamily === null || fam === rightFamily)) {
          // Avoid swallowing next numbered question (e.g. "61. ...") after Column-II reaches Column-I count
          if (fam === 'num' && rightItems.length >= leftItems.length) {
            const numM = t.match(/^(\d+)[\.\)]/);
            if (numM && Number(numM[1]) !== rightItems.length + 1) {
              break;
            }
          }
          rightFamily = fam;
          rightItems.push(t);
          k++;
          continue;
        }
        break;
      }

      if (rightItems.length === 0) {
        out.push(rawLines[idx]);
        idx++;
        continue;
      }

      const pairCount = Math.max(leftItems.length, rightItems.length);
      out.push(`${h1} | ${h2}`);
      for (let p = 0; p < pairCount; p++) {
        out.push(`${leftItems[p] ?? ''} | ${rightItems[p] ?? ''}`);
      }
      idx = k;
    }

    return out;
  };

  const renderRichQuestionBodyWithoutSvg = (rawText: string, isMcqWithOptions = false) => {
    const lines = normalizeStackedMatchLines(rawText.split('\n'));
    const safeSplitPipe = (ln: string) => {
      const t = ln.trim();
      if (/^\[(?:SUBHEADER|OPTS[24]|POEM|OR|DIAGRAM_NOTE):/i.test(t) || /^\[OPTS[24]:/i.test(t)) return null;
      return splitPipeCellsOutsideMath(ln);
    };
    const pipeRows = lines
      .map((l) => safeSplitPipe(l))
      .filter((c): c is string[] => c !== null);
    // A single pipe row with 2+ cells is a one-line box table (e.g. "कृपा | क्रिपा | कृपा"
    // used by fill-in / tatse-roop questions), so render it as boxes too.
    const hasPipeTable =
      pipeRows.length >= 2 ||
      (pipeRows.length === 1 && pipeRows[0].filter((c) => c.trim().length > 0).length >= 2);
    if (!hasPipeTable) {
      const qHeadingMatch = rawText.match(/(?:^|\n)([ \t]*(?:\\textbf\{)?(?:ప్రశ్నలు|Questions?|प्रश्न)\s*:?\s*\}?[ \t]*\n[\s\S]*)$/i);
      if (qHeadingMatch && qHeadingMatch.index !== undefined && qHeadingMatch.index > 0) {
        const beforePart = rawText.slice(0, qHeadingMatch.index).trimEnd();
        const questionsPart = qHeadingMatch[1].replace(/^\n+/, '');
        return (
          <>
            <div
              className="break-inside-avoid"
              style={{ breakInside: 'avoid', pageBreakInside: 'avoid', orphans: 2, widows: 2 }}
              dangerouslySetInnerHTML={{ __html: renderLatex(beforePart) }}
            />
            <div
              className="break-inside-avoid mt-1"
              style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}
              dangerouslySetInnerHTML={{ __html: renderLatex(questionsPart) }}
            />
          </>
        );
      }
      return <span dangerouslySetInnerHTML={{ __html: renderLatex(rawText) }} />;
    }

    const segments: JSX.Element[] = [];
    let textBuf: string[] = [];
    let tableBuf: string[][] = [];
    let lastTextRaw = '';

    const flushText = (keyIdx: number, followedByTable = false) => {
      if (textBuf.length === 0) return;
      const joined = textBuf.join('\n').trim();
      if (joined) {
        lastTextRaw = joined;
        segments.push(
          <div
            key={`txt-${keyIdx}`}
            className="whitespace-pre-wrap leading-[1.45]"
            style={followedByTable ? { breakAfter: 'avoid', pageBreakAfter: 'avoid' } : undefined}
            dangerouslySetInnerHTML={{ __html: renderLatex(joined) }}
          />
        );
      }
      textBuf = [];
    };

    const pushTableSegment = (keyIdx: number, tableEl: JSX.Element) => {
      // Physically wrap short preceding prompt (e.g., "ई) ... 1 M") + its option table inside ONE unbreakable div
      // so Chrome Print / PDF can NEVER split an option box onto the next page!
      if (segments.length > 0 && lastTextRaw && lastTextRaw.split('\n').length <= 3) {
        const promptEl = segments.pop()!;
        segments.push(
          <div
            key={`pair-${keyIdx}`}
            className="break-inside-avoid"
            style={{ breakInside: 'avoid', pageBreakInside: 'avoid' }}
          >
            {promptEl}
            {tableEl}
          </div>
        );
      } else {
        segments.push(tableEl);
      }
      lastTextRaw = '';
    };

    const parseMatchCell = (cell: string, fallbackPrefix: string) => {
      const cleaned = cell.trim();
      if (!cleaned) return { prefix: '', text: '' };
      const m = cleaned.match(
        /^\s*(?:\*\*|__)?(\([A-Za-z0-9]{1,5}\)|(?:\d{1,2}|[A-Za-z]|[ivxlcdmIVXLCDM]{1,5})[\.\)])(?:\*\*|__)?\s+([\s\S]+)$/,
      );
      if (m) {
        return { prefix: m[1].trim(), text: m[2].trim() };
      }
      return { prefix: fallbackPrefix, text: cleaned };
    };

    const flushTable = (keyIdx: number) => {
      if (tableBuf.length === 0) return;

      // Collapse 3-column Match rows like "Item A | [   ] | Item B" or "Item A | | Item B" into 2-column form
      const normalizedRows = tableBuf.map((row) => {
        if (
          row.length === 3 &&
          /^[\[\(]\s*[\]\)]$|^[._\-\s]*$/.test(row[1].trim())
        ) {
          return [row[0], row[2]];
        }
        return row;
      });

      const allTwoCols = normalizedRows.every((r) => r.length === 2);
      const firstRow = normalizedRows[0] || [];
      const itemPrefixRe = /^\s*(?:\*\*|__)?(?:\([A-Za-z0-9]{1,5}\)|(?:\d{1,2}|[A-Za-z]|[ivxlcdmIVXLCDM]{1,5})[\.\)])(?:\*\*|__)?\s+\S/;
      const hasCustomHeaderBeforeItems =
        normalizedRows.length >= 2 &&
        firstRow.length >= 2 &&
        !itemPrefixRe.test(firstRow[0] || '') &&
        !itemPrefixRe.test(firstRow[1] || '') &&
        (itemPrefixRe.test(normalizedRows[1]?.[0] || '') || itemPrefixRe.test(normalizedRows[1]?.[1] || ''));
      const hasHeaderRow =
        firstRow.length >= 2 &&
        (/^\s*(?:column|col\.?|list|group|part|set|section|\u0C1C\u0C3E\u0C2C\u0C3F\u0C24\u0C3E|\u0C35\u0C3F\u0C2D\u0C3E\u0C17\u0C02|\u0938\u094D\u0924\u0902\u092D|\u0938\u0942\u091A\u0940|\u092D\u093E\u0917)\b/i.test(
          firstRow[0],
        ) ||
          /\b(?:column|col\.?|list|group|part|set)\s*[-–:]?\s*[AB12I]\b/i.test(firstRow.join(' ')) ||
          hasCustomHeaderBeforeItems);
      const dataStartIdx = hasHeaderRow ? 1 : 0;
      const bodyRows = normalizedRows.slice(dataStartIdx);
      const precedingSuggestsMatch =
        /\b(?:match|pair)\b|\u0C1C\u0C24|\u092E\u093F\u0932\u093E\u0928|\u0938\u0941\u092E\u0947\u0932\u093F\u0924/i.test(
          rawText,
        );
      const hasPairPrefixes = bodyRows.some(
        (r) =>
          r.length === 2 &&
          /^\s*(?:\([A-Za-z0-9ivx]+\)|(?:\d{1,2}|[A-Za-z])[\.\)])\s+\S/.test(r[0]) &&
          /^\s*(?:\([a-z0-9ivx]+\)|(?:[a-z]|[ivx]{1,4}|\d{1,2})[\.\)])\s+\S/i.test(r[1]),
      );

      const hasFillBlankPlaceholder = bodyRows.some((r) =>
        r.some((c) => /^_{3,}$/.test(c.trim())),
      );
      const allRightEmpty = bodyRows.every((r) => r.length >= 2 && r[1].trim() === '');
      const allLeftEmpty = bodyRows.every((r) => r.length >= 2 && r[0].trim() === '');

      const isMatchTable =
        allTwoCols &&
        bodyRows.length > 0 &&
        !hasFillBlankPlaceholder &&
        !allRightEmpty &&
        !allLeftEmpty &&
        (hasHeaderRow || precedingSuggestsMatch || hasPairPrefixes);

      if (isMatchTable) {
        const headerLeft = hasHeaderRow ? firstRow[0] : 'List - A';
        const headerRight = hasHeaderRow ? firstRow[1] : 'List - B';
        const isMcqMatchLayout =
          isMcqWithOptions ||
          /\b(?:choose\s+the\s+correct|select\s+the\s+correct|correct\s+(?:answer|option|match|code)|codes?)\b/i.test(
            rawText,
          );

        const approxCellChars = (cell: string) =>
          cell
            .replace(/\\\(|\\\)|\\\[|\\\]|\$/g, '')
            .replace(/\\(?:frac|dfrac)\{([^{}]*)\}\{([^{}]*)\}/g, '$1/$2')
            .replace(/\\[a-zA-Z]+/g, 'x')
            .replace(/[{}]/g, '')
            .trim().length;
        const maxLeftChars = Math.max(...bodyRows.map((r) => approxCellChars(r[0] || '')), 8);
        const maxRightChars = Math.max(...bodyRows.map((r) => approxCellChars(r[1] || '')), 8);

        let leftWidthClass = 'w-[42%]';
        let rightWidthClass = 'w-[42%]';
        if (isMcqMatchLayout) {
          if (maxLeftChars > maxRightChars * 1.35) {
            leftWidthClass = 'w-[64%]';
            rightWidthClass = 'w-[36%]';
          } else if (maxRightChars > maxLeftChars * 1.35) {
            leftWidthClass = 'w-[36%]';
            rightWidthClass = 'w-[64%]';
          } else {
            leftWidthClass = 'w-[52%]';
            rightWidthClass = 'w-[48%]';
          }
        }

        segments.push(
          <table
            key={`match-tbl-${keyIdx}`}
            className="w-full border-collapse my-2 break-inside-avoid"
            style={{ fontSize: `${bodyBasePt}pt` }}
          >
            <thead>
              <tr>
                <th className={`${leftWidthClass} text-left font-bold pb-1.5 ${isMcqMatchLayout ? 'pr-6' : 'pr-2'} align-bottom border-b-[1.5px] border-black`}>
                  <span dangerouslySetInnerHTML={{ __html: renderLatex(headerLeft) }} />
                </th>
                {!isMcqMatchLayout && (
                  <th className="w-[16%] pb-1.5 border-b-[1.5px] border-black" aria-hidden="true" />
                )}
                <th className={`${rightWidthClass} text-left font-bold pb-1.5 ${isMcqMatchLayout ? 'pl-6' : 'pl-2'} align-bottom border-b-[1.5px] border-black`}>
                  <span dangerouslySetInnerHTML={{ __html: renderLatex(headerRight) }} />
                </th>
              </tr>
            </thead>
            <tbody>
              {bodyRows.map((cells, rIdx) => {
                const leftItem = parseMatchCell(cells[0], `${rIdx + 1}.`);
                const rightItem = parseMatchCell(
                  cells[1],
                  `(${String.fromCharCode(97 + (rIdx % 26))})`,
                );
                return (
                  <tr key={rIdx} className="align-baseline">
                    <td className={`${leftWidthClass} ${rIdx === 0 ? 'pt-2 pb-[5px]' : 'py-[5px]'} ${isMcqMatchLayout ? 'pr-6' : 'pr-2'} align-baseline`}>
                      {leftItem.text && (
                        <div className="grid grid-cols-[1.9rem_minmax(0,1fr)] items-baseline gap-x-1">
                          <span className="font-normal text-left whitespace-nowrap">
                            {leftItem.prefix}
                          </span>
                          <span
                            className="min-w-0"
                            dangerouslySetInnerHTML={{ __html: renderLatex(leftItem.text) }}
                          />
                        </div>
                      )}
                    </td>
                    {!isMcqMatchLayout && (
                      <td className={`w-[16%] ${rIdx === 0 ? 'pt-2 pb-[5px]' : 'py-[5px]'} text-center align-baseline whitespace-nowrap font-semibold`}>
                        {leftItem.text ? '[\u00A0\u00A0\u00A0\u00A0\u00A0\u00A0]' : ''}
                      </td>
                    )}
                    <td className={`${rightWidthClass} ${rIdx === 0 ? 'pt-2 pb-[5px]' : 'py-[5px]'} ${isMcqMatchLayout ? 'pl-6' : 'pl-2'} align-baseline`}>
                      {rightItem.text && (
                        <div className="grid grid-cols-[1.85rem_minmax(0,1fr)] items-baseline gap-x-1">
                          <span className="font-normal text-left whitespace-nowrap">
                            {rightItem.prefix}
                          </span>
                          <span
                            className="min-w-0"
                            dangerouslySetInnerHTML={{ __html: renderLatex(rightItem.text) }}
                          />
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>,
        );
        tableBuf = [];
        return;
      }

      const colCount = Math.max(...normalizedRows.map((r) => r.length), 1);
      const firstRowLooksLikeHeader =
        normalizedRows.length >= 2 &&
        !/^\s*(?:\d+[\.\)]|\([A-Za-z0-9]+\)|•)\s+/.test(normalizedRows[0][0] || '');
      const isEmptyRightWriteTable =
        colCount === 2 &&
        normalizedRows.length >= 2 &&
        normalizedRows.slice(1).every((r) => !r[1]?.trim());

      pushTableSegment(
        keyIdx,
        <table
          key={`tbl-${keyIdx}`}
          className={`${isEmptyRightWriteTable ? 'w-[82%] max-w-[480px]' : 'w-full'} border-collapse my-1.5 break-inside-avoid`}
          style={{
            fontSize: `${Math.max(8.5, bodyBasePt - 0.5)}pt`,
            breakInside: 'avoid',
            pageBreakInside: 'avoid',
            breakBefore: 'avoid',
            pageBreakBefore: 'avoid',
            ...(academicThemeVariant === 'ap-board' && !isEmptyRightWriteTable
              ? { borderColor: '#BE185D', width: '100%' }
              : {}),
          }}
        >
          <tbody>
            {normalizedRows.map((cells, rIdx) => {
              const isHeader = rIdx === 0 && firstRowLooksLikeHeader;
              const isLastRow = rIdx === normalizedRows.length - 1;
              return (
                <tr key={rIdx} className={isHeader ? 'bg-slate-100/90 print:bg-slate-100 font-bold' : ''}>
                  {Array.from({ length: colCount }).map((_, cIdx) => {
                    const rawCell = (cells[cIdx] ?? '').trim();
                    const cellBorders = isEmptyRightWriteTable && !isHeader
                      ? `border-x border-black ${isLastRow ? 'border-b border-black' : ''}`
                      : 'border border-black';
                    const colWidthClass = isEmptyRightWriteTable
                      ? cIdx === 0
                        ? 'w-[40%]'
                        : 'w-[60%]'
                      : '';
                    return (
                      <td
                        key={cIdx}
                        className={`${cellBorders} ${colWidthClass} px-2.5 py-1.5 align-top leading-snug`}
                      >
                        {rawCell ? (
                          <span dangerouslySetInnerHTML={{ __html: renderLatex(rawCell) }} />
                        ) : (
                          <span className="inline-block min-w-[64px]">&nbsp;</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      );
      tableBuf = [];
    };

    lines.forEach((line, idx) => {
      if (isMarkdownDividerRow(line) && tableBuf.length > 0) {
        return;
      }
      const pipeCells = safeSplitPipe(line);
      if (pipeCells) {
        flushText(idx, true);
        tableBuf.push(pipeCells);
      } else {
        flushTable(idx);
        textBuf.push(line);
      }
    });
    flushText(lines.length + 1);
    flushTable(lines.length + 2);

    return <>{segments}</>;
  };

  const formatMarksLabel = (rawMarks?: string | null): string | null => {
    const resolvedHideMarks = hideQuestionMarksBadge ?? paperStyle === 'academic';
    if (resolvedHideMarks || !rawMarks) return null;
    const cleaned = rawMarks.trim();
    if (!cleaned) return null;
    return /(?:m|marks?)$/i.test(cleaned) ? `[${cleaned}]` : `[${cleaned}M]`;
  };

  // Preprocess full LaTeX documents / pasted ChatGPT LaTeX code cleanly for academic mode
  const preprocessLatexDocument = (raw: string): string => {
    let s = raw.replace(/\r\n/g, '\n');
    const looksLikeLatexDoc = /\\(?:documentclass|begin\{document\}|begin\{enumerate\}|begin\{itemize\}|section\*?|subsection\*?|item\b|begin\{tabular\}|begin\{center\}|hfill|underline\{\\hspace)/.test(s);
    if (!looksLikeLatexDoc) {
      // Also promote plain standalone "SECTION - A ..." lines into crisp academic banners when pasting plain full papers
      s = s.replace(/^(SECTION\s*[-–:]\s*[^\n]+)$/gim, '\n\n[SECTION_HEADER:$1]\n\n');
      return s;
    }

    // Strip LaTeX % comments (non-escaped)
    s = s.replace(/(^|\n)\s*%[^\n]*/g, '$1');
    s = s.replace(/([^\n\\])%[^\n]*/g, '$1');

    // Discard preamble before \begin{document} if present
    const docStart = s.indexOf('\\begin{document}');
    if (docStart !== -1) {
      s = s.slice(docStart + '\\begin{document}'.length);
    }
    s = s.replace(/\\end\{document\}[\s\S]*$/i, '');

    // Strip harmless layout commands
    s = s.replace(/\\(?:maketitle|noindent|centering|medskip|bigskip|smallskip|clearpage|newpage)\b/g, '');
    s = s.replace(/\\(?:vspace|hspace|setlength|pagestyle|thispagestyle)\*?\{[^}]*\}(?:\{[^}]*\})?/g, '');
    s = s.replace(/\\(?:begin|end)\{multicols\}(?:\{\d+\})?/g, '');

    // Blanks & rules
    s = s.replace(/\\underline\{\\hspace\*?\{[^}]*\}\}/g, '_____');
    s = s.replace(/\\rule\{[^}]*\}\{[^}]*\}/g, '_____');

    // Convert \hfill [X Marks] or \hfill (X M) into [MARKS:...]
    s = s.replace(/\\hfill\s*(?:\[|\()([^\])]+)(?:\]|\))/g, ' [MARKS:$1]');
    s = s.replace(/\\hfill/g, ' ');

    // Convert \section*{...} / \subsection*{...} / centered SECTION headers
    s = s.replace(/\\(?:sub)?section\*?\{([^}]*)\}/g, '\n\n[SECTION_HEADER:$1]\n\n');
    s = s.replace(/\\begin\{center\}([\s\S]*?)\\end\{center\}/g, (_, inner) => {
      const cleaned = inner.replace(/\\textbf\{([^}]*)\}/g, '$1').replace(/\\\\/g, ' ').trim();
      return `\n\n[SECTION_HEADER:${cleaned}]\n\n`;
    });

    // Convert \begin{tabular}...\end{tabular} into pipe table rows ("A | B")
    s = s.replace(/\\begin\{tabular\}\{[^}]*\}([\s\S]*?)\\end\{tabular\}/g, (_, body) => {
      const rows = body
        .replace(/\\hline|\\cline\{[^}]*\}/g, '')
        .split(/\\\\|\n/)
        .map((r: string) => r.trim())
        .filter((r: string) => r.includes('&'))
        .map((r: string) => r.split('&').map((c: string) => c.trim()).join(' | '));
      return rows.length > 0 ? `\n${rows.join('\n')}\n` : '';
    });

    // Convert nested enumerate / itemize environments line-by-line
    const lines = s.split('\n');
    const outLines: string[] = [];
    const envStack: { type: 'enum' | 'item'; count: number }[] = [];

    for (const rawLine of lines) {
      let line = rawLine;
      if (/\\begin\{enumerate\}/.test(line)) {
        envStack.push({ type: 'enum', count: 0 });
        line = line.replace(/\\begin\{enumerate\}(?:\[[^\]]*\])?/g, '').trim();
        if (!line) continue;
      }
      if (/\\begin\{itemize\}/.test(line)) {
        envStack.push({ type: 'item', count: 0 });
        line = line.replace(/\\begin\{itemize\}/g, '').trim();
        if (!line) continue;
      }
      if (/\\end\{(?:enumerate|itemize)\}/.test(line)) {
        envStack.pop();
        line = line.replace(/\\end\{(?:enumerate|itemize)\}/g, '').trim();
        if (!line) continue;
      }

      if (/\\item\b/.test(line)) {
        const top = envStack[envStack.length - 1];
        if (top) {
          top.count += 1;
          const depth = envStack.length;
          if (top.type === 'enum') {
            if (depth <= 1) {
              line = line.replace(/\\item\b\s*/, `\n${top.count}. `);
            } else {
              const letter = String.fromCharCode(96 + top.count); // (a), (b), (c), (d)
              line = line.replace(/\\item\b\s*/, `(${letter}) `);
            }
          } else {
            line = line.replace(/\\item\b\s*/, '• ');
          }
        } else {
          line = line.replace(/\\item\b\s*/, '• ');
        }
      }
      outLines.push(line);
    }

    return outLines.join('\n');
  };

  const parseTextToBlocks = (
    text: string,
    subject: string,
    elements: JSX.Element[],
    continueCounter?: { current: number },
    sectionId?: string,
    alignRomanSubRows = false
  ) => {
    if (!text || text.trim() === '') return;
    // Regex to match option layout tags e.g. [2x2], [1x1], [1x4], [1x3], [vertical], [horizontal]
    const layoutTagRegex = /\[(?:LAYOUT:)?(1x4|1\*4|4cols?|1x3|1\*3|3cols?|horizontal|2x2|2\*2|2cols?|1x1|1\*1|4x1|4\*1|vertical|1col)\]/gi;

    const preparedText = paperStyle === 'academic' ? preprocessLatexDocument(text) : text;

    // Normalize text blocks so that questions are ALWAYS separated cleanly and options never detach
    let normalizedText = preparedText.replace(/\r\n/g, '\n');
    // Pair stacked Column-I / Column-II or List-I / List-II blocks first so numbered match items aren't split into new questions
    normalizedText = normalizeStackedMatchLines(normalizedText.split('\n')).join('\n');
    // Keep pipe-table rows attached so Match the Following tables never split into separate questions
    normalizedText = normalizedText.replace(/(\|[^\n]*\n)\n+([^\n]*\|)/g, '$1$2');
    // Always isolate [SUBHEADER:...] onto its own block AFTER pipe-table joining so [OPTS4:...] can NEVER glue onto it!
    normalizedText = normalizedText.replace(/(\[SUBHEADER:[^\]]+\])/gi, '\n\n$1\n\n');
    // Keep stacked List-I / List-II headers attached even if separated by a blank line
    normalizedText = normalizedText.replace(/(\n\s*)\n+(\s*(?:\*\*|__)?(?:Column|Col\.?|List|Group|Part|Set)\s*[-–:]?\s*(?:II|2|B)\b)/gi, '$1$2');
    // Ensure all options (A), (B), (C), (D) or (a), (b), (c), (d) are NEVER detached by double newlines
    normalizedText = normalizedText.replace(/(\n\s*)\n+(\s*\(?[A-Da-d][\)\.]\s+)/gi, '$1$2');
    // Ensure Comprehension / Passage / Case Study headings start cleanly on a new block and stay attached to their body paragraph
    normalizedText = normalizedText.replace(
      /([^\n])\n(\s*(?:\*\*|__)?(?:comprehension(?:\s+passage)?|passage|paragraph|case\s*study|extract|directions?(?:\s*\([^)]+\))?|read\s+the\s+(?:following\s+)?(?:passage|paragraph|extract|case\s*study))\b)/gi,
      '$1\n\n$2',
    );
    normalizedText = normalizedText.replace(
      /(^|\n)(\s*(?:\*\*|__)?(?:comprehension(?:\s+passage)?|passage|paragraph|case\s*study|extract|directions?(?:\s*\([^)]+\))?|read\s+the\s+(?:following\s+)?(?:passage|paragraph|extract|case\s*study))\b[^\n]*:?\s*)\n\n+(?!\s*(?:\d+|[IVXLCDM]+)\.\s)/gi,
      '$1$2\n',
    );
    // Ensure every question start (e.g. "\n2. ", "\n10. ", "\n18. ") has at least \n\n before it,
    // while keeping numbered hint lines ("1. पूरा नाम" .. "5. रहीम सतसई") nested inside their poet/author block!
    normalizedText = normalizedText.replace(
      /([^\n])\n(\s*(?:\d+|[IVXLCDM]+)\.\s+(?![^\n]*\|))/gi,
      (full, prevChar, nextStart, offset, whole) => {
        const lineStart = whole.lastIndexOf('\n', offset) + 1;
        const prevLine = whole.slice(lineStart, offset + 1).trim();
        // Keep short sub-hints (after ":" or inside a numbered 1..5 hint sequence right after ":"!) attached
        const isAfterHeadingColon = /:\s*$/.test(prevLine) && /^\s*1\.\s+/.test(nextStart);
        const isHintContinuation = /^\s*[1-9]\.\s+/.test(prevLine) && /^\s*[2-9]\.\s+/.test(nextStart);
        if (isAfterHeadingColon || isHintContinuation) return full;
        return `${prevChar}\n\n${nextStart}`;
      }
    );
    const rawBlocks = normalizedText.split(/(\n\n+)/);

    for (let i = 0; i < rawBlocks.length; i += 2) {
      const originalRawBlock = rawBlocks[i].trim();
      let block = paperStyle === 'academic' ? originalRawBlock : rawBlocks[i];
      if (block.trim() === '') continue; // Skip pure whitespace blocks

      const secHeaderMatch = block.trim().match(/^\[SECTION_HEADER:\s*([\s\S]+?)\]$/);
      if (secHeaderMatch) {
        let secTitle = secHeaderMatch[1].replace(/\\textbf\{([^}]*)\}/g, '$1').trim();
        let secMarks = '';
        const secMarksM = secTitle.match(/\[MARKS:\s*([^\]]+)\]/i);
        if (secMarksM) {
          secMarks = formatMarksLabel(secMarksM[1]) || '';
          secTitle = secTitle.replace(/\[MARKS:\s*[^\]]+\]/gi, '').trim();
        }
        elements.push(
          <div key={`${subject}-sechdr-${i}`} data-mcq-block="true" className="section-header w-full mt-3.5 mb-2 break-inside-avoid">
            <div className="bg-slate-100 border-y-[1.5px] border-black px-2.5 py-1 flex items-center justify-between gap-2">
              <div className="w-16 hidden sm:block" />
              <h3 className="font-bold text-[11pt] uppercase tracking-wider flex-1 text-center">{secTitle}</h3>
              <div className="text-right font-bold text-[9.5pt] whitespace-nowrap min-w-[64px]">{secMarks}</div>
            </div>
          </div>
        );
        continue;
      }

      // Optional manual page break tag: [PAGEBREAK]
      if (/^\[(?:PAGEBREAK|PAGE_BREAK|NEWPAGE)\]$/i.test(block.trim())) {
        elements.push(
          <div
            key={`${subject}-pgbrk-${i}`}
            data-mcq-block="true"
            className="w-full print:border-0 border-b border-dashed border-slate-300 my-2 text-center text-[9px] font-sans font-bold uppercase tracking-widest text-slate-400 print:text-transparent print:my-0 print:h-0"
            style={{ breakAfter: 'page', pageBreakAfter: 'always' }}
          >
            <span className="print:hidden">— Page Break —</span>
          </div>
        );
        continue;
      }

      // Render AP Board / Academic inline sub-headers: [SUBHEADER:3) Instruction text | 5 M]
      // Uses strict 3-column inline table (optional fixed 28px number column + text + right-aligned marks)
      // so ALL question numbers, question stems, and right marks snap to laser-straight vertical rails in Live + Print!
      const subHeaderMatch = block.trim().match(/^\[SUBHEADER:\s*([\s\S]+?)\]$/i);
      if (subHeaderMatch) {
        const parts = subHeaderMatch[1].split('|').map((p) => p.trim());
        const rawSubTitle = parts[0] || '';
        const subMarks = parts.slice(1).join(' | ').trim();
        const leadNumMatch = rawSubTitle.match(/^(\d+[\.\)])\s+([\s\S]+)$/);
        const subNum = leadNumMatch ? leadNumMatch[1] : '';
        const subTitle = leadNumMatch ? leadNumMatch[2] : rawSubTitle;
        elements.push(
          <div
            key={`${subject}-subhdr-${i}`}
            data-mcq-block="true"
            className="section-subheader w-full mt-1.5 mb-0.5 break-inside-avoid"
            style={{
              display: 'table',
              width: '100%',
              fontSize: `${bodyBasePt}pt`,
              fontWeight: 700,
              color: academicThemeVariant === 'ap-board' ? '#B91C1C' : '#0F172A',
              lineHeight: 1.3,
              breakInside: 'avoid',
              pageBreakInside: 'avoid',
              breakAfter: 'avoid',
              pageBreakAfter: 'avoid',
            }}
          >
            {subNum && (
              <div
                style={{
                  display: 'table-cell',
                  verticalAlign: 'baseline',
                  textAlign: 'left',
                  width: '28px',
                  whiteSpace: 'nowrap',
                  fontWeight: 800,
                }}
              >
                {subNum}
              </div>
            )}
            <div style={{ display: 'table-cell', verticalAlign: 'baseline', textAlign: 'left', paddingRight: '12px' }}>
              {subTitle}
            </div>
            {subMarks && (
              <div
                style={{
                  display: 'table-cell',
                  verticalAlign: 'baseline',
                  textAlign: 'right',
                  whiteSpace: 'nowrap',
                  fontWeight: 800,
                  fontVariantNumeric: 'tabular-nums',
                  width: '1%',
                }}
              >
                {subMarks}
              </div>
            )}
          </div>
        );
        continue;
      }

      const separator = i + 1 < rawBlocks.length ? rawBlocks[i + 1] : '';
      // Blocks are split on "\n\n+" so every separator contains at least one blank line
      // ("\n\n" == Enter pressed twice). Count blank lines beyond the mandatory one so the
      // preview reflects the blank lines the author typed, just like MS Word paragraph gaps.
      const newlineCount = (separator.match(/\n/g) || []).length;
      const blankLines = Math.max(0, newlineCount - 1);
      const nextBlockText = i + 2 < rawBlocks.length ? (rawBlocks[i + 2] || '').trim() : '';
      // Treat [SUBHEADER:...] / [SECTION_HEADER:...] just like next questions so we NEVER add an extra +1em blank line before them!
      const nextIsQuestion = /^(?:\d+|[IVXLCDM]+)\.\s|^\[(?:SUBHEADER|SECTION_HEADER):/i.test(nextBlockText.replace(layoutTagRegex, ''));
      const baseGap = getBlockGap();
      const extraEnters = Math.max(0, blankLines - 1);
      const stepEm = questionSpacing === 'none' ? 0.45 : questionSpacing === 'tight' ? 0.6 : questionSpacing === 'compact' ? 0.85 : questionSpacing === 'relaxed' ? 1.25 : 1.05;
      const marginBottom = nextIsQuestion
        ? (extraEnters > 0 ? `calc(${baseGap}rem + ${Math.min(extraEnters, 15) * stepEm}em)` : `${baseGap}rem`)
        : (questionSpacing === 'none' || (academicThemeVariant === 'ap-board' && questionSpacing !== 'relaxed')) && blankLines === 0
          ? `${baseGap}rem`
          : (blankLines > 0 ? `calc(${baseGap}rem + ${Math.min(blankLines, 15) * stepEm}em)` : `${baseGap}rem`);

      // Detect "Edit the following passage" questions so inline (a)/(b)/(c)/(d) markers
      // are NEVER split or misparsed as MCQ options.
      const isEditingPassage =
        /edit\s+the\s+(?:following\s+)?passage/i.test(block) ||
        (/[a-d]\)\s*_{3,}/i.test(block) && /\(a\)[\s\S]*\(b\)[\s\S]*\(c\)/i.test(block));

      // Ensure single-line options (A), (B), (C), (D) or (a), (b), (c), (d) are cleanly split to newlines
      // IMPORTANT: NEVER split inside pipe-table rows ("A | (b) B"), editing passages, or English words ending in d./b./c./a.
      if (!isEditingPassage) {
        block = block
          .split('\n')
          .map((ln) => {
            if (splitPipeCellsOutsideMath(ln) !== null) return ln;
            let updated = ln.replace(/([^\n\s])\s+(\([B-Db-d]\))\s*/g, '$1\n$2 ');
            updated = updated.replace(/([^\n\s])(?:\s{2,}|\t)([B-Db-d]\.)\s+/g, (match, charBefore, opt) => {
              if (/[a-zA-Z0-9]/.test(charBefore)) return match; // Belongs to an English word like "land."
              return `${charBefore}\n${opt} `;
            });
            return updated;
          })
          .join('\n');
      }

      // Normalize stacked List-I / List-II match blocks into pipe rows before MCQ option detection
      block = normalizeStackedMatchLines(block.split('\n')).join('\n');

      // Inspect only non-pipe lines for MCQ options so "(A) ... | (i) ..." Match tables are never misparsed as MCQs
      const nonPipeBlock = block
        .split('\n')
        .filter((ln) => splitPipeCellsOutsideMath(ln) === null)
        .join('\n');

      // Support both 3-option (A)(B)(C) and 4-option (A)(B)(C)(D) in uppercase or lowercase
      const optMatchA = !isEditingPassage && /(?:^|\n|\s{2,}|\t)\s*\(A\)/.test(nonPipeBlock);
      const optMatchB = !isEditingPassage && /(?:^|\n|\s{2,}|\t)\s*\(B\)/.test(nonPipeBlock);
      const optMatchC = !isEditingPassage && /(?:^|\n|\s{2,}|\t)\s*\(C\)/.test(nonPipeBlock);
      const optMatchD = !isEditingPassage && /(?:^|\n|\s{2,}|\t)\s*\(D\)/.test(nonPipeBlock);
      const hasUpperOptions = optMatchA && optMatchB && optMatchC;
      const hasLowerOptions =
        !isEditingPassage &&
        /(?:^|\n|\s{2,}|\t)\s*\(a\)\.?\s*/.test(nonPipeBlock) &&
        /(?:^|\n|\s{2,}|\t)\s*\(b\)\.?\s*/.test(nonPipeBlock) &&
        /(?:^|\n|\s{2,}|\t)\s*\(c\)\.?\s*/.test(nonPipeBlock);

      if (!hasUpperOptions && hasLowerOptions) {
        block = block
          .split('\n')
          .map((ln) => {
            if (splitPipeCellsOutsideMath(ln) !== null) return ln;
            return ln
              .replace(/(?:^|\n|\s{2,}|\t)\(a\)\.?\s*/g, '\n(A) ')
              .replace(/(?:^|\n|\s{2,}|\t)\(b\)\.?\s*/g, '\n(B) ')
              .replace(/(?:^|\n|\s{2,}|\t)\(c\)\.?\s*/g, '\n(C) ')
              .replace(/(?:^|\n|\s{2,}|\t)\(d\)\.?\s*/g, '\n(D) ');
          })
          .join('\n');
      }

      // Support native Telugu MCQ option grid: అ) ఆ) ఇ) ఈ) (preserving exact Telugu labels!)
      const hasTeluguMcqOptions =
        !isEditingPassage &&
        !hasUpperOptions &&
        !hasLowerOptions &&
        /(?:^|\n)\s*అ\)\s+/.test(nonPipeBlock) &&
        /(?:^|\n)\s*ఆ\)\s+/.test(nonPipeBlock) &&
        /(?:^|\n)\s*ఇ\)\s+/.test(nonPipeBlock) &&
        /(?:^|\n)\s*ఈ\)\s+/.test(nonPipeBlock) &&
        // Guard: skip narrative sub-question blocks like Q2 (has "ప్రశ్నలు :") and Q3 ("ఏయే కాండములకు")
        !/ప్రశ్నలు\s*:|వాక్య\s*రూపంలో/.test(nonPipeBlock);

      const finalNonPipeBlock = block
        .split('\n')
        .filter((ln) => splitPipeCellsOutsideMath(ln) === null)
        .join('\n');
      const hasOptions =
        !isEditingPassage &&
        (hasUpperOptions ||
          (/(?:^|\n|\s{2,}|\t)\s*\(A\)/.test(finalNonPipeBlock) &&
            /(?:^|\n|\s{2,}|\t)\s*\(B\)/.test(finalNonPipeBlock) &&
            /(?:^|\n|\s{2,}|\t)\s*\(C\)/.test(finalNonPipeBlock)));

      // Extract optional [MARKS:...] badge for academic/board questions
      const marksTagRegex = /\[MARKS:\s*([^\]]+)\]/gi;
      const marksMatches = Array.from(block.matchAll(marksTagRegex));
      const marksBadge = marksMatches.length > 0 ? formatMarksLabel(marksMatches[marksMatches.length - 1][1]) : null;
      if (marksMatches.length > 0) {
        block = block.replace(marksTagRegex, '').trimEnd();
      }

      const normalizedHasSubheaders = /\[SUBHEADER:/i.test(text);
      const qNumRailClass = paperStyle === 'academic' ? 'w-[28px] min-w-[28px]' : 'min-w-8 md:min-w-9';

      const blockContent = (
        <React.Fragment key={`${subject}-${i}`}>
          {hasTeluguMcqOptions ? (
            (() => {
              const tSplitA = block.search(/(?:^|\n)\s*అ\)\s+/);
              const tSplitMatch = block.match(/(?:^|\n)\s*అ\)\s+/);
              const idxA = tSplitMatch && tSplitMatch.index !== undefined
                ? tSplitMatch.index + tSplitMatch[0].indexOf('అ)')
                : tSplitA;
              // Use the LAST occurrence of అ)..ఆ)..ఇ)..ఈ) so sub-question "అ) ... <u>word</u>" stays in the stem!
              const telOptMatches = Array.from(block.matchAll(/(?:^|\n)\s*అ\)\s+/g));
              let splitIdx = idxA;
              for (let mi = telOptMatches.length - 1; mi >= 0; mi--) {
                const cand = telOptMatches[mi];
                const pos = cand.index! + cand[0].indexOf('అ)');
                const tail = block.slice(pos);
                if (/\n\s*ఆ\)\s+/.test(tail) && /\n\s*ఇ\)\s+/.test(tail) && /\n\s*ఈ\)\s+/.test(tail)) {
                  splitIdx = pos;
                  break;
                }
              }
              const rawStem = block.slice(0, splitIdx).replace(layoutTagRegex, '').trimEnd();
              const optTail = block.slice(splitIdx);
              const m1 = optTail.match(/^\s*అ\)\s*([\s\S]*?)(?=\n\s*ఆ\)\s*|$)/);
              const m2 = optTail.match(/\n\s*ఆ\)\s*([\s\S]*?)(?=\n\s*ఇ\)\s*|$)/);
              const m3 = optTail.match(/\n\s*ఇ\)\s*([\s\S]*?)(?=\n\s*ఈ\)\s*|$)/);
              const m4 = optTail.match(/\n\s*ఈ\)\s*([\s\S]*)$/);
              const tA = (m1 ? m1[1] : '').trim();
              const tB = (m2 ? m2[1] : '').trim();
              const tC = (m3 ? m3[1] : '').trim();
              const tD = (m4 ? m4[1] : '').trim();
              // Honor explicit [1x4] / [2x2] / [1x1] layout tags just like English MCQs
              const telTagMatches = Array.from(block.matchAll(layoutTagRegex));
              let telForced: '1x4' | '2x2' | '1x1' | null = null;
              if (telTagMatches.length > 0) {
                const lv = telTagMatches[telTagMatches.length - 1][1].toLowerCase().replace('*', 'x');
                if (lv === '1x4' || lv.startsWith('4col') || lv === 'horizontal') telForced = '1x4';
                else if (lv === '2x2' || lv.startsWith('2col')) telForced = '2x2';
                else if (lv === '1x1' || lv === '4x1' || lv.startsWith('1col') || lv === 'vertical') telForced = '1x1';
              }
              // Estimate true visual width of Telugu text by ignoring combining matras/virama & HTML tags
              const estimateTeluguWidth = (s: string): number => {
                const plain = s
                  .replace(/<[^>]+>/g, '')
                  .replace(/[\u0C3E-\u0C4D\u0C55-\u0C56\u0C62-\u0C63\u200B-\u200D]/g, '')
                  .trim();
                let w = 0;
                for (const ch of plain) {
                  if (ch === ' ') w += 0.5;
                  else if (ch === '\u0C02' || ch === '\u0C03' || ch === ',' || ch === '.' || ch === '(' || ch === ')') w += 0.55;
                  else w += 1;
                }
                return w;
              };
              const maxTelWidth = Math.max(
                estimateTeluguWidth(tA),
                estimateTeluguWidth(tB),
                estimateTeluguWidth(tC),
                estimateTeluguWidth(tD),
              );
              const tSingleLimit = isDoubleColumn ? 4 : fontSize === 'small' ? 14 : fontSize === 'large' || fontSize === 'xlarge' ? 10 : 12;
              const tTwoByTwoLimit = isDoubleColumn ? 16 : fontSize === 'small' ? 40 : fontSize === 'large' || fontSize === 'xlarge' ? 28 : 36;
              const tGridCls =
                telForced === '1x4'
                  ? 'grid grid-cols-4 gap-x-3 gap-y-0.5'
                  : telForced === '2x2'
                    ? 'grid grid-cols-2 gap-x-6 gap-y-0.5'
                    : telForced === '1x1'
                      ? 'flex flex-col gap-0.5'
                      : maxTelWidth <= tSingleLimit
                        ? 'grid grid-cols-4 gap-x-3 gap-y-0.5'
                        : maxTelWidth <= tTwoByTwoLimit
                          ? 'grid grid-cols-2 gap-x-6 gap-y-0.5'
                          : 'flex flex-col gap-0.5';

              const tqMatch = rawStem.match(/^(\d+)\.\s+/);
              const tqNum = tqMatch ? tqMatch[1] : '';
              if (tqMatch && continueCounter) {
                const parsedNum = parseInt(tqNum, 10);
                if (!isNaN(parsedNum) && parsedNum > continueCounter.current) continueCounter.current = parsedNum;
              }
              const tqBody = tqMatch ? rawStem.slice(tqMatch[0].length) : rawStem;

              return (
                <div className={`question-item break-inside-avoid ${getFontSizeClass()} ${getSpacingClasses()}`}>
                  <div className="question-text-wrapper mb-1 flex items-baseline whitespace-pre-wrap">
                    {tqNum ? (
                      <strong className={`flex-shrink-0 ${qNumRailClass} pr-1.5 whitespace-nowrap text-left font-bold`}>{tqNum}.</strong>
                    ) : (
                      <div className={`flex-shrink-0 ${qNumRailClass}`} />
                    )}
                    <div className="flex-1 min-w-0 whitespace-pre-wrap">{renderRichQuestionBody(tqBody)}</div>
                  </div>
                  <div className={`question-options-container ${paperStyle === 'academic' ? 'ml-[28px]' : 'ml-8 md:ml-9'} pr-2 ${tGridCls}`}>
                    <div className="question-option-item flex items-start min-w-0"><span className="mr-1.5 font-semibold shrink-0">అ)</span><span className="flex-1 min-w-0" dangerouslySetInnerHTML={{ __html: renderLatex(tA) }} /></div>
                    <div className="question-option-item flex items-start min-w-0"><span className="mr-1.5 font-semibold shrink-0">ఆ)</span><span className="flex-1 min-w-0" dangerouslySetInnerHTML={{ __html: renderLatex(tB) }} /></div>
                    <div className="question-option-item flex items-start min-w-0"><span className="mr-1.5 font-semibold shrink-0">ఇ)</span><span className="flex-1 min-w-0" dangerouslySetInnerHTML={{ __html: renderLatex(tC) }} /></div>
                    <div className="question-option-item flex items-start min-w-0"><span className="mr-1.5 font-semibold shrink-0">ఈ)</span><span className="flex-1 min-w-0" dangerouslySetInnerHTML={{ __html: renderLatex(tD) }} /></div>
                  </div>
                </div>
              );
            })()
          ) : !hasOptions ? (
            (() => {
              const cleanBlockNoOpt = block.replace(layoutTagRegex, '');
              // Handle internal-choice questions like "35(A). ... [OR] B) ..." AND "15. (a) ... [OR] (b) ..." with exact MS Word hanging alignment
              const qChoiceMatch = cleanBlockNoOpt.match(/^(\d+)\s*\.?\s*\(([A-Da-d])\)\s*\.?\s+([\s\S]+)$/);
              const qChoiceHasOr =
                Boolean(qChoiceMatch) &&
                /\n[ \t]*(?:\[OR\]|\(OR\)|---\s*OR\s*---|\(\u0C32\u0C47\u0C26\u0C3E\)|\(\u092F\u093E\))[ \t]*\n/i.test(
                  qChoiceMatch ? qChoiceMatch[3] : '',
                );
              if (qChoiceMatch && (qChoiceHasOr || !/^\d+\s*\./.test(cleanBlockNoOpt))) {
                const qNumLabel = qChoiceMatch[1];
                const rawChoiceLetter = qChoiceMatch[2];
                const useParensLower = rawChoiceLetter === rawChoiceLetter.toLowerCase();
                const firstChoiceLetter = rawChoiceLetter;
                const fullChoiceBody = qChoiceMatch[3].trim();
                const orSplitMatches = Array.from(
                  fullChoiceBody.matchAll(/\n([ \t]*)(?:\[OR\]|\(OR\)|---\s*OR\s*---|\(\u0C32\u0C47\u0C26\u0C3E\)|\(\u092F\u093E\))[ \t]*\n/gi),
                );
                const orParts: string[] = [];
                const orIndents: string[] = [];
                const orLabels: string[] = [];
                let lastEnd = 0;
                for (const m of orSplitMatches) {
                  orParts.push(fullChoiceBody.slice(lastEnd, m.index!));
                  orIndents.push(m[1] || '');
                  const rawTok = m[0];
                  const isTel = /[\u0C00-\u0C7F]/.test(fullChoiceBody) || /\u0C32\u0C47\u0C26\u0C3E/.test(rawTok);
                  const isHin = !isTel && (/[\u0900-\u097F]/.test(fullChoiceBody) || /\u092F\u093E/.test(rawTok));
                  orLabels.push(isTel ? '(\u0C32\u0C47\u0C26\u0C3E)' : isHin ? '(\u092F\u093E)' : '(OR)');
                  lastEnd = m.index! + m[0].length;
                }
                orParts.push(fullChoiceBody.slice(lastEnd));

                const parseChoiceMarks = (txt: string) => {
                  let cleaned = txt.trim();
                  let found: string | null = null;
                  const m = cleaned.match(/[ \t]+(\d+\s*[×xX*]\s*\d+\s*=\s*\d+(?:\s*M(?:arks?)?)?|\d+\s*M(?:arks?)?)\s*$/i);
                  if (m) {
                    found = m[1].replace(/\s+/g, ' ').trim();
                    cleaned = cleaned.slice(0, m.index).trimEnd();
                  }
                  return { cleaned, found };
                };

                const choiceColWidth = useParensLower ? '28px' : '22px';
                const renderChoiceRow = (
                  numText: string | null,
                  choiceLetter: string,
                  rawBody: string,
                  rowMarks: string | null,
                  keyStr: string
                ) => (
                  <div
                    key={keyStr}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: rowMarks
                        ? `28px ${choiceColWidth} minmax(0, 1fr) auto`
                        : `28px ${choiceColWidth} minmax(0, 1fr)`,
                      alignItems: 'start',
                      lineHeight: 1.42,
                    }}
                  >
                    <strong style={{ gridColumn: 1, fontWeight: 700, whiteSpace: 'nowrap' }}>
                      {numText ? `${numText}.` : ''}
                    </strong>
                    <strong style={{ gridColumn: 2, fontWeight: 700, whiteSpace: 'nowrap' }}>
                      {useParensLower ? `(${choiceLetter.toLowerCase()})` : `${choiceLetter.toUpperCase()})`}
                    </strong>
                    <div style={{ gridColumn: 3, minWidth: 0, textAlign: 'justify', whiteSpace: 'pre-wrap' }}>
                      {renderRichQuestionBody(rawBody)}
                    </div>
                    {rowMarks && (
                      <strong style={{ gridColumn: 4, paddingLeft: '10px', whiteSpace: 'nowrap', fontSize: '9.5pt' }}>
                        {rowMarks}
                      </strong>
                    )}
                  </div>
                );

                return (
                  <div className={`question-item break-inside-avoid ${getFontSizeClass()} ${getSpacingClasses()}`}>
                    {orParts.map((part, pIdx) => {
                      const trimmedPart = part.trim();
                      let letter = pIdx === 0
                        ? firstChoiceLetter
                        : String.fromCharCode(firstChoiceLetter.charCodeAt(0) + pIdx);
                      let bodyText = trimmedPart;
                      if (pIdx > 0) {
                        const subLetterMatch = trimmedPart.match(/^\(?([A-Da-d])[\)\.]\s*([\s\S]+)$/);
                        if (subLetterMatch) {
                          letter = subLetterMatch[1];
                          bodyText = subLetterMatch[2].trim();
                        }
                      }
                      const { cleaned, found } = parseChoiceMarks(bodyText);
                      const effectiveRowMarks = found || (pIdx === 0 ? marksBadge : null);
                      return (
                        <React.Fragment key={pIdx}>
                          {pIdx > 0 && (() => {
                            const indent = orIndents[pIdx - 1] || '';
                            const label = orLabels[pIdx - 1] || '(OR)';
                            if (indent.length > 0) {
                              return (
                                <div
                                  style={{
                                    textAlign: 'left',
                                    fontWeight: 700,
                                    whiteSpace: 'pre',
                                    letterSpacing: label === '(OR)' ? '0.12em' : 'normal',
                                    margin: '4px 0',
                                    fontSize: '0.92em',
                                  }}
                                >
                                  {`${indent}${label}`}
                                </div>
                              );
                            }
                            return (
                              <div
                                style={{
                                  textAlign: 'center',
                                  fontWeight: 700,
                                  letterSpacing: label === '(OR)' ? '0.12em' : 'normal',
                                  margin: '5px 0',
                                  fontSize: '0.92em',
                                }}
                              >
                                {label}
                              </div>
                            );
                          })()}
                          {renderChoiceRow(
                            pIdx === 0 ? qNumLabel : null,
                            letter,
                            cleaned,
                            effectiveRowMarks,
                            `choice-${qNumLabel}-${pIdx}`
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>
                );
              }

              const qNumMatch2 = cleanBlockNoOpt.match(/^(\d+|[IVXLCDM]+)\.\s+/i);
              if (qNumMatch2 && /^[IVXLCDM]+$/i.test(qNumMatch2[1])) {
                // Roman sub-part row inside a section (II., III., IV. ...) - aligns with the section's roman column
                const romanRest = cleanBlockNoOpt.substring(qNumMatch2[0].length);
                const allowRomanBreak = romanRest.includes('\n') && romanRest.length > 1100;
                return (
                  <div
                    className={`question-item roman-sub-row ${allowRomanBreak ? '' : 'break-inside-avoid'} ${getFontSizeClass()} ${getSpacingClasses()}`}
                    style={{
                      display: 'grid',
                      gridTemplateColumns: marksBadge ? '1.9rem minmax(0, 1fr) auto' : '1.9rem minmax(0, 1fr)',
                      alignItems: 'start',
                      fontWeight: 700,
                      marginTop: '6px',
                      ...(alignRomanSubRows ? { marginLeft: '-1.9rem', width: 'calc(100% + 1.9rem)' } : {}),
                    }}
                  >
                    <span className="font-bold">{qNumMatch2[1].toUpperCase()}.</span>
                    <div className="min-w-0 whitespace-pre-wrap font-bold">{renderRichQuestionBody(romanRest.trimEnd())}</div>
                    {marksBadge && (
                      <span className="font-bold ml-2 whitespace-nowrap">{marksBadge}</span>
                    )}
                  </div>
                );
              }
              if (qNumMatch2) {
                const numStr = qNumMatch2[1];
                if (continueCounter) {
                  const parsedNum = parseInt(qNumMatch2[1], 10);
                  if (!isNaN(parsedNum) && parsedNum > continueCounter.current) {
                    continueCounter.current = parsedNum;
                  }
                }
                let restText = cleanBlockNoOpt.substring(qNumMatch2[0].length);

                // Extract trailing marks from first line (e.g. "2 M", "4 × 1 = 4 M", "5 × 1 = 5")
                // OR standalone marks line on line 2 so marks always align flush-right on line 1.
                let inlineMarks: string | null = null;
                const firstNl = restText.indexOf('\n');
                const line1Raw = firstNl === -1 ? restText : restText.slice(0, firstNl);
                const afterLine1 = firstNl === -1 ? '' : restText.slice(firstNl + 1);
                const trailingMarksRe = /[ \t]+(\d+\s*[×xX*]\s*\d+\s*=\s*\d+(?:\s*M(?:arks?)?)?|\d+\s*M(?:arks?)?)\s*$/i;
                const line1MarksMatch = line1Raw.match(trailingMarksRe);
                if (line1MarksMatch) {
                  inlineMarks = line1MarksMatch[1].replace(/\s+/g, ' ').trim();
                  const cleanedLine1 = line1Raw.slice(0, line1MarksMatch.index).trimEnd();
                  restText = firstNl === -1 ? cleanedLine1 : `${cleanedLine1}\n${afterLine1}`;
                } else if (afterLine1) {
                  const secondNl = afterLine1.indexOf('\n');
                  const line2Raw = (secondNl === -1 ? afterLine1 : afterLine1.slice(0, secondNl)).trim();
                  const standaloneMarksRe = /^(\d+\s*[×xX*]\s*\d+\s*=\s*\d+(?:\s*M(?:arks?)?)?|\d+\s*M(?:arks?)?)$/i;
                  if (standaloneMarksRe.test(line2Raw)) {
                    inlineMarks = line2Raw.replace(/\s+/g, ' ').trim();
                    const afterLine2 = secondNl === -1 ? '' : afterLine1.slice(secondNl + 1);
                    restText = afterLine2 ? `${line1Raw}\n${afterLine2}` : line1Raw;
                  }
                }
                const effectiveMarks = inlineMarks || marksBadge;

                // Keep normal multi-part questions intact on ONE page (never split Q3 / Q10 half-and-half!).
                // Only extremely long passages (>1100 chars) are allowed to break across pages.
                const allowBreakBetweenSubParts = restText.includes('\n') && restText.length > 1100;
                if (allowBreakBetweenSubParts) {
                  return (
                    <div
                      className={`question-item allow-print-break relative block whitespace-pre-wrap ${paperStyle === 'academic' ? 'pl-[28px]' : 'pl-8 md:pl-9'} ${getFontSizeClass()} ${getSpacingClasses()}`}
                      style={{ breakInside: 'auto', pageBreakInside: 'auto' }}
                    >
                      <strong className={`absolute left-0 top-0 ${qNumRailClass} pr-1.5 whitespace-nowrap text-left font-bold`}>
                        {numStr}.
                      </strong>
                      {effectiveMarks && (
                        <span className="float-right font-bold text-[9.5pt] ml-3 whitespace-nowrap">{effectiveMarks}</span>
                      )}
                      <div className="block min-w-0 whitespace-pre-wrap">
                        {renderRichQuestionBody(restText.trimEnd())}
                      </div>
                    </div>
                  );
                }
                return (
                  <div className={`question-item break-inside-avoid flex items-baseline whitespace-pre-wrap ${getFontSizeClass()} ${getSpacingClasses()}`}>
                    <strong className={`flex-shrink-0 ${qNumRailClass} pr-1.5 whitespace-nowrap text-left font-bold`}>{numStr}.</strong>
                    <div className="flex-1 min-w-0 whitespace-pre-wrap">{renderRichQuestionBody(restText.trimEnd())}</div>
                    {effectiveMarks && (
                      <span className="flex-shrink-0 font-bold text-[9.5pt] ml-3 whitespace-nowrap">{effectiveMarks}</span>
                    )}
                  </div>
                );
              }

              // Render Comprehension / Passage / Case Study / Direction callout blocks in a crisp academic box
              const trimmedBlock = cleanBlockNoOpt.trim();
              const lines = trimmedBlock.split('\n');
              const firstLineClean = (lines[0] || '')
                .replace(/\\textbf\{([^{}]*)\}/g, '$1')
                .replace(/^\*\*|\*\*$/g, '')
                .replace(/^__|__$/g, '')
                .trim();
              const passageHeaderRegex =
                /^(?:comprehension(?:\s+passage)?|passage|paragraph|case\s*study|extract|directions?(?:\s*\([^)]+\))?|read\s+the\s+(?:following\s+)?(?:passage|paragraph|extract|case\s*study))\b/i;

              if (passageHeaderRegex.test(firstLineClean)) {
                let passageTitle = firstLineClean;
                let passageBody = lines.slice(1).join('\n').trim();

                if (!passageBody && firstLineClean.includes(':')) {
                  const colonIdx = firstLineClean.indexOf(':');
                  const beforeColon = firstLineClean.slice(0, colonIdx).trim();
                  const afterColon = firstLineClean.slice(colonIdx + 1).trim();
                  if (afterColon.length > 0) {
                    passageTitle = beforeColon;
                    passageBody = afterColon;
                  }
                } else {
                  passageTitle = passageTitle.replace(/:$/, '').trim();
                }

                if (passageBody) {
                  return (
                    <div
                      className={`question-item comprehension-passage-box break-inside-avoid my-2 rounded-md px-3.5 py-2.5 ${getFontSizeClass()}`}
                      style={{
                        border: '1px solid #94a3b8',
                        borderLeft: '3.5px solid #0f172a',
                        backgroundColor: '#f8fafc',
                      }}
                    >
                      <div
                        className="flex items-center justify-between gap-2 pb-1 mb-1.5"
                        style={{ borderBottom: '1px solid #cbd5e1' }}
                      >
                        <div
                          className="font-bold text-slate-900 tracking-tight"
                          dangerouslySetInnerHTML={{ __html: renderLatex(passageTitle) }}
                        />
                        <span className="text-[7.5pt] font-sans font-bold uppercase tracking-widest text-slate-600 bg-white border border-slate-300 px-1.5 py-0.5 rounded shrink-0">
                          Passage
                        </span>
                      </div>
                      <div
                        className={`min-w-0 whitespace-pre-wrap leading-[1.52] text-slate-900 ${isDoubleColumn ? 'text-left' : 'text-justify'
                          }`}
                      >
                        {renderRichQuestionBody(passageBody)}
                      </div>
                    </div>
                  );
                }
              }

              // Allow breaking cleanly BETWEEN a passage/poem and its "प्रश्न : / ప్రశ్నలు : / Questions:" sub-questions block
              // (while keeping the poem itself AND the sub-questions block each 100% intact via inner break-inside:avoid!)
              const hasSplitQuestionsHeading =
                /(?:^|\n)[ \t]*(?:\\textbf\{)?(?:ప్రశ్నలు|Questions?|प्रश्न)\s*:?\s*\}?[ \t]*\n/i.test(cleanBlockNoOpt);
              const allowPlainBreak =
                hasSplitQuestionsHeading || (cleanBlockNoOpt.includes('\n') && cleanBlockNoOpt.length > 1100);
              // Align passage/poem/sub-question body blocks cleanly to Rail 2 (28px) across AP Board & ALL [SUBHEADER] papers (incl. English!)
              const isApBoardIndentedBody =
                (academicThemeVariant === 'ap-board' || (paperStyle === 'academic' && normalizedHasSubheaders)) &&
                !qNumMatch2;
              return (
                <div
                  className={`question-item ${allowPlainBreak ? 'allow-print-break block' : 'break-inside-avoid flex items-baseline'} min-w-0 whitespace-pre-wrap ${getFontSizeClass()} ${getSpacingClasses()}`}
                  style={{
                    ...(allowPlainBreak ? { breakInside: 'auto', pageBreakInside: 'auto' } : {}),
                    ...(isApBoardIndentedBody ? { paddingLeft: '28px' } : {}),
                  }}
                >
                  <div className={allowPlainBreak ? 'min-w-0 whitespace-pre-wrap' : 'flex-1 min-w-0 whitespace-pre-wrap'}>{renderRichQuestionBody(cleanBlockNoOpt)}</div>
                  {marksBadge && (
                    <span className="flex-shrink-0 font-bold text-[9.5pt] ml-2 whitespace-nowrap">{marksBadge}</span>
                  )}
                </div>
              );
            })()
          ) : (
            (() => {
              // Check for explicit option layout tag in this question block
              const tagMatches = Array.from(block.matchAll(layoutTagRegex));
              let forcedLayout: '1x4' | '1x3' | '2x2' | '1x1' | null = null;
              if (tagMatches.length > 0) {
                const lastVal = tagMatches[tagMatches.length - 1][1].toLowerCase().replace('*', 'x');
                if (lastVal === '1x4' || lastVal.startsWith('4col') || lastVal === 'horizontal') {
                  forcedLayout = '1x4';
                } else if (lastVal === '1x3' || lastVal.startsWith('3col')) {
                  forcedLayout = '1x3';
                } else if (lastVal === '2x2' || lastVal.startsWith('2col')) {
                  forcedLayout = '2x2';
                } else if (lastVal === '1x1' || lastVal === '4x1' || lastVal.startsWith('1col') || lastVal === 'vertical') {
                  forcedLayout = '1x1';
                }
              }

              // Make regex robust: match options separated by newline or whitespace
              const optARegex = /(?:^|\n|\s+)\(A\)\s*(.*?)(?=\n\s*\(B\)|\s+\(B\)|\t\(B\)|$)/s;
              const optBRegex = /(?:^|\n|\s+)\(B\)\s*(.*?)(?=\n\s*\(C\)|\s+\(C\)|\t\(C\)|$)/s;
              const optCRegex = /(?:^|\n|\s+)\(C\)\s*(.*?)(?=\n\s*\(D\)|\s+\(D\)|\t\(D\)|$)/s;
              const optDRegex = /(?:^|\n|\s+)\(D\)\s*(.*)/s;

              const hasOptionD = optMatchD || /(?:^|\n|\s{2,}|\t)\s*\(D\)/.test(finalNonPipeBlock);

              // Find the TRUE option (A) split point outside pipe-table rows (so Match rows "(A) ... | (p) ..." are never split as MCQ options)
              let splitIndexA = -1;
              let firstNonPipeA = -1;
              const aCandidates = Array.from(block.matchAll(/(?:^|\n|\s{2,}|\t)\s*\(A\)/g));
              for (const c of aCandidates) {
                const idx = c.index! + c[0].indexOf('(A)');
                const lineStart = block.lastIndexOf('\n', idx) + 1;
                const lineEndRaw = block.indexOf('\n', idx);
                const candidateLine = block.slice(lineStart, lineEndRaw === -1 ? block.length : lineEndRaw);
                if (splitPipeCellsOutsideMath(candidateLine) !== null) continue;
                if (firstNonPipeA === -1) firstNonPipeA = idx;
                const afterNonPipe = block
                  .substring(idx)
                  .split('\n')
                  .filter((ln) => splitPipeCellsOutsideMath(ln) === null)
                  .join('\n');
                const hasBC = /(?:^|\n|\s{2,}|\t)\s*\(B\)/.test(afterNonPipe) && /(?:^|\n|\s{2,}|\t)\s*\(C\)/.test(afterNonPipe);
                if (hasBC && (!hasOptionD || /(?:^|\n|\s{2,}|\t)\s*\(D\)/.test(afterNonPipe))) {
                  splitIndexA = idx;
                  break;
                }
              }
              if (splitIndexA === -1) {
                splitIndexA = firstNonPipeA !== -1 ? firstNonPipeA : block.indexOf('(A)');
              }
              const rawQuestionText = block.substring(0, splitIndexA);
              const questionText = rawQuestionText.replace(layoutTagRegex, '').trimEnd();
              const rawOptionsText = block.substring(splitIndexA);
              const answerLineRegex = /(?:^|\n)\s*((?:Answer|Ans|జవాబు)\s*:\s*[^\n]+)\s*$/i;
              const answerLineMatch = rawOptionsText.match(answerLineRegex);
              const extractedAnswerLine = answerLineMatch ? answerLineMatch[1].trim() : '';
              const optionsText = answerLineMatch
                ? rawOptionsText.slice(0, answerLineMatch.index).trimEnd()
                : rawOptionsText;

              const matchA = optionsText.match(optARegex);
              const matchB = optionsText.match(optBRegex);
              const matchC = optionsText.match(optCRegex);
              const matchD = hasOptionD ? optionsText.match(optDRegex) : null;

              const balanceOptionDollars = (s: string) => {
                if (!s) return s;
                let trimmed = s.trim();
                if (!trimmed) return trimmed;
                const dollars = (trimmed.match(/(?<!\\)\$/g) || []).length;
                if (dollars % 2 !== 0) {
                  trimmed = trimmed + '$';
                } else if (dollars === 0) {
                  if (/\\(?:frac|sqrt|Delta|pm|times|alpha|beta|theta|pi|le|ge|neq|ne|approx|infty|vec|hat|left|right|dots|ldots|cdots|ln|log|sin|cos|tan)\b/.test(trimmed)) {
                    trimmed = `$${trimmed}$`;
                  }
                }
                return trimmed;
              };

              const optA = balanceOptionDollars(matchA ? matchA[1].replace(layoutTagRegex, '').trim() : '');
              const optB = balanceOptionDollars(matchB ? matchB[1].replace(layoutTagRegex, '').trim() : '');
              const optC = balanceOptionDollars(matchC ? matchC[1].replace(layoutTagRegex, '').trim() : '');
              const optD = hasOptionD ? balanceOptionDollars(matchD ? matchD[1].replace(layoutTagRegex, '').trim() : '') : '';
              const estimateVisualLength = (text: string): number => {
                if (!text) return 0;
                let s = text.trim();
                s = s.replace(/\\\(|\\\)|\\\[|\\\]|\$/g, '');
                s = s.replace(/\\(?:mathbb|mathbf|mathrm|text|displaystyle|textstyle|limits|nolimits|left|right)\b/g, '');
                s = s.replace(/[\^_]\{([^{}]+)\}/g, '$1');
                s = s.replace(/[\^_]([a-zA-Z0-9])/g, '$1');

                const fracRegex = /\\d?frac\{([^{}]+)\}\{([^{}]+)\}/;
                let iterations = 0;
                while (fracRegex.test(s) && iterations < 5) {
                  s = s.replace(fracRegex, (_, num, den) => {
                    const lenN = estimateVisualLength(num);
                    const lenD = estimateVisualLength(den);
                    return 'X'.repeat(Math.max(lenN, lenD));
                  });
                  iterations++;
                }

                s = s.replace(/\\sqrt\{([^{}]+)\}/g, 'X$1');
                s = s.replace(/\\[a-zA-Z]+/g, 'X');
                s = s.replace(/[{}]/g, '');
                s = s.replace(/([+\-=])/g, ' $1 ');

                return s.replace(/\s+/g, ' ').trim().length;
              };

              const maxLen = Math.max(
                estimateVisualLength(optA),
                estimateVisualLength(optB),
                estimateVisualLength(optC),
                hasOptionD ? estimateVisualLength(optD) : 0
              );

              // Check if options contain tall/bulky math notation that requires extra vertical space (fractions, roots, matrices)
              const allOptsCombined = optA + optB + optC + optD;
              const hasTallMath = /(\\frac|\\dfrac|\\sqrt|\\int|\\sum|\\prod|\\begin\{|\\matrix)/.test(allOptsCombined);

              // Single Column A4 (~325px per option in 2x2) cleanly holds ~44 chars at medium (11pt) without wrapping
              const singleLineLimit = isDoubleColumn
                ? 3
                : hasTallMath
                  ? 4
                  : fontSize === 'small'
                    ? 10
                    : fontSize === 'large'
                      ? 7
                      : fontSize === 'xlarge'
                        ? 6
                        : 8;
              const singleLine3Limit = isDoubleColumn
                ? 5
                : hasTallMath
                  ? 6
                  : fontSize === 'small'
                    ? 16
                    : fontSize === 'large'
                      ? 11
                      : fontSize === 'xlarge'
                        ? 9
                        : 14;
              const twoByTwoLimit = isDoubleColumn
                ? fontSize === 'small'
                  ? 18
                  : 15
                : hasTallMath
                  ? fontSize === 'large' || fontSize === 'xlarge'
                    ? 20
                    : 24
                  : fontSize === 'small'
                    ? 48
                    : fontSize === 'large'
                      ? 38
                      : fontSize === 'xlarge'
                        ? 32
                        : 44;

              let optionsLayout = '';
              if (forcedLayout === '1x4' || forcedLayout === '1x3') {
                optionsLayout = hasOptionD && forcedLayout === '1x4'
                  ? 'grid grid-cols-4 w-auto gap-x-4 gap-y-1'
                  : 'grid grid-cols-3 w-auto gap-x-4 gap-y-1';
              } else if (forcedLayout === '2x2') {
                optionsLayout = 'grid grid-cols-2 w-auto gap-x-6 gap-y-1';
              } else if (forcedLayout === '1x1') {
                optionsLayout = 'flex flex-col w-auto gap-1';
              } else {
                const lineThreshold = hasOptionD ? singleLineLimit : singleLine3Limit;
                if (maxLen <= lineThreshold) {
                  optionsLayout = hasOptionD
                    ? 'grid grid-cols-4 w-auto gap-x-4 gap-y-1'
                    : 'grid grid-cols-3 w-auto gap-x-4 gap-y-1';
                } else if (maxLen <= twoByTwoLimit) {
                  optionsLayout = 'grid grid-cols-2 w-auto gap-x-6 gap-y-1';
                } else {
                  optionsLayout = 'flex flex-col w-auto gap-1';
                }
              }

              const qMatch = questionText.match(/^(\d+|[IVXLCDM]+)\.\s+/i);
              const isRomanQ = Boolean(qMatch && /^[IVXLCDM]+$/i.test(qMatch![1]));
              const qNumStr = qMatch
                ? (isRomanQ ? qMatch[1].toUpperCase() : qMatch[1])
                : '';
              if (qMatch && !isRomanQ && continueCounter) {
                const parsedNum = parseInt(qMatch[1], 10);
                if (!isNaN(parsedNum) && parsedNum > continueCounter.current) {
                  continueCounter.current = parsedNum;
                }
              }
              const qRest = qMatch ? questionText.substring(qMatch[0].length) : questionText;

              return (
                <div className={`question-item break-inside-avoid ${getFontSizeClass()} ${getSpacingClasses()}`}>
                  {isRomanQ ? (
                    <div
                      className="question-text-wrapper mb-0.5"
                      style={{
                        display: 'grid',
                        gridTemplateColumns: marksBadge ? '1.9rem minmax(0, 1fr) auto' : '1.9rem minmax(0, 1fr)',
                        alignItems: 'start',
                        fontWeight: 700,
                        ...(alignRomanSubRows ? { marginLeft: '-1.9rem', width: 'calc(100% + 1.9rem)' } : {}),
                      }}
                    >
                      <span className="font-bold">{qNumStr}.</span>
                      <div className="min-w-0 whitespace-pre-wrap font-bold">{renderRichQuestionBody(qRest, true)}</div>
                      {marksBadge && (
                        <span className="font-bold ml-2 whitespace-nowrap">{marksBadge}</span>
                      )}
                    </div>
                  ) : (
                    <div className="question-text-wrapper mb-0.5 flex items-baseline whitespace-pre-wrap">
                      {qNumStr ? (
                        <strong className={`flex-shrink-0 ${qNumRailClass} pr-1.5 whitespace-nowrap text-left font-bold`}>{qNumStr}.</strong>
                      ) : (
                        <div className={`flex-shrink-0 ${qNumRailClass}`}></div>
                      )}
                      <div className="flex-1 min-w-0 whitespace-pre-wrap">{renderRichQuestionBody(qRest, true)}</div>
                      {marksBadge && (
                        <span className="flex-shrink-0 font-bold text-[9.5pt] ml-2 whitespace-nowrap">{marksBadge}</span>
                      )}
                    </div>
                  )}
                  <div className={`question-options-container ${paperStyle === 'academic' ? 'ml-[28px]' : 'ml-8 md:ml-9'} pr-2 ${optionsLayout}`}>
                    <div className="question-option-item flex items-start min-w-0 whitespace-pre-wrap"><span className="mr-1.5 font-medium flex-shrink-0">(A)</span> <span className="flex-1 min-w-0 whitespace-pre-wrap" dangerouslySetInnerHTML={{ __html: renderLatex(optA) }} /></div>
                    <div className="question-option-item flex items-start min-w-0 whitespace-pre-wrap"><span className="mr-1.5 font-medium flex-shrink-0">(B)</span> <span className="flex-1 min-w-0 whitespace-pre-wrap" dangerouslySetInnerHTML={{ __html: renderLatex(optB) }} /></div>
                    <div className="question-option-item flex items-start min-w-0 whitespace-pre-wrap"><span className="mr-1.5 font-medium flex-shrink-0">(C)</span> <span className="flex-1 min-w-0 whitespace-pre-wrap" dangerouslySetInnerHTML={{ __html: renderLatex(optC) }} /></div>
                    {hasOptionD && (
                      <div className="question-option-item flex items-start min-w-0 whitespace-pre-wrap"><span className="mr-1.5 font-medium flex-shrink-0">(D)</span> <span className="flex-1 min-w-0 whitespace-pre-wrap" dangerouslySetInnerHTML={{ __html: renderLatex(optD) }} /></div>
                    )}
                  </div>
                  {extractedAnswerLine && (
                    <div
                      className="question-answer-line ml-8 md:ml-9 mt-1 font-semibold whitespace-pre-wrap"
                      style={{ color: '#dc2626' }}
                      dangerouslySetInnerHTML={{ __html: renderLatex(extractedAnswerLine) }}
                    />
                  )}
                </div>
              );
            })()
          )}
        </React.Fragment>
      );

      const capturedBlockText = originalRawBlock;
      const blockHasSplitQHeading =
        !hasOptions &&
        /(?:^|\n)[ \t]*(?:\\textbf\{)?(?:ప్రశ్నలు|Questions?|प्रश्न)\s*:?\s*\}?[ \t]*\n/i.test(originalRawBlock);
      const allowOuterBlockBreak =
        blockHasSplitQHeading ||
        (!hasOptions && originalRawBlock.includes('\n') && originalRawBlock.length > 1100);
      elements.push(
        <div
          key={`${subject}-block-${i}`}
          data-mcq-block="true"
          className={`question-block w-full ${allowOuterBlockBreak ? 'allow-print-break' : 'break-inside-avoid'} relative ${interactiveMode && sectionId
            ? 'group rounded-md px-1 -mx-1 transition-all hover:bg-indigo-50/45 hover:ring-1 hover:ring-indigo-300/70'
            : ''
            }`}
          style={{
            marginBottom,
            ...(allowOuterBlockBreak ? { breakInside: 'auto', pageBreakInside: 'auto' } : {}),
          }}
        >
          {interactiveMode && sectionId && (
            <div className="print:hidden opacity-0 group-hover:opacity-100 transition-opacity absolute -top-2.5 right-1 z-20 flex items-center gap-1 bg-white/95 border border-indigo-200 shadow-sm rounded-full px-1.5 py-0.5 text-[9.5px] font-sans font-bold">
              {onEditQuestion && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onEditQuestion(sectionId, capturedBlockText);
                  }}
                  className="px-2 py-0.5 rounded-full text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 cursor-pointer"
                  title="Edit this question directly"
                >
                  ✏️ Edit
                </button>
              )}
              {onDeleteQuestion && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteQuestion(sectionId, capturedBlockText);
                  }}
                  className="px-2 py-0.5 rounded-full text-rose-600 hover:bg-rose-50 cursor-pointer"
                  title="Delete this question"
                >
                  🗑 Delete
                </button>
              )}
            </div>
          )}
          {blockContent}
        </div>
      );
    }
  };

  const parseBlocks = () => {
    const elements: JSX.Element[] = [];

    if (sections && sections.length > 0) {
      const runningCounter = { current: 0 };
      sections.forEach((section) => {
        const useContinue = section.numberingMode === 'continue';
        const sectionCounter = { current: useContinue ? runningCounter.current : 0 };
        const sectionBlocks: JSX.Element[] = [];
        parseTextToBlocks(section.content, `section-${section.id}`, sectionBlocks, useContinue ? sectionCounter : undefined, section.id, paperStyle === 'academic' && sectionInstructionRoman);

        const numberedMatches = Array.from((section.content || '').matchAll(/(?:^|\n)[ \t]*(\d+)\.\s+/g));
        const maxAuthoredNum = numberedMatches.reduce((max, m) => Math.max(max, parseInt(m[1], 10) || 0), 0);
        if (useContinue) {
          runningCounter.current = Math.max(runningCounter.current, sectionCounter.current, maxAuthoredNum);
        } else {
          // Track only real numbered questions so passages/headers/images never inflate the counter
          const authoredCount = maxAuthoredNum > 0 ? maxAuthoredNum : numberedMatches.length;
          runningCounter.current = Math.max(runningCounter.current, authoredCount);
        }

        const effectiveCount = Number(section.attemptCount || section.totalQuestions || 0);
        const mpq = Number(section.marksPerQuestion || 0);
        let marksText = '';
        if (section.marksMode !== 'none') {
          if (section.marksMode === 'per-question') {
            const tagSum = Array.from(section.content.matchAll(/\[MARKS:\s*(\d+(?:\.\d+)?)\]/gi))
              .reduce((acc, m) => acc + Number(m[1] || 0), 0);
            if (tagSum > 0) marksText = `${tagSum} Marks`;
          } else if (effectiveCount > 0 && mpq > 0) {
            marksText = `${effectiveCount} × ${mpq} = ${effectiveCount * mpq} Marks`;
          }
        }

        const sectionIsDouble =
          paperStyle === 'academic'
            ? false
            : section.layout === '2-col' || (section.layout !== '1-col' && isDoubleColumn);

        const toRoman = (n: number): string => {
          const numerals: [number, string][] = [
            [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I'],
          ];
          let rem = n;
          let out = '';
          for (const [val, sym] of numerals) {
            while (rem >= val) { out += sym; rem -= val; }
          }
          return out || String(n);
        };

        const secIdx = sections.indexOf(section);
        const strippedTitle = (section.name || `SECTION - ${toRoman(secIdx + 1)}`)
          .replace(/\s*\([^)]*\)\s*/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();

        const displaySectionTitle =
          paperStyle !== 'academic' || (academicThemeVariant === 'ap-board' && hasIndicScript(section.name))
            ? section.name
            : sectionHeadingStyle === 'roman'
              ? `SECTION - ${toRoman(secIdx + 1)}`
              : sectionHeadingStyle === 'alpha'
                ? `SECTION - ${String.fromCharCode(65 + secIdx)}`
                : strippedTitle;

        const cleanSectionInstr = (section.instructions || '')
          .replace(/\r\n/g, '\n')
          .replace(/^(?:\s*(?:Note\s*:\s*|[IVXLCDM]+\.\s*|\([ivxlcdm]+\)\s*))+/i, '')
          .replace(/\n[ \t]*\n+/g, '\n\n')
          .trim();

        const renderSectionInstr = (raw: string) =>
          raw.split('\n\n').map((para, pIdx) => (
            <div key={pIdx} style={{ marginTop: pIdx === 0 ? 0 : '5px' }}>
              {para}
            </div>
          ));

        const showMarksOnRomanRow =
          (academicThemeVariant === 'ap-board' || !showSectionHeadings || !showSectionMarks) &&
          Boolean(marksText);
        const hasRomanOrInstrBlock = Boolean(
          cleanSectionInstr || (sectionInstructionRoman && (marksText || showSectionHeadings || section.content))
        );

        elements.push(
          <div key={`section-wrap-${section.id}`} className={`w-full ${academicThemeVariant === 'ap-board' ? 'mb-1.5' : 'mb-3.5'}`}>
            {paperStyle === 'academic' ? (
              <div
                data-mcq-block="true"
                className={`section-header w-full break-inside-avoid relative ${academicThemeVariant === 'ap-board' ? 'mt-1 mb-0.5' : 'mt-3 mb-1.5'} ${interactiveMode && onEditSectionHeader ? 'group rounded-md transition-colors hover:bg-indigo-50/35' : ''
                  }`}
              >
                {interactiveMode && onEditSectionHeader && (
                  <button
                    type="button"
                    onClick={() => onEditSectionHeader(section.id)}
                    className="print:hidden opacity-0 group-hover:opacity-100 transition-opacity absolute -top-2 right-0 z-20 px-2 py-0.5 rounded-full bg-white/95 border border-indigo-200 shadow-sm text-[9.5px] font-sans font-bold text-indigo-700 hover:bg-indigo-50 cursor-pointer"
                    title="Edit Section Heading, Instruction & Marks Formula"
                  >
                    ✏️ Edit Section / Marks
                  </button>
                )}
                {showSectionHeadings && (
                  academicThemeVariant === 'ap-board' ? (
                    <div className="text-center my-0 leading-tight">
                      <h3
                        className="inline-block font-extrabold text-[#A51C30] leading-tight"
                        style={{ fontSize: `${sectionHeadingPt + 2}pt` }}
                      >
                        {displaySectionTitle}
                      </h3>
                    </div>
                  ) : sectionHeaderBoxed ? (
                    <div className="border-y border-black/80 bg-slate-50/80 px-2 py-0.5 flex items-center justify-between gap-2">
                      <div className="w-20 hidden sm:block" />
                      <h3
                        className={`font-bold uppercase flex-1 text-center ${hasIndicScript(displaySectionTitle) ? 'tracking-normal' : 'tracking-widest'
                          }`}
                        style={{ fontSize: `${sectionHeadingPt}pt` }}
                      >
                        {displaySectionTitle}
                      </h3>
                      <div
                        className="text-right font-bold whitespace-nowrap min-w-[80px]"
                        style={{ fontSize: `${sectionInstrPt}pt` }}
                      >
                        {showSectionMarks && marksText ? marksText : ''}
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center justify-center gap-2 relative">
                      <h3
                        className={`inline-block font-bold uppercase underline underline-offset-4 decoration-2 text-center ${hasIndicScript(displaySectionTitle) ? 'tracking-normal' : 'tracking-wider'
                          }`}
                        style={{ fontSize: `${sectionHeadingPt}pt` }}
                      >
                        {displaySectionTitle}
                      </h3>
                      {showSectionMarks && marksText && (
                        <span
                          className="font-bold whitespace-nowrap absolute right-0"
                          style={{ fontSize: `${sectionInstrPt}pt` }}
                        >
                          {marksText}
                        </span>
                      )}
                    </div>
                  )
                )}
                {hasRomanOrInstrBlock && (
                  sectionInstructionRoman ? (
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: showMarksOnRomanRow
                          ? '1.9rem minmax(0, 1fr) auto'
                          : '1.9rem minmax(0, 1fr)',
                        alignItems: 'start',
                        marginTop: showSectionHeadings ? (academicThemeVariant === 'ap-board' ? '1px' : '4px') : '1px',
                        fontSize: `${sectionInstrPt}pt`,
                        fontWeight: 700,
                        lineHeight: 1.28,
                        color: '#000000',
                      }}
                    >
                      <span style={{ gridColumn: 1, textAlign: 'left', fontWeight: 700 }}>
                        {toRoman(secIdx + 1)}.
                      </span>
                      <div style={{ gridColumn: 2, minWidth: 0, whiteSpace: 'pre-wrap' }}>
                        {cleanSectionInstr ? renderSectionInstr(cleanSectionInstr) : 'Answer the following questions.'}
                      </div>
                      {showMarksOnRomanRow && (
                        <div
                          style={{
                            gridColumn: 3,
                            alignSelf: 'end',
                            whiteSpace: 'nowrap',
                            textAlign: 'right',
                            paddingLeft: '8px',
                            fontWeight: 700,
                          }}
                        >
                          {marksText}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: showMarksOnRomanRow
                          ? 'minmax(0, 1fr) auto'
                          : 'minmax(0, 1fr)',
                        alignItems: 'end',
                        marginTop: showSectionHeadings ? (academicThemeVariant === 'ap-board' ? '1px' : '4px') : '1px',
                        fontSize: `${sectionInstrPt}pt`,
                        fontWeight: 700,
                        lineHeight: 1.28,
                        color: '#000000',
                      }}
                    >
                      <div style={{ gridColumn: 1, minWidth: 0, whiteSpace: 'pre-wrap' }}>
                        {renderSectionInstr(cleanSectionInstr)}
                      </div>
                      {showMarksOnRomanRow && (
                        <div
                          style={{
                            gridColumn: 2,
                            whiteSpace: 'nowrap',
                            textAlign: 'right',
                            paddingLeft: '8px',
                            fontWeight: 700,
                          }}
                        >
                          {marksText}
                        </div>
                      )}
                    </div>
                  )
                )}
              </div>
            ) : (
              (showSectionHeadings || section.instructions) && (
                <div data-mcq-block="true" className="section-header w-full mt-3 mb-2 break-inside-avoid text-center border-b border-black/40 pb-1">
                  {showSectionHeadings && (
                    <div className="flex items-center justify-between gap-2">
                      <div className="w-20 hidden sm:block" />
                      <h3 className="font-bold text-[11.5pt] uppercase tracking-wide flex-1 text-center">{section.name}</h3>
                      <div className="text-right font-bold text-[10pt] whitespace-nowrap">
                        {marksText}
                      </div>
                    </div>
                  )}
                  {section.instructions && (
                    <div className="text-left mt-1 text-[9.8pt] font-medium leading-snug whitespace-pre-wrap">
                      {section.instructions}
                    </div>
                  )}
                </div>
              )
            )}
            <div
              className={sectionIsDouble ? 'mcq-section-double-column' : undefined}
              style={
                paperStyle === 'academic' && sectionInstructionRoman && hasRomanOrInstrBlock
                  ? { marginLeft: '1.9rem' }
                  : undefined
              }
            >
              {sectionBlocks}
              {generatingSectionIds.includes(section.id) && sectionBlocks.length === 0 && (
                <div className="print:hidden my-2 space-y-2 rounded-lg border border-indigo-100 bg-indigo-50/40 p-3 animate-pulse">
                  <div className="text-[10px] font-sans font-bold text-indigo-600 uppercase tracking-wider">
                    ⚡ AI is writing {section.name}...
                  </div>
                  <div className="h-3 bg-indigo-100/80 rounded w-11/12" />
                  <div className="h-3 bg-indigo-100/70 rounded w-4/5" />
                  <div className="h-3 bg-indigo-100/60 rounded w-9/12" />
                </div>
              )}
            </div>
          </div>
        );
      });
    } else if (selectedSubjects && selectedSubjects.length > 0 && subjectContents) {
      selectedSubjects.forEach(subject => {
        let subjectText = subjectContents[subject];
        if (!subjectText || subjectText.trim() === '') {
          // Synonym fallback between 'Maths' and 'Mathematics'
          if (subject === 'Maths' && subjectContents['Mathematics']) subjectText = subjectContents['Mathematics'];
          else if (subject === 'Mathematics' && subjectContents['Maths']) subjectText = subjectContents['Maths'];
        }
        if (!subjectText || subjectText.trim() === '') return;

        if (showSubjectHeadings) {
          elements.push(
            <div key={`heading-${subject}`} data-mcq-block="true" className="section-header w-full mt-4 mb-2 break-inside-avoid text-center">
              <h3 className="font-bold text-[12pt] uppercase border-b-2 border-black inline-block px-4 pb-1">
                {subject}
              </h3>
            </div>
          );
        }

        if (parseMode === 'raw') {
          elements.push(
            <div key={`raw-content-${subject}`} className="w-full whitespace-pre-wrap break-words" dangerouslySetInnerHTML={{ __html: renderLatex(subjectText) }} />
          );
        } else {
          parseTextToBlocks(subjectText, subject, elements);
        }
      });
    } else if (content) {
      if (parseMode === 'raw') {
        elements.push(
          <div key="raw-content" className="w-full whitespace-pre-wrap break-words" dangerouslySetInnerHTML={{ __html: renderLatex(content) }} />
        );
      } else {
        parseTextToBlocks(content, 'single-content', elements);
      }
    }

    return elements;
  };

  const resolvedTelugu = teluguFont || 'Mandali';
  const resolvedHindi = hindiFont || 'Tiro Devanagari Hindi';
  const resolvedFontFamily = (() => {
    switch (fontFamilyPreset) {
      case 'times':
        return `'Times New Roman', Georgia, '${resolvedTelugu}', '${resolvedHindi}', serif`;
      case 'sans':
        return `system-ui, -apple-system, 'Segoe UI', Roboto, '${resolvedTelugu}', '${resolvedHindi}', sans-serif`;
      case 'mandali':
        return `'Mandali', 'TeX Gyre Schola', '${resolvedHindi}', serif`;
      case 'timmana':
        return `'Timmana', 'Mandali', 'TeX Gyre Schola', '${resolvedHindi}', serif`;
      case 'suranna':
        return `'Suranna', 'Mandali', 'TeX Gyre Schola', '${resolvedHindi}', serif`;
      case 'ramabhadra':
        return `'Ramabhadra', 'Mandali', 'TeX Gyre Schola', '${resolvedHindi}', serif`;
      case 'tiro-hindi':
        return `'Tiro Devanagari Hindi', 'TeX Gyre Schola', '${resolvedTelugu}', serif`;
      default:
        return `'TeX Gyre Schola', 'TeXGyreSchola', 'C059', 'Century Schoolbook', 'New Century Schoolbook', 'STIX Two Text', 'Times New Roman', '${resolvedTelugu}', '${resolvedHindi}', serif`;
    }
  })();

  const resolvedPaddingXClass =
    contentPaddingMm === 'narrow'
      ? 'px-[5.5mm]'
      : contentPaddingMm === 'wide'
        ? 'px-[11.5mm]'
        : 'px-[8mm]';

  return (
    <div
      ref={paperRootRef}
      className={`text-black shadow-2xl print:shadow-none mx-auto relative w-[210mm] min-h-[297mm] print:min-h-0 print:m-0 overflow-hidden ${academicThemeVariant === 'ap-board' ? 'bg-[#FEFCED]' : 'bg-white'}`}
      style={{ boxSizing: 'border-box', fontFamily: resolvedFontFamily }}
      id="a4-preview-paper"
    >
      {watermarkText.trim() && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 z-10 flex items-center justify-center print:fixed"
          style={{ opacity: Math.min(0.25, Math.max(0.02, watermarkOpacity)) }}
        >
          <div
            className="text-4xl font-black uppercase tracking-[0.22em] text-black text-center whitespace-nowrap"
            style={{ transform: 'rotate(-35deg)' }}
          >
            {watermarkText}
          </div>
        </div>
      )}
      {showPageGuides &&
        pageBreakOffsetsPx.map((topPx, idx) => (
          <div
            key={`pg-guide-${idx}`}
            style={{ top: `${topPx}px` }}
            className="print:hidden pointer-events-none absolute left-0 right-0 z-40 flex items-center"
          >
            <div className="flex-1 border-t-2 border-dashed border-rose-400/75" />
            <span className="px-2.5 py-0.5 rounded-full bg-rose-50 border border-rose-300 text-rose-700 text-[9px] font-sans font-extrabold uppercase tracking-wider shadow-sm">
              Page {idx + 1} Ends · Page {idx + 2} Starts
            </span>
            <div className="flex-1 border-t-2 border-dashed border-rose-400/75" />
          </div>
        ))}
      {showPageBorder && (() => {
        const bp = pageBorderPadding === 'small' ? '4mm' : pageBorderPadding === 'medium' ? '8mm' : pageBorderPadding === 'large' ? '12mm' : '0mm';
        return (
          <div
            className="page-border absolute pointer-events-none z-50 border-black"
            style={{
              ['--bp' as any]: bp,
              inset: bp,
              borderWidth: pageBorderThickness === 'thin' ? '1px' : pageBorderThickness === 'medium' ? '2px' : '4px',
              borderStyle: pageBorderStyle || 'solid',
            }}
          />
        );
      })()}
      <style>{`
        .katex-display {
          overflow-x: visible !important;
          overflow-y: visible !important;
          max-width: 100%;
          margin: 0.3em 0 !important;
        }
        .katex {
          font-size: 1.02em !important;
        }
        .katex .hide-tail {
          overflow: hidden !important;
        }
        .katex svg {
          overflow: hidden !important;
        }
        .katex-error {
          color: inherit !important;
          border-bottom: 1px dotted #999;
          font-family: inherit !important;
        }
        #a4-preview-paper u {
          text-decoration: underline;
          text-underline-offset: 3px;
          text-decoration-thickness: 1.2px;
        }
        #a4-preview-paper,
        #a4-preview-paper * {
          tab-size: 2.5 !important;
          -moz-tab-size: 2.5 !important;
        }
        @page { size: A4; margin: 10mm 0; }

        @media print {
          html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; }
          * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }

          #a4-preview-paper {
            width: 210mm !important;
            max-width: 210mm !important;
            min-height: 0 !important;
            margin: 0 !important;
            box-shadow: none !important;
          }

          .katex .hide-tail { overflow: hidden !important; }
          .katex svg { overflow: hidden !important; }
          .katex-display { overflow: visible !important; }
          .katex, .katex * { visibility: visible !important; color: #000 !important; }
          .katex-error { color: #000 !important; border-bottom: none !important; font-family: inherit !important; }

          .question-block { break-inside: avoid !important; page-break-inside: avoid !important; }
          .question-text-wrapper { break-after: avoid !important; page-break-after: avoid !important; }
          .question-options-container { break-before: avoid !important; page-break-before: avoid !important; }
          .question-option-item { break-inside: avoid !important; overflow-wrap: break-word; }
          .paper-header, .section-header, .section-subheader, .paper-instructions { break-inside: avoid !important; page-break-inside: avoid !important; }
          .section-header, .section-subheader { break-after: avoid !important; page-break-after: avoid !important; }
          .question-block:not(.allow-print-break), .question-item:not(.allow-print-break) { break-inside: avoid !important; page-break-inside: avoid !important; }

          .mcq-double-column {
            column-count: 2 !important;
            column-gap: 20px !important;
            column-rule: 1.2px solid #000000 !important;
            column-fill: auto !important;
            min-height: 0 !important;
          }

          .mcq-section-double-column {
            column-count: 2 !important;
            column-gap: 20px !important;
            column-rule: 1.2px solid #000000 !important;
            column-fill: balance !important;
          }

          /* border prathi page lo */
          .page-border {
            position: fixed !important;
            top: 0 !important; bottom: 0 !important;
            left: var(--bp) !important; right: var(--bp) !important;
          }
        }

        .mcq-double-column {
          column-count: 2 !important;
          column-gap: 22px !important;
          column-rule: 1.2px solid #000000 !important;
          column-fill: auto !important;
          min-height: 195mm;
        }

        .mcq-section-double-column {
          column-count: 2 !important;
          column-gap: 22px !important;
          column-rule: 1.2px solid #000000 !important;
          column-fill: balance !important;
        }
      `}</style>
      <div className={`pt-3 pb-3 ${resolvedPaddingXClass} lining-nums tabular-nums relative z-20`}>

        {/* Custom Full-Width Banner Image Header */}
        {showHeader && headerMode === 'banner' && headerBannerBase64 && (
          <div data-mcq-block="true" className="paper-header mb-2.5 pb-1.5 border-b border-black/40 break-inside-avoid">
            <img
              src={headerBannerBase64}
              alt="Paper Header Banner"
              className="w-full h-auto block object-contain"
            />
            {bannerShowMetaRow && (
              <div className="flex justify-between items-center text-[10.5pt] font-medium px-1 pt-1.5 mt-1 border-t border-black/30">
                <div><span className="font-bold">Class:</span> {examClass || examSubject || '_______________'}</div>
                {(() => {
                  const subjectText = hideHeaderSubjectIfEmpty
                    ? (realSubject || '').trim()
                    : (realSubject || (selectedSubjects?.length === 1 ? selectedSubjects[0] : (selectedSubjects && selectedSubjects.length > 1 ? selectedSubjects.join(', ') : '')) || examSubject || '');
                  return subjectText ? <div><span className="font-bold">Subject:</span> {subjectText}</div> : null;
                })()}
                <div><span className="font-bold">Marks:</span> {maxMarks || '100'}</div>
                <div><span className="font-bold">Date:</span> {examDate || '___/___/20__'}</div>
                {time && <div><span className="font-bold">Time:</span> {time}</div>}
              </div>
            )}
          </div>
        )}

        {/* Header Section — unified standard header for ALL paper themes (including AP Board) */}
        {showHeader && !(headerMode === 'banner' && headerBannerBase64) && paperStyle === 'academic' && (
          <div
            data-mcq-block="true"
            className={`paper-header mb-2.5 overflow-hidden break-inside-avoid ${academicThemeVariant === 'classic-rule'
              ? 'border-b-2 border-black pb-1.5'
              : academicThemeVariant === 'minimal'
                ? 'border-b border-slate-300 pb-2'
                : 'border-[1.5px] border-black rounded-md'
              }`}
          >
            <div className="grid items-center gap-2 px-3 py-2 bg-white" style={{ gridTemplateColumns: `${academicLogoPx + 4}px 1fr ${academicLogoPx + 4}px` }}>
              <div className="flex items-center justify-center">
                <img
                  src={logoBase64 || '/logo.png'}
                  alt="Logo"
                  className="object-contain" style={{ width: `${academicLogoPx}px`, height: `${academicLogoPx}px` }}
                />
              </div>
              <div className="text-center min-w-0">
                <h1
                  className={`font-extrabold uppercase leading-tight whitespace-nowrap ${hasIndicScript(schoolName) ? 'tracking-normal' : 'tracking-wide'
                    }`}
                  style={{ fontSize: `${(headerSizeSpec.schoolPt * hScale).toFixed(1)}pt` }}
                >
                  {schoolName}
                </h1>
                {schoolSubtitle && (
                  <h2
                    className="font-semibold mt-0.5"
                    style={{ fontSize: `${(headerSizeSpec.subPt * hScale).toFixed(1)}pt` }}
                  >
                    {schoolSubtitle}
                  </h2>
                )}
                {schoolAddress && (
                  <p
                    className="mt-0.5"
                    style={{ fontSize: `${(headerSizeSpec.addrPt * hScale).toFixed(1)}pt` }}
                  >
                    {schoolAddress}
                  </p>
                )}
              </div>
              <div />
            </div>

            <div
              className={`py-1 text-center ${academicThemeVariant === 'boxed' || academicThemeVariant === 'ap-board'
                ? 'bg-slate-100 border-y border-black'
                : 'border-t border-black/40'
                }`}
            >
              <h3
                className={`font-extrabold uppercase ${hasIndicScript(examName) ? 'tracking-normal' : 'tracking-wider'
                  }`}
                style={{ fontSize: `${(headerSizeSpec.examPt * hScale).toFixed(1)}pt` }}
              >
                {examName || 'EXAMINATION'}
              </h3>
            </div>

            <div
              className="grid grid-cols-3 gap-x-3 gap-y-1 px-3 py-1.5 bg-white"
              style={{ fontSize: `${headerSizeSpec.metaPt}pt` }}
            >
              <div>
                <span className="font-bold">Class:</span> {examClass || '________'}
              </div>
              <div className="text-center">
                <span className="font-bold">Subject:</span>{' '}
                {realSubject || examSubject || '________'}
              </div>
              <div className="text-right">
                <span className="font-bold">Max. Marks:</span> {maxMarks || '80'}
              </div>
              <div>
                <span className="font-bold">Date:</span> {examDate || '___/___/20__'}
              </div>
              <div className="text-center">
                {paperCode ? (
                  <span><span className="font-bold">Set / Code:</span> {paperCode}</span>
                ) : academicYear ? (
                  <span><span className="font-bold">Year:</span> {academicYear}</span>
                ) : null}
              </div>
              <div className="text-right">
                <span className="font-bold">Time:</span> {time || '3 Hours'}
              </div>
            </div>
          </div>
        )}

        {showHeader && !(headerMode === 'banner' && headerBannerBase64) && paperStyle !== 'academic' && (
          <div data-mcq-block="true" className="paper-header mb-2 border-b-2 border-black pb-1.5 break-inside-avoid">
            <div className="grid items-center" style={{ gridTemplateColumns: `${classicLogoPx + 4}px 1fr ${classicLogoPx + 4}px` }}>
              <div>
                <img
                  src={logoBase64 || '/logo.png'}
                  alt="Logo"
                  className="object-contain" style={{ width: `${classicLogoPx}px`, height: `${classicLogoPx}px` }}
                />
              </div>
              <div className="text-center">
                <h1 className="font-bold uppercase tracking-wider mb-0.5 whitespace-nowrap" style={{ fontSize: `${(24.8 * hScale).toFixed(1)}px` }}>
                  {schoolName || getSchoolBranding().schoolName}
                </h1>
                {schoolSubtitle && (
                  <h2 className="font-semibold mb-0.5" style={{ fontSize: `${(14 * hScale).toFixed(1)}px` }}>{schoolSubtitle}</h2>
                )}
                {schoolAddress && (
                  <p style={{ fontSize: `${(12 * hScale).toFixed(1)}px` }}>{schoolAddress}</p>
                )}
              </div>
              <div />
            </div>

            <div className="text-center mt-1 mb-1">
              <h3 className="font-bold uppercase" style={{ fontSize: `${(16 * hScale).toFixed(1)}px` }}>{examName || 'EXAMINATION'}</h3>
            </div>

            <div className="flex flex-col text-[10.5pt] font-medium px-1 gap-0.5">
              <div className="flex justify-between items-center">
                <div><span className="font-bold">Class:</span> {examClass || examSubject || '_______________'}</div>
                {(() => {
                  const subjectText = hideHeaderSubjectIfEmpty
                    ? (realSubject || '').trim()
                    : (realSubject || (selectedSubjects?.length === 1 ? selectedSubjects[0] : (selectedSubjects && selectedSubjects.length > 1 ? selectedSubjects.join(', ') : '')) || examSubject || '_______________');
                  return subjectText ? (
                    <div><span className="font-bold">Subject:</span> {subjectText}</div>
                  ) : null;
                })()}
                <div><span className="font-bold">Marks:</span> {maxMarks || '100'}</div>
              </div>
              <div className="flex justify-between items-center">
                <div><span className="font-bold">Date:</span> {examDate || '___/___/20__'}</div>
                {time && <div><span className="font-bold">Time:</span> {time}</div>}
              </div>
            </div>
          </div>
        )}

        {/* Instructions Section */}
        {showHeader && showInstructionsBox && instructions.length > 0 && (
          <div
            data-mcq-block="true"
            className={`paper-instructions leading-snug break-inside-avoid ${academicThemeVariant === 'ap-board'
              ? 'mb-1.5 border-b-[1.5px] border-black pb-1.5 px-1'
              : paperStyle === 'academic'
                ? 'mb-3 bg-slate-50/70 border border-slate-400 rounded px-3 py-2'
                : 'mb-3 text-[10pt] border-b border-black pb-2'
              }`}
            style={paperStyle === 'academic' ? { fontSize: `${instructionsPt}pt` } : undefined}
          >
            <h3
              className={`font-bold mb-1 ${academicThemeVariant === 'ap-board' ? '' : 'uppercase underline underline-offset-2'} ${paperStyle !== 'academic' ? 'text-[9.5pt]' : ''
                }`}
            >
              {academicThemeVariant === 'ap-board' && /[\u0C00-\u0C7F]/.test(instructions.join(' '))
                ? '\u0C35\u0C3F\u0C26\u0C4D\u0C2F\u0C3E\u0C30\u0C4D\u0C25\u0C41\u0C32\u0C15\u0C41 \u0C38\u0C42\u0C1A\u0C28\u0C32\u0C41 :'
                : academicThemeVariant === 'ap-board' && /[\u0900-\u097F]/.test(instructions.join(' '))
                  ? '\u0938\u0942\u091A\u0928\u093E\u090F\u0901 :'
                  : 'General Instructions:'}
            </h3>
            {academicThemeVariant === 'ap-board' ? (
              <ol className="list-decimal pl-5 m-0 space-y-0.5 font-medium">
                {instructions.map((inst, i) => (
                  <li key={i}>{inst}</li>
                ))}
              </ol>
            ) : (
              <ul className="list-disc pl-5 m-0 space-y-0.5">
                {instructions.map((inst, i) => (
                  <li key={i}>{inst}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Questions Section - Support Double Column (or per-section columns when sections are provided) */}
        <style>{`@media print { .allow-print-break, .question-block.allow-print-break, .question-item.allow-print-break { break-inside: auto !important; page-break-inside: auto !important; } }`}</style>
        <div className={!(sections && sections.length > 0) && isDoubleColumn ? "mcq-double-column" : ""}>
          {parseBlocks()}
        </div>

        {paperStyle === 'academic' && showFooterMessage && (
          <div
            className={`mt-5 pt-2 border-t border-dashed border-black/60 text-center font-bold uppercase break-inside-avoid ${hasIndicScript(footerText) ? 'tracking-normal' : 'tracking-widest'
              }`}
            style={{ fontSize: `${footerPt}pt` }}
          >
            {footerText || '*** ALL THE BEST ***'}
          </div>
        )}

      </div>

      {/* Floating Images Layer (For free-floating draggable images on paper) */}
      {Object.entries(inlineImages).map(([id, imgData]) => {
        if (typeof imgData === 'string') return null;

        const dataUrl = imgData.dataUrl;
        const x = imgData.x;
        const y = imgData.y;
        const width = imgData.width;
        const height = imgData.height;

        return (
          <Rnd
            key={id}
            position={{ x, y }}
            size={{ width, height }}
            scale={previewScale}
            onDragStop={(e, d) => onImageUpdate?.(id, { x: d.x, y: d.y })}
            onResizeStop={(e, direction, ref, delta, position) => {
              onImageUpdate?.(id, {
                width: parseInt(ref.style.width),
                height: parseInt(ref.style.height),
                ...position
              });
            }}
            bounds="parent"
            cancel=".diagram-delete-btn"
            className="group absolute z-50 cursor-move"
            style={{}}
          >
            <div className="relative w-full h-full bg-white/60 hover:bg-white/30 transition-all border-2 border-indigo-400 group-hover:border-indigo-600 border-dashed print:border-none print:bg-transparent shadow-sm">
              <img src={(dataUrl && !dataUrl.startsWith('data:') && !dataUrl.startsWith('http') ? getPhotoUrl(dataUrl) : dataUrl) || dataUrl} className="w-full h-full object-contain pointer-events-none print:max-w-full" />
              {onImageDelete && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    onImageDelete(id);
                  }}
                  className="diagram-delete-btn absolute top-1 right-1 px-2 py-0.5 bg-rose-600 hover:bg-rose-700 text-white rounded-full flex items-center gap-1 text-[10px] font-sans font-extrabold print:hidden shadow-md cursor-pointer z-[200]"
                  title="Remove Diagram"
                >
                  × Remove
                </button>
              )}
              <div className="pointer-events-none absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-indigo-600/85 text-white text-[9px] font-sans font-bold opacity-0 group-hover:opacity-100 transition-opacity print:hidden">
                Drag to move • Drag edges to resize
              </div>
            </div>
          </Rnd>
        );
      })}

    </div>
  );
};