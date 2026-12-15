import type { BlueprintHeaderConfig, BlueprintSection, BlueprintSlot } from './blueprintTypes';

export type SlotChartKind = 'NONE' | 'PIE' | 'BAR' | 'TREE' | 'TABLE' | 'IMAGE';

export interface SlotChartDataItem {
  label: string;
  value: number;
  color?: string;
}

export interface SlotTreeBranch {
  label: string;
  children: string[];
}

export interface SlotChartConfig {
  kind: SlotChartKind;
  title?: string;
  items?: SlotChartDataItem[];
  treeRoot?: string;
  treeBranches?: SlotTreeBranch[];
  tableHeaders?: string[];
  tableRows?: string[][];
  imageUrl?: string;
}

export interface SlotSubQuestion {
  label: string;
  text: string;
  options?: string[];
}

export interface DictionaryEntryData {
  headword: string;
  pronunciation: string;
  partOfSpeech: string;
  definitions: string[];
  example?: string;
}

export interface SlotContent {
  prompt?: string;
  passageOrPoem?: string;
  subQuestions?: SlotSubQuestion[];
  wordBox?: string[];
  jumbledSentences?: { label: string; text: string }[];
  dictionaryEntry?: DictionaryEntryData;
  matchPairs?: { left: string; right: string }[];
  chart?: SlotChartConfig;
  choiceA?: { heading?: string; body: string };
  choiceB?: { heading?: string; body: string; chart?: SlotChartConfig };
}

export interface PaperMetaPayload {
  headerConfig?: BlueprintHeaderConfig;
  templateSections?: BlueprintSection[];
  slotContents?: Record<string, SlotContent>;
}

export const DEFAULT_CHART_COLORS = [
  '#4F46E5',
  '#0EA5E9',
  '#10B981',
  '#F59E0B',
  '#EF4444',
  '#8B5CF6',
  '#EC4899',
];

export function createStarterSlotContent(slot: BlueprintSlot): SlotContent {
  const base: SlotContent = { prompt: slot.promptRule || '' };

  switch (slot.slotType) {
    case 'PASSAGE_MIXED':
      return {
        ...base,
        passageOrPoem:
          'Write or paste your prose reading passage here. Students will answer 2 short questions followed by 3 multiple choice questions based on this passage.',
        subQuestions: [
          { label: `${slot.qStart}.`, text: 'Short Answer Question 1...' },
          { label: `${slot.qStart + 1}.`, text: 'Short Answer Question 2...' },
          { label: `${slot.qStart + 2}.`, text: 'Multiple Choice Question 1...', options: ['Option A', 'Option B', 'Option C'] },
          { label: `${slot.qStart + 3}.`, text: 'Multiple Choice Question 2...', options: ['Option A', 'Option B', 'Option C'] },
          { label: `${slot.qStart + 4}.`, text: 'Multiple Choice Question 3...', options: ['Option A', 'Option B', 'Option C'] },
        ],
      };

    case 'POEM_MIXED':
      return {
        ...base,
        passageOrPoem:
          'Paste the poem stanza lines here...\nLine 2 of the stanza...\nLine 3 of the stanza...\nLine 4 of the stanza...',
        subQuestions: [
          { label: `${slot.qStart}.`, text: 'Question 1 on stanza...' },
          { label: `${slot.qStart + 1}.`, text: 'Question 2 on stanza...' },
          { label: `${slot.qStart + 2}.`, text: 'MCQ Question 3...', options: ['Option A', 'Option B', 'Option C'] },
          { label: `${slot.qStart + 3}.`, text: 'MCQ Question 4...', options: ['Option A', 'Option B', 'Option C'] },
          { label: `${slot.qStart + 4}.`, text: 'MCQ Question 5...', options: ['Option A', 'Option B', 'Option C'] },
        ],
      };

    case 'PASSAGE_MCQ':
      return {
        ...base,
        passageOrPoem: 'Paste your supplementary or unseen comprehension passage here...',
        subQuestions: Array.from({ length: Math.max(1, slot.subQuestionCount || 5) }, (_, idx) => ({
          label: `${slot.qStart + idx}.`,
          text: `MCQ Question ${idx + 1}...`,
          options: ['Option A', 'Option B', 'Option C'],
        })),
      };

    case 'CHART_DATA':
      return {
        ...base,
        chart: {
          kind: 'TREE',
          title: 'Classification / Structure Diagram',
          treeRoot: 'Main Topic',
          treeBranches: [
            { label: 'Category 1', children: ['Item A', 'Item B'] },
            { label: 'Category 2', children: ['Item C', 'Item D'] },
          ],
          items: [
            { label: 'Item A', value: 40 },
            { label: 'Item B', value: 35 },
            { label: 'Item C', value: 25 },
          ],
          tableHeaders: ['Category', 'Count'],
          tableRows: [
            ['Category A', '40'],
            ['Category B', '35'],
          ],
        },
        subQuestions: [
          { label: '(i)', text: 'What does the diagram/chart show?' },
          { label: '(ii)', text: 'How many main branches / categories are shown?' },
          { label: '(iii)', text: 'MCQ sub-question 3...', options: ['Option A', 'Option B', 'Option C'] },
          { label: '(iv)', text: 'MCQ sub-question 4...', options: ['Option A', 'Option B', 'Option C'] },
          { label: '(v)', text: 'MCQ sub-question 5...', options: ['Option A', 'Option B', 'Option C'] },
        ],
      };

    case 'JUMBLED_SENTENCES':
      return {
        ...base,
        passageOrPoem: 'Write or paste the short story / moral passage here...',
        jumbledSentences: [
          { label: 'a', text: 'First jumbled sentence...' },
          { label: 'b', text: 'Second jumbled sentence...' },
          { label: 'c', text: 'Third jumbled sentence...' },
          { label: 'd', text: 'Fourth jumbled sentence...' },
          { label: 'e', text: 'Fifth jumbled sentence...' },
        ],
      };

    case 'PARAGRAPH_EDIT_ABCD':
      return {
        ...base,
        passageOrPoem:
          'Write paragraph with underlined error markers like (a) __error1__ ... (b) __error2__ ... (c) __error3__ ... (d) __error4__.',
      };

    case 'WORD_BOX_SYNONYMS':
      return {
        ...base,
        wordBox: ['word1', 'word2', 'word3', 'word4', 'word5', 'word6'],
        passageOrPoem:
          'Write paragraph containing four underlined target words: (a) __target1__ ... (b) __target2__ ... (c) __target3__ ... (d) __target4__.',
      };

    case 'ANTONYMS_PARAGRAPH':
      return {
        ...base,
        passageOrPoem:
          'Write paragraph containing four underlined words for antonyms: (a) __word1__ ... (b) __word2__ ... (c) __word3__ ... (d) __word4__.',
      };

    case 'DICTIONARY_BOX':
      return {
        ...base,
        dictionaryEntry: {
          headword: 'resilience',
          pronunciation: '/rɪˈzɪl.i.əns/',
          partOfSpeech: 'noun',
          definitions: [
            'The ability of a substance or object to spring back into shape.',
            'The capacity to recover quickly from difficulties; toughness.',
          ],
          example: 'She showed remarkable resilience during the tough exams.',
        },
        subQuestions: [
          { label: '(i)', text: 'What is the part of speech of the word?' },
          { label: '(ii)', text: 'Write one meaning of the word from the entry.' },
        ],
      };

    case 'MATCH_HALF_MARKS':
      return {
        ...base,
        matchPairs: [
          { left: 'Item 1', right: 'Match B' },
          { left: 'Item 2', right: 'Match D' },
          { left: 'Item 3', right: 'Match A' },
          { left: 'Item 4', right: 'Match C' },
        ],
      };

    case 'CREATIVE_OR_CHOICE':
      return {
        ...base,
        choiceA: {
          heading: slot.choiceLabels?.[0] || 'A)',
          body: 'Write internal choice A prompt here...',
        },
        choiceB: {
          heading: slot.choiceLabels?.[1] || 'B)',
          body: 'Write internal choice B prompt here...',
          chart: { kind: 'NONE' },
        },
      };

    case 'PAIR_PREPOSITIONS':
    case 'PAIR_ARTICLES':
    case 'PAIR_USED_TO_WOULD':
    case 'PAIR_NOUN_MODIFIERS':
    case 'PAIR_WORD_FORMS':
    case 'PAIR_PREFIX_SUFFIX':
    case 'PAIR_MISSPELT_WORD':
    case 'PAIR_PHRASAL_IDIOM':
      return {
        ...base,
        subQuestions: [
          { label: 'a)', text: 'First sentence / item (a)...' },
          { label: 'b)', text: 'Second sentence / item (b)...' },
        ],
      };

    case 'OBJECTIVE_MIXED':
    case 'FILL_BLANKS':
    case 'VSA_SERIES':
    case 'SA_SERIES': {
      const count = Math.max(1, (slot.qEnd || slot.qStart || 1) - (slot.qStart || 1) + 1);
      return {
        ...base,
        subQuestions: Array.from({ length: count }, (_, idx) => ({
          label: `${(slot.qStart || 1) + idx}.`,
          text: `Question ${(slot.qStart || 1) + idx}...`,
        })),
      };
    }

    default:
      return {
        ...base,
        passageOrPoem: 'Write question prompt here...',
      };
  }
}

export function extractQuestionIntoSlotContent(q: any, slot: BlueprintSlot, existing?: SlotContent): SlotContent {
  const cur: SlotContent = existing ? JSON.parse(JSON.stringify(existing)) : createStarterSlotContent(slot);
  let opts: string[] = [];
  if (q.optionsJson) {
    try {
      const parsed = JSON.parse(q.optionsJson);
      if (Array.isArray(parsed)) opts = parsed;
    } catch {}
  }

  let mRows: { left: string; right: string }[] = [];
  if (q.matchRowsJson) {
    try {
      const parsed = JSON.parse(q.matchRowsJson);
      if (Array.isArray(parsed)) mRows = parsed;
    } catch {}
  }

  if (slot.slotType === 'MATCH_HALF_MARKS' && mRows.length > 0) {
    return { ...cur, matchPairs: mRows };
  }

  if (
    slot.slotType === 'PASSAGE_MIXED' ||
    slot.slotType === 'POEM_MIXED' ||
    slot.slotType === 'PASSAGE_MCQ' ||
    slot.slotType === 'JUMBLED_SENTENCES'
  ) {
    return {
      ...cur,
      passageOrPoem: q.passageText || cur.passageOrPoem || q.questionText,
      subQuestions: q.questionText
        ? [{ label: `${slot.qStart}.`, text: q.questionText, options: opts.length ? opts : undefined }, ...(cur.subQuestions || []).slice(1)]
        : cur.subQuestions,
    };
  }

  if (slot.slotType === 'CHART_DATA') {
    return {
      ...cur,
      chart: q.imageUrl ? { kind: 'IMAGE', imageUrl: q.imageUrl, title: cur.chart?.title } : cur.chart,
      passageOrPoem: q.passageText || cur.passageOrPoem,
    };
  }

  if (slot.slotType === 'CREATIVE_OR_CHOICE') {
    const emptyA = !cur.choiceA?.body || cur.choiceA.body.startsWith('Write internal choice A');
    if (emptyA) {
      return { ...cur, choiceA: { ...(cur.choiceA || {}), body: q.questionText } };
    }
    return { ...cur, choiceB: { ...(cur.choiceB || {}), body: q.questionText } };
  }

  if (Array.isArray(cur.subQuestions) && cur.subQuestions.length > 0) {
    const idx = cur.subQuestions.findIndex((sq) => sq.text.startsWith('Question ') || sq.text.startsWith('First ') || sq.text.startsWith('Second '));
    const targetIdx = idx >= 0 ? idx : 0;
    const updated = [...cur.subQuestions];
    updated[targetIdx] = {
      ...updated[targetIdx],
      text: q.questionText,
      options: opts.length ? opts : updated[targetIdx].options,
    };
    return { ...cur, subQuestions: updated };
  }

  return { ...cur, passageOrPoem: q.questionText };
}
