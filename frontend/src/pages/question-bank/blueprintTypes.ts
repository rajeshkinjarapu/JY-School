export interface BlueprintSlot {
  id: string;
  qStart: number;
  qEnd: number;
  title: string;
  slotType: string;
  questionTypeFilter: string;
  subQuestionCount: number;
  marksPerSubQ: number;
  totalMarks: number;
  marksLabel: string;
  hasInternalChoice?: boolean;
  choiceLabels?: [string, string];
  promptRule: string;
  formatHint?: string;
}

export interface BlueprintSection {
  id: string;
  name: string;
  subtitle?: string;
  sectionNote?: string;
  totalMarks: number;
  slots: BlueprintSlot[];
}

export interface BlueprintHeaderConfig {
  headerStyle?: 'BOARD_SSC' | 'SCHOOL_HEADER';
  examHeading?: string;
  paperTitle?: string;
  classDisplay?: string;
  timeDisplay?: string;
  maxMarksDisplay?: string;
  partLabel?: string;
}

export interface AcademicPaperTemplateItem {
  id: string;
  name: string;
  description?: string | null;
  className: string;
  subjectName: string;
  boardType: string;
  examType: string;
  totalMarks: number;
  durationMinutes: number;
  durationLabel: string;
  instructions?: string | null;
  headerConfigJson?: string;
  blueprintJson?: string;
  headerConfig: BlueprintHeaderConfig;
  sections: BlueprintSection[];
  isBuiltIn: boolean;
  isDefault: boolean;
  createdById?: string | null;
  createdByName?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export const BOARD_TYPE_META: Record<string, { label: string; badgeClass: string; stripClass: string }> = {
  AP_SSC: {
    label: 'AP SSC Board Model',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    stripClass: 'from-indigo-600 to-blue-600',
  },
  CBSE: {
    label: 'CBSE Pattern',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    stripClass: 'from-emerald-600 to-teal-600',
  },
  TELANGANA_SSC: {
    label: 'TS SSC Pattern',
    badgeClass: 'bg-cyan-50 text-cyan-700 border-cyan-200',
    stripClass: 'from-cyan-600 to-sky-600',
  },
  SCHOOL_CUSTOM: {
    label: 'School Custom Blueprint',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
    stripClass: 'from-violet-600 to-fuchsia-600',
  },
};

export const SLOT_TYPE_OPTIONS: { value: string; label: string; defaultQuestionFilter: string }[] = [
  { value: 'PASSAGE_MIXED', label: 'Prose Passage (SAQ + MCQ)', defaultQuestionFilter: 'PASSAGE' },
  { value: 'POEM_MIXED', label: 'Poem Stanza (VSAQ + MCQ)', defaultQuestionFilter: 'PASSAGE' },
  { value: 'PASSAGE_MCQ', label: 'Passage (All MCQs)', defaultQuestionFilter: 'PASSAGE' },
  { value: 'CHART_DATA', label: 'Tree / Bar / Pie Chart + 5 Qs', defaultQuestionFilter: 'DIAGRAM' },
  { value: 'JUMBLED_SENTENCES', label: 'Passage + Jumbled Sentences (a-e)', defaultQuestionFilter: 'PASSAGE' },
  { value: 'COMBINE_SENTENCE', label: 'Combining Sentences (Relative Pronouns)', defaultQuestionFilter: 'VSA_2M' },
  { value: 'PASSIVE_VOICE', label: 'Passive Voice Transformation', defaultQuestionFilter: 'VSA_2M' },
  { value: 'REPORTED_SPEECH', label: 'Reported Speech Transformation', defaultQuestionFilter: 'VSA_2M' },
  { value: 'PAIR_PREPOSITIONS', label: 'Prepositions Pair (a & b)', defaultQuestionFilter: 'FILL_BLANKS' },
  { value: 'PARAGRAPH_EDIT_ABCD', label: 'Passage Editing (a-d Errors)', defaultQuestionFilter: 'DESCRIPTIVE' },
  { value: 'PAIR_ARTICLES', label: 'Articles Pair (a / an / the)', defaultQuestionFilter: 'FILL_BLANKS' },
  { value: 'PAIR_USED_TO_WOULD', label: 'Used to / Would Rewriting', defaultQuestionFilter: 'VSA_2M' },
  { value: 'PAIR_NOUN_MODIFIERS', label: 'Noun Modifiers Pair', defaultQuestionFilter: 'VSA_2M' },
  { value: 'ADVICE_SUGGESTION', label: 'Giving Advice (Situation)', defaultQuestionFilter: 'VSA_2M' },
  { value: 'WORD_BOX_SYNONYMS', label: 'Synonyms with Word Box (a-d)', defaultQuestionFilter: 'FILL_BLANKS' },
  { value: 'ANTONYMS_PARAGRAPH', label: 'Antonyms from Paragraph (a-d)', defaultQuestionFilter: 'FILL_BLANKS' },
  { value: 'PAIR_WORD_FORMS', label: 'Right Form of Words (a & b)', defaultQuestionFilter: 'FILL_BLANKS' },
  { value: 'PAIR_PREFIX_SUFFIX', label: 'Prefixes & Suffixes (a & b)', defaultQuestionFilter: 'FILL_BLANKS' },
  { value: 'PAIR_MISSPELT_WORD', label: 'Wrongly Spelt Word (a & b)', defaultQuestionFilter: 'ONE_WORD' },
  { value: 'DICTIONARY_BOX', label: 'Dictionary Entry Box + Qs', defaultQuestionFilter: 'PASSAGE' },
  { value: 'PAIR_PHRASAL_IDIOM', label: 'Phrasal Verb & Idiom (Own Sentences)', defaultQuestionFilter: 'VSA_2M' },
  { value: 'MATCH_HALF_MARKS', label: 'Match Part-A & Part-B', defaultQuestionFilter: 'MATCH' },
  { value: 'CREATIVE_OR_CHOICE', label: 'Long / Creative Writing (A OR B Choice)', defaultQuestionFilter: 'LA_8M' },
  { value: 'OBJECTIVE_MIXED', label: 'Objective Series (MCQs / 1-Line)', defaultQuestionFilter: 'MCQ' },
  { value: 'FILL_BLANKS', label: 'Fill in the Blanks Series', defaultQuestionFilter: 'FILL_BLANKS' },
  { value: 'VSA_SERIES', label: 'Very Short Answer Series (2M)', defaultQuestionFilter: 'VSA_2M' },
  { value: 'SA_SERIES', label: 'Short Answer Series (4M)', defaultQuestionFilter: 'SA_4M' },
  { value: 'LA_SINGLE', label: 'Descriptive / Long Essay Question', defaultQuestionFilter: 'LA_8M' },
];

export const slotTypeLabel = (slotType: string): string =>
  SLOT_TYPE_OPTIONS.find((o) => o.value === slotType)?.label || slotType.replace(/_/g, ' ');

export const formatSlotRange = (slot: BlueprintSlot): string => {
  if (!slot.qStart) return 'Q';
  if (!slot.qEnd || slot.qEnd === slot.qStart) return `Q.${slot.qStart}`;
  return `Q.${slot.qStart}-${slot.qEnd}`;
};

export const computeTemplateQuestionSpan = (sections: BlueprintSection[]): number => {
  let maxQ = 0;
  let countSum = 0;
  sections.forEach((sec) => {
    (sec.slots || []).forEach((sl) => {
      if (sl.qEnd && sl.qEnd > maxQ) maxQ = sl.qEnd;
      countSum += Math.max(1, (sl.qEnd || sl.qStart || 1) - (sl.qStart || 1) + 1);
    });
  });
  return maxQ > 0 ? maxQ : countSum;
};

export const computeSectionMarks = (sec: BlueprintSection): number => {
  const sum = (sec.slots || []).reduce((acc, s) => acc + (Number(s.totalMarks) || 0), 0);
  return sum > 0 ? sum : Number(sec.totalMarks) || 0;
};

export const computeTemplateMarks = (sections: BlueprintSection[]): number =>
  sections.reduce((acc, sec) => acc + computeSectionMarks(sec), 0);
