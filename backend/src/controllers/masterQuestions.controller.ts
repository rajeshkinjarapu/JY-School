import { Request, Response } from 'express';
import { prisma, getCurrentDbKey } from '../utils/prisma';
import { generateQuizQuestions, parseRawExamTextToMCQs } from '../utils/gemini';

// ==========================================
// MASTER QUESTION BANK (PERMANENT DB STORAGE)
// ==========================================

const masterQuestionSyncedDbs = new Map<string, Promise<void>>();

export const ensureMasterQuestionSchema = async (): Promise<void> => {
  const dbKey = getCurrentDbKey();
  let syncPromise = masterQuestionSyncedDbs.get(dbKey);
  if (!syncPromise) {
    syncPromise = (async () => {
      const statements = [
        `CREATE TABLE IF NOT EXISTS "MasterQuestion" (
          "id" TEXT NOT NULL,
          "subjectId" TEXT NOT NULL,
          "category" TEXT NOT NULL DEFAULT 'GENERAL',
          "subjectName" TEXT,
          "className" TEXT,
          "chapterName" TEXT NOT NULL DEFAULT 'General',
          "topicName" TEXT,
          "difficulty" TEXT NOT NULL DEFAULT 'MEDIUM',
          "questionType" TEXT NOT NULL DEFAULT 'MCQ',
          "questionText" TEXT NOT NULL,
          "imageUrl" TEXT,
          "options" TEXT NOT NULL,
          "correctAnswer" TEXT NOT NULL,
          "marks" DOUBLE PRECISION NOT NULL DEFAULT 4,
          "negativeMarks" DOUBLE PRECISION NOT NULL DEFAULT 1,
          "explanation" TEXT,
          "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
          CONSTRAINT "MasterQuestion_pkey" PRIMARY KEY ("id")
        )`,
        `ALTER TABLE "MasterQuestion" ADD COLUMN IF NOT EXISTS "category" TEXT NOT NULL DEFAULT 'GENERAL'`,
        `ALTER TABLE "MasterQuestion" ADD COLUMN IF NOT EXISTS "subjectName" TEXT`,
        `ALTER TABLE "MasterQuestion" ADD COLUMN IF NOT EXISTS "className" TEXT`,
        `ALTER TABLE "MasterQuestion" ADD COLUMN IF NOT EXISTS "topicName" TEXT`,
        `ALTER TABLE "MasterQuestion" ADD COLUMN IF NOT EXISTS "questionType" TEXT NOT NULL DEFAULT 'MCQ'`,
        `ALTER TABLE "MasterQuestion" ADD COLUMN IF NOT EXISTS "imageUrl" TEXT`,
        `ALTER TABLE "MasterQuestion" ADD COLUMN IF NOT EXISTS "explanation" TEXT`,
        `ALTER TABLE "MasterQuestion" ADD COLUMN IF NOT EXISTS "negativeMarks" DOUBLE PRECISION NOT NULL DEFAULT 1`,
        `ALTER TABLE "CompetitiveExamQuestion" ADD COLUMN IF NOT EXISTS "masterQuestionId" TEXT`,
        `CREATE INDEX IF NOT EXISTS "MasterQuestion_createdAt_idx" ON "MasterQuestion" ("createdAt" DESC)`,
        `CREATE INDEX IF NOT EXISTS "MasterQuestion_category_idx" ON "MasterQuestion" ("category")`,
        `CREATE INDEX IF NOT EXISTS "MasterQuestion_difficulty_idx" ON "MasterQuestion" ("difficulty")`,
        `CREATE INDEX IF NOT EXISTS "MasterQuestion_subjectName_idx" ON "MasterQuestion" ("subjectName")`,
      ];
      for (const stmt of statements) {
        await prisma.$executeRawUnsafe(stmt).catch((err) => {
          console.warn('MasterQuestion schema sync notice:', err?.message);
        });
      }
    })();
    masterQuestionSyncedDbs.set(dbKey, syncPromise);
  }
  return syncPromise;
};

function normalizeMasterSubjectLabel(raw: string = ''): string {
  const s = (raw || '').trim();
  if (!s) return 'General';
  const lower = s.toLowerCase();
  if (lower.includes('math')) return 'Mathematics';
  if (lower.includes('phys')) return 'Physics';
  if (lower.includes('chem')) return 'Chemistry';
  if (lower.includes('bio') || lower.includes('botan') || lower.includes('zool')) return 'Biology';
  if (lower.includes('telugu')) return 'Telugu';
  if (lower.includes('hindi')) return 'Hindi';
  if (lower.includes('eng')) return 'English';
  if (lower.includes('soc') || lower.includes('hist') || lower.includes('geog') || lower.includes('civ')) return 'Social';
  if (lower.includes('scien') || lower.includes('evs')) return 'Science';
  if (lower.includes('mental') || lower.includes('reason') || lower.includes('arith') || lower.includes('mat')) return 'Mental Ability';
  if (lower === 'general') return 'General';
  return s.split(':')[0].trim() || 'General';
}

function extractMasterChapterLabel(q: any): string {
  const raw = (q.topicName || q.chapterName || 'General').trim();
  if (!raw) return 'General';
  if (raw.includes(':')) {
    const after = raw.split(':').slice(1).join(':').trim();
    return after || raw;
  }
  return raw;
}

function getSubjectSearchTerms(subjectName: string): string[] {
  const norm = normalizeMasterSubjectLabel(subjectName);
  const aliasMap: Record<string, string[]> = {
    Mathematics: ['math'],
    Physics: ['phys'],
    Chemistry: ['chem'],
    Biology: ['bio', 'botan', 'zool'],
    Telugu: ['telugu'],
    Hindi: ['hindi'],
    English: ['eng'],
    Social: ['soc', 'hist', 'geog', 'civ'],
    Science: ['scien', 'evs'],
    'Mental Ability': ['mental', 'reason', 'arith', 'mat'],
  };
  return aliasMap[norm] || [String(subjectName).trim()];
}

async function buildMasterQuestionWhere(query: any): Promise<any> {
  const { category, subjectId, subjectName, className, chapterName, difficulty, questionType, search, ids, excludeExamId } = query || {};
  const andConditions: any[] = [];

  if (ids && String(ids).trim()) {
    const idList = String(ids).split(',').map((s) => s.trim()).filter(Boolean);
    if (idList.length > 0) andConditions.push({ id: { in: idList } });
  }
  if (category && category !== 'ALL') {
    andConditions.push({ category: { equals: String(category), mode: 'insensitive' } });
  }
  if (subjectId && subjectId !== 'ALL') {
    andConditions.push({ subjectId: String(subjectId) });
  }
  if (subjectName && subjectName !== 'ALL') {
    const terms = getSubjectSearchTerms(String(subjectName));
    andConditions.push({
      OR: terms.flatMap((t) => [
        { subjectName: { contains: t, mode: 'insensitive' } },
        { chapterName: { contains: t, mode: 'insensitive' } },
        { subject: { name: { contains: t, mode: 'insensitive' } } },
      ]),
    });
  }
  if (className && className !== 'ALL') {
    andConditions.push({ className: { equals: String(className).trim(), mode: 'insensitive' } });
  }
  if (chapterName && chapterName !== 'ALL') {
    const ch = String(chapterName).trim();
    andConditions.push({
      OR: [
        { topicName: { contains: ch, mode: 'insensitive' } },
        { chapterName: { contains: ch, mode: 'insensitive' } },
      ],
    });
  }
  if (difficulty && difficulty !== 'ALL') {
    andConditions.push({ difficulty: { equals: String(difficulty), mode: 'insensitive' } });
  }
  if (questionType && questionType !== 'ALL') {
    andConditions.push({ questionType: { equals: String(questionType), mode: 'insensitive' } });
  }
  if (search && String(search).trim()) {
    const q = String(search).trim();
    andConditions.push({
      OR: [
        { questionText: { contains: q, mode: 'insensitive' } },
        { chapterName: { contains: q, mode: 'insensitive' } },
        { topicName: { contains: q, mode: 'insensitive' } },
        { subjectName: { contains: q, mode: 'insensitive' } },
        { options: { contains: q, mode: 'insensitive' } },
      ],
    });
  }
  if (excludeExamId && String(excludeExamId).trim()) {
    const examQs = await prisma.competitiveExamQuestion.findMany({
      where: { competitiveExamId: String(excludeExamId).trim() },
      select: { masterQuestionId: true, questionText: true },
    }).catch(() => []);
    const excludedIds = Array.from(new Set(examQs.map((e: any) => e.masterQuestionId).filter(Boolean))) as string[];
    const excludedTexts = Array.from(new Set(examQs.map((e: any) => e.questionText).filter(Boolean))) as string[];
    if (excludedIds.length > 0) andConditions.push({ id: { notIn: excludedIds } });
    if (excludedTexts.length > 0) andConditions.push({ questionText: { notIn: excludedTexts } });
  }

  return andConditions.length > 0 ? { AND: andConditions } : {};
}

export const getMasterQuestionStats = async (req: Request, res: Response) => {
  try {
    await ensureMasterQuestionSchema();
    const { category, className } = req.query;

    const baseWhere: any = {};
    if (category && category !== 'ALL') {
      baseWhere.category = { equals: String(category), mode: 'insensitive' };
    }
    if (className && className !== 'ALL') {
      baseWhere.className = { equals: String(className).trim(), mode: 'insensitive' };
    }

    const [total, metaRows, allClassesRows, allSubjectsRows] = await Promise.all([
      prisma.masterQuestion.count(),
      prisma.masterQuestion.findMany({
        where: baseWhere,
        select: {
          subjectId: true,
          subjectName: true,
          chapterName: true,
          topicName: true,
          difficulty: true,
        },
      }),
      prisma.masterQuestion.findMany({
        where: { className: { not: null } },
        distinct: ['className'],
        select: { className: true },
      }).catch(() => []),
      prisma.subject.findMany({
        select: { id: true, name: true },
      }).catch(() => []),
    ]);

    const subjectNameById = new Map<string, string>();
    for (const s of allSubjectsRows || []) {
      if (s?.id && s?.name) subjectNameById.set(s.id, s.name);
    }

    const subjectTreeCounts: Record<string, number> = {};
    const chaptersBySubject: Record<string, Record<string, number>> = {};
    const dashboardSubjectCounts: Record<string, number> = {
      Mathematics: 0,
      Physics: 0,
      Chemistry: 0,
      Biology: 0,
      English: 0,
      'Social Studies': 0,
      Other: 0,
    };
    const uniqueSubSet = new Set<string>();
    const uniqueTopicSet = new Set<string>();
    let easy = 0;
    let medium = 0;
    let hard = 0;

    for (const row of metaRows) {
      const linkedSubName = row.subjectId ? subjectNameById.get(row.subjectId) || '' : '';
      const subLabel = normalizeMasterSubjectLabel(row.subjectName || linkedSubName || row.chapterName || '');
      subjectTreeCounts[subLabel] = (subjectTreeCounts[subLabel] || 0) + 1;
      if (!chaptersBySubject[subLabel]) chaptersBySubject[subLabel] = {};
      const chLabel = extractMasterChapterLabel(row);
      chaptersBySubject[subLabel][chLabel] = (chaptersBySubject[subLabel][chLabel] || 0) + 1;

      if (subLabel === 'Mathematics') dashboardSubjectCounts.Mathematics += 1;
      else if (subLabel === 'Physics') dashboardSubjectCounts.Physics += 1;
      else if (subLabel === 'Chemistry') dashboardSubjectCounts.Chemistry += 1;
      else if (subLabel === 'Biology') dashboardSubjectCounts.Biology += 1;
      else if (subLabel === 'English') dashboardSubjectCounts.English += 1;
      else if (subLabel === 'Social') dashboardSubjectCounts['Social Studies'] += 1;
      else dashboardSubjectCounts.Other += 1;

      uniqueSubSet.add(subLabel.toLowerCase());
      uniqueTopicSet.add(chLabel.toLowerCase());

      const d = String(row.difficulty || 'MEDIUM').toUpperCase();
      if (d === 'EASY') easy += 1;
      else if (d === 'HARD') hard += 1;
      else medium += 1;
    }

    const classOptions = Array.from(
      new Set((allClassesRows || []).map((r: any) => String(r.className || '').trim()).filter(Boolean))
    );

    res.json({
      success: true,
      data: {
        total,
        filteredTotal: metaRows.length,
        subjectTreeCounts,
        chaptersBySubject,
        dashboardSubjectCounts,
        classOptions,
        difficultyStats: { easy, medium, hard },
        uniqueSubjectCount: uniqueSubSet.size,
        uniqueTopicCount: uniqueTopicSet.size,
      },
    });
  } catch (error: any) {
    console.error('getMasterQuestionStats error:', error);
    res.status(500).json({ success: false, message: error?.message || 'Failed to load question bank stats' });
  }
};

export const getMasterQuestions = async (req: Request, res: Response) => {
  try {
    await ensureMasterQuestionSchema();
    const filter = await buildMasterQuestionWhere(req.query);
    const hasPagination = req.query.page !== undefined || req.query.limit !== undefined;
    const idsOnly = String(req.query.idsOnly || '') === 'true';

    if (idsOnly) {
      const idRows = await prisma.masterQuestion.findMany({
        where: filter,
        select: { id: true },
        orderBy: { createdAt: 'desc' },
      });
      return res.json({ success: true, data: idRows.map((r) => r.id), total: idRows.length });
    }

    const page = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const limit = Math.min(200, Math.max(1, parseInt(String(req.query.limit || '30'), 10) || 30));
    const skip = (page - 1) * limit;

    let questions: any[];
    let totalCount = 0;

    try {
      if (hasPagination) {
        const [cnt, rows] = await Promise.all([
          prisma.masterQuestion.count({ where: filter }),
          prisma.masterQuestion.findMany({
            where: filter,
            include: {
              subject: true,
              _count: { select: { examQuestions: true } },
            },
            orderBy: { createdAt: 'desc' },
            skip,
            take: limit,
          }),
        ]);
        totalCount = cnt;
        questions = rows;
      } else {
        questions = await prisma.masterQuestion.findMany({
          where: filter,
          include: {
            subject: true,
            _count: { select: { examQuestions: true } },
          },
          orderBy: { createdAt: 'desc' },
        });
        totalCount = questions.length;
      }
    } catch (innerErr: any) {
      console.warn('getMasterQuestions primary query fallback:', innerErr?.message);
      if (hasPagination) {
        const [cnt, rows] = await Promise.all([
          prisma.masterQuestion.count({ where: filter }),
          prisma.masterQuestion.findMany({
            where: filter,
            include: { subject: true },
            orderBy: { createdAt: 'desc' },
            skip,
            take: limit,
          }),
        ]);
        totalCount = cnt;
        questions = rows;
      } else {
        questions = await prisma.masterQuestion.findMany({
          where: filter,
          include: { subject: true },
          orderBy: { createdAt: 'desc' },
        });
        totalCount = questions.length;
      }
    }

    res.json({
      success: true,
      data: questions,
      pagination: {
        total: totalCount,
        page: hasPagination ? page : 1,
        limit: hasPagination ? limit : totalCount,
        totalPages: hasPagination ? Math.max(1, Math.ceil(totalCount / limit)) : 1,
      },
    });
  } catch (error: any) {
    console.error('getMasterQuestions error:', error);
    res.status(500).json({ success: false, message: error?.message || 'Failed to fetch master questions' });
  }
};

// Helper: resolve a valid Subject ID so MasterQuestion never fails FK if user only passes subjectName
async function resolveMasterSubjectId(subjectId?: string | null, subjectName?: string | null): Promise<string> {
  if (subjectId && String(subjectId).trim()) {
    const exists = await prisma.subject.findUnique({ where: { id: String(subjectId) }, select: { id: true } }).catch(() => null);
    if (exists) return exists.id;
  }
  if (subjectName && String(subjectName).trim()) {
    const byName = await prisma.subject.findFirst({
      where: { name: { contains: String(subjectName).trim(), mode: 'insensitive' } },
      select: { id: true },
    }).catch(() => null);
    if (byName) return byName.id;
  }
  const first = await prisma.subject.findFirst({ select: { id: true } });
  if (first) return first.id;
  throw new Error('No subjects found in school database. Please create at least one subject first.');
}

// Safe numeric parser helper that never returns NaN to Prisma
const safeParseFloat = (val: any, fallback: number): number => {
  if (val === undefined || val === null || val === '') return fallback;
  const n = typeof val === 'number' ? val : parseFloat(String(val).trim());
  return isNaN(n) ? fallback : n;
};

// Safe answer key resolver that maps 'A', 'B', 'C', 'D' to the actual option text if needed
const resolveCorrectAnswer = (ans: any, options: string[]): string => {
  if (!ans && options.length > 0) return options[0];
  const strAns = String(ans).trim();
  const letterIdxMap: Record<string, number> = { A: 0, B: 1, C: 2, D: 3, '1': 0, '2': 1, '3': 2, '4': 3 };
  const idx = letterIdxMap[strAns.toUpperCase()];
  if (idx !== undefined && options[idx]) {
    return options[idx];
  }
  return strAns;
};

export const addMasterQuestion = async (req: Request, res: Response) => {
  try {
    await ensureMasterQuestionSchema();
    const {
      category,
      subjectId,
      subjectName,
      className,
      chapterName,
      topicName,
      difficulty,
      questionType,
      questionText,
      imageUrl,
      options,
      correctAnswer,
      marks,
      negativeMarks,
      explanation,
    } = req.body;

    if (!questionText || !String(questionText).trim()) {
      return res.status(400).json({ success: false, message: 'Question text is required' });
    }

    const optionsArray = Array.isArray(options)
      ? options
      : typeof options === 'string'
      ? (() => { try { return JSON.parse(options); } catch { return ['Option A', 'Option B', 'Option C', 'Option D']; } })()
      : ['Option A', 'Option B', 'Option C', 'Option D'];

    const formattedOptions = JSON.stringify(optionsArray);
    const resolvedSubjectId = await resolveMasterSubjectId(subjectId, subjectName || chapterName);
    const resolvedAnswer = resolveCorrectAnswer(correctAnswer, optionsArray);

    const safeMarks = safeParseFloat(marks, 4);
    const safeNegativeMarks = safeParseFloat(negativeMarks, 0);

    const q = await prisma.masterQuestion.create({
      data: {
        category: category || 'GENERAL',
        subjectId: resolvedSubjectId,
        subjectName: subjectName || (chapterName ? String(chapterName).split(':')[0].trim() : 'General'),
        className: className || null,
        chapterName: chapterName || 'General',
        topicName: topicName || null,
        difficulty: difficulty || 'MEDIUM',
        questionType: questionType || 'MCQ',
        questionText: String(questionText).trim(),
        imageUrl: imageUrl || null,
        options: formattedOptions,
        correctAnswer: resolvedAnswer,
        marks: safeMarks,
        negativeMarks: safeNegativeMarks,
        explanation: explanation || null,
      },
      include: { subject: true, _count: { select: { examQuestions: true } } },
    });
    res.status(201).json({ success: true, data: q });
  } catch (error: any) {
    console.error('addMasterQuestion error:', error);
    res.status(500).json({ success: false, message: error?.message || 'Failed to add question to master bank' });
  }
};

export const bulkAddMasterQuestions = async (req: Request, res: Response) => {
  try {
    await ensureMasterQuestionSchema();
    const { questions, category, subjectId, subjectName, className } = req.body;
    if (!Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ success: false, message: 'No questions provided' });
    }

    const defaultSubjectId = await resolveMasterSubjectId(subjectId, subjectName);

    const savedQuestions = [];
    for (const q of questions) {
      const qText = String(q.questionText || '').trim();
      if (!qText) continue;

      // Skip exact duplicate in Master Bank
      const existing = await prisma.masterQuestion.findFirst({
        where: { questionText: qText },
        select: { id: true },
      });
      if (existing) {
        savedQuestions.push(existing);
        continue;
      }

      const optionsArray: string[] = Array.isArray(q.options)
        ? q.options.map((opt: any) => String(opt ?? '').trim())
        : typeof q.options === 'string'
        ? (() => {
            try {
              const parsed = JSON.parse(q.options);
              return Array.isArray(parsed) ? parsed.map((o: any) => String(o ?? '').trim()) : [q.options];
            } catch {
              return ['Option A', 'Option B', 'Option C', 'Option D'];
            }
          })()
        : ['Option A', 'Option B', 'Option C', 'Option D'];

      const formattedOptions = JSON.stringify(optionsArray);

      // Per-row subject resolution if specified
      const rowSubjectName = q.subjectName || subjectName || (q.chapterName ? String(q.chapterName).split(':')[0].trim() : 'General');
      let rowSubjectId = q.subjectId || defaultSubjectId;
      if (!q.subjectId && q.subjectName && q.subjectName !== subjectName) {
        try {
          rowSubjectId = await resolveMasterSubjectId(undefined, q.subjectName);
        } catch {
          rowSubjectId = defaultSubjectId;
        }
      }

      const resolvedAnswer = resolveCorrectAnswer(q.correctAnswer, optionsArray);
      const safeMarks = safeParseFloat(q.marks, 4);
      const safeNegativeMarks = safeParseFloat(q.negativeMarks, 0);

      const saved = await prisma.masterQuestion.create({
        data: {
          category: q.category || category || 'GENERAL',
          subjectId: rowSubjectId,
          subjectName: rowSubjectName,
          className: q.className || className || null,
          chapterName: q.chapterName || `${rowSubjectName}: ${q.topicName || 'General'}`,
          topicName: q.topicName || null,
          difficulty: q.difficulty || 'MEDIUM',
          questionType: q.questionType || 'MCQ',
          questionText: qText,
          imageUrl: q.imageUrl || null,
          options: formattedOptions,
          correctAnswer: resolvedAnswer,
          marks: safeMarks,
          negativeMarks: safeNegativeMarks,
          explanation: q.explanation || null,
        },
      });
      savedQuestions.push(saved);
    }

    res.status(201).json({
      success: true,
      count: savedQuestions.length,
      message: `Saved ${savedQuestions.length} questions permanently to Master Question Bank`,
      data: savedQuestions,
    });
  } catch (error: any) {
    console.error('bulkAddMasterQuestions error:', error);
    res.status(500).json({ success: false, message: error?.message || 'Failed to bulk save master questions' });
  }
};

export const parseMasterTextAI = async (req: Request, res: Response) => {
  try {
    const { rawText, defaultMarks = 4, chapterName = 'General', apiKey, autoSolve = true } = req.body;
    if (!rawText || typeof rawText !== 'string' || !rawText.trim()) {
      return res.status(400).json({ success: false, message: 'Please provide exam text to parse' });
    }

    const parsedQuestions = await parseRawExamTextToMCQs(
      rawText,
      Number(defaultMarks) || 4,
      chapterName || 'General',
      apiKey,
      autoSolve !== false
    );

    if (!Array.isArray(parsedQuestions) || parsedQuestions.length === 0) {
      return res.status(422).json({ success: false, message: 'Could not extract valid questions from the provided text' });
    }

    res.status(200).json({
      success: true,
      count: parsedQuestions.length,
      questions: parsedQuestions,
    });
  } catch (error: any) {
    console.error('parseMasterTextAI error:', error);
    res.status(500).json({ success: false, message: error?.message || 'Failed to parse text questions' });
  }
};

export const updateMasterQuestion = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const {
      category,
      subjectId,
      subjectName,
      className,
      chapterName,
      topicName,
      difficulty,
      questionType,
      questionText,
      imageUrl,
      options,
      correctAnswer,
      marks,
      negativeMarks,
      explanation,
    } = req.body;

    const formattedOptions = Array.isArray(options)
      ? JSON.stringify(options)
      : typeof options === 'string'
      ? options
      : undefined;

    const q = await prisma.masterQuestion.update({
      where: { id },
      data: {
        ...(category !== undefined ? { category } : {}),
        ...(subjectId !== undefined ? { subjectId: subjectId || null } : {}),
        ...(subjectName !== undefined ? { subjectName } : {}),
        ...(className !== undefined ? { className } : {}),
        ...(chapterName !== undefined ? { chapterName } : {}),
        ...(topicName !== undefined ? { topicName } : {}),
        ...(difficulty !== undefined ? { difficulty } : {}),
        ...(questionType !== undefined ? { questionType } : {}),
        ...(questionText !== undefined ? { questionText } : {}),
        ...(imageUrl !== undefined ? { imageUrl } : {}),
        ...(formattedOptions !== undefined ? { options: formattedOptions } : {}),
        ...(correctAnswer !== undefined ? { correctAnswer } : {}),
        ...(marks !== undefined ? { marks: Number(marks) } : {}),
        ...(negativeMarks !== undefined ? { negativeMarks: Number(negativeMarks) } : {}),
        ...(explanation !== undefined ? { explanation } : {}),
      },
      include: { subject: true, _count: { select: { examQuestions: true } } },
    });
    res.status(200).json({ success: true, data: q });
  } catch (error: any) {
    console.error('updateMasterQuestion error:', error);
    res.status(500).json({ success: false, message: error?.message || 'Failed to update question in master bank' });
  }
};

export const generateMasterQuestionsAI = async (req: Request, res: Response) => {
  try {
    const { category, subjectId, subjectName, className, chapterName, prompt, count, difficulty, apiKey, previewOnly } = req.body;
    const file = (req as any).file;

    let basePrompt: string;
    if (file) {
      basePrompt = `Extract or generate ${count || 10} ${difficulty === 'MIXED' || !difficulty ? 'well-balanced (EASY, MEDIUM, HARD)' : difficulty} multiple choice questions from the uploaded document/image.
Chapter: ${chapterName || 'General'}.
Additional Instructions: ${prompt || 'Extract all questions accurately with 4 options, correct answer, and explanation.'}.
Return ONLY a valid JSON array. Each object must have: "questionText", "options" (array of 4 strings), "correctAnswer" (must match one option exactly), "difficulty" ("EASY" | "MEDIUM" | "HARD"), "questionType" ("MCQ"), "explanation". Do not include markdown.`;
    } else {
      basePrompt = `Generate ${count || 5} ${difficulty === 'MIXED' || !difficulty ? 'well-balanced (EASY, MEDIUM, HARD)' : difficulty} multiple choice questions.
Class: ${className || '10th'}, Subject: ${subjectName || 'General'}, Chapter: ${chapterName || 'General'}.
Prompt: ${prompt || 'Generate standard MCQ questions'}.
Return ONLY a valid JSON array. Each object must have: "questionText", "options" (array of 4 strings), "correctAnswer" (must match one option exactly), "difficulty" ("EASY" | "MEDIUM" | "HARD"), "questionType" ("MCQ"), "explanation". Do not include markdown.`;
    }

    const generatedArray = await generateQuizQuestions(basePrompt, file, apiKey);

    if (previewOnly === true || previewOnly === 'true') {
      return res.status(200).json({
        success: true,
        count: generatedArray.length,
        questions: generatedArray,
      });
    }

    const resolvedSubjectId = await resolveMasterSubjectId(subjectId, subjectName || chapterName);

    const savedQuestions = [];
    for (const q of generatedArray) {
      const saved = await prisma.masterQuestion.create({
        data: {
          category: category || 'GENERAL',
          subjectId: resolvedSubjectId,
          subjectName: subjectName || (chapterName ? String(chapterName).split(':')[0].trim() : 'General'),
          className: className || null,
          chapterName: chapterName || 'General',
          questionText: q.questionText,
          questionType: q.questionType || 'MCQ',
          options: JSON.stringify(q.options),
          correctAnswer: q.correctAnswer,
          explanation: q.explanation || null,
          marks: 4,
          negativeMarks: 0,
          difficulty: q.difficulty || (difficulty === 'MIXED' ? 'MEDIUM' : difficulty) || 'MEDIUM',
        },
      });
      savedQuestions.push(saved);
    }

    res.status(201).json({ success: true, data: savedQuestions });
  } catch (error) {
    console.error('AI Generation Error:', error);
    res.status(500).json({ success: false, message: 'Failed to generate master questions with AI' });
  }
};

export const deleteMasterQuestion = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.$transaction([
      prisma.competitiveExamQuestion.updateMany({
        where: { masterQuestionId: id },
        data: { masterQuestionId: null },
      }),
      prisma.masterQuestion.delete({ where: { id } }),
    ]);
    res.json({ success: true, message: 'Question deleted successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: 'Failed to delete question' });
  }
};

export const bulkDeleteMasterQuestions = async (req: Request, res: Response) => {
  try {
    await ensureMasterQuestionSchema();
    const rawIds = Array.isArray(req.body?.ids) ? req.body.ids : [];
    const cleanIds: string[] = Array.from(
      new Set(rawIds.map((x: unknown) => String(x ?? '').trim()).filter(Boolean))
    );

    if (cleanIds.length === 0) {
      return res.status(400).json({ success: false, message: 'Select at least one question to delete' });
    }

    const [, deleteResult] = await prisma.$transaction([
      prisma.competitiveExamQuestion.updateMany({
        where: { masterQuestionId: { in: cleanIds } },
        data: { masterQuestionId: null },
      }),
      prisma.masterQuestion.deleteMany({
        where: { id: { in: cleanIds } },
      }),
    ]);

    res.json({
      success: true,
      deletedCount: deleteResult.count,
      message: `Deleted ${deleteResult.count} question${deleteResult.count === 1 ? '' : 's'} successfully`,
    });
  } catch (error: any) {
    console.error('bulkDeleteMasterQuestions error:', error);
    res.status(500).json({ success: false, message: error?.message || 'Failed to delete selected questions' });
  }
};

export const syncExamQuestionsToMasterBank = async (_req: Request, res: Response) => {
  try {
    await ensureMasterQuestionSchema();
    const examQuestions = await prisma.competitiveExamQuestion.findMany({
      include: {
        competitiveExam: {
          include: {
            class: true,
            subject: true,
          },
        },
      },
    });

    let syncedCount = 0;
    for (const eq of examQuestions) {
      if (eq.masterQuestionId) continue;

      const qText = (eq.questionText || '').trim();
      if (!qText) continue;

      let existing = await prisma.masterQuestion.findFirst({
        where: { questionText: qText },
        select: { id: true },
      });

      if (!existing) {
        const subjectName = eq.competitiveExam?.subject?.name || (eq.chapterName ? eq.chapterName.split(':')[0].trim() : 'General');
        const resolvedSubjectId = await resolveMasterSubjectId(eq.competitiveExam?.subjectId, subjectName);
        const className = eq.competitiveExam?.class?.name || null;
        const examTitleUpper = (eq.competitiveExam?.title || '').toUpperCase();
        const inferredCategory = examTitleUpper.includes('JEE')
          ? 'JEE'
          : examTitleUpper.includes('NEET')
          ? 'NEET'
          : examTitleUpper.includes('NAVODAYA')
          ? 'NAVODAYA'
          : 'SCHOOL';

        existing = await prisma.masterQuestion.create({
          data: {
            category: inferredCategory,
            subjectId: resolvedSubjectId,
            subjectName,
            className,
            chapterName: eq.chapterName || subjectName || 'General',
            difficulty: eq.difficulty || 'MEDIUM',
            questionType: eq.questionType || 'MCQ',
            questionText: qText,
            imageUrl: eq.imageUrl || null,
            options: eq.options || JSON.stringify(['Option A', 'Option B', 'Option C', 'Option D']),
            correctAnswer: eq.correctAnswer || 'A',
            marks: eq.marks || 4,
            negativeMarks: 0,
          },
          select: { id: true },
        });
        syncedCount += 1;
      }

      await prisma.competitiveExamQuestion.update({
        where: { id: eq.id },
        data: { masterQuestionId: existing.id },
      });
    }

    const totalInBank = await prisma.masterQuestion.count();
    res.json({
      success: true,
      syncedCount,
      totalInBank,
      message: syncedCount > 0
        ? `Synced ${syncedCount} exam questions to Master Question Bank`
        : 'All exam questions are already in Master Question Bank',
    });
  } catch (error: any) {
    console.error('syncExamQuestionsToMasterBank error:', error);
    res.status(500).json({ success: false, message: error?.message || 'Failed to sync exam questions' });
  }
};
