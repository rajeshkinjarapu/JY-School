import { Request, Response } from 'express';
import { prisma, getCurrentDbKey } from '../utils/prisma';
import { generateQuizQuestions, parseRawExamTextToMCQs } from '../utils/gemini';

// ==========================================
// SAMPLE QUESTIONS REPOSITORY (NTA / EDURACLE PATTERNS)
// ==========================================
const SAMPLE_JEE_QUESTIONS = [
  {
    questionText: 'A particle moves along the x-axis such that its position is given by $x(t) = 3t^3 - 6t^2 + 4t$. The acceleration of the particle at the instant when its velocity is zero is:',
    options: ['12 m/s²', '6 m/s²', '0 m/s²', '18 m/s²'],
    correctAnswer: '6 m/s²',
    marks: 4,
    chapterName: 'Physics: Kinematics & Motion',
    difficulty: 'MEDIUM',
  },
  {
    questionText: 'A block of mass $m = 2\\text{ kg}$ is resting on a rough horizontal surface with coefficient of friction $\\mu = 0.4$. A horizontal force of $F = 6\\text{ N}$ is applied. The frictional force acting on the block is ($g = 10\\text{ m/s}^2$):',
    options: ['6 N', '8 N', '2 N', '0 N'],
    correctAnswer: '6 N',
    marks: 4,
    chapterName: "Physics: Newton's Laws & Friction",
    difficulty: 'EASY',
  },
  {
    questionText: 'Two point charges $+q$ and $-q$ are placed at a distance $2a$ apart. The electric potential at the midpoint of the line joining the two charges is:',
    options: ['0', '\\frac{1}{4\\pi\\varepsilon_0}\\frac{q}{a}', '\\frac{1}{4\\pi\\varepsilon_0}\\frac{2q}{a}', '\\frac{1}{4\\pi\\varepsilon_0}\\frac{q}{a^2}'],
    correctAnswer: '0',
    marks: 4,
    chapterName: 'Physics: Electrostatics & Potential',
    difficulty: 'EASY',
  },
  {
    questionText: 'The oxidation state of Chromium in Potassium Dichromate ($\\text{K}_2\\text{Cr}_2\\text{O}_7$) is:',
    options: ['+6', '+3', '+4', '+2'],
    correctAnswer: '+6',
    marks: 4,
    chapterName: 'Chemistry: Redox Reactions',
    difficulty: 'EASY',
  },
  {
    questionText: 'Which of the following molecules has a permanent non-zero dipole moment ($\mu \\neq 0$)?',
    options: ['\\text{NH}_3', '\\text{BF}_3', '\\text{CO}_2', '\\text{CCl}_4'],
    correctAnswer: '\\text{NH}_3',
    marks: 4,
    chapterName: 'Chemistry: Chemical Bonding & Molecular Structure',
    difficulty: 'MEDIUM',
  },
  {
    questionText: 'According to IUPAC nomenclature, the correct name for the compound $\\text{CH}_3-\\text{CH}(\\text{CH}_3)-\\text{CHO}$ is:',
    options: ['2-Methylpropanal', 'Isobutyraldehyde', '2-Methylpropan-1-one', 'Butanal'],
    correctAnswer: '2-Methylpropanal',
    marks: 4,
    chapterName: 'Chemistry: Organic Aldehydes & Ketones',
    difficulty: 'MEDIUM',
  },
  {
    questionText: 'The value of the definite integral $\\int_{0}^{\\pi/2} \\frac{\\sqrt{\\sin x}}{\\sqrt{\\sin x} + \\sqrt{\\cos x}} \\, dx$ is equal to:',
    options: ['\\frac{\\pi}{4}', '\\frac{\\pi}{2}', '\\pi', '0'],
    correctAnswer: '\\frac{\\pi}{4}',
    marks: 4,
    chapterName: 'Mathematics: Definite Integrals',
    difficulty: 'MEDIUM',
  },
  {
    questionText: 'If the matrix $A = \\begin{pmatrix} 2 & k \\\\ 4 & 6 \\end{pmatrix}$ is singular (non-invertible), then the value of $k$ is:',
    options: ['3', '4', '2', '0'],
    correctAnswer: '3',
    marks: 4,
    chapterName: 'Mathematics: Matrices & Determinants',
    difficulty: 'EASY',
  },
  {
    questionText: 'The length of the latus rectum of the parabola $y^2 = 16x$ is:',
    options: ['16', '4', '8', '32'],
    correctAnswer: '16',
    marks: 4,
    chapterName: 'Mathematics: Coordinate Geometry & Conics',
    difficulty: 'EASY',
  },
  {
    questionText: 'The number of terms in the algebraic expansion of $(2x + 3y)^{10}$ is equal to:',
    options: ['11', '10', '12', '9'],
    correctAnswer: '11',
    marks: 4,
    chapterName: 'Mathematics: Binomial Theorem',
    difficulty: 'EASY',
  }
];

const SAMPLE_NEET_QUESTIONS = [
  {
    questionText: 'The site of cellular respiration and ATP synthesis in aerobic eukaryotic organisms is:',
    options: ['Mitochondria', 'Chloroplast', 'Endoplasmic Reticulum', 'Golgi Apparatus'],
    correctAnswer: 'Mitochondria',
    marks: 4,
    chapterName: 'Biology: Cell Biology',
    difficulty: 'EASY',
  },
  {
    questionText: 'In DNA double helix structure, Adenine (A) always pairs with Thymine (T) through:',
    options: ['Two Hydrogen bonds', 'Three Hydrogen bonds', 'Phosphodiester bond', 'Glycosidic bond'],
    correctAnswer: 'Two Hydrogen bonds',
    marks: 4,
    chapterName: 'Biology: Molecular Basis of Inheritance',
    difficulty: 'EASY',
  },
  {
    questionText: 'The functional and structural filtration unit of the human mammalian kidney is:',
    options: ['Nephron', 'Neuron', 'Glomerulus', 'Ureter'],
    correctAnswer: 'Nephron',
    marks: 4,
    chapterName: 'Biology: Excretory Products & Elimination',
    difficulty: 'EASY',
  },
  {
    questionText: 'What is the SI unit of Magnetic Flux?',
    options: ['Weber (Wb)', 'Tesla (T)', 'Henry (H)', 'Gauss (G)'],
    correctAnswer: 'Weber (Wb)',
    marks: 4,
    chapterName: 'Physics: Magnetism & Matter',
    difficulty: 'MEDIUM',
  },
  {
    questionText: 'Which vitamin is essential for the normal process of human blood clotting?',
    options: ['Vitamin K', 'Vitamin A', 'Vitamin C', 'Vitamin D'],
    correctAnswer: 'Vitamin K',
    marks: 4,
    chapterName: 'Biology: Body Fluids & Circulation',
    difficulty: 'EASY',
  }
];

// Helper to ensure database tables & extended exam columns exist in PostgreSQL (per tenant DB)
const ensuredCompExamDbs = new Set<string>();
async function ensureTablesExist() {
  const dbKey = getCurrentDbKey();
  if (ensuredCompExamDbs.has(dbKey)) return;
  const statements = [
    `CREATE TABLE IF NOT EXISTS "CompetitiveExam" (
      "id" TEXT PRIMARY KEY,
      "title" TEXT NOT NULL,
      "classId" TEXT NOT NULL,
      "subjectId" TEXT NOT NULL,
      "teacherId" TEXT,
      "duration" INTEGER NOT NULL DEFAULT 180,
      "startTime" TIMESTAMP(3) NOT NULL,
      "endTime" TIMESTAMP(3) NOT NULL,
      "totalMarks" DOUBLE PRECISION NOT NULL DEFAULT 300,
      "passMarks" DOUBLE PRECISION NOT NULL DEFAULT 100,
      "negativeMarks" DOUBLE PRECISION NOT NULL DEFAULT 1,
      "isPublished" BOOLEAN NOT NULL DEFAULT true,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`,
    `ALTER TABLE "CompetitiveExam" ADD COLUMN IF NOT EXISTS "pattern" TEXT DEFAULT 'CUSTOM'`,
    `ALTER TABLE "CompetitiveExam" ADD COLUMN IF NOT EXISTS "sectionsJson" TEXT`,
    `ALTER TABLE "CompetitiveExam" ADD COLUMN IF NOT EXISTS "marksPerQuestion" DOUBLE PRECISION DEFAULT 4`,
    `ALTER TABLE "CompetitiveExam" ADD COLUMN IF NOT EXISTS "targetClassNames" TEXT`,
    `ALTER TABLE "CompetitiveExam" ADD COLUMN IF NOT EXISTS "targetClassIds" TEXT`,
    `ALTER TABLE "CompetitiveExam" ADD COLUMN IF NOT EXISTS "allowRetake" BOOLEAN DEFAULT true`,
    `ALTER TABLE "CompetitiveExam" ADD COLUMN IF NOT EXISTS "shuffleQuestions" BOOLEAN DEFAULT false`,
    `ALTER TABLE "CompetitiveExam" ADD COLUMN IF NOT EXISTS "resultsPublished" BOOLEAN DEFAULT false`,
    `ALTER TABLE "CompetitiveExam" ADD COLUMN IF NOT EXISTS "answerKeyPublished" BOOLEAN DEFAULT true`,
    `ALTER TABLE "CompetitiveExam" ADD COLUMN IF NOT EXISTS "strictLockMode" BOOLEAN DEFAULT false`,
    `ALTER TABLE "CompetitiveExam" ADD COLUMN IF NOT EXISTS "targetMode" TEXT DEFAULT 'CLASS'`,
    `ALTER TABLE "CompetitiveExam" ADD COLUMN IF NOT EXISTS "targetStudentIds" TEXT`,
    `CREATE TABLE IF NOT EXISTS "CompetitiveExamQuestion" (
      "id" TEXT PRIMARY KEY,
      "competitiveExamId" TEXT NOT NULL,
      "masterQuestionId" TEXT,
      "questionText" TEXT NOT NULL,
      "questionType" TEXT NOT NULL DEFAULT 'MCQ',
      "imageUrl" TEXT,
      "options" TEXT,
      "correctAnswer" TEXT NOT NULL,
      "marks" DOUBLE PRECISION NOT NULL DEFAULT 4,
      "chapterName" TEXT,
      "difficulty" TEXT NOT NULL DEFAULT 'MEDIUM',
      "explanation" TEXT
    )`,
    `ALTER TABLE "CompetitiveExamQuestion" ADD COLUMN IF NOT EXISTS "masterQuestionId" TEXT`,
    `ALTER TABLE "CompetitiveExamQuestion" ADD COLUMN IF NOT EXISTS "explanation" TEXT`,
    `CREATE TABLE IF NOT EXISTS "CompetitiveExamSubmission" (
      "id" TEXT PRIMARY KEY,
      "competitiveExamId" TEXT NOT NULL,
      "studentId" TEXT NOT NULL,
      "marksObtained" DOUBLE PRECISION NOT NULL,
      "totalTimeTaken" INTEGER NOT NULL DEFAULT 0,
      "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "CompetitiveExamSubmission_competitiveExamId_studentId_key" UNIQUE ("competitiveExamId", "studentId")
    )`,
    `CREATE TABLE IF NOT EXISTS "CompetitiveExamResponse" (
      "id" TEXT PRIMARY KEY,
      "submissionId" TEXT NOT NULL,
      "questionId" TEXT NOT NULL,
      "selectedOption" TEXT,
      "isCorrect" BOOLEAN NOT NULL,
      "timeTakenSeconds" INTEGER NOT NULL DEFAULT 0,
      CONSTRAINT "CompetitiveExamResponse_submissionId_questionId_key" UNIQUE ("submissionId", "questionId")
    )`,
    `CREATE TABLE IF NOT EXISTS "CompetitiveExamSession" (
      "id" TEXT PRIMARY KEY,
      "competitiveExamId" TEXT NOT NULL,
      "studentId" TEXT NOT NULL,
      "answersJson" TEXT,
      "remainingSeconds" INTEGER,
      "warnings" INTEGER NOT NULL DEFAULT 0,
      "currentQuestionIndex" INTEGER NOT NULL DEFAULT 0,
      "status" TEXT NOT NULL DEFAULT 'ACTIVE',
      "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "lastHeartbeat" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      CONSTRAINT "CompetitiveExamSession_exam_student_key" UNIQUE ("competitiveExamId", "studentId")
    )`,
    `ALTER TABLE "CompetitiveExamSession" ADD COLUMN IF NOT EXISTS "proctorLogsJson" TEXT`,
    `ALTER TABLE "CompetitiveExamSession" ADD COLUMN IF NOT EXISTS "lockReason" TEXT`,
  ];
  for (const stmt of statements) {
    await prisma.$executeRawUnsafe(stmt).catch(() => {});
  }
  ensuredCompExamDbs.add(dbKey);
}

// Helper: Match student's chosen answer against both exact text and letter keys (A/B/C/D)
function isAnswerMatch(correctRaw: string, chosenRaw: string | null, rawOptions: any): boolean {
  if (!chosenRaw) return false;
  const chosen = String(chosenRaw).trim();
  const correct = String(correctRaw || '').trim();
  if (!chosen || !correct) return false;
  if (chosen === correct || chosen.toLowerCase() === correct.toLowerCase()) return true;

  let opts: string[] = [];
  if (Array.isArray(rawOptions)) {
    opts = rawOptions.map((o) => String(o ?? '').trim());
  } else if (typeof rawOptions === 'string') {
    try {
      const parsed = JSON.parse(rawOptions);
      if (Array.isArray(parsed)) opts = parsed.map((o) => String(o ?? '').trim());
    } catch {
      opts = [];
    }
  }

  const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
  const correctUpper = correct.toUpperCase();
  const chosenUpper = chosen.toUpperCase();

  // Case 1: Correct key is a letter (e.g., "B") and chosen is the option text
  const letterIdx = letters.indexOf(correctUpper);
  if (letterIdx >= 0 && opts[letterIdx]) {
    if (opts[letterIdx] === chosen || opts[letterIdx].toLowerCase() === chosen.toLowerCase()) {
      return true;
    }
  }

  // Case 2: Chosen is a letter (e.g., "B") and correct key is full text
  const chosenIdx = letters.indexOf(chosenUpper);
  if (chosenIdx >= 0 && opts[chosenIdx]) {
    if (opts[chosenIdx] === correct || opts[chosenIdx].toLowerCase() === correct.toLowerCase()) {
      return true;
    }
  }

  return false;
}

// Helper: Load extended exam metadata columns safely via raw SQL
async function getExamMetaMap(examIds?: string[]): Promise<Record<string, any>> {
  const map: Record<string, any> = {};
  try {
    const rows: any[] = examIds && examIds.length === 1
      ? await prisma.$queryRawUnsafe(
          `SELECT "id", "pattern", "sectionsJson", "marksPerQuestion", "targetClassNames", "targetClassIds", "targetMode", "targetStudentIds", "allowRetake", "shuffleQuestions", "resultsPublished", "answerKeyPublished", "strictLockMode" FROM "CompetitiveExam" WHERE "id" = $1`,
          examIds[0]
        )
      : await prisma.$queryRawUnsafe(
          `SELECT "id", "pattern", "sectionsJson", "marksPerQuestion", "targetClassNames", "targetClassIds", "targetMode", "targetStudentIds", "allowRetake", "shuffleQuestions", "resultsPublished", "answerKeyPublished", "strictLockMode" FROM "CompetitiveExam"`
        );
    for (const r of rows || []) {
      let sections: any[] = [];
      try {
        if (r.sectionsJson) sections = JSON.parse(r.sectionsJson);
      } catch {}
      let targetClassNames: string[] = [];
      try {
        if (r.targetClassNames) targetClassNames = JSON.parse(r.targetClassNames);
      } catch {}
      let targetClassIds: string[] = [];
      try {
        if (r.targetClassIds) targetClassIds = JSON.parse(r.targetClassIds);
      } catch {}
      let targetStudentIds: string[] = [];
      try {
        if (r.targetStudentIds) targetStudentIds = JSON.parse(r.targetStudentIds);
      } catch {}
      map[r.id] = {
        pattern: r.pattern || 'CUSTOM',
        sections,
        marksPerQuestion: Number(r.marksPerQuestion) || 4,
        targetClassNames,
        targetClassIds,
        targetMode: r.targetMode === 'STUDENTS' ? 'STUDENTS' : 'CLASS',
        targetStudentIds,
        allowRetake: r.allowRetake !== false,
        shuffleQuestions: Boolean(r.shuffleQuestions),
        resultsPublished: r.resultsPublished === true,
        answerKeyPublished: r.answerKeyPublished !== false,
        strictLockMode: Boolean(r.strictLockMode),
      };
    }
  } catch {}
  return map;
}

// Helper: Deterministic shuffle per student+exam so page refresh keeps the same question order
function deterministicShuffle<T>(items: T[], seedStr: string): T[] {
  const copy = [...items];
  if (copy.length <= 1) return copy;
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const nextRand = () => {
    hash += 0x6D2B79F5;
    let t = Math.imul(hash ^ (hash >>> 15), 1 | hash);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Helper: Normalize a subject/section label into a canonical key for matching
function extractSubjectKey(rawText: string = ''): string {
  const clean = String(rawText || '')
    .replace(/^(?:section|part)\s*[a-z0-9]+\s*[:\-]\s*/i, '')
    .replace(/\([^)]*\)/g, '')
    .trim();
  const base = (clean.includes(':') ? clean.split(':')[0] : clean).trim().toLowerCase();
  if (!base) return 'general';
  if (/\b(math|maths|mathematics|arith|arithmetic|algebra|geometry|calculus|trigonometry)\b/i.test(base)) return 'mathematics';
  if (/\b(phys|physics|mechanics|optics|electrostatics|kinematics|thermodynamics)\b/i.test(base)) return 'physics';
  if (/\b(chem|chemistry|organic|inorganic|hydrocarbon|redox|atomic)\b/i.test(base)) return 'chemistry';
  if (/\b(botan|botany)\b/i.test(base)) return 'botany';
  if (/\b(zool|zoology)\b/i.test(base)) return 'zoology';
  if (/\b(bio|biology)\b/i.test(base)) return 'biology';
  if (/\b(mat|mental|reasoning|ability)\b/i.test(base)) return 'mental_ability';
  if (/\b(eng|english|language|comprehension)\b/i.test(base)) return 'english';
  if (/\b(telugu)\b/i.test(base)) return 'telugu';
  if (/\b(hindi)\b/i.test(base)) return 'hindi';
  if (/\b(soc|social|history|geography|civics|economics)\b/i.test(base)) return 'social';
  if (/\b(scien|science|evs)\b/i.test(base)) return 'science';
  return base;
}

function getDisplaySectionLabel(rawName: string = ''): string {
  const trimmed = String(rawName || '').trim();
  if (!trimmed) return 'General';
  const withoutPrefix = trimmed.replace(/^(?:section|part)\s*\d+\s*[:\-]\s*/i, '').trim();
  return withoutPrefix || trimmed;
}

async function enrichQuestionsWithMasterSubject(questions: any[]): Promise<any[]> {
  const masterIds = Array.from(
    new Set((questions || []).map((q: any) => q?.masterQuestionId).filter(Boolean))
  ) as string[];
  if (masterIds.length === 0) return questions;

  const masterSubjectMap = new Map<string, string>();
  const mqs = await prisma.masterQuestion.findMany({
    where: { id: { in: masterIds } },
    select: { id: true, subjectName: true },
  }).catch(() => []);
  mqs.forEach((m: any) => {
    if (m.subjectName) masterSubjectMap.set(m.id, m.subjectName);
  });

  return questions.map((q: any) => ({
    ...q,
    subjectName: q.subjectName || (q.masterQuestionId ? masterSubjectMap.get(q.masterQuestionId) || undefined : undefined),
  }));
}

// Group questions strictly by configured Exam Settings sections (e.g. Maths 1-25, Physics 26-50, Chemistry 51-75)
// and deterministically shuffle questions WITHIN each section per student so sections never mix.
function orderAndGroupExamQuestions(
  questions: any[],
  sections: any[],
  options: { examId: string; studentSeed?: string; shuffleWithinSections: boolean }
): any[] {
  if (!Array.isArray(questions) || questions.length === 0) return [];

  const configuredSections = Array.isArray(sections) ? sections.filter((s: any) => s && s.name) : [];
  const sectionMetaList = configuredSections.map((sec: any, idx: number) => {
    const label = getDisplaySectionLabel(sec.name);
    const subjKey = extractSubjectKey(sec.name);
    return { idx, rawName: String(sec.name), label, subjKey };
  });

  const genericWords = new Set(['general', 'objective', 'conceptual', 'problem', 'application']);
  const hasSubjectNamedSections = sectionMetaList.some(
    (s) => s.subjKey && !genericWords.has(s.subjKey) && !/^(section|part)\s*[a-z0-9]+$/i.test(s.label)
  );

  const buckets = new Map<string, { label: string; items: any[] }>();
  const orderedKeys: string[] = [];

  if (sectionMetaList.length > 0 && hasSubjectNamedSections) {
    sectionMetaList.forEach((sec) => {
      const key = `SEC_${sec.idx}_${sec.subjKey}`;
      orderedKeys.push(key);
      buckets.set(key, { label: sec.label, items: [] });
    });

    questions.forEach((q: any) => {
      const chRaw = String(q.chapterName || '').trim();
      const subjHint = String(q.subjectName || '').trim();
      const sourceText = subjHint && chRaw ? `${subjHint}: ${chRaw}` : (subjHint || chRaw);
      const sourceLower = sourceText.toLowerCase();
      const qSubjKey = extractSubjectKey(subjHint || chRaw);

      let matchedSec = sectionMetaList.find((sec) => sec.subjKey === qSubjKey);
      if (!matchedSec) {
        matchedSec = sectionMetaList.find(
          (sec) => sourceLower && (sourceLower.includes(sec.subjKey) || sec.label.toLowerCase().includes(qSubjKey))
        );
      }

      if (matchedSec) {
        const key = `SEC_${matchedSec.idx}_${matchedSec.subjKey}`;
        buckets.get(key)!.items.push({ ...q, sectionName: matchedSec.label });
      } else {
        const fallbackLabel = chRaw.includes(':') ? chRaw.split(':')[0].trim() : (subjHint || chRaw || 'General');
        const fallbackKey = `EXTRA_${extractSubjectKey(fallbackLabel)}`;
        if (!buckets.has(fallbackKey)) {
          orderedKeys.push(fallbackKey);
          buckets.set(fallbackKey, { label: fallbackLabel, items: [] });
        }
        buckets.get(fallbackKey)!.items.push({ ...q, sectionName: fallbackLabel });
      }
    });
  } else {
    const preferredOrder = [
      'mathematics',
      'physics',
      'chemistry',
      'botany',
      'zoology',
      'biology',
      'science',
      'english',
      'telugu',
      'hindi',
      'social',
      'mental_ability',
      'general',
    ];
    const tempMap = new Map<string, { label: string; items: any[] }>();

    questions.forEach((q: any) => {
      const chRaw = String(q.chapterName || '').trim();
      const subjHint = String(q.subjectName || '').trim();
      const label = subjHint || (chRaw.includes(':') ? chRaw.split(':')[0].trim() : (chRaw || 'General'));
      const key = `SUBJ_${extractSubjectKey(label)}`;
      if (!tempMap.has(key)) tempMap.set(key, { label, items: [] });
      tempMap.get(key)!.items.push({ ...q, sectionName: label });
    });

    const sortedEntries = Array.from(tempMap.entries()).sort((a, b) => {
      const ak = a[0].replace(/^SUBJ_/, '');
      const bk = b[0].replace(/^SUBJ_/, '');
      const ai = preferredOrder.indexOf(ak);
      const bi = preferredOrder.indexOf(bk);
      if (ai !== -1 && bi !== -1) return ai - bi;
      if (ai !== -1) return -1;
      if (bi !== -1) return 1;
      return a[1].label.localeCompare(b[1].label);
    });

    sortedEntries.forEach(([k, val]) => {
      orderedKeys.push(k);
      buckets.set(k, val);
    });
  }

  const finalQuestions: any[] = [];
  for (const key of orderedKeys) {
    const bucket = buckets.get(key);
    if (!bucket || bucket.items.length === 0) continue;
    let sectionItems = bucket.items;
    if (options.shuffleWithinSections && options.studentSeed && sectionItems.length > 1) {
      sectionItems = deterministicShuffle(sectionItems, `${options.examId}:${options.studentSeed}:${key}`);
    }
    finalQuestions.push(...sectionItems);
  }
  return finalQuestions;
}

// Helper: Check whether a student belongs to the exam's class / targetClassIds / targetClassNames
function isStudentEligibleForExam(student: any, exam: any, examMeta: any): boolean {
  if (!student || !exam) return false;
  // STUDENTS mode: only the hand-picked students may take this exam.
  if (examMeta?.targetMode === 'STUDENTS') {
    const studentIds: string[] = Array.isArray(examMeta?.targetStudentIds) ? examMeta.targetStudentIds : [];
    return studentIds.length > 0 && studentIds.includes(student.id);
  }
  const targetIds: string[] = Array.isArray(examMeta?.targetClassIds) ? examMeta.targetClassIds : [];
  if (targetIds.length > 0) {
    return targetIds.includes(student.classId);
  }
  if (exam.classId && student.classId === exam.classId) return true;
  const studentClassName = (student.class?.name || '').trim().toLowerCase();
  const examClassName = (exam.class?.name || '').trim().toLowerCase();
  if (studentClassName && examClassName && studentClassName === examClassName) return true;
  const targets: string[] = Array.isArray(examMeta?.targetClassNames) ? examMeta.targetClassNames : [];
  if (targets.length === 0) return true;
  return targets.some((t) => String(t).trim().toLowerCase() === studentClassName);
}

// Helper: Convert session answersJson object into formatted submission answers array
function sessionAnswersToArray(answersJson: string | null | undefined): Array<{ questionId: string; selectedOption: string | null; timeTakenSeconds: number }> {
  if (!answersJson) return [];
  try {
    const parsed = JSON.parse(answersJson);
    if (!parsed || typeof parsed !== 'object') return [];
    return Object.entries(parsed).map(([questionId, val]: [string, any]) => ({
      questionId,
      selectedOption: val?.option !== undefined && val?.option !== null && String(val.option).trim() !== ''
        ? String(val.option).trim()
        : null,
      timeTakenSeconds: Math.max(0, Number(val?.timeSpent) || 0),
    }));
  } catch {
    return [];
  }
}

// Helper: Parse options safely into clean string array
function parseOptionsArray(rawOptions: any): string[] {
  if (Array.isArray(rawOptions)) return rawOptions.map((o) => String(o ?? '').trim());
  if (typeof rawOptions === 'string') {
    try {
      const parsed = JSON.parse(rawOptions);
      if (Array.isArray(parsed)) return parsed.map((o) => String(o ?? '').trim());
    } catch {}
  }
  return [];
}

// Helper: Normalize comma/array multi-select answers into canonical uppercase option letters (e.g. ["A", "C"])
function normalizeOptionLettersSet(raw: string | null, opts: string[]): string[] {
  if (!raw) return [];
  const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
  let tokens: string[] = [];
  const trimmed = String(raw).trim();
  if (!trimmed) return [];
  if (trimmed.startsWith('[')) {
    try {
      const arr = JSON.parse(trimmed);
      if (Array.isArray(arr)) tokens = arr.map((x) => String(x ?? '').trim()).filter(Boolean);
    } catch {}
  }
  if (tokens.length === 0) {
    tokens = trimmed.split(/\s*(?:\|\||,|;)\s*/).map((s) => s.trim()).filter(Boolean);
  }

  const out = new Set<string>();
  for (const tok of tokens) {
    const upper = tok.toUpperCase();
    if (letters.includes(upper)) {
      out.add(upper);
      continue;
    }
    const idx = opts.findIndex((o) => o === tok || o.toLowerCase() === tok.toLowerCase());
    if (idx >= 0 && letters[idx]) {
      out.add(letters[idx]);
    } else {
      out.add(upper);
    }
  }
  return Array.from(out).sort();
}

// Helper: Evaluate response across MCQ, MCQ_MULTI (partial marking), NUMERIC/INTEGER, ASSERTION_REASON & TRUE_FALSE
function evaluateQuestionResponse(params: {
  question: any;
  chosenRaw: string | null;
  exam: any;
  examMeta: any;
}): { isCorrect: boolean; isPartial: boolean; scoreDelta: number } {
  const { question, chosenRaw, exam, examMeta } = params;
  const chosen = chosenRaw !== undefined && chosenRaw !== null ? String(chosenRaw).trim() : '';
  if (!chosen) return { isCorrect: false, isPartial: false, scoreDelta: 0 };

  const qType = String(question?.questionType || 'MCQ').toUpperCase();
  const fullMarks = Number(question?.marks || examMeta?.marksPerQuestion || 4);
  const negMarks = Number(exam?.negativeMarks || 0);

  if (qType === 'NUMERIC' || qType === 'INTEGER') {
    const correctStr = String(question?.correctAnswer || '').trim();
    // Support range notation like "2.4..2.6"
    const rangeMatch = correctStr.match(/^(-?\d+(?:\.\d+)?)\s*(?:\.\.|to)\s*(-?\d+(?:\.\d+)?)$/i);
    const chosenNum = Number(chosen);
    if (rangeMatch && !isNaN(chosenNum)) {
      const minV = Number(rangeMatch[1]);
      const maxV = Number(rangeMatch[2]);
      const matched = chosenNum >= Math.min(minV, maxV) && chosenNum <= Math.max(minV, maxV);
      return {
        isCorrect: matched,
        isPartial: false,
        scoreDelta: matched ? fullMarks : -negMarks,
      };
    }
    const correctNum = Number(correctStr);
    const matched =
      !isNaN(chosenNum) && !isNaN(correctNum)
        ? Math.abs(chosenNum - correctNum) <= 0.01
        : chosen.toLowerCase() === correctStr.toLowerCase();
    return {
      isCorrect: matched,
      isPartial: false,
      scoreDelta: matched ? fullMarks : -negMarks,
    };
  }

  if (qType === 'MCQ_MULTI' || qType === 'MULTI_CORRECT') {
    const opts = parseOptionsArray(question?.options);
    const correctSet = normalizeOptionLettersSet(question?.correctAnswer, opts);
    const chosenSet = normalizeOptionLettersSet(chosen, opts);
    if (chosenSet.length === 0 || correctSet.length === 0) {
      return { isCorrect: false, isPartial: false, scoreDelta: 0 };
    }
    const hasAnyWrong = chosenSet.some((c) => !correctSet.includes(c));
    if (hasAnyWrong) {
      return { isCorrect: false, isPartial: false, scoreDelta: -negMarks };
    }
    if (chosenSet.length === correctSet.length) {
      return { isCorrect: true, isPartial: false, scoreDelta: fullMarks };
    }
    // Partial positive marking when subset of correct answers chosen with zero wrong options
    const partial = Number(((fullMarks * chosenSet.length) / correctSet.length).toFixed(2));
    return { isCorrect: false, isPartial: true, scoreDelta: partial };
  }

  const matched = isAnswerMatch(question?.correctAnswer, chosen, question?.options);
  return {
    isCorrect: matched,
    isPartial: false,
    scoreDelta: matched ? fullMarks : -negMarks,
  };
}

// Helper: Grade answers against exam questions and persist submission + responses
async function evaluateAndCreateSubmission(params: {
  exam: any;
  examMeta: any;
  studentId: string;
  answers: Array<{ questionId: string; selectedOption?: string | null; timeTakenSeconds?: number }>;
  totalTimeTaken: number;
  allowReplaceExisting?: boolean;
}) {
  const { exam, examMeta, studentId, answers, totalTimeTaken, allowReplaceExisting = true } = params;
  const existing = await prisma.competitiveExamSubmission.findUnique({
    where: { competitiveExamId_studentId: { competitiveExamId: exam.id, studentId } },
  });
  if (existing) {
    if (!allowReplaceExisting) return existing;
    await prisma.competitiveExamResponse.deleteMany({ where: { submissionId: existing.id } }).catch(() => {});
    await prisma.competitiveExamSubmission.delete({ where: { id: existing.id } }).catch(() => {});
  }

  let marksObtained = 0;
  const responseRecords = [];
  const ansMap = new Map<string, any>((answers || []).map((a: any) => [a.questionId, a]));

  for (const q of exam.questions || []) {
    const ans = ansMap.get(q.id);
    const rawOpt = ans?.selectedOption !== undefined && ans?.selectedOption !== null ? String(ans.selectedOption).trim() : '';
    const chosenOption = rawOpt !== '' ? rawOpt : null;
    const evalRes = evaluateQuestionResponse({
      question: q,
      chosenRaw: chosenOption,
      exam,
      examMeta,
    });
    marksObtained += evalRes.scoreDelta;

    responseRecords.push({
      questionId: q.id,
      selectedOption: chosenOption,
      isCorrect: evalRes.isCorrect,
      timeTakenSeconds: Math.max(0, Number(ans?.timeTakenSeconds) || 0),
    });
  }
  marksObtained = Number(marksObtained.toFixed(2));

  const submission = await prisma.competitiveExamSubmission.create({
    data: {
      competitiveExamId: exam.id,
      studentId,
      marksObtained,
      totalTimeTaken: Math.max(0, Number(totalTimeTaken) || 0),
      responses: { create: responseRecords },
    },
    include: {
      student: {
        include: {
          user: { select: { name: true, email: true } },
          class: { select: { name: true, section: true } },
        },
      },
      responses: { include: { question: true } },
      competitiveExam: { include: { questions: true, subject: true, class: true } },
    },
  });

  await prisma.$executeRawUnsafe(
    `UPDATE "CompetitiveExamSession" SET "status" = 'SUBMITTED', "lastHeartbeat" = CURRENT_TIMESTAMP WHERE "competitiveExamId" = $1 AND "studentId" = $2`,
    exam.id,
    studentId
  ).catch(() => {});

  return submission;
}

// Helper: Load question explanations safely via raw SQL
async function getQuestionExplanationMap(examId: string): Promise<Record<string, string>> {
  const map: Record<string, string> = {};
  try {
    const rows: any[] = await prisma.$queryRawUnsafe(
      `SELECT "id", "explanation" FROM "CompetitiveExamQuestion" WHERE "competitiveExamId" = $1 AND "explanation" IS NOT NULL`,
      examId
    );
    for (const r of rows || []) {
      if (r.explanation) map[r.id] = r.explanation;
    }
  } catch {}
  return map;
}

// ==========================================
// ADMIN / TEACHER ROUTES
// ==========================================

export const createCompetitiveExam = async (req: Request, res: Response) => {
  try {
    await ensureTablesExist();

    const { 
      title, 
      classId, 
      subjectId, 
      teacherId, 
      duration, 
      startTime, 
      endTime, 
      totalMarks, 
      passMarks, 
      negativeMarks, 
      isPublished,
      questions,
      autoPopulateSample,
      pattern,
      sections,
      marksPerQuestion,
      targetClassNames,
      targetClassIds,
      targetMode,
      targetStudentIds,
      allowRetake,
      shuffleQuestions,
      resultsPublished,
      answerKeyPublished,
      strictLockMode
    } = req.body;
    
    // 1. Resolve valid class safely (ensuring it exists in database)
    let validClassId = classId;
    if (validClassId) {
      const checkCls = await prisma.class.findUnique({ where: { id: validClassId } }).catch(() => null);
      if (!checkCls) validClassId = null;
    }
    if (!validClassId) {
      let cls = await prisma.class.findFirst({
        where: { name: { in: ['10th', '10', '9th', '9', '8th', '8', '5th', '5'] } },
        orderBy: { name: 'desc' }
      }).catch(() => null);

      if (!cls) {
        cls = await prisma.class.findFirst({ orderBy: { name: 'asc' } }).catch(() => null);
      }
      if (!cls) {
        cls = await prisma.class.create({
          data: { name: '10th', section: 'A', academicYear: '2026-2027', capacity: 50 }
        }).catch(async () => {
          return await prisma.class.findFirst();
        });
      }
      validClassId = cls?.id;
    }

    if (!validClassId) {
      return res.status(400).json({ success: false, message: 'No valid school class found. Please create a class first.' });
    }

    // 2. Resolve valid subject safely
    let validSubjectId = subjectId;
    if (validSubjectId) {
      const checkSub = await prisma.subject.findUnique({ where: { id: validSubjectId } }).catch(() => null);
      if (!checkSub) validSubjectId = null;
    }
    if (!validSubjectId) {
      let sub = await prisma.subject.findFirst({
        where: { classId: validClassId }
      }).catch(() => null);

      if (!sub) {
        sub = await prisma.subject.findFirst({
          where: { name: { in: ['Mathematics', 'Physics', 'Science', 'Maths'] } }
        }).catch(() => null);
      }

      if (!sub) {
        sub = await prisma.subject.findFirst().catch(() => null);
      }

      if (!sub) {
        const uniqueCode = `SUB_${Date.now().toString().slice(-6)}`;
        sub = await prisma.subject.create({
          data: { name: 'General Studies', code: uniqueCode, classId: validClassId }
        }).catch(async () => {
          return await prisma.subject.findFirst();
        });
      }
      validSubjectId = sub?.id;
    }

    if (!validSubjectId) {
      return res.status(400).json({ success: false, message: 'No valid subject found for this exam.' });
    }

    // 3. Create the Exam Record
    const exam = await prisma.competitiveExam.create({
      data: {
        title: title || 'School Online Practice Exam',
        classId: validClassId,
        subjectId: validSubjectId,
        teacherId: teacherId || null,
        duration: Number(duration) || 120, 
        startTime: startTime ? new Date(startTime) : new Date(), 
        endTime: endTime ? new Date(endTime) : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), 
        totalMarks: Number(totalMarks) || 100,
        passMarks: Number(passMarks) || 35,
        negativeMarks: Number(negativeMarks) || 0,
        isPublished: isPublished !== undefined ? Boolean(isPublished) : true
      }
    });

    // Save extended metadata columns safely
    const selectedClassObj = await prisma.class.findUnique({ where: { id: validClassId }, select: { name: true } }).catch(() => null);
    const resolvedTargetClasses = Array.isArray(targetClassNames) && targetClassNames.length > 0
      ? targetClassNames
      : (selectedClassObj?.name ? [selectedClassObj.name] : []);
    const resolvedTargetIds = Array.isArray(targetClassIds) && targetClassIds.length > 0
      ? targetClassIds
      : [validClassId];
    const resolvedTargetStudentIds = Array.isArray(targetStudentIds)
      ? targetStudentIds.map((s: any) => String(s)).filter(Boolean)
      : [];
    const resolvedTargetMode = targetMode === 'STUDENTS' && resolvedTargetStudentIds.length > 0 ? 'STUDENTS' : 'CLASS';
    await prisma.$executeRawUnsafe(
      `UPDATE "CompetitiveExam" SET "pattern" = $1, "sectionsJson" = $2, "marksPerQuestion" = $3, "targetClassNames" = $4, "targetClassIds" = $5, "allowRetake" = $6, "shuffleQuestions" = $7, "resultsPublished" = $8, "answerKeyPublished" = $9, "strictLockMode" = $10, "targetMode" = $11, "targetStudentIds" = $12 WHERE "id" = $13`,
      String(pattern || 'CUSTOM'),
      Array.isArray(sections) ? JSON.stringify(sections) : null,
      Number(marksPerQuestion) || 4,
      JSON.stringify(resolvedTargetClasses),
      JSON.stringify(resolvedTargetIds),
      allowRetake !== undefined ? Boolean(allowRetake) : true,
      Boolean(shuffleQuestions),
      resultsPublished !== undefined ? Boolean(resultsPublished) : false,
      answerKeyPublished !== undefined ? Boolean(answerKeyPublished) : true,
      Boolean(strictLockMode),
      resolvedTargetMode,
      JSON.stringify(resolvedTargetStudentIds),
      exam.id
    ).catch(() => {});

    // Populate questions if provided directly in payload
    let createdQuestionsCount = 0;
    if (Array.isArray(questions) && questions.length > 0) {
      for (const q of questions) {
        const formattedOptions = Array.isArray(q.options) 
          ? JSON.stringify(q.options) 
          : (typeof q.options === 'string' ? q.options : JSON.stringify(['A', 'B', 'C', 'D']));

        await prisma.competitiveExamQuestion.create({
          data: {
            competitiveExamId: exam.id,
            questionText: q.questionText || '',
            questionType: q.questionType || 'MCQ',
            imageUrl: q.imageUrl || null,
            options: formattedOptions,
            correctAnswer: q.correctAnswer || (Array.isArray(q.options) ? q.options[0] : 'A'),
            marks: Number(q.marks) || 4,
            chapterName: q.chapterName || 'General',
            difficulty: q.difficulty || 'MEDIUM'
          }
        }).catch(() => {});
        createdQuestionsCount++;
      }
    } else if (Boolean(autoPopulateSample)) {
      // Auto-populate sample questions ONLY if explicitly requested
      const sampleSet = (pattern === 'NEET' || (title && title.toUpperCase().includes('NEET')))
        ? SAMPLE_NEET_QUESTIONS
        : SAMPLE_JEE_QUESTIONS;

      for (const q of sampleSet) {
        await prisma.competitiveExamQuestion.create({
          data: {
            competitiveExamId: exam.id,
            questionText: q.questionText,
            questionType: 'MCQ',
            options: JSON.stringify(q.options),
            correctAnswer: q.correctAnswer,
            marks: q.marks || 4,
            chapterName: q.chapterName,
            difficulty: q.difficulty || 'MEDIUM'
          }
        }).catch(() => {});
        createdQuestionsCount++;
      }
    }

    const metaMap = await getExamMetaMap([exam.id]);

    return res.status(201).json({ 
      success: true, 
      message: 'Competitive Exam created successfully with questions',
      data: { ...exam, ...(metaMap[exam.id] || {}) },
      questionsCount: createdQuestionsCount 
    });

  } catch (error: any) {
    console.error('Final createCompetitiveExam error:', error);
    res.status(500).json({ success: false, message: error?.message || 'Failed to create competitive exam' });
  }
};

export const getAllCompetitiveExams = async (req: Request, res: Response) => {
  try {
    await ensureTablesExist();

    const exams = await prisma.competitiveExam.findMany({
      include: { 
        subject: true, 
        class: true, 
        _count: { select: { questions: true, submissions: true } },
        submissions: {
          select: {
            id: true,
            studentId: true,
            marksObtained: true,
            totalTimeTaken: true,
            submittedAt: true,
            student: {
              select: {
                id: true,
                rollNo: true,
                user: { select: { name: true, photoUrl: true } },
                class: { select: { name: true, section: true } }
              }
            }
          },
          orderBy: { marksObtained: 'desc' }
        },
        questions: {
          select: {
            id: true,
            questionText: true,
            questionType: true,
            imageUrl: true,
            options: true,
            correctAnswer: true,
            marks: true,
            chapterName: true,
            difficulty: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    const metaMap = await getExamMetaMap();
    const enriched = exams.map((ex: any) => ({
      ...ex,
      ...(metaMap[ex.id] || {}),
    }));

    res.json({ success: true, data: enriched });
  } catch (error) {
    console.error('getAllCompetitiveExams error:', error);
    try {
      const fallbackExams = await prisma.competitiveExam.findMany({
        orderBy: { createdAt: 'desc' }
      });
      res.json({ success: true, data: fallbackExams });
    } catch (e2) {
      console.error('getAllCompetitiveExams fallback error:', e2);
      res.status(200).json({ success: true, data: [] });
    }
  }
};

export const getCompetitiveExamsByClass = async (req: Request, res: Response) => {
  try {
    const { classId } = req.params;
    const exams = await prisma.competitiveExam.findMany({
      where: { classId },
      include: { subject: true, _count: { select: { questions: true } } },
      orderBy: { createdAt: 'desc' }
    });
    const metaMap = await getExamMetaMap();
    const enriched = exams.map((ex: any) => ({
      ...ex,
      ...(metaMap[ex.id] || {}),
    }));

    res.json({ success: true, data: enriched });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch competitive exams' });
  }
};

// Helper: Dual-Save every added question into MasterQuestion so it is NEVER lost
async function saveToMasterBankIfNew(qData: {
  questionText: string;
  questionType?: string;
  imageUrl?: string | null;
  options: string;
  correctAnswer: string;
  marks?: number;
  chapterName?: string;
  difficulty?: string;
}): Promise<string | null> {
  try {
    const cleanText = String(qData.questionText || '').trim();
    if (!cleanText) return null;

    const existing = await prisma.masterQuestion.findFirst({
      where: { questionText: cleanText },
      select: { id: true },
    });
    if (existing) return existing.id;

    const chap = qData.chapterName || 'General';
    const subName = chap.includes(':') ? chap.split(':')[0].trim() : chap;

    let sub = await prisma.subject.findFirst({
      where: { name: { contains: subName, mode: 'insensitive' } },
      select: { id: true },
    }).catch(() => null);
    if (!sub) {
      sub = await prisma.subject.findFirst({ select: { id: true } });
    }
    if (!sub) return null;

    const created = await prisma.masterQuestion.create({
      data: {
        category: 'GENERAL',
        subjectId: sub.id,
        subjectName: subName,
        chapterName: chap,
        questionText: cleanText,
        questionType: qData.questionType || 'MCQ',
        imageUrl: qData.imageUrl || null,
        options: qData.options,
        correctAnswer: qData.correctAnswer || 'Option A',
        marks: Number(qData.marks) || 4,
        negativeMarks: 1,
        difficulty: qData.difficulty || 'MEDIUM',
      },
      select: { id: true },
    });
    return created.id;
  } catch (err) {
    console.warn('saveToMasterBankIfNew warning:', err);
    return null;
  }
}

export const addCompetitiveQuestion = async (req: Request, res: Response) => {
  try {
    const { examId } = req.params;
    const { questionText, questionType, imageUrl, options, correctAnswer, marks, chapterName, difficulty } = req.body;

    const formattedOptions = Array.isArray(options) 
      ? JSON.stringify(options) 
      : (typeof options === 'string' ? options : JSON.stringify(['Option A', 'Option B', 'Option C', 'Option D']));

    const masterQuestionId = await saveToMasterBankIfNew({
      questionText: questionText || '',
      questionType: questionType || 'MCQ',
      imageUrl: imageUrl || null,
      options: formattedOptions,
      correctAnswer: correctAnswer || 'Option A',
      marks: Number(marks) || 4,
      chapterName: chapterName || 'General',
      difficulty: difficulty || 'MEDIUM',
    });

    const q = await prisma.competitiveExamQuestion.create({
      data: {
        competitiveExamId: examId,
        masterQuestionId,
        questionText: questionText || '',
        questionType: questionType || 'MCQ',
        imageUrl: imageUrl || null,
        options: formattedOptions,
        correctAnswer: correctAnswer || 'Option A',
        marks: Number(marks) || 4,
        chapterName: chapterName || 'General',
        difficulty: difficulty || 'MEDIUM'
      }
    });
    return res.status(201).json({ success: true, data: q });
  } catch (error: any) {
    console.error('Failed to add question:', error);
    res.status(500).json({ success: false, message: error?.message || 'Failed to add question' });
  }
};

export const generateCompetitiveQuestionsAI = async (req: Request, res: Response) => {
  try {
    const { examId } = req.params;
    const { prompt, count, chapterName, difficulty } = req.body;

    const basePrompt = `Generate ${count} ${difficulty} level multiple choice questions for the chapter '${chapterName || 'General'}'. Focus: ${prompt}.
Return ONLY a valid JSON array of objects with keys: "questionText", "options" (array of 4 strings), "correctAnswer" (must match one option exactly). Do not include markdown code block formatting.`;

    const questionsData = await generateQuizQuestions(basePrompt);
    
    const savedQuestions = [];
    for (const q of questionsData) {
      const saved = await prisma.competitiveExamQuestion.create({
        data: {
          competitiveExamId: examId,
          questionText: q.questionText,
          questionType: 'MCQ',
          options: JSON.stringify(q.options),
          correctAnswer: q.correctAnswer,
          marks: 4,
          chapterName: chapterName,
          difficulty: difficulty || 'MEDIUM'
        }
      });
      savedQuestions.push(saved);
    }
    
    res.status(201).json({ success: true, data: savedQuestions });
  } catch (error) {
    console.error('AI Generation Error:', error);
    res.status(500).json({ success: false, message: 'Failed to generate competitive questions with AI' });
  }
};

export const parseTextQuestionsAI = async (req: Request, res: Response) => {
  try {
    const { examId } = req.params;
    const { rawText, defaultMarks = 4, chapterName = 'General', previewOnly = true } = req.body;

    if (!rawText || typeof rawText !== 'string' || !rawText.trim()) {
      return res.status(400).json({ success: false, message: 'Please provide exam text to parse' });
    }

    const exam = await prisma.competitiveExam.findUnique({ where: { id: examId } });
    if (!exam) {
      return res.status(404).json({ success: false, message: 'Competitive exam not found' });
    }

    const parsedQuestions = await parseRawExamTextToMCQs(
      rawText, 
      Number(defaultMarks) || 4, 
      chapterName || 'General'
    );

    if (!Array.isArray(parsedQuestions) || parsedQuestions.length === 0) {
      return res.status(422).json({ success: false, message: 'Could not extract valid questions from the provided text' });
    }

    // If previewOnly is true, return parsed questions for user review/editing in the UI
    if (previewOnly) {
      return res.status(200).json({
        success: true,
        count: parsedQuestions.length,
        questions: parsedQuestions
      });
    }

    // Otherwise, immediately insert into database
    const savedList = [];
    for (const q of parsedQuestions) {
      const formattedOptions = Array.isArray(q.options) 
        ? JSON.stringify(q.options) 
        : (typeof q.options === 'string' ? q.options : JSON.stringify(['A', 'B', 'C', 'D']));

      const saved = await prisma.competitiveExamQuestion.create({
        data: {
          competitiveExamId: examId,
          questionText: q.questionText || '',
          questionType: 'MCQ',
          options: formattedOptions,
          correctAnswer: q.correctAnswer || (Array.isArray(q.options) ? q.options[0] : 'A'),
          marks: Number(q.marks) || Number(defaultMarks) || 4,
          chapterName: q.chapterName || chapterName || 'General',
          difficulty: q.difficulty || 'MEDIUM'
        }
      });
      savedList.push(saved);
    }

    res.status(201).json({
      success: true,
      message: `Successfully parsed and saved ${savedList.length} questions`,
      count: savedList.length,
      data: savedList
    });
  } catch (error: any) {
    console.error('parseTextQuestionsAI error:', error);
    res.status(500).json({ success: false, message: error?.message || 'Failed to parse text questions' });
  }
};

export const bulkAddQuestions = async (req: Request, res: Response) => {
  try {
    const { examId } = req.params;
    const { questions } = req.body;

    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ success: false, message: 'No questions provided' });
    }

    const exam = await prisma.competitiveExam.findUnique({ where: { id: examId } });
    if (!exam) {
      return res.status(404).json({ success: false, message: 'Competitive exam not found' });
    }

    const savedQuestions = [];
    for (const q of questions) {
      const formattedOptions = Array.isArray(q.options) 
        ? JSON.stringify(q.options) 
        : (typeof q.options === 'string' ? q.options : JSON.stringify(['A', 'B', 'C', 'D']));

      const masterQuestionId = await saveToMasterBankIfNew({
        questionText: q.questionText || '',
        questionType: q.questionType || 'MCQ',
        imageUrl: q.imageUrl || null,
        options: formattedOptions,
        correctAnswer: q.correctAnswer || (Array.isArray(q.options) ? q.options[0] : 'A'),
        marks: Number(q.marks) || 4,
        chapterName: q.chapterName || 'General',
        difficulty: q.difficulty || 'MEDIUM',
      });

      const saved = await prisma.competitiveExamQuestion.create({
        data: {
          competitiveExamId: examId,
          masterQuestionId,
          questionText: q.questionText || '',
          questionType: q.questionType || 'MCQ',
          imageUrl: q.imageUrl || null,
          options: formattedOptions,
          correctAnswer: q.correctAnswer || (Array.isArray(q.options) ? q.options[0] : 'A'),
          marks: Number(q.marks) || 4,
          chapterName: q.chapterName || 'General',
          difficulty: q.difficulty || 'MEDIUM'
        }
      });
      savedQuestions.push(saved);
    }

    res.status(201).json({
      success: true,
      message: `Successfully added ${savedQuestions.length} questions to exam`,
      count: savedQuestions.length,
      data: savedQuestions
    });
  } catch (error: any) {
    console.error('bulkAddQuestions error:', error);
    res.status(500).json({ success: false, message: error?.message || 'Failed to bulk add questions' });
  }
};

export const importFromMasterBank = async (req: Request, res: Response) => {
  try {
    await ensureTablesExist();
    const { examId } = req.params;
    const { masterQuestionIds, sectionName } = req.body;

    if (!Array.isArray(masterQuestionIds) || masterQuestionIds.length === 0) {
      return res.status(400).json({ success: false, message: 'Please select at least one question to import' });
    }

    const exam = await prisma.competitiveExam.findUnique({ where: { id: examId } });
    if (!exam) {
      return res.status(404).json({ success: false, message: 'Competitive exam not found' });
    }

    const metaMap = await getExamMetaMap([examId]);
    const examMarksPerQ = metaMap[examId]?.marksPerQuestion;

    // Avoid duplicating questions already present in this exam
    const existingRows = await prisma.competitiveExamQuestion.findMany({
      where: { competitiveExamId: examId, masterQuestionId: { in: masterQuestionIds } },
      select: { masterQuestionId: true },
    });
    const existingSet = new Set(existingRows.map((x) => x.masterQuestionId).filter(Boolean));

    const masterQuestions = await prisma.masterQuestion.findMany({
      where: { id: { in: masterQuestionIds } },
    });

    const imported = [];
    for (const mq of masterQuestions) {
      if (existingSet.has(mq.id)) continue;
      const chap = sectionName
        ? `${sectionName}: ${mq.topicName || mq.chapterName || 'General'}`
        : (mq.chapterName || mq.subjectName || 'General');

      const created = await prisma.competitiveExamQuestion.create({
        data: {
          competitiveExamId: examId,
          masterQuestionId: mq.id,
          questionText: mq.questionText,
          questionType: mq.questionType || 'MCQ',
          imageUrl: mq.imageUrl || null,
          options: mq.options,
          correctAnswer: mq.correctAnswer,
          marks: examMarksPerQ || mq.marks || 4,
          chapterName: chap,
          difficulty: mq.difficulty || 'MEDIUM',
        },
      });
      if (mq.explanation) {
        await prisma.$executeRawUnsafe(
          `UPDATE "CompetitiveExamQuestion" SET "explanation" = $1 WHERE "id" = $2`,
          mq.explanation,
          created.id
        ).catch(() => {});
      }
      imported.push(created);
    }

    res.status(201).json({
      success: true,
      count: imported.length,
      skippedDuplicates: masterQuestions.length - imported.length,
      message: imported.length > 0
        ? `Added ${imported.length} questions to exam${masterQuestions.length - imported.length > 0 ? ` (${masterQuestions.length - imported.length} already existed)` : ''}`
        : 'All selected questions are already in this exam',
      data: imported,
    });
  } catch (error: any) {
    console.error('importFromMasterBank error:', error);
    res.status(500).json({ success: false, message: error?.message || 'Failed to import questions' });
  }
};

// ==========================================
// STUDENT ROUTES
// ==========================================

export const getStudentCompetitiveExams = async (req: Request, res: Response) => {
  try {
    await ensureTablesExist();
    const userId = (req as any).user?.id;
    const student = await prisma.student.findUnique({
      where: { userId },
      include: { class: true },
    });
    if (!student) return res.status(404).json({ success: false, message: 'Student not found' });

    const allPublished = await prisma.competitiveExam.findMany({
      where: { isPublished: true },
      include: {
        subject: true,
        class: true,
        _count: { select: { questions: true } },
        submissions: { where: { studentId: student.id } },
      },
      orderBy: { startTime: 'desc' },
    });

    const metaMap = await getExamMetaMap();
    const activeSessions = await prisma.$queryRawUnsafe<any[]>(
      `SELECT "competitiveExamId", "remainingSeconds", "status" FROM "CompetitiveExamSession" WHERE "studentId" = $1 AND "status" = 'ACTIVE'`,
      student.id
    ).catch((): any[] => []);
    const sessionSet = new Set((activeSessions || []).map((s: any) => s.competitiveExamId));

    const matchingExams = allPublished.filter((e: any) =>
      isStudentEligibleForExam(student, e, metaMap[e.id] || {})
    );

    const mapped = matchingExams.map((e: any) => ({
      ...e,
      ...(metaMap[e.id] || {}),
      questionsCount: e._count?.questions || 0,
      hasActiveSession: sessionSet.has(e.id),
      submission: e.submissions.length > 0 ? e.submissions[0] : null,
      submissions: undefined,
    }));

    res.json({ success: true, data: mapped });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch student exams' });
  }
};

// Helper: List students of the given classes so the exam can target hand-picked students
export const getExamTargetStudents = async (req: Request, res: Response) => {
  try {
    await ensureTablesExist();
    const rawClassIds = String(req.query.classIds || '').trim();
    const classIds = rawClassIds ? rawClassIds.split(',').map((s) => s.trim()).filter(Boolean) : [];
    if (classIds.length === 0) return res.json({ success: true, data: [] });

    const search = String(req.query.search || '').trim().toLowerCase();
    const students = await prisma.student.findMany({
      where: { classId: { in: classIds } },
      include: {
        user: { select: { name: true } },
        class: { select: { id: true, name: true, section: true } },
      },
    }).catch((): any[] => []);

    const mapped = (students || []).map((s: any) => ({
      id: s.id,
      name: s.user?.name || '',
      rollNo: s.rollNo || '',
      classId: s.classId || null,
      className: s.class?.name || '',
      section: s.class?.section || '',
    }));

    const filtered = search
      ? mapped.filter((s: any) =>
          s.name.toLowerCase().includes(search) || String(s.rollNo).toLowerCase().includes(search))
      : mapped;

    filtered.sort((a: any, b: any) => {
      const clsDiff = String(a.className).localeCompare(String(b.className));
      if (clsDiff !== 0) return clsDiff;
      return String(a.rollNo).localeCompare(String(b.rollNo), undefined, { numeric: true });
    });

    res.json({ success: true, data: filtered });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch target students' });
  }
};

export const getCompetitiveExamDetails = async (req: Request, res: Response) => {
  try {
    await ensureTablesExist();
    const { id } = req.params;
    const exam = await prisma.competitiveExam.findUnique({
      where: { id },
      include: {
        subject: true,
        class: true,
        questions: true
      }
    });

    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });

    const [metaMap, explanationMap] = await Promise.all([
      getExamMetaMap([id]),
      getQuestionExplanationMap(id),
    ]);

    const meta = metaMap[id] || {};
    const parsedQuestions = exam.questions.map(q => {
      let parsedOptions: string[] = [];
      try {
        parsedOptions = typeof q.options === 'string' ? JSON.parse(q.options) : (q.options || []);
      } catch (e) {
        parsedOptions = ['Option A', 'Option B', 'Option C', 'Option D'];
      }
      return {
        ...q,
        options: parsedOptions,
        explanation: explanationMap[q.id] || null,
      };
    });

    const enrichedQuestions = await enrichQuestionsWithMasterSubject(parsedQuestions);
    const orderedQuestions = orderAndGroupExamQuestions(enrichedQuestions, meta.sections || [], {
      examId: exam.id,
      shuffleWithinSections: false,
    });

    res.json({
      success: true,
      data: { ...exam, ...meta, questions: orderedQuestions }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch exam details' });
  }
};

// SECURE STUDENT CBT PAPER ENDPOINT (Never leaks correctAnswer or explanation!)
export const getStudentExamPaper = async (req: Request, res: Response) => {
  try {
    await ensureTablesExist();
    const { id } = req.params;
    const user = (req as any).user;
    const userRole = (user?.role || '').toUpperCase();
    const isStaff = ['SUPER_ADMIN', 'ADMIN', 'TEACHER'].includes(userRole);

    const exam = await prisma.competitiveExam.findUnique({
      where: { id },
      include: { subject: true, class: true, questions: true },
    });
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });

    const metaMap = await getExamMetaMap([id]);
    const meta = metaMap[id] || {};

    let savedSession: any = null;
    let studentIdForSeed = String(user?.id || '');
    if (!isStaff) {
      if (!exam.isPublished) {
        return res.status(403).json({ success: false, message: 'This exam is currently in draft mode and not open for students.' });
      }
      const student = await prisma.student.findUnique({
        where: { userId: user?.id },
        include: { class: true },
      });
      if (!student) {
        return res.status(403).json({ success: false, message: 'Student profile not found.' });
      }
      studentIdForSeed = student.id;

      if (!isStudentEligibleForExam(student, exam, meta)) {
        return res.status(403).json({ success: false, message: 'You are not assigned to this exam class.' });
      }

      const nowMs = Date.now();
      const startMs = exam.startTime ? new Date(exam.startTime).getTime() : 0;
      const endMs = exam.endTime ? new Date(exam.endTime).getTime() : 0;
      if (startMs && nowMs < startMs) {
        return res.status(403).json({
          success: false,
          message: `This exam has not started yet. Scheduled start: ${new Date(exam.startTime).toLocaleString()}`,
        });
      }
      if (endMs && nowMs > endMs) {
        return res.status(403).json({
          success: false,
          message: 'The examination window has closed.',
        });
      }

      const existingSub = await prisma.competitiveExamSubmission.findUnique({
        where: { competitiveExamId_studentId: { competitiveExamId: id, studentId: student.id } },
      });
      if (existingSub) {
        return res.json({
          success: true,
          alreadySubmitted: true,
          submissionId: existingSub.id,
          data: null,
        });
      }

      const sessRows = await prisma.$queryRawUnsafe<any[]>(
        `SELECT * FROM "CompetitiveExamSession" WHERE "competitiveExamId" = $1 AND "studentId" = $2 LIMIT 1`,
        id,
        student.id
      ).catch((): any[] => []);

      if (sessRows && sessRows.length > 0) {
        const sess = sessRows[0];
        if (sess.status === 'ACTIVE' || sess.status === 'LOCKED') {
          const durationSecs = (Number(exam.duration) || 180) * 60;
          const elapsedSecs = Math.max(0, Math.floor((Date.now() - new Date(sess.startedAt).getTime()) / 1000));
          const serverRemaining = Math.max(0, durationSecs - elapsedSecs);

          if (serverRemaining <= 0) {
            const autoSub = await evaluateAndCreateSubmission({
              exam,
              examMeta: meta,
              studentId: student.id,
              answers: sessionAnswersToArray(sess.answersJson),
              totalTimeTaken: durationSecs,
              allowReplaceExisting: false,
            });
            return res.json({
              success: true,
              alreadySubmitted: true,
              submissionId: autoSub?.id,
              data: null,
            });
          }

          let parsedAns = {};
          try {
            if (sess.answersJson) parsedAns = JSON.parse(sess.answersJson);
          } catch {}
          savedSession = {
            answers: parsedAns,
            remainingSeconds: serverRemaining,
            warnings: Number(sess.warnings) || 0,
            currentQuestionIndex: Number(sess.currentQuestionIndex) || 0,
            status: sess.status,
            lockReason: sess.lockReason || null,
          };
        } else if (!existingSub && sess.status === 'FORCE_SUBMITTED') {
          const durationSecs = (Number(exam.duration) || 180) * 60;
          const elapsedSecs = Math.min(durationSecs, Math.max(0, Math.floor((Date.now() - new Date(sess.startedAt).getTime()) / 1000)));
          const forcedSub = await evaluateAndCreateSubmission({
            exam,
            examMeta: meta,
            studentId: student.id,
            answers: sessionAnswersToArray(sess.answersJson),
            totalTimeTaken: elapsedSecs,
            allowReplaceExisting: false,
          });
          return res.json({
            success: true,
            alreadySubmitted: true,
            submissionId: forcedSub?.id,
            data: null,
          });
        } else {
          // Clear completed prior session before a fresh attempt so startedAt resets cleanly
          await prisma.$executeRawUnsafe(
            `DELETE FROM "CompetitiveExamSession" WHERE "competitiveExamId" = $1 AND "studentId" = $2`,
            id,
            student.id
          ).catch(() => {});
        }
      }
    }

    let safeQuestions = exam.questions.map((q: any) => {
      let parsedOptions: string[] = [];
      try {
        parsedOptions = typeof q.options === 'string' ? JSON.parse(q.options) : (q.options || []);
      } catch {
        parsedOptions = ['Option A', 'Option B', 'Option C', 'Option D'];
      }
      return {
        id: q.id,
        competitiveExamId: q.competitiveExamId,
        masterQuestionId: q.masterQuestionId,
        questionText: q.questionText,
        questionType: q.questionType,
        imageUrl: q.imageUrl,
        options: parsedOptions,
        marks: q.marks,
        chapterName: q.chapterName,
        difficulty: q.difficulty,
        // IMPORTANT SECURITY: Strip correctAnswer & explanation from student CBT endpoint!
      };
    });

    safeQuestions = await enrichQuestionsWithMasterSubject(safeQuestions);
    // Enforce Exam Settings section ordering (e.g. Maths 1-25, Physics 26-50, Chemistry 51-75)
    // and deterministically shuffle questions WITHIN each section uniquely per student.
    safeQuestions = orderAndGroupExamQuestions(safeQuestions, meta.sections || [], {
      examId: exam.id,
      studentSeed: studentIdForSeed,
      shuffleWithinSections: !isStaff,
    });

    res.json({
      success: true,
      data: {
        ...exam,
        ...meta,
        questions: safeQuestions,
        savedSession,
      },
    });
  } catch (error) {
    console.error('getStudentExamPaper error:', error);
    res.status(500).json({ success: false, message: 'Failed to load exam paper' });
  }
};

// REAL-TIME STUDENT EXAM HEARTBEAT & AUTO-SAVE (Server-authoritative clock)
export const saveExamHeartbeat = async (req: Request, res: Response) => {
  try {
    await ensureTablesExist();
    const { id } = req.params;
    const { answers, remainingSeconds, warnings, currentQuestionIndex, proctorEvents, lockSession, lockReason } = req.body;
    const user = (req as any).user;
    const userRole = (user?.role || '').toUpperCase();
    if (['SUPER_ADMIN', 'ADMIN', 'TEACHER'].includes(userRole)) {
      return res.json({ success: true, status: 'PREVIEW' });
    }

    const student = await prisma.student.findUnique({ where: { userId: user?.id } });
    if (!student) return res.json({ success: true, status: 'OK' });

    const exam = await prisma.competitiveExam.findUnique({
      where: { id },
      include: { questions: true },
    });
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });

    const existing = await prisma.$queryRawUnsafe<any[]>(
      `SELECT "status", "startedAt", "proctorLogsJson", "lockReason" FROM "CompetitiveExamSession" WHERE "competitiveExamId" = $1 AND "studentId" = $2 LIMIT 1`,
      id,
      student.id
    ).catch((): any[] => []);

    if (existing && existing.length > 0 && existing[0].status === 'FORCE_SUBMITTED') {
      return res.json({ success: true, status: 'FORCE_SUBMITTED' });
    }

    let mergedLogs: any[] = [];
    if (existing && existing.length > 0 && existing[0].proctorLogsJson) {
      try {
        const parsedLogs = JSON.parse(existing[0].proctorLogsJson);
        if (Array.isArray(parsedLogs)) mergedLogs = parsedLogs;
      } catch {}
    }
    if (Array.isArray(proctorEvents) && proctorEvents.length > 0) {
      const seen = new Set(mergedLogs.map((l: any) => `${l.at}|${l.type}`));
      for (const ev of proctorEvents) {
        if (!ev || !ev.type) continue;
        const key = `${ev.at || ''}|${ev.type}`;
        if (!seen.has(key)) {
          seen.add(key);
          mergedLogs.push({
            type: String(ev.type),
            at: ev.at || new Date().toISOString(),
            questionIndex: ev.questionIndex !== undefined ? Number(ev.questionIndex) : undefined,
            detail: ev.detail ? String(ev.detail) : undefined,
          });
        }
      }
      if (mergedLogs.length > 100) mergedLogs = mergedLogs.slice(-100);
    }

    const durationSecs = (Number(exam.duration) || 180) * 60;
    let serverRemaining = Math.max(0, Math.min(durationSecs, Number(remainingSeconds) || durationSecs));
    if (existing && existing.length > 0 && existing[0].startedAt) {
      const elapsedSecs = Math.max(0, Math.floor((Date.now() - new Date(existing[0].startedAt).getTime()) / 1000));
      serverRemaining = Math.max(0, durationSecs - elapsedSecs);
    }

    if (serverRemaining <= 0) {
      const metaMap = await getExamMetaMap([id]);
      const meta = metaMap[id] || {};
      const autoSub = await evaluateAndCreateSubmission({
        exam,
        examMeta: meta,
        studentId: student.id,
        answers: sessionAnswersToArray(JSON.stringify(answers || {})),
        totalTimeTaken: durationSecs,
        allowReplaceExisting: false,
      });
      return res.json({ success: true, status: 'TIME_UP', remainingSeconds: 0, submissionId: autoSub?.id });
    }

    const metaMap = await getExamMetaMap([id]);
    const strictEnabled = Boolean(metaMap[id]?.strictLockMode);
    const alreadyLocked = Boolean(existing && existing.length > 0 && existing[0].status === 'LOCKED');
    const shouldLock = alreadyLocked || (strictEnabled && Boolean(lockSession));
    const nextStatus = shouldLock ? 'LOCKED' : 'ACTIVE';
    const nextLockReason = alreadyLocked
      ? (existing[0].lockReason || String(lockReason || 'TAB_SWITCH'))
      : shouldLock
        ? String(lockReason || 'TAB_SWITCH')
        : null;

    const sessionId = `${id}_${student.id}`;
    await prisma.$executeRawUnsafe(
      `INSERT INTO "CompetitiveExamSession" ("id", "competitiveExamId", "studentId", "answersJson", "remainingSeconds", "warnings", "currentQuestionIndex", "proctorLogsJson", "status", "lockReason", "startedAt", "lastHeartbeat")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
       ON CONFLICT ("competitiveExamId", "studentId")
       DO UPDATE SET "answersJson" = $4, "remainingSeconds" = $5, "warnings" = $6, "currentQuestionIndex" = $7, "proctorLogsJson" = $8, "status" = $9, "lockReason" = $10, "lastHeartbeat" = CURRENT_TIMESTAMP`,
      sessionId,
      id,
      student.id,
      JSON.stringify(answers || {}),
      serverRemaining,
      Math.max(0, Number(warnings) || 0),
      Math.max(0, Number(currentQuestionIndex) || 0),
      JSON.stringify(mergedLogs),
      nextStatus,
      nextLockReason
    );

    res.json({
      success: true,
      status: nextStatus,
      lockReason: nextLockReason,
      remainingSeconds: serverRemaining,
    });
  } catch (error) {
    res.status(200).json({ success: true, status: 'OK' });
  }
};

// REAL-TIME ADMIN LIVE EXAM MONITOR (100% Real DB Sessions + Submissions)
export const getExamLiveMonitor = async (req: Request, res: Response) => {
  try {
    await ensureTablesExist();
    const { id } = req.params;
    const exam = await prisma.competitiveExam.findUnique({
      where: { id },
      include: {
        class: true,
        subject: true,
        _count: { select: { questions: true, submissions: true } },
      },
    });
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });

    const metaMap = await getExamMetaMap([id]);
    const meta = metaMap[id] || {};
    const targetClassNames: string[] = meta.targetClassNames?.length
      ? meta.targetClassNames
      : (exam.class?.name ? [exam.class.name] : []);

    // Total eligible students in matching class/sections
    const eligibleStudents = await prisma.student.findMany({
      where: targetClassNames.length > 0
        ? { class: { name: { in: targetClassNames } } }
        : { classId: exam.classId },
      include: {
        user: { select: { name: true, photoUrl: true } },
        class: { select: { name: true, section: true } },
      },
      orderBy: { rollNo: 'asc' },
    });

    const submissions = await prisma.competitiveExamSubmission.findMany({
      where: { competitiveExamId: id },
      select: { id: true, studentId: true, marksObtained: true, totalTimeTaken: true, submittedAt: true },
    });
    const subMap = new Map(submissions.map((s) => [s.studentId, s]));

    const sessions = await prisma.$queryRawUnsafe<any[]>(
      `SELECT * FROM "CompetitiveExamSession" WHERE "competitiveExamId" = $1`,
      id
    ).catch((): any[] => []);
    const sessMap = new Map((sessions || []).map((s: any) => [s.studentId, s]));

    const totalQuestions = exam._count?.questions || 0;
    const rows = eligibleStudents.map((st) => {
      const sub = subMap.get(st.id);
      const sess = sessMap.get(st.id);
      let answeredCount = 0;
      if (sess?.answersJson) {
        try {
          const parsed = JSON.parse(sess.answersJson);
          answeredCount = Object.values(parsed || {}).filter((v: any) => v && String(v.option || '').trim() !== '').length;
        } catch {}
      }
      let proctorLogs: any[] = [];
      if (sess?.proctorLogsJson) {
        try {
          const parsedLogs = JSON.parse(sess.proctorLogsJson);
          if (Array.isArray(parsedLogs)) proctorLogs = parsedLogs;
        } catch {}
      }

      if (sub) {
        return {
          studentId: st.id,
          submissionId: sub.id,
          name: st.user?.name || 'Student',
          rollNo: st.rollNo || '-',
          className: st.class ? `${st.class.name}${st.class.section ? ` - ${st.class.section}` : ''}` : '-',
          status: 'Submitted',
          progress: 100,
          warnings: Number(sess?.warnings || 0),
          proctorLogs,
          marksObtained: sub.marksObtained,
          lastActivity: sub.submittedAt,
        };
      }

      if (sess && (sess.status === 'ACTIVE' || sess.status === 'LOCKED')) {
        const progress = totalQuestions > 0 ? Math.min(100, Math.round((answeredCount / totalQuestions) * 100)) : 0;
        return {
          studentId: st.id,
          name: st.user?.name || 'Student',
          rollNo: st.rollNo || '-',
          className: st.class ? `${st.class.name}${st.class.section ? ` - ${st.class.section}` : ''}` : '-',
          status: sess.status === 'LOCKED' ? 'Locked' : 'Active',
          lockReason: sess.lockReason || null,
          progress,
          answeredCount,
          warnings: Number(sess.warnings || 0),
          proctorLogs,
          remainingSeconds: Number(sess.remainingSeconds || 0),
          lastActivity: sess.lastHeartbeat,
        };
      }

      return {
        studentId: st.id,
        name: st.user?.name || 'Student',
        rollNo: st.rollNo || '-',
        className: st.class ? `${st.class.name}${st.class.section ? ` - ${st.class.section}` : ''}` : '-',
        status: 'Not Started',
        progress: 0,
        warnings: 0,
        proctorLogs: [],
        lastActivity: null,
      };
    });

    const submittedCount = rows.filter((r) => r.status === 'Submitted').length;
    const activeCount = rows.filter((r) => r.status === 'Active').length;
    const lockedCount = rows.filter((r) => r.status === 'Locked').length;
    const notStartedCount = rows.filter((r) => r.status === 'Not Started').length;

    res.json({
      success: true,
      data: {
        exam: { ...exam, ...meta },
        counts: {
          totalStudents: eligibleStudents.length,
          started: activeCount + lockedCount + submittedCount,
          currentlyWriting: activeCount + lockedCount,
          locked: lockedCount,
          submitted: submittedCount,
          notStarted: notStartedCount,
        },
        students: rows,
      },
    });
  } catch (error: any) {
    console.error('getExamLiveMonitor error:', error);
    res.status(500).json({ success: false, message: error?.message || 'Failed to load live monitor' });
  }
};

// FORCE SUBMIT AN ACTIVE STUDENT SESSION BY ADMIN/TEACHER (Auto-grades & saves submission immediately)
export const forceSubmitSession = async (req: Request, res: Response) => {
  try {
    await ensureTablesExist();
    const { id, studentId } = req.params;

    const sessRows = await prisma.$queryRawUnsafe<any[]>(
      `SELECT * FROM "CompetitiveExamSession" WHERE "competitiveExamId" = $1 AND "studentId" = $2 LIMIT 1`,
      id,
      studentId
    ).catch((): any[] => []);

    const exam = await prisma.competitiveExam.findUnique({
      where: { id },
      include: { questions: true },
    });

    if (exam && sessRows && sessRows.length > 0) {
      const sess = sessRows[0];
      const metaMap = await getExamMetaMap([id]);
      const meta = metaMap[id] || {};
      const durationSecs = (Number(exam.duration) || 180) * 60;
      const elapsedSecs = Math.min(
        durationSecs,
        Math.max(0, Math.floor((Date.now() - new Date(sess.startedAt || Date.now()).getTime()) / 1000))
      );
      await evaluateAndCreateSubmission({
        exam,
        examMeta: meta,
        studentId,
        answers: sessionAnswersToArray(sess.answersJson),
        totalTimeTaken: elapsedSecs,
        allowReplaceExisting: true,
      }).catch(() => {});
    }

    await prisma.$executeRawUnsafe(
      `UPDATE "CompetitiveExamSession" SET "status" = 'FORCE_SUBMITTED', "lastHeartbeat" = CURRENT_TIMESTAMP WHERE "competitiveExamId" = $1 AND "studentId" = $2`,
      id,
      studentId
    );
    res.json({ success: true, message: 'Exam force-submitted and auto-graded for student.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message || 'Failed to force submit session' });
  }
};

// UNLOCK A LOCKED STUDENT SESSION BY ADMIN/TEACHER SO THEY CAN RESUME WRITING
export const unlockExamSession = async (req: Request, res: Response) => {
  try {
    await ensureTablesExist();
    const { id, studentId } = req.params;

    const sessRows = await prisma.$queryRawUnsafe<any[]>(
      `SELECT "proctorLogsJson" FROM "CompetitiveExamSession" WHERE "competitiveExamId" = $1 AND "studentId" = $2 LIMIT 1`,
      id,
      studentId
    ).catch((): any[] => []);

    if (!sessRows || sessRows.length === 0) {
      return res.status(404).json({ success: false, message: 'No exam session found for this student.' });
    }

    let logs: any[] = [];
    if (sessRows[0].proctorLogsJson) {
      try {
        const parsed = JSON.parse(sessRows[0].proctorLogsJson);
        if (Array.isArray(parsed)) logs = parsed;
      } catch {}
    }
    logs.push({
      type: 'PROCTOR_UNLOCKED',
      at: new Date().toISOString(),
      detail: 'Session unlocked by exam proctor',
    });
    if (logs.length > 100) logs = logs.slice(-100);

    await prisma.$executeRawUnsafe(
      `UPDATE "CompetitiveExamSession" SET "status" = 'ACTIVE', "lockReason" = NULL, "proctorLogsJson" = $1, "lastHeartbeat" = CURRENT_TIMESTAMP WHERE "competitiveExamId" = $2 AND "studentId" = $3`,
      JSON.stringify(logs),
      id,
      studentId
    );

    res.json({ success: true, message: 'Student session unlocked. They can resume the exam immediately.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message || 'Failed to unlock session' });
  }
};

export const allowStudentRetake = async (req: Request, res: Response) => {
  try {
    await ensureTablesExist();
    const { id, studentId } = req.params;

    const existing = await prisma.competitiveExamSubmission.findUnique({
      where: { competitiveExamId_studentId: { competitiveExamId: id, studentId } },
    });

    // Clear any prior session so the student starts fresh
    await prisma.$executeRawUnsafe(
      `DELETE FROM "CompetitiveExamSession" WHERE "competitiveExamId" = $1 AND "studentId" = $2`,
      id,
      studentId
    ).catch(() => {});

    // Remove the locked-in submission so the student becomes eligible to re-attempt
    if (existing) {
      await prisma.competitiveExamSubmission.delete({ where: { id: existing.id } }).catch(() => {});
    }

    res.json({ success: true, message: 'Retake enabled for this student. They can start the exam again.' });
  } catch (error: any) {
    res.status(500).json({ success: false, message: error?.message || 'Failed to enable retake' });
  }
};

export const submitCompetitiveExam = async (req: Request, res: Response) => {
  try {
    const { id } = req.params; // examId
    const { answers, totalTimeTaken } = req.body;
    const studentUserId = (req as any).user?.id;
    const userRole = ((req as any).user?.role || '').toUpperCase();
    const isStaff = ['SUPER_ADMIN', 'ADMIN', 'TEACHER'].includes(userRole);

    const exam = await prisma.competitiveExam.findUnique({
      where: { id },
      include: { questions: true, class: true, subject: true }
    });
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });

    await ensureTablesExist();
    const metaMap = await getExamMetaMap([id]);
    const examMeta = metaMap[id] || {};

    // Staff Preview Mode: evaluate score + full question-by-question breakdown in memory
    if (isStaff) {
      let previewMarks = 0;
      const explanationMap = await getQuestionExplanationMap(id);
      const ansMap = new Map<string, any>((answers || []).map((a: any) => [a.questionId, a]));
      const subjectAgg: Record<string, { subject: string; total: number; correct: number; incorrect: number; partial: number; unattempted: number; marksEarned: number; timeSpentSeconds: number }> = {};

      const previewResponses = (exam.questions || []).map((q: any) => {
        const ans = ansMap.get(q.id);
        const rawOpt = ans?.selectedOption !== undefined && ans?.selectedOption !== null ? String(ans.selectedOption).trim() : '';
        const chosenOption = rawOpt !== '' ? rawOpt : null;
        const timeSpentSeconds = Math.max(0, Number(ans?.timeTakenSeconds) || 0);
        const evalRes = evaluateQuestionResponse({ question: q, chosenRaw: chosenOption, exam, examMeta });
        previewMarks += evalRes.scoreDelta;

        const chRaw = String(q?.chapterName || exam?.subject?.name || 'General').trim();
        const subjKey = chRaw.includes(':') ? chRaw.split(':')[0].trim() : chRaw;
        if (!subjectAgg[subjKey]) {
          subjectAgg[subjKey] = {
            subject: subjKey,
            total: 0,
            correct: 0,
            incorrect: 0,
            partial: 0,
            unattempted: 0,
            marksEarned: 0,
            timeSpentSeconds: 0,
          };
        }
        const bucket = subjectAgg[subjKey];
        bucket.total += 1;
        bucket.timeSpentSeconds += timeSpentSeconds;
        bucket.marksEarned = Number((bucket.marksEarned + evalRes.scoreDelta).toFixed(2));
        if (!chosenOption) bucket.unattempted += 1;
        else if (evalRes.isCorrect) bucket.correct += 1;
        else if (evalRes.isPartial) bucket.partial += 1;
        else bucket.incorrect += 1;

        return {
          id: `prev-resp-${q.id}`,
          questionId: q.id,
          selectedOption: chosenOption,
          isCorrect: evalRes.isCorrect,
          isPartial: evalRes.isPartial,
          marksAwarded: evalRes.scoreDelta,
          timeTakenSeconds: timeSpentSeconds,
          question: {
            ...q,
            explanation: explanationMap[q.id] || null,
          },
        };
      });

      const subjectBreakdown = Object.values(subjectAgg).map((s) => {
        const att = s.correct + s.incorrect + s.partial;
        return {
          ...s,
          accuracyPct: att > 0 ? Math.round((s.correct / att) * 100) : 0,
        };
      });

      previewMarks = Number(previewMarks.toFixed(2));
      return res.json({
        success: true,
        isPreview: true,
        previewScore: previewMarks,
        totalQuestions: exam.questions.length,
        message: `Preview completed! Score: ${previewMarks} marks`,
        previewResult: {
          id: `preview-${Date.now()}`,
          isStaffPreviewResult: true,
          marksObtained: previewMarks,
          totalTimeTaken: Math.max(0, Number(totalTimeTaken) || 0),
          submittedAt: new Date().toISOString(),
          student: {
            user: { name: 'Staff Preview Attempt' },
            class: exam.class || null,
          },
          exam: { ...exam, ...examMeta },
          responses: previewResponses,
          subjectBreakdown,
        },
      });
    }

    if (!exam.isPublished) {
      return res.status(403).json({ success: false, message: 'This exam is not published.' });
    }

    const student = await prisma.student.findUnique({
      where: { userId: studentUserId },
      include: { class: true },
    }) || await prisma.student.findFirst({
      where: { userId: studentUserId },
      include: { class: true },
    });

    if (!student) {
      return res.status(400).json({ success: false, message: 'Student profile not found for this account' });
    }

    if (!isStudentEligibleForExam(student, exam, examMeta)) {
      return res.status(403).json({ success: false, message: 'You are not assigned to this exam class.' });
    }

    const nowMs = Date.now();
    const startMs = exam.startTime ? new Date(exam.startTime).getTime() : 0;
    const endMs = exam.endTime ? new Date(exam.endTime).getTime() : 0;
    if (startMs && nowMs < startMs) {
      return res.status(403).json({ success: false, message: 'Exam has not started yet.' });
    }
    if (endMs && nowMs > endMs + 120000) {
      return res.status(403).json({ success: false, message: 'Submission deadline for this exam has passed.' });
    }

    const existing = await prisma.competitiveExamSubmission.findUnique({
      where: { competitiveExamId_studentId: { competitiveExamId: id, studentId: student.id } }
    });
    if (existing) {
      return res.status(403).json({
        success: false,
        message: 'You have already submitted this examination. Your previous submission is final. Retakes are granted only by the administrator.',
        submissionId: existing.id,
      });
    }

    // Compute accurate elapsed time using session startedAt when available
    const sessRows = await prisma.$queryRawUnsafe<any[]>(
      `SELECT "startedAt" FROM "CompetitiveExamSession" WHERE "competitiveExamId" = $1 AND "studentId" = $2 LIMIT 1`,
      id,
      student.id
    ).catch((): any[] => []);
    const durationSecs = (Number(exam.duration) || 180) * 60;
    let resolvedTimeTaken = Math.min(durationSecs, Math.max(0, Number(totalTimeTaken) || 0));
    if (sessRows && sessRows.length > 0 && sessRows[0].startedAt) {
      const serverElapsed = Math.max(0, Math.floor((Date.now() - new Date(sessRows[0].startedAt).getTime()) / 1000));
      resolvedTimeTaken = Math.min(durationSecs, serverElapsed);
    }

    const submission = await evaluateAndCreateSubmission({
      exam,
      examMeta,
      studentId: student.id,
      answers: answers || [],
      totalTimeTaken: resolvedTimeTaken,
      allowReplaceExisting: false,
    });

    res.json({ success: true, data: submission, submissionId: submission.id });
  } catch (error: any) {
    console.error('submitCompetitiveExam error:', error);
    res.status(500).json({ success: false, message: error?.message || 'Failed to submit exam' });
  }
};

export const getExamLeaderboard = async (req: Request, res: Response) => {
  try {
    await ensureTablesExist();
    const { id } = req.params;
    const exam = await prisma.competitiveExam.findUnique({
      where: { id },
      select: {
        id: true,
        title: true,
        totalMarks: true,
        passMarks: true,
        negativeMarks: true,
        duration: true,
        isPublished: true,
      },
    });
    const submissions = await prisma.competitiveExamSubmission.findMany({
      where: { competitiveExamId: id },
      include: {
        competitiveExam: {
          select: {
            id: true,
            title: true,
            totalMarks: true,
            passMarks: true,
            negativeMarks: true,
            duration: true,
            isPublished: true,
          },
        },
        student: {
          include: {
            user: { select: { name: true, photoUrl: true } },
            class: { select: { name: true, section: true } }
          }
        }
      },
      orderBy: [
        { marksObtained: "desc" },
        { totalTimeTaken: "asc" }
      ]
    });
    res.json({ success: true, data: submissions, exam });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to fetch leaderboard" });
  }
};

export const getStudentResult = async (req: Request, res: Response) => {
  try {
    await ensureTablesExist();
    const { id } = req.params;
    const { submissionId, studentId } = req.query as { submissionId?: string; studentId?: string };
    const user = (req as any).user;
    const userRole = (user?.role || '').toUpperCase();
    const isStaff = ['SUPER_ADMIN', 'ADMIN', 'TEACHER'].includes(userRole);

    const metaMap = await getExamMetaMap([id]);
    const examMeta = metaMap[id] || {};

    let currentStudentId: string | null = null;
    if (!isStaff) {
      const student =
        (await prisma.student.findUnique({ where: { userId: user?.id }, select: { id: true } })) ||
        (await prisma.student.findFirst({ where: { userId: user?.id }, select: { id: true } }));
      currentStudentId = student?.id || null;
      if (!currentStudentId) {
        return res.status(403).json({ success: false, message: 'Student profile not found' });
      }
      if (examMeta.resultsPublished !== true) {
        const examInfo = await prisma.competitiveExam.findUnique({
          where: { id },
          select: { id: true, title: true, totalMarks: true, passMarks: true, duration: true, subject: true, class: true },
        });
        const pendingMsg = 'Results are currently withheld by the administrator and will be published soon.';
        return res.json({
          success: true,
          resultPending: true,
          message: pendingMsg,
          data: {
            resultPending: true,
            message: pendingMsg,
            exam: { ...(examInfo || {}), ...examMeta },
          },
        });
      }
    }

    let submission: any = null;

    if (submissionId) {
      submission = await prisma.competitiveExamSubmission.findUnique({
        where: { id: submissionId },
        include: {
          student: {
            include: {
              user: { select: { name: true, photoUrl: true } },
              class: { select: { name: true, section: true } }
            }
          },
          responses: { include: { question: true } },
          competitiveExam: { include: { questions: true, subject: true, class: true } }
        }
      });
      if (submission && !isStaff && submission.studentId !== currentStudentId) {
        return res.status(403).json({ success: false, message: 'Unauthorized to view another student result' });
      }
    }

    if (!submission && studentId && isStaff) {
      submission = await prisma.competitiveExamSubmission.findFirst({
        where: { competitiveExamId: id, studentId },
        orderBy: { submittedAt: 'desc' },
        include: {
          student: {
            include: {
              user: { select: { name: true, photoUrl: true } },
              class: { select: { name: true, section: true } }
            }
          },
          responses: { include: { question: true } },
          competitiveExam: { include: { questions: true, subject: true, class: true } }
        }
      });
    }

    if (!submission && !isStaff && currentStudentId) {
      submission = await prisma.competitiveExamSubmission.findFirst({
        where: { competitiveExamId: id, studentId: currentStudentId },
        orderBy: { submittedAt: 'desc' },
        include: {
          student: {
            include: {
              user: { select: { name: true, photoUrl: true } },
              class: { select: { name: true, section: true } }
            }
          },
          responses: { include: { question: true } },
          competitiveExam: { include: { questions: true, subject: true, class: true } }
        }
      });
    }

    if (!submission && isStaff) {
      submission = await prisma.competitiveExamSubmission.findFirst({
        where: { competitiveExamId: id },
        orderBy: { submittedAt: 'desc' },
        include: {
          student: {
            include: {
              user: { select: { name: true, photoUrl: true } },
              class: { select: { name: true, section: true } }
            }
          },
          responses: { include: { question: true } },
          competitiveExam: { include: { questions: true, subject: true, class: true } }
        }
      });
    }

    if (!submission) {
      const exam = await prisma.competitiveExam.findUnique({ where: { id }, select: { id: true } });
      if (!exam) {
        return res.status(404).json({ success: false, message: "Exam not found" });
      }
      return res.json({ success: true, data: null });
    }

    const explanationMap = await getQuestionExplanationMap(id);
    const hideKeyForStudent = !isStaff && examMeta.answerKeyPublished === false;
    const examInfoObj = submission.competitiveExam || {};

    // Per-response score & subject/chapter analytics
    const subjectAgg: Record<string, { subject: string; total: number; correct: number; incorrect: number; partial: number; unattempted: number; marksEarned: number; timeSpentSeconds: number }> = {};

    const enrichedResponses = (submission.responses || []).map((r: any) => {
      const evalRes = evaluateQuestionResponse({
        question: r.question,
        chosenRaw: r.selectedOption,
        exam: examInfoObj,
        examMeta,
      });

      const chRaw = String(r.question?.chapterName || examInfoObj?.subject?.name || 'General').trim();
      const subjKey = chRaw.includes(':') ? chRaw.split(':')[0].trim() : chRaw;
      if (!subjectAgg[subjKey]) {
        subjectAgg[subjKey] = {
          subject: subjKey,
          total: 0,
          correct: 0,
          incorrect: 0,
          partial: 0,
          unattempted: 0,
          marksEarned: 0,
          timeSpentSeconds: 0,
        };
      }
      const bucket = subjectAgg[subjKey];
      bucket.total += 1;
      bucket.timeSpentSeconds += Number(r.timeTakenSeconds) || 0;
      bucket.marksEarned = Number((bucket.marksEarned + evalRes.scoreDelta).toFixed(2));
      const attempted = r.selectedOption !== null && String(r.selectedOption).trim() !== '';
      if (!attempted) bucket.unattempted += 1;
      else if (evalRes.isCorrect) bucket.correct += 1;
      else if (evalRes.isPartial) bucket.partial += 1;
      else bucket.incorrect += 1;

      return {
        ...r,
        isPartial: evalRes.isPartial,
        marksAwarded: evalRes.scoreDelta,
        question: r.question
          ? {
              ...r.question,
              correctAnswer: hideKeyForStudent ? null : r.question.correctAnswer,
              explanation: hideKeyForStudent ? null : (explanationMap[r.question.id] || null),
            }
          : r.question,
      };
    });

    const subjectBreakdown = Object.values(subjectAgg).map((s) => {
      const att = s.correct + s.incorrect + s.partial;
      return {
        ...s,
        accuracyPct: att > 0 ? Math.round((s.correct / att) * 100) : 0,
      };
    });

    // Cohort / Topper Comparison
    const allExamSubs = await prisma.competitiveExamSubmission.findMany({
      where: { competitiveExamId: id },
      select: { id: true, marksObtained: true, totalTimeTaken: true },
      orderBy: [{ marksObtained: 'desc' }, { totalTimeTaken: 'asc' }],
    });
    const totalParticipants = allExamSubs.length;
    const topperSub = allExamSubs[0] || null;
    const avgScore =
      totalParticipants > 0
        ? Number((allExamSubs.reduce((acc, s) => acc + (Number(s.marksObtained) || 0), 0) / totalParticipants).toFixed(2))
        : Number(submission.marksObtained) || 0;
    const rankIdx = allExamSubs.findIndex((s) => s.id === submission.id);
    const rank = rankIdx >= 0 ? rankIdx + 1 : 1;
    const belowCount = allExamSubs.filter((s) => Number(s.marksObtained) < Number(submission.marksObtained)).length;
    const percentile =
      totalParticipants > 1 ? Math.round((belowCount / (totalParticipants - 1)) * 100) : 100;

    const topperComparison = {
      studentScore: Number(submission.marksObtained) || 0,
      topperScore: topperSub ? Number(topperSub.marksObtained) : Number(submission.marksObtained) || 0,
      averageScore: avgScore,
      studentTime: Number(submission.totalTimeTaken) || 0,
      topperTime: topperSub ? Number(topperSub.totalTimeTaken) : Number(submission.totalTimeTaken) || 0,
      rank,
      totalParticipants,
      percentile,
    };

    const examPayload = {
      ...examInfoObj,
      ...examMeta,
      questions: hideKeyForStudent
        ? (submission.competitiveExam?.questions || []).map((q: any) => ({ ...q, correctAnswer: null }))
        : submission.competitiveExam?.questions,
    };

    res.json({ 
      success: true, 
      answerKeyHidden: hideKeyForStudent,
      data: { 
        ...submission,
        answerKeyHidden: hideKeyForStudent,
        responses: enrichedResponses,
        subjectBreakdown,
        topperComparison,
        exam: examPayload
      } 
    });
  } catch (error: any) {
    console.error('getStudentResult error:', error);
    res.status(500).json({ success: false, message: error?.message || "Failed to fetch result" });
  }
};

export const deleteCompetitiveExam = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.$executeRawUnsafe(
      `DELETE FROM "CompetitiveExamSession" WHERE "competitiveExamId" = $1`,
      id
    ).catch(() => {});
    await prisma.competitiveExam.delete({ where: { id } });
    res.json({ success: true, message: "Exam deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to delete exam" });
  }
};

export const updateCompetitiveExam = async (req: Request, res: Response) => {
  try {
    await ensureTablesExist();
    const { id } = req.params;
    const {
      title, duration, startTime, endTime, totalMarks, passMarks, negativeMarks, isPublished,
      pattern, sections, marksPerQuestion, targetClassNames, targetClassIds, targetMode, targetStudentIds, allowRetake, shuffleQuestions, resultsPublished, answerKeyPublished, strictLockMode
    } = req.body;
    
    const dataToUpdate: any = {};
    if (title !== undefined) dataToUpdate.title = title;
    if (duration !== undefined) dataToUpdate.duration = Number(duration);
    if (startTime !== undefined) dataToUpdate.startTime = new Date(startTime);
    if (endTime !== undefined) dataToUpdate.endTime = new Date(endTime);
    if (totalMarks !== undefined) dataToUpdate.totalMarks = Number(totalMarks);
    if (passMarks !== undefined) dataToUpdate.passMarks = Number(passMarks);
    if (negativeMarks !== undefined) dataToUpdate.negativeMarks = Number(negativeMarks);
    if (isPublished !== undefined) dataToUpdate.isPublished = Boolean(isPublished);

    const exam = await prisma.competitiveExam.update({
      where: { id },
      data: dataToUpdate
    });

    if (
      pattern !== undefined || sections !== undefined || marksPerQuestion !== undefined ||
      targetClassNames !== undefined || targetClassIds !== undefined || targetMode !== undefined ||
      targetStudentIds !== undefined || allowRetake !== undefined ||
      shuffleQuestions !== undefined || resultsPublished !== undefined || answerKeyPublished !== undefined ||
      strictLockMode !== undefined
    ) {
      const existingMeta = (await getExamMetaMap([id]))[id] || {};
      const nextTargetStudentIds = targetStudentIds !== undefined
        ? (Array.isArray(targetStudentIds) ? targetStudentIds.map((s: any) => String(s)).filter(Boolean) : [])
        : (existingMeta.targetStudentIds || []);
      const nextTargetMode = (targetMode !== undefined ? targetMode === 'STUDENTS' : existingMeta.targetMode === 'STUDENTS')
        && nextTargetStudentIds.length > 0
        ? 'STUDENTS'
        : 'CLASS';
      await prisma.$executeRawUnsafe(
        `UPDATE "CompetitiveExam" SET "pattern" = $1, "sectionsJson" = $2, "marksPerQuestion" = $3, "targetClassNames" = $4, "targetClassIds" = $5, "allowRetake" = $6, "shuffleQuestions" = $7, "resultsPublished" = $8, "answerKeyPublished" = $9, "strictLockMode" = $10, "targetMode" = $11, "targetStudentIds" = $12 WHERE "id" = $13`,
        String(pattern ?? existingMeta.pattern ?? 'CUSTOM'),
        sections !== undefined ? JSON.stringify(sections) : JSON.stringify(existingMeta.sections || []),
        Number(marksPerQuestion ?? existingMeta.marksPerQuestion ?? 4),
        targetClassNames !== undefined ? JSON.stringify(targetClassNames) : JSON.stringify(existingMeta.targetClassNames || []),
        targetClassIds !== undefined ? JSON.stringify(targetClassIds) : JSON.stringify(existingMeta.targetClassIds || []),
        allowRetake !== undefined ? Boolean(allowRetake) : (existingMeta.allowRetake !== false),
        shuffleQuestions !== undefined ? Boolean(shuffleQuestions) : Boolean(existingMeta.shuffleQuestions),
        resultsPublished !== undefined ? Boolean(resultsPublished) : (existingMeta.resultsPublished === true),
        answerKeyPublished !== undefined ? Boolean(answerKeyPublished) : (existingMeta.answerKeyPublished !== false),
        strictLockMode !== undefined ? Boolean(strictLockMode) : Boolean(existingMeta.strictLockMode),
        nextTargetMode,
        JSON.stringify(nextTargetStudentIds),
        id
      ).catch(() => {});
    }

    const updatedMeta = (await getExamMetaMap([id]))[id] || {};
    res.json({ success: true, data: { ...exam, ...updatedMeta } });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to update exam" });
  }
};

export const updateCompetitiveQuestion = async (req: Request, res: Response) => {
  try {
    await ensureTablesExist();
    const { questionId } = req.params;
    const { questionText, questionType, imageUrl, options, correctAnswer, marks, chapterName, difficulty, explanation } = req.body;
    
    const dataToUpdate: any = {};
    if (questionText !== undefined) dataToUpdate.questionText = questionText;
    if (questionType !== undefined) dataToUpdate.questionType = questionType;
    if (imageUrl !== undefined) dataToUpdate.imageUrl = imageUrl;
    if (options !== undefined) dataToUpdate.options = typeof options === 'string' ? options : JSON.stringify(options);
    if (correctAnswer !== undefined) dataToUpdate.correctAnswer = correctAnswer;
    if (marks !== undefined) dataToUpdate.marks = Number(marks);
    if (chapterName !== undefined) dataToUpdate.chapterName = chapterName;
    if (difficulty !== undefined) dataToUpdate.difficulty = difficulty;

    const q = await prisma.competitiveExamQuestion.update({
      where: { id: questionId },
      data: dataToUpdate
    });
    if (explanation !== undefined) {
      await prisma.$executeRawUnsafe(
        `UPDATE "CompetitiveExamQuestion" SET "explanation" = $1 WHERE "id" = $2`,
        explanation || null,
        questionId
      ).catch(() => {});
    }
    res.json({ success: true, data: { ...q, explanation: explanation ?? null } });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to update question" });
  }
};

export const deleteCompetitiveQuestion = async (req: Request, res: Response) => {
  try {
    const { questionId } = req.params;
    await prisma.competitiveExamQuestion.delete({ where: { id: questionId } });
    res.json({ success: true, message: "Question deleted successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Failed to delete question" });
  }
};

export const clearDummyExams = async (req: Request, res: Response) => {
  try {
    // Find all mock/sample/dummy exams by keyword
    const dummyExams = await prisma.competitiveExam.findMany({
      where: {
        OR: [
          { title: { contains: 'Mock', mode: 'insensitive' } },
          { title: { contains: 'Speed Practice', mode: 'insensitive' } },
          { title: { contains: 'Sample', mode: 'insensitive' } },
          { title: { contains: 'Dummy', mode: 'insensitive' } },
          { title: { contains: 'Test #', mode: 'insensitive' } },
          { title: { contains: 'Grand Mock', mode: 'insensitive' } },
          { title: { contains: 'All India', mode: 'insensitive' } },
        ]
      },
      select: { id: true }
    });

    const dummyIds = dummyExams.map(e => e.id);

    if (dummyIds.length > 0) {
      for (const id of dummyIds) {
        await prisma.competitiveExamResponse.deleteMany({
          where: { submission: { competitiveExamId: id } }
        }).catch(() => {});
        await prisma.competitiveExamSubmission.deleteMany({
          where: { competitiveExamId: id }
        }).catch(() => {});
        await prisma.competitiveExamQuestion.deleteMany({
          where: { competitiveExamId: id }
        }).catch(() => {});
        await prisma.competitiveExam.delete({
          where: { id }
        }).catch(() => {});
      }
    }

    return res.json({
      success: true,
      message: `Cleared ${dummyIds.length} dummy/mock exam records. Database is now 100% clean.`,
      deletedCount: dummyIds.length
    });
  } catch (error: any) {
    console.error('clearDummyExams error:', error);
    return res.status(500).json({ success: false, message: error?.message || 'Failed to clear dummy exams' });
  }
};

export const populateSampleQuestions = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const exam = await prisma.competitiveExam.findUnique({ where: { id } });
    if (!exam) return res.status(404).json({ success: false, message: 'Exam not found' });

    const isNeet = exam.title && (exam.title.toUpperCase().includes('NEET') || exam.title.toUpperCase().includes('BIO'));
    const sampleSet = isNeet ? SAMPLE_NEET_QUESTIONS : SAMPLE_JEE_QUESTIONS;

    const created = [];
    for (const q of sampleSet) {
      const saved = await prisma.competitiveExamQuestion.create({
        data: {
          competitiveExamId: id,
          questionText: q.questionText,
          questionType: 'MCQ',
          options: JSON.stringify(q.options),
          correctAnswer: q.correctAnswer,
          marks: q.marks || 4,
          chapterName: q.chapterName,
          difficulty: q.difficulty || 'MEDIUM'
        }
      });
      created.push(saved);
    }

    res.status(200).json({
      success: true,
      message: `Successfully populated ${created.length} sample NTA questions!`,
      data: created
    });
  } catch (error: any) {
    console.error('populateSampleQuestions error:', error);
    res.status(500).json({ success: false, message: error?.message || 'Failed to populate sample questions' });
  }
};

// Re-evaluate all existing submissions for an exam after answer key or marking updates
export const reEvaluateExamSubmissions = async (req: Request, res: Response) => {
  try {
    await ensureTablesExist();
    const { id } = req.params;
    const exam = await prisma.competitiveExam.findUnique({
      where: { id },
      include: { questions: true }
    });
    if (!exam) {
      return res.status(404).json({ success: false, message: 'Competitive exam not found' });
    }

    const metaMap = await getExamMetaMap([id]);
    const examMeta = metaMap[id] || {};
    const submissions = await prisma.competitiveExamSubmission.findMany({
      where: { competitiveExamId: id },
      include: { responses: true }
    });

    let updatedCount = 0;
    for (const sub of submissions) {
      const respByQ = new Map(sub.responses.map((r) => [r.questionId, r]));
      let marksObtained = 0;

      for (const q of exam.questions) {
        const resp = respByQ.get(q.id);
        const chosenRaw = resp?.selectedOption !== undefined && resp?.selectedOption !== null
          ? String(resp.selectedOption).trim()
          : null;
        const evalRes = evaluateQuestionResponse({
          question: q,
          chosenRaw,
          exam,
          examMeta,
        });
        marksObtained += evalRes.scoreDelta;

        if (resp && resp.isCorrect !== evalRes.isCorrect) {
          await prisma.competitiveExamResponse.update({
            where: { id: resp.id },
            data: { isCorrect: evalRes.isCorrect }
          });
        }
      }

      const finalMarks = Number(marksObtained.toFixed(2));
      await prisma.competitiveExamSubmission.update({
        where: { id: sub.id },
        data: { marksObtained: finalMarks }
      });
      updatedCount += 1;
    }

    return res.json({
      success: true,
      message: `Re-evaluated ${updatedCount} submission(s) using the updated answer key & marking scheme.`,
      data: { examId: id, updatedCount }
    });
  } catch (error: any) {
    console.error('reEvaluateExamSubmissions error:', error);
    return res.status(500).json({ success: false, message: error?.message || 'Failed to re-evaluate submissions' });
  }
};

// Question-wise Item Analysis (accuracy %, error rate %, avg time, option distractor distribution)
export const getExamItemAnalysis = async (req: Request, res: Response) => {
  try {
    await ensureTablesExist();
    const { id } = req.params;
    const exam = await prisma.competitiveExam.findUnique({
      where: { id },
      include: {
        subject: true,
        class: true,
        questions: true,
        submissions: { include: { responses: true } }
      }
    });
    if (!exam) {
      return res.status(404).json({ success: false, message: 'Competitive exam not found' });
    }

    const metaMap = await getExamMetaMap([id]);
    const examMeta = metaMap[id] || {};
    const totalSubmissions = exam.submissions.length;

    const items = exam.questions.map((q, idx) => {
      const opts = parseOptionsArray(q.options);
      const qType = String(q.questionType || 'MCQ').toUpperCase();
      const letters = ['A', 'B', 'C', 'D', 'E', 'F'];
      const optionCounts: Record<string, number> = {};
      if (qType !== 'NUMERIC' && qType !== 'INTEGER') {
        opts.forEach((_, i) => {
          if (letters[i]) optionCounts[letters[i]] = 0;
        });
      }

      let attemptedCount = 0;
      let correctCount = 0;
      let partialCount = 0;
      let incorrectCount = 0;
      let skippedCount = 0;
      let totalTimeSeconds = 0;

      for (const sub of exam.submissions) {
        const resp = sub.responses.find((r) => r.questionId === q.id);
        const chosen = resp?.selectedOption !== undefined && resp?.selectedOption !== null
          ? String(resp.selectedOption).trim()
          : '';
        totalTimeSeconds += Math.max(0, Number(resp?.timeTakenSeconds) || 0);

        if (!chosen) {
          skippedCount += 1;
          continue;
        }

        attemptedCount += 1;
        const evalRes = evaluateQuestionResponse({
          question: q,
          chosenRaw: chosen,
          exam,
          examMeta,
        });
        if (evalRes.isCorrect) correctCount += 1;
        else if (evalRes.isPartial) partialCount += 1;
        else incorrectCount += 1;

        if (qType === 'NUMERIC' || qType === 'INTEGER') {
          optionCounts[chosen] = (optionCounts[chosen] || 0) + 1;
        } else {
          const pickedLetters = normalizeOptionLettersSet(chosen, opts);
          for (const l of pickedLetters) {
            optionCounts[l] = (optionCounts[l] || 0) + 1;
          }
        }
      }

      const accuracyPct = attemptedCount > 0 ? Math.round(((correctCount + partialCount * 0.5) / attemptedCount) * 100) : 0;
      const overallCorrectPct = totalSubmissions > 0 ? Math.round((correctCount / totalSubmissions) * 100) : 0;
      const errorRatePct = attemptedCount > 0 ? Math.round((incorrectCount / attemptedCount) * 100) : 0;
      const avgTimeSeconds = totalSubmissions > 0 ? Math.round(totalTimeSeconds / totalSubmissions) : 0;

      return {
        id: q.id,
        questionNumber: idx + 1,
        questionText: q.questionText,
        questionType: qType,
        chapterName: q.chapterName || '',
        difficulty: q.difficulty || 'MEDIUM',
        marks: Number(q.marks || examMeta?.marksPerQuestion || 4),
        correctAnswer: q.correctAnswer,
        options: opts,
        totalSubmissions,
        attemptedCount,
        correctCount,
        partialCount,
        incorrectCount,
        skippedCount,
        accuracyPct,
        overallCorrectPct,
        errorRatePct,
        avgTimeSeconds,
        optionDistribution: Object.entries(optionCounts).map(([key, count]) => ({
          option: key,
          count,
          percentage: attemptedCount > 0 ? Math.round((count / attemptedCount) * 100) : 0,
        })),
      };
    });

    const avgExamAccuracy = items.length > 0
      ? Math.round(items.reduce((acc, it) => acc + it.accuracyPct, 0) / items.length)
      : 0;

    return res.json({
      success: true,
      data: {
        exam: {
          id: exam.id,
          title: exam.title,
          totalQuestions: exam.questions.length,
          totalSubmissions,
          avgAccuracyPct: avgExamAccuracy,
        },
        items,
      }
    });
  } catch (error: any) {
    console.error('getExamItemAnalysis error:', error);
    return res.status(500).json({ success: false, message: error?.message || 'Failed to compute item analysis' });
  }
};

// Parse questions from an offline GeneratedPaper and import directly into an online CompetitiveExam
function parseMcqBlocksFromPaperText(rawText: string, subjectName: string): Array<{
  qNum: number | null;
  questionText: string;
  options: string[];
  correctAnswer: string;
  chapterName: string;
  questionType: string;
}> {
  const cleaned = String(rawText || '')
    .replace(/\[(1x4|1x3|2x2|1x1|auto)\]/gi, '')
    .replace(/\[img:[^\]]*\]/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .trim();
  if (!cleaned) return [];

  const lines = cleaned.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const blocks: Array<{ qNum: number | null; rawLines: string[] }> = [];
  let current: { qNum: number | null; rawLines: string[] } | null = null;

  for (const line of lines) {
    // Skip section titles like "I. Answer the following" or "5x1=5 Marks"
    if (/^[IVXLCDM]+\.\s+/i.test(line) || /^\d+\s*[x×*]\s*\d+\s*=/.test(line) || /^marks\s*[:\-]/i.test(line)) {
      continue;
    }
    const qMatch = line.match(/^(?:Q\.?\s*)?(\d+)\.\s*(.+)$/);
    if (qMatch) {
      if (current) blocks.push(current);
      current = { qNum: Number(qMatch[1]), rawLines: [qMatch[2].trim()] };
    } else if (current) {
      current.rawLines.push(line);
    }
  }
  if (current) blocks.push(current);

  const parsed: Array<{
    qNum: number | null;
    questionText: string;
    options: string[];
    correctAnswer: string;
    chapterName: string;
    questionType: string;
  }> = [];

  for (const blk of blocks) {
    let ansLine = '';
    const contentLines: string[] = [];
    for (const rl of blk.rawLines) {
      const aMatch = rl.match(/^(?:Ans(?:wer)?|Key)\s*[:\-]\s*(.+)$/i);
      if (aMatch) {
        ansLine = aMatch[1].trim();
      } else {
        contentLines.push(rl);
      }
    }

    const combined = contentLines.join('\n');
    // Extract (A) ... (B) ... (C) ... (D) ...
    const optRegex = /\(([A-D])\)\s*([\s\S]*?)(?=(?:\s*\([A-D]\)\s*)|$)/g;
    const matches = Array.from(combined.matchAll(optRegex));
    let qText = combined;
    const opts: string[] = [];
    if (matches.length >= 2) {
      const firstIdx = matches[0].index ?? 0;
      qText = combined.slice(0, firstIdx).trim();
      for (const m of matches) {
        opts.push(String(m[2] || '').trim());
      }
    }

    if (!qText) continue;

    let resolvedAnswer = '';
    if (ansLine) {
      const letterIdx = ['A', 'B', 'C', 'D'].indexOf(ansLine.replace(/[()]/g, '').trim().toUpperCase());
      if (letterIdx >= 0 && opts[letterIdx]) {
        resolvedAnswer = opts[letterIdx];
      } else {
        resolvedAnswer = ansLine;
      }
    } else if (opts.length > 0) {
      resolvedAnswer = opts[0];
    } else {
      resolvedAnswer = '0';
    }

    parsed.push({
      qNum: blk.qNum,
      questionText: qText,
      options: opts,
      correctAnswer: resolvedAnswer,
      chapterName: subjectName || 'General',
      questionType: opts.length >= 2 ? 'MCQ' : 'INTEGER',
    });
  }

  return parsed;
}

export const importSavedPaperQuestions = async (req: Request, res: Response) => {
  try {
    await ensureTablesExist();
    const { examId } = req.params;
    const { paperId } = req.body;

    if (!paperId) {
      return res.status(400).json({ success: false, message: 'paperId is required' });
    }

    const exam = await prisma.competitiveExam.findUnique({ where: { id: examId } });
    if (!exam) {
      return res.status(404).json({ success: false, message: 'Competitive exam not found' });
    }

    const paper = await prisma.generatedPaper.findUnique({ where: { id: paperId } });
    if (!paper) {
      return res.status(404).json({ success: false, message: 'Saved paper not found' });
    }

    const metaMap = await getExamMetaMap([examId]);
    const defaultMarks = Number(metaMap[examId]?.marksPerQuestion || 4);

    // Load optional AnswerKey record for this GeneratedPaper
    const answerKeyRecord = await prisma.answerKey.findUnique({ where: { paperId } }).catch(() => null);
    const keyMap: Record<string, string> = {};
    if (answerKeyRecord?.answers) {
      try {
        const parsedKeys = JSON.parse(answerKeyRecord.answers);
        if (Array.isArray(parsedKeys)) {
          for (const item of parsedKeys) {
            const qNo = item?.questionNo ?? item?.qNo ?? item?.number;
            const ans = item?.answer ?? item?.correctAnswer ?? item?.key;
            if (qNo !== undefined && ans !== undefined) keyMap[String(qNo)] = String(ans).trim();
          }
        } else if (parsedKeys && typeof parsedKeys === 'object') {
          for (const [k, v] of Object.entries(parsedKeys)) {
            if (v !== undefined && v !== null) keyMap[String(k)] = String(v).trim();
          }
        }
      } catch {}
    }

    const extracted: Array<{
      qNum: number | null;
      questionText: string;
      options: string[];
      correctAnswer: string;
      chapterName: string;
      questionType: string;
    }> = [];

    const rawContent = String(paper.content || '');
    if (rawContent.startsWith('<!--MCQ_DATA_V2-->')) {
      try {
        const payload = JSON.parse(rawContent.slice('<!--MCQ_DATA_V2-->'.length));
        const subjects: any[] = Array.isArray(payload?.subjects) ? payload.subjects : [];
        for (const sub of subjects) {
          const subName = String(sub?.name || paper.examSubject || 'General').trim();
          extracted.push(...parseMcqBlocksFromPaperText(String(sub?.content || ''), subName));
        }
      } catch {}
    }

    if (extracted.length === 0) {
      extracted.push(...parseMcqBlocksFromPaperText(rawContent, paper.examSubject || 'General'));
    }

    if (extracted.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No numbered questions found in this saved paper to import.'
      });
    }

    const savedQuestions = [];
    for (let i = 0; i < extracted.length; i++) {
      const q = extracted[i];
      const qKeyNum = q.qNum !== null ? String(q.qNum) : String(i + 1);
      let finalCorrect = q.correctAnswer;
      if (keyMap[qKeyNum]) {
        const mapped = keyMap[qKeyNum];
        const lIdx = ['A', 'B', 'C', 'D'].indexOf(mapped.toUpperCase());
        finalCorrect = lIdx >= 0 && q.options[lIdx] ? q.options[lIdx] : mapped;
      }

      const formattedOptions = JSON.stringify(q.options);
      const masterQuestionId = await saveToMasterBankIfNew({
        questionText: q.questionText,
        questionType: q.questionType,
        options: formattedOptions,
        correctAnswer: finalCorrect,
        marks: defaultMarks,
        chapterName: q.chapterName,
        difficulty: 'MEDIUM',
      });

      const saved = await prisma.competitiveExamQuestion.create({
        data: {
          competitiveExamId: examId,
          masterQuestionId,
          questionText: q.questionText,
          questionType: q.questionType,
          options: formattedOptions,
          correctAnswer: finalCorrect,
          marks: defaultMarks,
          chapterName: q.chapterName,
          difficulty: 'MEDIUM',
        }
      });
      savedQuestions.push(saved);
    }

    return res.status(201).json({
      success: true,
      message: `Imported ${savedQuestions.length} question(s) from "${paper.examName}"!`,
      count: savedQuestions.length,
      data: savedQuestions,
    });
  } catch (error: any) {
    console.error('importSavedPaperQuestions error:', error);
    return res.status(500).json({ success: false, message: error?.message || 'Failed to import questions from saved paper' });
  }
};
