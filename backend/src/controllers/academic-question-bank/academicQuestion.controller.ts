import { Response } from 'express';
import { prisma } from '../../utils/prisma';
import { AuthRequest } from '../../middlewares/auth';
import {
  errorResponse,
  paginatedResponse,
  successResponse,
} from '../../utils/response';
import { generateGeminiContentWithFallback } from '../../utils/gemini';

export const VALID_QUESTION_TYPES: string[] = [
  'MCQ',
  'VSA_2M',
  'SA_4M',
  'LA_8M',
  'ASSERTION_REASON',
  'MATCH',
  'FILL_BLANKS',
  'PASSAGE',
  'DIAGRAM',
  'DESCRIPTIVE',
];

export const VALID_EXAM_TYPES: string[] = [
  'SA_1',
  'FA_1',
  'SA_2',
  'FA_2',
  'UNIT',
  'STATE_BOARD',
  'MODEL',
  'CUSTOM',
];

export const VALID_DIFFICULTIES: string[] = ['EASY', 'MEDIUM', 'HARD'];

const DEFAULT_MARKS_BY_TYPE: Record<string, number> = {
  MCQ: 1,
  VSA_2M: 2,
  SA_4M: 4,
  LA_8M: 8,
  ASSERTION_REASON: 1,
  MATCH: 4,
  FILL_BLANKS: 1,
  PASSAGE: 4,
  DIAGRAM: 4,
  DESCRIPTIVE: 2,
};

const sanitizeQuestionInput = (body: any) => {
  const data: any = {};

  const type = VALID_QUESTION_TYPES.includes(body.type) ? body.type : 'DESCRIPTIVE';
  data.type = type;

  if (body.classId) data.classId = String(body.classId);
  if (body.subjectId) data.subjectId = String(body.subjectId);
  if (body.examType && VALID_EXAM_TYPES.includes(body.examType)) {
    data.examType = body.examType;
  }
  if (body.chapter !== undefined) data.chapter = body.chapter ? String(body.chapter) : null;
  if (body.topic !== undefined) data.topic = body.topic ? String(body.topic) : null;
  if (body.difficulty && VALID_DIFFICULTIES.includes(body.difficulty)) {
    data.difficulty = body.difficulty;
  }
  if (body.questionText) data.questionText = String(body.questionText);
  if (body.imageUrl) data.imageUrl = String(body.imageUrl);
  if (body.marks !== undefined && body.marks !== null && body.marks !== '') {
    data.marks = Number(body.marks);
  } else {
    data.marks = DEFAULT_MARKS_BY_TYPE[type] ?? 1;
  }

  if (body.optionsJson !== undefined) {
    data.optionsJson = body.optionsJson
      ? typeof body.optionsJson === 'string'
        ? body.optionsJson
        : JSON.stringify(body.optionsJson)
      : null;
  }
  if (body.correctAnswer !== undefined) {
    data.correctAnswer = body.correctAnswer ? String(body.correctAnswer) : null;
  }
  if (body.assertion !== undefined) {
    data.assertion = body.assertion ? String(body.assertion) : null;
  }
  if (body.reason !== undefined) {
    data.reason = body.reason ? String(body.reason) : null;
  }
  if (body.matchRowsJson !== undefined) {
    data.matchRowsJson = body.matchRowsJson
      ? typeof body.matchRowsJson === 'string'
        ? body.matchRowsJson
        : JSON.stringify(body.matchRowsJson)
      : null;
  }
  if (body.passageText !== undefined) {
    data.passageText = body.passageText ? String(body.passageText) : null;
  }
  if (body.solution !== undefined) {
    data.solution = body.solution ? String(body.solution) : null;
  }
  if (body.tags !== undefined) {
    data.tags = body.tags ? String(body.tags) : '';
  }

  return data;
};

// List questions with advanced filtering + pagination
export const getQuestions = async (req: AuthRequest, res: Response) => {
  try {
    const {
      classId,
      subjectId,
      type,
      examType,
      difficulty,
      chapter,
      topic,
      search,
      tag,
      page = '1',
      limit = '50',
    } = req.query;

    const where: any = {};
    if (classId) where.classId = String(classId);
    if (subjectId) where.subjectId = String(subjectId);
    if (type && VALID_QUESTION_TYPES.includes(String(type))) where.type = String(type);
    if (examType && VALID_EXAM_TYPES.includes(String(examType))) where.examType = String(examType);
    if (difficulty && VALID_DIFFICULTIES.includes(String(difficulty))) where.difficulty = String(difficulty);
    if (chapter) where.chapter = String(chapter);
    if (topic) where.topic = String(topic);
    if (tag) where.tags = { contains: String(tag) };

    if (search) {
      where.OR = [
        { questionText: { contains: String(search), mode: 'insensitive' } },
        { chapter: { contains: String(search), mode: 'insensitive' } },
        { topic: { contains: String(search), mode: 'insensitive' } },
        { tags: { contains: String(search), mode: 'insensitive' } },
      ];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(200, Math.max(1, Number(limit) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [questions, total] = await Promise.all([
      prisma.academicQuestion.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take: limitNum,
      include: {
        subject: { select: { name: true, code: true } },
        class: { select: { name: true, section: true } },
        createdBy: { select: { name: true, role: true } },
      },
    }),
      prisma.academicQuestion.count({ where }),
    ]);

    return paginatedResponse(res, questions, total, pageNum, limitNum, 'Questions fetched successfully');
  } catch (error: any) {
    console.error('Error fetching academic questions:', error);
    return errorResponse(res, 'Internal server error fetching questions', 500);
  }
};

export const getQuestionById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const question = await prisma.academicQuestion.findUnique({
      where: { id },
      include: {
        subject: { select: { name: true, code: true } },
        class: { select: { name: true, section: true } },
        createdBy: { select: { name: true, role: true } },
      },
    });

    if (!question) return errorResponse(res, 'Question not found', 404);
    return successResponse(res, question, 'Question fetched successfully');
  } catch (error: any) {
    console.error('Error fetching academic question:', error);
    return errorResponse(res, 'Internal server error fetching question', 500);
  }
};

export const createQuestion = async (req: AuthRequest, res: Response) => {
  try {
    const body = req.body;
    if (!body.classId || !body.subjectId || !body.questionText) {
      return errorResponse(res, 'classId, subjectId and questionText are required', 400);
    }
    if (!body.type || !VALID_QUESTION_TYPES.includes(body.type)) {
      return errorResponse(res, 'Valid question type is required', 400);
    }

    const data = sanitizeQuestionInput(body);
    data.createdById = req.user?.id;

    const question = await prisma.academicQuestion.create({ data });
    return successResponse(res, question, 'Question created successfully', 201);
  } catch (error: any) {
    console.error('Error creating academic question:', error);
    return errorResponse(res, error.message || 'Internal server error creating question', 500);
  }
};

export const updateQuestion = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const existing = await prisma.academicQuestion.findUnique({ where: { id } });
    if (!existing) return errorResponse(res, 'Question not found', 404);

    // Teachers can only edit their own questions; admins can edit any
    if (
      req.user?.role !== 'SUPER_ADMIN' && req.user?.role !== 'ADMIN') {
      if (existing.createdById && existing.createdById !== req.user?.id) {
        return errorResponse(res, 'You can only edit your own questions', 403);
      }
    }

    const data = sanitizeQuestionInput(req.body);
    const question = await prisma.academicQuestion.update({ where: { id }, data });
    return successResponse(res, question, 'Question updated successfully');
  } catch (error: any) {
    console.error('Error updating academic question:', error);
    return errorResponse(res, error.message || 'Internal server error updating question', 500);
  }
};

export const deleteQuestion = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const existing = await prisma.academicQuestion.findUnique({ where: { id } });
    if (!existing) return errorResponse(res, 'Question not found', 404);

    await prisma.academicQuestion.delete({ where: { id } });
    return successResponse(res, null, 'Question deleted successfully');
  } catch (error: any) {
    console.error('Error deleting academic question:', error);
    return errorResponse(res, 'Internal server error deleting question', 500);
  }
};

// Distinct chapters/topics/types per subject
export const getQuestionMeta = async (req: AuthRequest, res: Response) => {
  try {
    const { subjectId, classId } = req.query;
    const where: any = {};
    if (subjectId) where.subjectId = String(subjectId);
    if (classId) where.classId = String(classId);

    const questions = await prisma.academicQuestion.findMany({
      where,
      select: { subject: { select: { id: true, name: true } }, class: { select: { id: true, name: true, section: true } }, chapter: true, topic: true, type: true, examType: true, difficulty: true },
    });

    const meta: any = {
      subjects: [], types: VALID_QUESTION_TYPES, examTypes: VALID_EXAM_TYPES, difficulties: VALID_DIFFICULTIES, chapters: [], topics: [] };

    const subjectSet = new Map<string, { id: string; name: string }>();
    const classSet = new Map<string, { id: string; name: string; section: string }>();
    const chapterSet = new Set<string>();
    const topicSet = new Set<string>();

    questions.forEach((q) => {
      if (q.subject?.id) subjectSet.set(q.subject.id, { id: q.subject.id, name: q.subject.name });
      if (q.class?.id) classSet.set(q.class.id, { id: q.class.id, name: q.class.name, section: q.class.section });
      if (q.chapter) chapterSet.add(q.chapter);
      if (q.topic) topicSet.add(q.topic);
    });

    meta.subjects = Array.from(subjectSet.values());
    meta.classes = Array.from(classSet.values());
    meta.chapters = Array.from(chapterSet).sort();
    meta.topics = Array.from(topicSet).sort();

    return successResponse(res, meta, 'Metadata fetched successfully');
  } catch (error: any) {
    console.error('Error fetching academic question metadata:', error);
    return errorResponse(res, 'Internal server error fetching metadata', 500);
  }
};

export const getQuestionStats = async (req: AuthRequest, res: Response) => {
  try {
    const { classId, subjectId } = req.query;
    const where: any = {};
    if (classId) where.classId = String(classId);
    if (subjectId) where.subjectId = String(subjectId);

    const all = await prisma.academicQuestion.findMany({ where, select: { subject: { select: { name: true } }, type: true, examType: true, difficulty: true } });

    const bySubject: Record<string, number> = {};
    const byType: Record<string, number> = {};
    const byExamType: Record<string, number> = {};
    const byDifficulty: Record<string, number> = {};

    all.forEach((q) => {
      const sub = q.subject?.name || 'Unknown';
      bySubject[sub] = (bySubject[sub] || 0) + 1;
      byType[q.type] = (byType[q.type] || 0) + 1;
      byExamType[q.examType] = (byExamType[q.examType] || 0) + 1;
      byDifficulty[q.difficulty] = (byDifficulty[q.difficulty] || 0) + 1;
    });

    return successResponse(res, { total: all.length, bySubject, byType, byExamType, byDifficulty }, 'Stats fetched successfully');
  } catch (error: any) {
    console.error('Error fetching academic question stats:', error);
    return errorResponse(res, 'Internal server error fetching stats', 500);
  }
};

export const bulkCreateQuestions = async (req: AuthRequest, res: Response) => {
  try {
    const { questions } = req.body;
    if (!Array.isArray(questions) || questions.length === 0) {
      return errorResponse(res, 'questions array is required', 400);
    }

    const dataToCreate = questions
      .filter((q: any) => q.classId && q.subjectId && q.questionText && VALID_QUESTION_TYPES.includes(q.type))
      .map((q: any) => ({
        ...sanitizeQuestionInput(q),
        createdById: req.user?.id,
      }));

    if (dataToCreate.length === 0) {
      return errorResponse(res, 'No valid questions to create', 400);
    }

    const result = await prisma.academicQuestion.createMany({ data: dataToCreate, skipDuplicates: true });
    return successResponse(res, { created: result.count }, `${result.count} questions created successfully`, 201);
  } catch (error: any) {
    console.error('Bulk create academic questions error:', error);
    return errorResponse(res, error.message || 'Server error during bulk create', 500);
  }
};

// AI-generated academic questions using Gemini
export const generateQuestionsAI = async (req: AuthRequest, res: Response) => {
  try {
    const {
      topic,
      subject,
      chapter,
      class: className,
      type = 'MCQ',
      count = 10,
      difficulty = 'MEDIUM',
      marks,
      examType = 'CUSTOM',
      customApiKey,
    } = req.body;

    if (!topic && !chapter) {
      return errorResponse(res, 'topic or chapter is required', 400);
    }

    const countNum = Math.min(50, Math.max(1, Number(count) || 10));
    const marksNum = marks ? Number(marks) : DEFAULT_MARKS_BY_TYPE[type] ?? 1;

    const subjectPart = subject ? `Subject: ${subject}.` : '';
    const classPart = className ? `Class/Standard: ${className}.` : '';
    const chapterPart = chapter ? `Chapter: ${chapter}.` : '';
    const topicPart = topic ? `Topic: ${topic}.` : '';

    const typeInstruction =
      type === 'MCQ'
        ? `Each MCQ MUST have exactly 4 options and a correct answer.`
        : type === 'ASSERTION_REASON'
        ? `Each Assertion-Reason question has an Assertion (A) and a Reason (R). Use the standard 4 options: (A) Both true, R explains A; (B) Both true, R does not explain A; (C) A true R false; (D) A false R true.`
        : type === 'MATCH'
        ? `Each Match-the-Following question provides a list of left items and a list of right items.`
        : type === 'FILL_BLANKS'
        ? `Each Fill-in-the-Blanks question uses underscores (___) for the blank(s).`
        : type === 'PASSAGE'
        ? `Each Passage question includes a passage/case-study text and 2-4 sub-questions (i), (ii)...`
        : `Generate ${type} questions with concise, exam-style wording.`;

    const systemInstruction = `You are an expert academic question setter for school examinations (State Board / CBSE / competitive foundations).
Generate exactly ${countNum} high-quality ${type} questions on the given topic.
${typeInstruction}
${classPart} ${subjectPart} ${chapterPart} ${topicPart}
Difficulty: ${difficulty}. Marks per question: ${marksNum}.
If math or formulas appear, wrap them in LaTeX with single dollar signs (e.g. $x^2$, $\\frac{a}{b}$).
Return ONLY a raw JSON array. Never include markdown fences or prose.
Each object MUST strictly follow this schema (include every field; use null for optional fields you cannot fill):
{
  "type": "${type}",
  "questionText": "string",
  "marks": ${marksNum},
  "difficulty": "${difficulty}",
  "chapter": ${chapter ? `"${chapter.replace(/"/g, '\\"')}"` : 'null'},
  "topic": ${topic ? `"${topic.replace(/"/g, '\\"')}"` : 'null'},
  "options": ["optA", "optB", "optC", "optD"],
  "correctAnswer": "exact option text or letter",
  "assertion": null,
  "reason": null,
  "matchRows": [{ "left": "l1", "right": "r1" }],
  "passageText": null,
  "solution": "short answer key / explanation"
}
For non-MCQ types, set "options" to [].`;

    const response = await generateGeminiContentWithFallback(
      customApiKey || undefined,
      {
        contents: [
          {
            text: `Generate ${countNum} ${type} questions.${subjectPart} ${chapterPart} ${topicPart} Exam type: ${examType}.`,
          },
        ],
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
        },
      },
    );

    const text = response?.text || '';
    let parsed: any[] = [];
    try {
      const json = JSON.parse(text);
      parsed = Array.isArray(json) ? json : (json.questions || []);
    } catch {
      const arrMatch = text.match(/\[[\s\S]*\]/);
      if (arrMatch) {
        try {
          parsed = JSON.parse(arrMatch[0]);
        } catch {
          parsed = [];
        }
      }
    }

    if (!Array.isArray(parsed) || parsed.length === 0) {
      return errorResponse(res, 'AI returned no parseable questions. Try again.', 502);
    }

    // Normalize AI output into AcademicQuestion-compatible shape
    const normalized = parsed.slice(0, countNum).map((q: any) => {
      const qType = VALID_QUESTION_TYPES.includes(q.type) ? q.type : type;
      const marks = Number(q.marks) || marksNum;
      return {
        type: qType,
        marks,
        difficulty: VALID_DIFFICULTIES.includes(q.difficulty) ? q.difficulty : difficulty,
        examType,
        chapter: q.chapter || chapter || null,
        topic: q.topic || topic || null,
        questionText: String(q.questionText || '').trim(),
        optionsJson:
          Array.isArray(q.options) && q.options.length > 0
            ? JSON.stringify(q.options)
            : null,
        correctAnswer: q.correctAnswer ? String(q.correctAnswer) : null,
        assertion: q.assertion ? String(q.assertion) : null,
        reason: q.reason ? String(q.reason) : null,
        matchRowsJson:
          Array.isArray(q.matchRows) && q.matchRows.length > 0
            ? JSON.stringify(q.matchRows)
            : null,
        passageText: q.passageText ? String(q.passageText) : null,
        solution: q.solution ? String(q.solution) : null,
        tags: `ai-generated,${qType.toLowerCase()}`,
      };
    }).filter((q: any) => q.questionText.length > 0);

    return successResponse(res, { questions: normalized }, `AI generated ${normalized.length} questions successfully`);
  } catch (error: any) {
    console.error('AI generate academic questions error:', error);
    return errorResponse(res, error.message || 'AI generation failed. Check Gemini API key.', 500);
  }
};
