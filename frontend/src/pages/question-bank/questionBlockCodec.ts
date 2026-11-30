export type QuestionKind =
  | 'MCQ'
  | 'ASSERTION_REASON'
  | 'FILL_BLANKS'
  | 'DESCRIPTIVE'
  | 'CHOICE_OR'
  | 'MATCH'
  | 'DIAGRAM';

export interface MatchRow {
  left: string;
  right: string;
}

export interface QuestionItem {
  id: string;
  kind: QuestionKind;
  marks: string;
  text: string;
  optionA?: string;
  optionB?: string;
  optionC?: string;
  optionD?: string;
  assertion?: string;
  reason?: string;
  orText?: string;
  matchRows?: MatchRow[];
  imageId?: string;
  imageSize?: 'small' | 'medium' | 'large';
  diagramNote?: string;
}

export const DEFAULT_AR_OPTIONS = {
  optionA: 'Both A and R are true and R is the correct explanation of A.',
  optionB: 'Both A and R are true but R is not the correct explanation of A.',
  optionC: 'A is true but R is false.',
  optionD: 'A is false but R is true.',
};

export const createEmptyQuestion = (kind: QuestionKind, defaultMarks = '1'): QuestionItem => {
  const id = `q_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  switch (kind) {
    case 'MCQ':
      return {
        id,
        kind,
        marks: defaultMarks || '1',
        text: '',
        optionA: '',
        optionB: '',
        optionC: '',
        optionD: '',
      };
    case 'ASSERTION_REASON':
      return {
        id,
        kind,
        marks: defaultMarks || '1',
        text: '',
        assertion: '',
        reason: '',
        ...DEFAULT_AR_OPTIONS,
      };
    case 'FILL_BLANKS':
      return {
        id,
        kind,
        marks: defaultMarks || '1',
        text: 'The _____ is responsible for _____ .',
      };
    case 'CHOICE_OR':
      return {
        id,
        kind,
        marks: defaultMarks || '8',
        text: '',
        orText: '',
      };
    case 'MATCH':
      return {
        id,
        kind,
        marks: defaultMarks || '4',
        text: 'Match the following:',
        matchRows: [
          { left: '', right: '' },
          { left: '', right: '' },
          { left: '', right: '' },
          { left: '', right: '' },
        ],
      };
    case 'DIAGRAM':
      return {
        id,
        kind,
        marks: defaultMarks || '4',
        text: 'Observe the given diagram and answer the following:\n(i) \n(ii) ',
        imageSize: 'medium',
        diagramNote: 'Upload or paste a neat diagram using the button above',
      };
    default:
      return {
        id,
        kind: 'DESCRIPTIVE',
        marks: defaultMarks || '2',
        text: '',
      };
  }
};

export function inferQuestionKindFromSectionType(sectionType?: string): QuestionKind {
  switch (sectionType) {
    case 'MCQ':
      return 'MCQ';
    case 'ASSERTION_REASON':
      return 'ASSERTION_REASON';
    case 'FILL_BLANKS':
      return 'FILL_BLANKS';
    case 'MATCH':
      return 'MATCH';
    case 'LA_8M':
      return 'CHOICE_OR';
    case 'DIAGRAM':
      return 'DIAGRAM';
    default:
      return 'DESCRIPTIVE';
  }
}

/**
 * Serializes an array of visual QuestionItem cards into the clean markup format
 * understood by LiveLatexPreview.tsx.
 */
export function serializeQuestionItems(items: QuestionItem[], defaultMarks = ''): string {
  return items
    .map((q, idx) => {
      const qNo = idx + 1;
      const marksVal = (q.marks || defaultMarks || '').trim();
      const marksTag = marksVal ? ` [MARKS:${marksVal}]` : '';
      const imgTag = q.imageId
        ? `[IMAGE:${q.imageId}|${q.imageSize || 'medium'}|center]\n`
        : q.diagramNote && !q.imageId
          ? `[DIAGRAM_NOTE: ${q.diagramNote}]\n`
          : '';

      if (q.kind === 'ASSERTION_REASON') {
        const body = `${qNo}. ${imgTag}Assertion (A): ${q.assertion || ''}\nReason (R): ${q.reason || ''}${marksTag}`;
        const opts = [
          `(A) ${q.optionA || DEFAULT_AR_OPTIONS.optionA}`,
          `(B) ${q.optionB || DEFAULT_AR_OPTIONS.optionB}`,
          `(C) ${q.optionC || DEFAULT_AR_OPTIONS.optionC}`,
          `(D) ${q.optionD || DEFAULT_AR_OPTIONS.optionD}`,
        ].join('\n');
        return `${body}\n${opts}`;
      }

      if (q.kind === 'MCQ') {
        const lines = [`${qNo}. ${imgTag}${q.text || ''}${marksTag}`];
        if (q.optionA !== undefined) lines.push(`(A) ${q.optionA}`);
        if (q.optionB !== undefined) lines.push(`(B) ${q.optionB}`);
        if (q.optionC !== undefined) lines.push(`(C) ${q.optionC}`);
        if (q.optionD) lines.push(`(D) ${q.optionD}`);
        return lines.join('\n');
      }

      if (q.kind === 'CHOICE_OR') {
        const partA = (q.text || '').trim();
        const partB = (q.orText || '').trim();
        const cleanA = /^\(a\)/i.test(partA) ? partA : `(a) ${partA}`;
        const cleanB = /^\(b\)/i.test(partB) ? partB : `(b) ${partB}`;
        return `${qNo}. ${imgTag}${cleanA}\n[OR]\n${cleanB}${marksTag}`;
      }

      if (q.kind === 'MATCH') {
        const heading = (q.text || 'Match the following:').trim();
        const rows = (q.matchRows || [])
          .filter((r) => r.left.trim() || r.right.trim())
          .map((r, rIdx) => {
            const leftLetter = String.fromCharCode(97 + rIdx);
            const roman = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii'][rIdx] || String(rIdx + 1);
            const leftVal = /^\([a-z]\)/i.test(r.left.trim()) ? r.left.trim() : `(${leftLetter}) ${r.left.trim()}`;
            const rightVal = /^\([ivxlcdm]+\)/i.test(r.right.trim()) ? r.right.trim() : `(${roman}) ${r.right.trim()}`;
            return `${leftVal} | ${rightVal}`;
          });
        const tableBlock = rows.length > 0 ? `Column A | Column B\n${rows.join('\n')}` : '';
        return `${qNo}. ${heading}${marksTag}${tableBlock ? `\n${tableBlock}` : ''}`;
      }

      // FILL_BLANKS, DIAGRAM, DESCRIPTIVE
      return `${qNo}. ${imgTag}${(q.text || '').trim()}${marksTag}`;
    })
    .join('\n\n');
}

/**
 * Parses LiveLatexPreview text back into structured visual QuestionItem cards.
 */
export function parseContentToQuestionItems(
  rawContent: string,
  fallbackKind: QuestionKind = 'DESCRIPTIVE',
  defaultMarks = '1',
): QuestionItem[] {
  if (!rawContent || !rawContent.trim()) return [];

  let normalized = rawContent.replace(/\r\n/g, '\n');
  normalized = normalized.replace(/(\n\s*)\n+(\s*\(?[A-Da-d][\)\.]\s+)/gi, '$1$2');
  normalized = normalized.replace(/([^\n])\n+(\s*(?:\d+|[IVXLCDM]+)\.\s+)/gi, '$1\n\n$2');
  const rawBlocks = normalized.split(/\n\n+/).map((b) => b.trim()).filter(Boolean);

  return rawBlocks.map((block, idx) => {
    const id = `q_${idx}_${Math.random().toString(36).slice(2, 6)}`;

    // Extract [MARKS:...]
    let marks = defaultMarks;
    const marksMatch = block.match(/\[MARKS:\s*([^\]]+)\]/i);
    if (marksMatch) {
      marks = marksMatch[1].replace(/m$/i, '').trim();
      block = block.replace(/\[MARKS:\s*[^\]]+\]/gi, '').trim();
    }

    // Extract [IMAGE:id|size|align]
    let imageId: string | undefined;
    let imageSize: 'small' | 'medium' | 'large' = 'medium';
    const imgMatch = block.match(/\[IMAGE:([^\]]+)\]/i);
    if (imgMatch) {
      const parts = imgMatch[1].split(/[|:,]/).map((s) => s.trim());
      imageId = parts[0];
      if (parts[1] === 'small' || parts[1] === 'large') imageSize = parts[1];
      block = block.replace(/\[IMAGE:[^\]]+\]\n?/i, '').trim();
    }

    // Extract [DIAGRAM_NOTE: ...]
    let diagramNote: string | undefined;
    const noteMatch = block.match(/\[DIAGRAM_NOTE:\s*([^\]]+)\]/i);
    if (noteMatch) {
      diagramNote = noteMatch[1].trim();
      block = block.replace(/\[DIAGRAM_NOTE:\s*[^\]]+\]\n?/i, '').trim();
    }

    // Strip leading question number "1. "
    block = block.replace(/^(?:\d+|[IVXLCDM]+)\.\s+/i, '').trim();

    // 1. Assertion & Reason check
    if (/Assertion\s*(?:\(A\))?:/i.test(block) && /Reason\s*(?:\(R\))?:/i.test(block)) {
      const arMatch = block.match(
        /Assertion\s*(?:\(A\))?:\s*([\s\S]*?)\n\s*Reason\s*(?:\(R\))?:\s*([\s\S]*?)(?=\n\s*\(A\)|$)/i,
      );
      const optAM = block.match(/\(A\)\s*(.*?)(?=\n\s*\(B\)|$)/s);
      const optBM = block.match(/\(B\)\s*(.*?)(?=\n\s*\(C\)|$)/s);
      const optCM = block.match(/\(C\)\s*(.*?)(?=\n\s*\(D\)|$)/s);
      const optDM = block.match(/\(D\)\s*(.*)/s);
      return {
        id,
        kind: 'ASSERTION_REASON',
        marks,
        text: '',
        assertion: arMatch ? arMatch[1].trim() : block,
        reason: arMatch ? arMatch[2].trim() : '',
        optionA: optAM ? optAM[1].trim() : DEFAULT_AR_OPTIONS.optionA,
        optionB: optBM ? optBM[1].trim() : DEFAULT_AR_OPTIONS.optionB,
        optionC: optCM ? optCM[1].trim() : DEFAULT_AR_OPTIONS.optionC,
        optionD: optDM ? optDM[1].trim() : DEFAULT_AR_OPTIONS.optionD,
        imageId,
        imageSize,
      };
    }

    // 2. Choice [OR] check
    if (/(?:^|\n)\s*(?:\[OR\]|---\s*OR\s*---)\s*(?:\n|$)/i.test(block)) {
      const parts = block.split(/(?:^|\n)\s*(?:\[OR\]|---\s*OR\s*---)\s*(?:\n|$)/i);
      const partA = (parts[0] || '').replace(/^\(a\)\s*/i, '').trim();
      const partB = (parts[1] || '').replace(/^\(b\)\s*/i, '').trim();
      return {
        id,
        kind: 'CHOICE_OR',
        marks,
        text: partA,
        orText: partB,
        imageId,
        imageSize,
        diagramNote,
      };
    }

    // 3. Match the Following check
    const lines = block.split('\n');
    const pipeLines = lines.filter((l) => /\S\s+\|\s+\S/.test(l));
    if (pipeLines.length >= 2) {
      const headingLines = lines.filter((l) => !/\S\s+\|\s+\S/.test(l));
      const rows = pipeLines
        .filter((l, rIdx) => !(rIdx === 0 && /column|group|list|part/i.test(l)))
        .map((l) => {
          const [left, right] = l.split(/\s+\|\s+/);
          return {
            left: (left || '').replace(/^\([a-z0-9]+\)\s*/i, '').trim(),
            right: (right || '').replace(/^\([ivxlcdm0-9]+\)\s*/i, '').trim(),
          };
        });
      return {
        id,
        kind: 'MATCH',
        marks,
        text: headingLines.join('\n').trim() || 'Match the following:',
        matchRows: rows.length > 0 ? rows : [{ left: '', right: '' }],
      };
    }

    // 4. MCQ check (matches even when newly created card has empty option text)
    if (/(?:^|\n)\s*\(A\)/.test(block) && /\n\s*\(B\)/.test(block)) {
      const splitA = block.search(/(?:^|\n)\s*\(A\)/);
      const qText = block.slice(0, splitA).trim();
      const opts = block.slice(splitA);
      const optAM = opts.match(/\(A\)\s*(.*?)(?=\n\s*\(B\)|$)/s);
      const optBM = opts.match(/\(B\)\s*(.*?)(?=\n\s*\(C\)|$)/s);
      const optCM = opts.match(/\(C\)\s*(.*?)(?=\n\s*\(D\)|$)/s);
      const optDM = opts.match(/\(D\)\s*(.*)/s);
      return {
        id,
        kind: 'MCQ',
        marks,
        text: qText,
        optionA: optAM ? optAM[1].trim() : '',
        optionB: optBM ? optBM[1].trim() : '',
        optionC: optCM ? optCM[1].trim() : '',
        optionD: optDM ? optDM[1].trim() : '',
        imageId,
        imageSize,
      };
    }

    // 5. Diagram check
    if (imageId || diagramNote || fallbackKind === 'DIAGRAM') {
      return {
        id,
        kind: 'DIAGRAM',
        marks,
        text: block,
        imageId,
        imageSize,
        diagramNote,
      };
    }

    // 6. Fill in the blanks check
    if (/_{3,}/.test(block) || fallbackKind === 'FILL_BLANKS') {
      return {
        id,
        kind: 'FILL_BLANKS',
        marks,
        text: block,
      };
    }

    return {
      id,
      kind: 'DESCRIPTIVE',
      marks,
      text: block,
      imageId,
      imageSize,
    };
  });
}
