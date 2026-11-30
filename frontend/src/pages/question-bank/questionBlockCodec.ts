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

export interface ParsedFullPaperResult {
  sections: {
    id: string;
    name: string;
    sectionType: 'MCQ' | 'ASSERTION_REASON' | 'FILL_BLANKS' | 'MATCH' | 'VSA_2M' | 'SA_4M' | 'LA_8M' | 'DIAGRAM' | 'MIXED';
    instructions: string;
    marksPerQuestion: string;
    totalQuestions: string;
    attemptCount: string;
    layout: '1-col' | '2-col';
    numberingMode: 'restart' | 'continue';
    marksMode: 'uniform' | 'per-question' | 'none';
    content: string;
  }[];
  detectedTotalMarks: number;
}

/**
 * Instantly splits a pasted full-paper raw text (40M / 80M / 100M) into structured PaperSection blocks
 * without needing AI or manual per-question entry.
 */
export function parseFullPaperTextToSections(rawText: string): ParsedFullPaperResult {
  const cleanText = rawText.replace(/\r\n/g, '\n').trim();
  if (!cleanText) return { sections: [], detectedTotalMarks: 0 };

  const lines = cleanText.split('\n');
  const sectionHeadingRegex =
    /^(?:#+\s*)?(?:SECTION|PART|GROUP)\s*[-–:\s]*([A-Z0-9IVX]+)(.*)$/i;
  const romanHeadingRegex = /^([IVXLCDM]+)\.\s+([A-Z][A-Za-z\s,&\-()\/]{4,})$/;

  interface RawChunk {
    title: string;
    lines: string[];
  }

  const chunks: RawChunk[] = [];
  let current: RawChunk = { title: 'SECTION - I', lines: [] };

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    const secMatch = trimmed.match(sectionHeadingRegex);
    const romMatch = !secMatch ? trimmed.match(romanHeadingRegex) : null;

    if (secMatch || romMatch) {
      if (current.lines.some((l) => l.trim().length > 0)) {
        chunks.push(current);
      }
      const cleanTitle = trimmed.replace(/^#+\s*/, '').replace(/\s*\[[^\]]*marks[^\]]*\]\s*$/i, '').trim();
      current = { title: cleanTitle || 'SECTION', lines: [] };
      // Preserve any marks hint that was on the heading line
      const headingFormula = trimmed.match(/(\d+)\s*[x×*]\s*(\d+)/i);
      if (headingFormula) {
        current.lines.push(`__HINT_FORMULA__:${headingFormula[1]}x${headingFormula[2]}`);
      }
    } else {
      current.lines.push(rawLine);
    }
  }
  if (current.lines.some((l) => l.trim().length > 0)) {
    chunks.push(current);
  }

  let runningTotalMarks = 0;

  const builtSections = chunks.map((chunk, idx) => {
    let hintCount = '';
    let hintMarks = '';
    const bodyLines: string[] = [];
    const instLines: string[] = [];

    for (let i = 0; i < chunk.lines.length; i++) {
      const l = chunk.lines[i];
      const t = l.trim();
      if (t.startsWith('__HINT_FORMULA__:')) {
        const [c, m] = t.replace('__HINT_FORMULA__:', '').split('x');
        hintCount = c;
        hintMarks = m;
        continue;
      }
      if (
        bodyLines.length === 0 &&
        t &&
        !/^\d+[\.\)]\s/.test(t) &&
        (/^(?:note|instructions?|answer|choose|fill|match|attempt|read)/i.test(t) ||
          /(\d+)\s*[x×*]\s*(\d+)\s*=?\s*\d*\s*m/i.test(t))
      ) {
        const fMatch = t.match(/(\d+)\s*[x×*]\s*(\d+)/i);
        if (fMatch) {
          hintCount = hintCount || fMatch[1];
          hintMarks = hintMarks || fMatch[2];
        }
        instLines.push(t);
        continue;
      }
      bodyLines.push(l);
    }

    // Normalize common raw syntax inside body:
    let body = bodyLines.join('\n').trim();
    // Normalize standalone OR lines to [OR]
    body = body.replace(/(?:^|\n)\s*(?:OR|\/OR\/)\s*(?=\n|$)/gi, '\n[OR]\n');
    // Normalize inline trailing marks "(2 Marks)", "[4M]", "(8M)" -> "[MARKS:X]"
    body = body.replace(/(?:\(|\[)\s*(\d+(?:\.\d+)?)\s*(?:M|Marks?)\s*(?:\)|\])/gi, '[MARKS:$1]');
    // Ensure question numbers start cleanly on new paragraph
    body = body.replace(/([^\n])\n+(\s*\d+[\.\)]\s+)/g, '$1\n\n$2');
    body = body.replace(/^(\d+)\)\s+/gm, '$1. ');

    // Detect question count
    const qMatches = body.match(/(?:^|\n)\d+\.\s+/g) || [];
    const detectedCount = qMatches.length || 1;

    // Infer marks per question if not hinted
    if (!hintMarks) {
      const tagMatches = Array.from(body.matchAll(/\[MARKS:\s*(\d+(?:\.\d+)?)\]/gi));
      if (tagMatches.length > 0) {
        hintMarks = tagMatches[0][1];
      } else if (/8\s*m|essay|long/i.test(chunk.title)) {
        hintMarks = '8';
      } else if (/4\s*m|short/i.test(chunk.title)) {
        hintMarks = '4';
      } else if (/2\s*m|very\s*short/i.test(chunk.title)) {
        hintMarks = '2';
      } else {
        hintMarks = '1';
      }
    }

    const totalQ = String(detectedCount);
    const attemptQ = hintCount || totalQ;
    const mpq = hintMarks || '1';

    // Infer sectionType
    let sectionType: ParsedFullPaperResult['sections'][0]['sectionType'] = 'MIXED';
    if (/assertion/i.test(chunk.title) || /Assertion\s*(?:\(A\))?:/i.test(body)) {
      sectionType = 'ASSERTION_REASON';
    } else if (/blank/i.test(chunk.title) || (body.match(/_{3,}/g) || []).length >= 2) {
      sectionType = 'FILL_BLANKS';
    } else if (/match/i.test(chunk.title) || (body.match(/\S\s+\|\s+\S/g) || []).length >= 2) {
      sectionType = 'MATCH';
    } else if (/\(A\)\s+/.test(body) && /\(B\)\s+/.test(body)) {
      sectionType = 'MCQ';
    } else if (mpq === '8') {
      sectionType = 'LA_8M';
    } else if (mpq === '4') {
      sectionType = 'SA_4M';
    } else if (mpq === '2') {
      sectionType = 'VSA_2M';
    }

    const secTotal = Number(attemptQ) * Number(mpq);
    if (!Number.isNaN(secTotal)) runningTotalMarks += secTotal;

    return {
      id: `sec-pasted-${Date.now()}-${idx}`,
      name: chunk.title.toUpperCase(),
      sectionType,
      instructions: instLines.join('\n') || 'Answer the following questions.',
      marksPerQuestion: mpq,
      totalQuestions: totalQ,
      attemptCount: attemptQ,
      layout: sectionType === 'MCQ' ? ('2-col' as const) : ('1-col' as const),
      numberingMode: idx === 0 ? ('restart' as const) : ('continue' as const),
      marksMode: 'uniform' as const,
      content: body,
    };
  });

  return {
    sections: builtSections,
    detectedTotalMarks: runningTotalMarks,
  };
}
