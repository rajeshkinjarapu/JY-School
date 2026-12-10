import React, { useMemo } from 'react';
import { Printer } from 'lucide-react';
import { LiveLatexPreview, type PaperSection } from '../../components/QuestionBank/LiveLatexPreview';

export interface AcademicPreviewQuestion {
  id: string;
  type: string;
  marks: number;
  questionText: string;
  imageUrl?: string | null;
  optionsJson?: string | null;
  correctAnswer?: string | null;
  assertion?: string | null;
  reason?: string | null;
  matchRowsJson?: string | null;
  passageText?: string | null;
  marksOverride?: number | null;
}

export interface AcademicPreviewSection {
  id: string;
  name: string;
  type: string;
  marksPerQuestion?: number;
  attemptCount?: number | null;
  totalQuestions?: number;
  layout?: 'inherit' | '1-col' | '2-col';
  numberingMode?: 'restart' | 'continue';
  instructions?: string;
  questions: AcademicPreviewQuestion[];
}

export interface AcademicPaperPreviewProps {
  title: string;
  className?: string;
  subjectName?: string;
  examType?: string;
  totalMarks: number;
  duration: number; // minutes
  instructions?: string;
  paperCode?: string;
  schoolName?: string;
  schoolSubtitle?: string;
  schoolAddress?: string;
  logoUrl?: string;
  sections: AcademicPreviewSection[];
  showPrintButton?: boolean;
}

const safeParse = <T,>(value: string | null | undefined, fallback: T): T => {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
};

const buildQuestionBlock = (q: AcademicPreviewQuestion, num: number, prevPassage?: string): string => {
  const marks = q.marksOverride ?? q.marks;
  const marksTag = marks ? ` [MARKS:${marks}]` : '';
  const parts: string[] = [];

  const curPassage = (q.passageText || '').trim();
  if (q.type === 'PASSAGE' && curPassage && curPassage !== (prevPassage || '').trim()) {
    parts.push(`Passage: ${curPassage}`);
  }

  if (q.type === 'ASSERTION_REASON') {
    parts.push(`${num}. Assertion (A): ${q.assertion || ''}${marksTag}`);
    parts.push(`Reason (R): ${q.reason || ''}`);
    parts.push('(A) Both A and R are true and R is the correct explanation of A.');
    parts.push('(B) Both A and R are true but R is not the correct explanation of A.');
    parts.push('(C) A is true but R is false.');
    parts.push('(D) A is false but R is true.');
  } else {
    const formattedText =
      q.type === 'PASSAGE'
        ? (q.questionText || '').replace(/\s+(?=\((?:\d+|[a-dA-D])\)\s)/g, '\n   ')
        : q.questionText;
    parts.push(`${num}. ${formattedText}${marksTag}`);

    if (q.type === 'MCQ') {
      const opts = safeParse<string[]>(q.optionsJson, []);
      opts.forEach((opt, i) => parts.push(`(${String.fromCharCode(65 + i)}) ${opt}`));
    }

    if (q.type === 'MATCH') {
      const rows = safeParse<{ left: string; right: string }[]>(q.matchRowsJson, []);
      if (rows.length > 0) {
        parts.push('List - A | List - B');
        rows.forEach((r, i) => parts.push(`${i + 1}. ${r.left} | ${String.fromCharCode(97 + i)}) ${r.right}`));
      }
    }
  }

  if (q.imageUrl) {
    parts.push(`[IMAGE:${q.imageUrl}|medium|center]`);
  }

  return parts.join('\n');
};

const formatDuration = (minutes: number): string => {
  if (!minutes || minutes <= 0) return '';
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h && m) return `${h} Hrs ${m} Min`;
  if (h) return `${h} Hours`;
  return `${m} Min`;
};

export const AcademicPaperPreview: React.FC<AcademicPaperPreviewProps> = ({
  title,
  className,
  subjectName,
  totalMarks,
  duration,
  instructions,
  paperCode,
  schoolName,
  schoolSubtitle,
  schoolAddress,
  logoUrl,
  sections,
  showPrintButton = true,
}) => {
  let storedBranding: any = {};
  try {
    const raw = localStorage.getItem('jy_academic_paper_branding');
    if (raw) storedBranding = JSON.parse(raw);
  } catch {}
  const previewSections: PaperSection[] = useMemo(() => {
    return sections.map((sec) => {
      let counter = 1;
      let lastPassage = '';
      const content = (sec.questions || [])
        .map((q) => {
          const block = buildQuestionBlock(q, counter++, lastPassage);
          if (q.type === 'PASSAGE' && q.passageText) {
            lastPassage = q.passageText.trim();
          }
          return block;
        })
        .join('\n\n');

      return {
        id: sec.id,
        name: sec.name,
        instructions: sec.instructions || '',
        marksPerQuestion: String(sec.marksPerQuestion ?? ''),
        totalQuestions: String(sec.questions?.length ?? 0),
        attemptCount: sec.attemptCount ? String(sec.attemptCount) : undefined,
        sectionType: sec.type,
        layout: sec.layout || '1-col',
        numberingMode: sec.numberingMode || 'continue',
        marksMode: 'none',
        content,
      } as PaperSection;
    });
  }, [sections]);

  const instructionList = (instructions || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  const examClassLabel = [className, subjectName].filter(Boolean).join(' · ');

  const handlePrintPaper = () => {
    const el = document.getElementById('academic-paper-print-area');
    if (!el) {
      window.print();
      return;
    }
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) return;

    const styles = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]'))
      .map((s) => s.outerHTML)
      .join('\n');

    doc.open();
    doc.write(`<!doctype html>
<html>
  <head>
    <title>${title || 'Academic Question Paper'}</title>
    ${styles}
    <style>
      @page { size: A4 portrait; margin: 10mm 0; }
      html, body { background: #ffffff !important; margin: 0 !important; padding: 0 !important; width: 210mm !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
      #academic-paper-print-area, .shadow-lg { box-shadow: none !important; margin: 0 auto !important; }
    </style>
  </head>
  <body>${el.innerHTML}</body>
</html>`);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => {
        if (document.body.contains(iframe)) document.body.removeChild(iframe);
      }, 1500);
    }, 450);
  };

  return (
    <div className="w-full">
      {showPrintButton && (
        <div className="flex items-center justify-end mb-3 print:hidden">
          <button
            type="button"
            onClick={handlePrintPaper}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 text-white font-bold text-sm shadow-md hover:shadow-lg cursor-pointer"
          >
            <Printer className="w-4 h-4" /> Print / Save PDF
          </button>
        </div>
      )}

      <div id="academic-paper-print-area" className="bg-white shadow-lg mx-auto print:shadow-none">
        <LiveLatexPreview
          examName={title}
          maxMarks={String(totalMarks ?? '')}
          time={formatDuration(duration)}
          instructions={instructionList}
          examClass={examClassLabel}
          examSubject={subjectName}
          sections={previewSections}
          paperStyle="academic"
          showHeader
          showInstructionsBox={instructionList.length > 0}
          showSectionHeadings
          showSectionMarks
          paperCode={paperCode}
          schoolName={schoolName || storedBranding.schoolName || undefined}
          schoolSubtitle={schoolSubtitle || storedBranding.schoolSubtitle || undefined}
          schoolAddress={schoolAddress || storedBranding.schoolAddress || undefined}
          logoBase64={logoUrl || storedBranding.logoUrl || undefined}
          parseMode="smart"
        />
      </div>
    </div>
  );
};

export default AcademicPaperPreview;
