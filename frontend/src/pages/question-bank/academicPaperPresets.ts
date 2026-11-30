import type { PaperSection } from '../../components/QuestionBank/LiveLatexPreview';

export type SectionTypeId =
  | 'MCQ'
  | 'ASSERTION_REASON'
  | 'FILL_BLANKS'
  | 'MATCH'
  | 'VSA_2M'
  | 'SA_4M'
  | 'LA_8M'
  | 'DIAGRAM'
  | 'MIXED';

export interface SectionTypeMeta {
  id: SectionTypeId;
  label: string;
  shortLabel: string;
  defaultInstructions: string;
  defaultMarks: string;
  defaultCount: string;
  defaultLayout: '1-col' | '2-col';
  badgeClass: string;
  sampleSnippet: string;
}

export const SECTION_TYPE_META: Record<SectionTypeId, SectionTypeMeta> = {
  MCQ: {
    id: 'MCQ',
    label: 'Multiple Choice (MCQs)',
    shortLabel: 'MCQs',
    defaultInstructions: 'Choose the correct option. Each question carries 1 Mark.',
    defaultMarks: '1',
    defaultCount: '10',
    defaultLayout: '2-col',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    sampleSnippet:
      '1. Which of the following is a balanced chemical equation? [MARKS:1]\n(A) $H_2 + O_2 \\rightarrow H_2O$\n(B) $2H_2 + O_2 \\rightarrow 2H_2O$\n(C) $H_2 + 2O_2 \\rightarrow H_2O$\n(D) $2H_2 + 2O_2 \\rightarrow H_2O$',
  },
  ASSERTION_REASON: {
    id: 'ASSERTION_REASON',
    label: 'Assertion & Reason',
    shortLabel: 'A & R',
    defaultInstructions:
      'Read Assertion (A) and Reason (R) carefully and choose the correct option.',
    defaultMarks: '1',
    defaultCount: '4',
    defaultLayout: '1-col',
    badgeClass: 'bg-violet-50 text-violet-700 border-violet-200',
    sampleSnippet:
      '1. Assertion (A): Metals are good conductors of electricity.\nReason (R): Metals have free electrons in their valence shell. [MARKS:1]\n(A) Both A and R are true and R is the correct explanation of A.\n(B) Both A and R are true but R is not the correct explanation of A.\n(C) A is true but R is false.\n(D) A is false but R is true.',
  },
  FILL_BLANKS: {
    id: 'FILL_BLANKS',
    label: 'Fill in the Blanks',
    shortLabel: 'Blanks',
    defaultInstructions: 'Fill in the blanks with appropriate words or values.',
    defaultMarks: '1',
    defaultCount: '5',
    defaultLayout: '1-col',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    sampleSnippet:
      '1. The SI unit of electric current is _____ . [MARKS:1]\n\n2. Photosynthesis takes place in the _____ of plant cells. [MARKS:1]',
  },
  MATCH: {
    id: 'MATCH',
    label: 'Match the Following',
    shortLabel: 'Match',
    defaultInstructions: 'Match the items in Column A with those in Column B.',
    defaultMarks: '4',
    defaultCount: '1',
    defaultLayout: '1-col',
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
    sampleSnippet:
      '1. Match the following physical quantities with their SI units: [MARKS:4]\nColumn A | Column B\n(a) Force | (i) Watt\n(b) Work / Energy | (ii) Newton\n(c) Power | (iii) Pascal\n(d) Pressure | (iv) Joule',
  },
  VSA_2M: {
    id: 'VSA_2M',
    label: 'Very Short Answer (2M)',
    shortLabel: '2 Marks',
    defaultInstructions: 'Answer the following questions in 2–3 sentences.',
    defaultMarks: '2',
    defaultCount: '5',
    defaultLayout: '1-col',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    sampleSnippet:
      '1. Define Ohm’s law and write its mathematical formula. [MARKS:2]\n\n2. Why are convex mirrors used as rear-view mirrors in vehicles? [MARKS:2]',
  },
  SA_4M: {
    id: 'SA_4M',
    label: 'Short Answer (4M)',
    shortLabel: '4 Marks',
    defaultInstructions: 'Answer the following questions briefly. Support with equations/diagrams.',
    defaultMarks: '4',
    defaultCount: '5',
    defaultLayout: '1-col',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    sampleSnippet:
      '1. Explain the differences between aerobic and anaerobic respiration. [MARKS:4]\n\n2. (a) Derive the mirror formula for a concave mirror. [MARKS:4]\n[OR]\n(b) An object 4 cm tall is placed 25 cm in front of a convex lens of focal length 10 cm. Find position and nature of the image. [MARKS:4]',
  },
  LA_8M: {
    id: 'LA_8M',
    label: 'Long Answer / Essay (8M)',
    shortLabel: '8 Marks',
    defaultInstructions: 'Answer ALL questions. Internal choice is provided for each question.',
    defaultMarks: '8',
    defaultCount: '3',
    defaultLayout: '1-col',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    sampleSnippet:
      '1. (a) Explain the construction and working of an AC electric generator with a neat labelled diagram. [MARKS:8]\n[OR]\n(b) State and prove Pythagoras Theorem. Using it, find the length of diagonal of a rectangle of sides 6 cm and 8 cm. [MARKS:8]',
  },
  DIAGRAM: {
    id: 'DIAGRAM',
    label: 'Diagram / Case Study',
    shortLabel: 'Diagram',
    defaultInstructions: 'Observe the diagram / passage carefully and answer the questions below.',
    defaultMarks: '4',
    defaultCount: '2',
    defaultLayout: '1-col',
    badgeClass: 'bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200',
    sampleSnippet:
      '1. [DIAGRAM_NOTE: Paste or upload a neat labelled diagram here using Ctrl+V or Insert Image]\nObserve the given figure and answer the following:\n(i) Identify the labelled parts A and B. [MARKS:2]\n(ii) Write the main function of part A. [MARKS:2]',
  },
  MIXED: {
    id: 'MIXED',
    label: 'Mixed / Custom Section',
    shortLabel: 'Custom',
    defaultInstructions: 'Answer the following questions as directed.',
    defaultMarks: '2',
    defaultCount: '5',
    defaultLayout: '1-col',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300',
    sampleSnippet: '1. Write your custom question here. [MARKS:2]',
  },
};

export interface BlueprintStarter {
  id: string;
  name: string;
  badge: string;
  examName: string;
  maxMarks: string;
  time: string;
  instructions: string;
  sections: PaperSection[];
}

export const BLUEPRINT_STARTERS: BlueprintStarter[] = [
  {
    id: 'board-80m',
    name: '80 Marks Board / Academic Mixed',
    badge: '80M Full',
    examName: 'SUMMATIVE ASSESSMENT EXAMINATION',
    maxMarks: '80',
    time: '3 Hours',
    instructions:
      'All questions are compulsory unless internal choice is mentioned.\nMarks allotted to each question/section are indicated on the right.\nDraw neat and labelled diagrams wherever necessary.',
    sections: [
      {
        id: 'sec-a',
        name: 'SECTION - A (MULTIPLE CHOICE QUESTIONS)',
        sectionType: 'MCQ',
        instructions: 'Choose the correct option. Each question carries 1 Mark.',
        totalQuestions: '16',
        attemptCount: '16',
        marksPerQuestion: '1',
        layout: '2-col',
        numberingMode: 'restart',
        marksMode: 'uniform',
        content:
          '1. Solve for $x$: $3x - 7 = 14$\n(A) 5\n(B) 7\n(C) 9\n(D) 21\n\n2. The SI unit of force is:\n(A) Joule\n(B) Watt\n(C) Newton\n(D) Pascal',
      },
      {
        id: 'sec-b',
        name: 'SECTION - B (ASSERTION & REASON)',
        sectionType: 'ASSERTION_REASON',
        instructions: 'Read Assertion (A) and Reason (R) carefully and choose the correct option.',
        totalQuestions: '4',
        attemptCount: '4',
        marksPerQuestion: '1',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'uniform',
        content:
          '17. Assertion (A): Pure water is a poor conductor of electricity.\nReason (R): Pure water lacks free ions to conduct electric charge.\n(A) Both A and R are true and R is the correct explanation of A.\n(B) Both A and R are true but R is not the correct explanation of A.\n(C) A is true but R is false.\n(D) A is false but R is true.',
      },
      {
        id: 'sec-c',
        name: 'SECTION - C (FILL IN THE BLANKS)',
        sectionType: 'FILL_BLANKS',
        instructions: 'Fill in the blanks with suitable terms. Each carries 1 Mark.',
        totalQuestions: '4',
        attemptCount: '4',
        marksPerQuestion: '1',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'uniform',
        content:
          '21. The chemical formula of common salt is _____ .\n\n22. A polygon with 8 sides is called an _____ .',
      },
      {
        id: 'sec-d',
        name: 'SECTION - D (VERY SHORT ANSWER — 2 MARKS)',
        sectionType: 'VSA_2M',
        instructions: 'Answer all the following questions in 2–3 sentences.',
        totalQuestions: '6',
        attemptCount: '6',
        marksPerQuestion: '2',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'uniform',
        content:
          '25. Define photosynthesis and write its balanced chemical equation. [MARKS:2]\n\n26. Find the roots of the quadratic equation $x^2 - 5x + 6 = 0$. [MARKS:2]',
      },
      {
        id: 'sec-e',
        name: 'SECTION - E (SHORT ANSWER & DIAGRAMS — 4 MARKS)',
        sectionType: 'SA_4M',
        instructions: 'Answer any FIVE (5) of the following six questions.',
        totalQuestions: '6',
        attemptCount: '5',
        marksPerQuestion: '4',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'uniform',
        content:
          '31. [DIAGRAM_NOTE: Paste or upload your labelled diagram here]\nObserve the diagram and answer:\n(i) Name parts A and B. [MARKS:2]\n(ii) State the function of part A. [MARKS:2]\n\n32. Match the following:\nColumn A | Column B\n(a) Ammeter | (i) Potential Difference\n(b) Voltmeter | (ii) Electric Current\n(c) Ohmmeter | (iii) Electric Charge\n(d) Coulomb | (iv) Resistance [MARKS:4]',
      },
      {
        id: 'sec-f',
        name: 'SECTION - F (LONG ANSWER / ESSAY — 8 MARKS)',
        sectionType: 'LA_8M',
        instructions: 'Answer ALL questions. Internal choice (OR) is given in each question.',
        totalQuestions: '3',
        attemptCount: '3',
        marksPerQuestion: '8',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'uniform',
        content:
          '37. (a) State and prove the Basic Proportionality Theorem (Thales Theorem). [MARKS:8]\n[OR]\n(b) Explain the human respiratory system with a neat labelled diagram and describe the mechanism of breathing. [MARKS:8]',
      },
    ],
  },
  {
    id: 'sa-50m',
    name: '50 Marks Formative / Mid-Term',
    badge: '50M',
    examName: 'MID-TERM EXAMINATION',
    maxMarks: '50',
    time: '2 Hours',
    instructions: 'Answer all sections carefully.\nWrite neat and legible answers.',
    sections: [
      {
        id: 'sec-50-a',
        name: 'SECTION - I (MCQs & BLANKS)',
        sectionType: 'MCQ',
        instructions: 'Answer ALL questions. Each carries 1 Mark.',
        totalQuestions: '10',
        attemptCount: '10',
        marksPerQuestion: '1',
        layout: '2-col',
        numberingMode: 'restart',
        marksMode: 'uniform',
        content:
          '1. What is the value of $\\sqrt{144}$?\n(A) 10\n(B) 11\n(C) 12\n(D) 14\n\n2. The boiling point of pure water at sea level is _____ °C.',
      },
      {
        id: 'sec-50-b',
        name: 'SECTION - II (VERY SHORT ANSWER)',
        sectionType: 'VSA_2M',
        instructions: 'Answer any SIX (6) questions.',
        totalQuestions: '7',
        attemptCount: '6',
        marksPerQuestion: '2',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'uniform',
        content: '11. Define acceleration and write its SI unit. [MARKS:2]',
      },
      {
        id: 'sec-50-c',
        name: 'SECTION - III (SHORT ANSWER)',
        sectionType: 'SA_4M',
        instructions: 'Answer all FIVE (5) questions.',
        totalQuestions: '5',
        attemptCount: '5',
        marksPerQuestion: '4',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'uniform',
        content: '18. Explain Newton’s three laws of motion with examples. [MARKS:4]',
      },
      {
        id: 'sec-50-d',
        name: 'SECTION - IV (LONG ANSWER)',
        sectionType: 'LA_8M',
        instructions: 'Answer ONE question (Internal choice provided).',
        totalQuestions: '1',
        attemptCount: '1',
        marksPerQuestion: '8',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'uniform',
        content:
          '23. (a) Explain the structure and working of the human heart with a diagram. [MARKS:8]\n[OR]\n(b) Derive the three equations of uniformly accelerated motion graphically. [MARKS:8]',
      },
    ],
  },
  {
    id: 'unit-40m',
    name: '40 Marks Unit / Slip Test',
    badge: '40M',
    examName: 'UNIT ASSESSMENT TEST',
    maxMarks: '40',
    time: '90 Mins',
    instructions: 'Answer all questions cleanly.',
    sections: [
      {
        id: 'sec-40-a',
        name: 'SECTION - A (OBJECTIVE & A&R)',
        sectionType: 'MIXED',
        instructions: 'Answer all 10 objective questions.',
        totalQuestions: '10',
        attemptCount: '10',
        marksPerQuestion: '1',
        layout: '1-col',
        numberingMode: 'restart',
        marksMode: 'uniform',
        content:
          '1. Assertion (A): Sound needs a medium to travel.\nReason (R): Sound waves are mechanical longitudinal waves.\n(A) Both A and R are true and R is the correct explanation of A.\n(B) Both A and R are true but R is not the correct explanation of A.\n(C) A is true but R is false.\n(D) A is false but R is true.',
      },
      {
        id: 'sec-40-b',
        name: 'SECTION - B (2 MARKS)',
        sectionType: 'VSA_2M',
        instructions: 'Answer all 5 questions.',
        totalQuestions: '5',
        attemptCount: '5',
        marksPerQuestion: '2',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'uniform',
        content: '11. Write two differences between speed and velocity. [MARKS:2]',
      },
      {
        id: 'sec-40-c',
        name: 'SECTION - C (4 MARKS)',
        sectionType: 'SA_4M',
        instructions: 'Answer any THREE (3) out of 4 questions.',
        totalQuestions: '4',
        attemptCount: '3',
        marksPerQuestion: '4',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'uniform',
        content: '16. State Archimedes’ principle and mention two applications. [MARKS:4]',
      },
      {
        id: 'sec-40-d',
        name: 'SECTION - D (8 MARKS)',
        sectionType: 'LA_8M',
        instructions: 'Answer ONE question.',
        totalQuestions: '1',
        attemptCount: '1',
        marksPerQuestion: '8',
        layout: '1-col',
        numberingMode: 'continue',
        marksMode: 'uniform',
        content: '20. (a) Derive expression for kinetic energy. [MARKS:8]\n[OR]\n(b) Explain electromagnetic induction with an activity. [MARKS:8]',
      },
    ],
  },
  {
    id: 'navodaya-100m',
    name: 'Navodaya Grand Test (100M)',
    badge: 'Navodaya',
    examName: 'NAVODAYA GRAND TEST',
    maxMarks: '100',
    time: '75 Mins',
    instructions:
      'Answer all questions.\nEach question carries equal marks.\nRead questions carefully before answering.',
    sections: [
      {
        id: 'sec-nav-1',
        name: 'SECTION - I',
        sectionType: 'MCQ',
        instructions: 'Note: (i) Answer ALL the following questions.\n(ii) Each question carries 1 Mark.',
        totalQuestions: '20',
        attemptCount: '20',
        marksPerQuestion: '1',
        layout: '2-col',
        numberingMode: 'restart',
        marksMode: 'uniform',
        content:
          '1. What is 25% of 200?\n(A) 25\n(B) 50\n(C) 75\n(D) 100\n\n2. The perimeter of a rectangle is 40 cm. If its length is 12 cm, what is its breadth?\n(A) 8 cm\n(B) 10 cm\n(C) 12 cm\n(D) 16 cm',
      },
    ],
  },
  {
    id: 'blank-custom',
    name: 'Blank Custom Paper (Start Empty)',
    badge: 'Custom',
    examName: 'SCHOOL EXAMINATION',
    maxMarks: '80',
    time: '3 Hours',
    instructions: 'Answer all questions.',
    sections: [
      {
        id: 'sec-blank-1',
        name: 'SECTION - I',
        sectionType: 'MIXED',
        instructions: 'Answer ALL questions.',
        totalQuestions: '5',
        attemptCount: '5',
        marksPerQuestion: '2',
        layout: '1-col',
        numberingMode: 'restart',
        marksMode: 'uniform',
        content: '',
      },
    ],
  },
];

export const QUESTION_SNIPPETS: Record<string, { label: string; snippet: string }> = {
  MCQ: {
    label: '+ MCQ',
    snippet:
      '1. Question text here?\n(A) Option 1\n(B) Option 2\n(C) Option 3\n(D) Option 4 [MARKS:1]',
  },
  ASSERTION_REASON: {
    label: '+ Assertion-Reason',
    snippet:
      '1. Assertion (A): Write assertion statement here.\nReason (R): Write reason statement here. [MARKS:1]\n(A) Both A and R are true and R is the correct explanation of A.\n(B) Both A and R are true but R is not the correct explanation of A.\n(C) A is true but R is false.\n(D) A is false but R is true.',
  },
  FILL_BLANKS: {
    label: '+ Blank (___)',
    snippet: '1. The process of _____ takes place in _____ . [MARKS:1]',
  },
  VSA_2M: {
    label: '+ 2M Q',
    snippet: '1. Define / Explain briefly in 2–3 sentences. [MARKS:2]',
  },
  SA_4M: {
    label: '+ 4M Q',
    snippet: '1. Explain in detail with suitable examples/equations. [MARKS:4]',
  },
  LA_8M_OR: {
    label: '+ 8M (OR)',
    snippet:
      '1. (a) Detailed essay / derivation question here. [MARKS:8]\n[OR]\n(b) Alternative essay question here. [MARKS:8]',
  },
  OR_LINE: {
    label: '+ [OR]',
    snippet: '[OR]',
  },
  MATCH: {
    label: '+ Match Table',
    snippet:
      '1. Match the following: [MARKS:4]\nColumn A | Column B\n(a) Item 1 | (i) Match 1\n(b) Item 2 | (ii) Match 2\n(c) Item 3 | (iii) Match 3\n(d) Item 4 | (iv) Match 4',
  },
  DIAGRAM: {
    label: '+ Diagram Q',
    snippet:
      '1. [DIAGRAM_NOTE: Paste diagram via Ctrl+V or click Insert Diagram]\nStudy the diagram carefully and answer:\n(i) Question 1 [MARKS:2]\n(ii) Question 2 [MARKS:2]',
  },
};

export function calculateSectionMarks(section: PaperSection): number {
  if (section.marksMode === 'none') return 0;
  if (section.marksMode === 'per-question') {
    const matches = Array.from((section.content || '').matchAll(/\[MARKS:\s*(\d+(?:\.\d+)?)\]/gi));
    return matches.reduce((sum, m) => sum + Number(m[1] || 0), 0);
  }
  const count = Number(section.attemptCount || section.totalQuestions || 0);
  const mpq = Number(section.marksPerQuestion || 0);
  if (Number.isNaN(count) || Number.isNaN(mpq) || count <= 0 || mpq <= 0) return 0;
  return count * mpq;
}

export function calculatePaperTotalMarks(sections: PaperSection[]): number {
  return sections.reduce((total, sec) => total + calculateSectionMarks(sec), 0);
}
