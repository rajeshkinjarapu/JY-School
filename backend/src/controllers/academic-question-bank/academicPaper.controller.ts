import { Response } from 'express';
import { prisma } from '../../utils/prisma';
import { AuthRequest } from '../../middlewares/auth';
import {
  errorResponse,
  paginatedResponse,
  successResponse,
} from '../../utils/response';
import { VALID_EXAM_TYPES } from './academicQuestion.controller';

const ADMIN_ROLES = ['SUPER_ADMIN', 'ADMIN'];

const canEdit = (req: AuthRequest, createdById: string | null): boolean => {
  if (!req.user) return false;
  if (ADMIN_ROLES.includes(req.user.role)) return true;
  return !!createdById && createdById === req.user.id;
};

// List papers with filters
export const getPapers = async (req: AuthRequest, res: Response) => {
  try {
    const { classId, className, subjectId, examType, isPublished, page = '1', limit = '50' } = req.query;
    const where: any = {};
    if (classId) where.classId = String(classId);
    // Class-level filter: matches every section of the given class name (sections are hidden in the UI).
    if (className) where.class = { name: String(className) };
    if (subjectId) where.subjectId = String(subjectId);
    if (examType && VALID_EXAM_TYPES.includes(String(examType))) where.examType = String(examType);
    if (isPublished !== undefined) where.isPublished = String(isPublished) === 'true';

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(200, Math.max(1, Number(limit) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [papers, total] = await Promise.all([
      prisma.academicPaper.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limitNum,
        include: {
          subject: { select: { name: true, code: true } },
          class: { select: { name: true, section: true } },
          createdBy: { select: { name: true, role: true } },
          _count: { select: { items: true } },
        },
      }),
      prisma.academicPaper.count({ where }),
    ]);

    return paginatedResponse(res, papers, total, pageNum, limitNum, 'Papers fetched successfully');
  } catch (error: any) {
    console.error('Error fetching academic papers:', error);
    return errorResponse(res, 'Internal server error fetching papers', 500);
  }
};

// Get paper detail with populated questions
export const getPaperById = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const paper = await prisma.academicPaper.findUnique({
      where: { id },
      include: {
        subject: { select: { name: true, code: true } },
        class: { select: { name: true, section: true } },
        createdBy: { select: { name: true, role: true } },
        items: { orderBy: { orderNo: 'asc' }, include: { question: true } },
      },
    });
    if (!paper) return errorResponse(res, 'Paper not found', 404);

    let sections: any[] = [];
    try {
      sections = JSON.parse(paper.sectionsJson || '[]');
    } catch {
      sections = [];
    }

    const questionMap = new Map(paper.items.map((it) => [it.questionId, it]));

    const populatedSections = sections.map((sec: any) => {
      const qIds: string[] = Array.isArray(sec.questionIds) ? sec.questionIds : [];
      const questions = qIds
        .map((qid) => {
          const item = questionMap.get(qid);
          if (!item?.question) return null;
          return {
            ...item.question,
            marksOverride: item.marksOverride,
            customText: item.customText,
            paperItemId: item.id,
          };
        })
        .filter(Boolean);
      return { ...sec, questions };
    });

    return successResponse(res, { ...paper, sections: populatedSections }, 'Paper fetched successfully');
  } catch (error: any) {
    console.error('Error fetching academic paper:', error);
    return errorResponse(res, 'Internal server error fetching paper', 500);
  }
};

const buildItemData = (sections: any[], paperId: string) => {
  const items: any[] = [];
  sections.forEach((sec: any) => {
    const qIds: string[] = Array.isArray(sec.questionIds) ? sec.questionIds : [];
    qIds.forEach((qid, idx) => {
      items.push({
        paperId,
        questionId: qid,
        sectionId: sec.id,
        orderNo: idx,
        marksOverride: sec.marksOverride ? Number(sec.marksOverride) : undefined,
        customText: sec.customText || undefined,
      });
    });
  });
  return items;
};

export const createPaper = async (req: AuthRequest, res: Response) => {
  try {
    const body = req.body;
    if (!body.title || !body.classId) {
      return errorResponse(res, 'title and classId are required', 400);
    }
    if (!Array.isArray(body.sections) || body.sections.length === 0) {
      return errorResponse(res, 'At least one section is required', 400);
    }

    const data: any = {
      title: String(body.title),
      classId: String(body.classId),
      subjectId: body.subjectId ? String(body.subjectId) : null,
      examType: body.examType && VALID_EXAM_TYPES.includes(body.examType) ? body.examType : 'CUSTOM',
      totalMarks: body.totalMarks !== undefined ? Number(body.totalMarks) : 80,
      duration: body.duration !== undefined ? Number(body.duration) : 180,
      instructions: body.instructions ? String(body.instructions) : null,
      sectionsJson: JSON.stringify(body.sections),
      templateId: body.templateId ? String(body.templateId) : null,
      paperMetaJson: body.paperMetaJson ? String(body.paperMetaJson) : (body.paperMeta ? JSON.stringify(body.paperMeta) : null),
      createdById: req.user?.id,
    };

    const paper = await prisma.academicPaper.create({ data });

    const items = buildItemData(body.sections, paper.id);
    if (items.length > 0) {
      await prisma.academicPaperItem.createMany({ data: items });
    }

    return successResponse(res, paper, 'Paper created successfully', 201);
  } catch (error: any) {
    console.error('Error creating academic paper:', error);
    return errorResponse(res, error.message || 'Internal server error creating paper', 500);
  }
};

export const updatePaper = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const existing = await prisma.academicPaper.findUnique({ where: { id } });
    if (!existing) return errorResponse(res, 'Paper not found', 404);

    if (!canEdit(req, existing.createdById)) {
      return errorResponse(res, 'You can only edit your own papers', 403);
    }

    const body = req.body;
    const data: any = {};
    if (body.title !== undefined) data.title = String(body.title);
    if (body.classId !== undefined) data.classId = String(body.classId);
    if (body.subjectId !== undefined) data.subjectId = body.subjectId ? String(body.subjectId) : null;
    if (body.examType !== undefined && VALID_EXAM_TYPES.includes(body.examType)) data.examType = body.examType;
    if (body.totalMarks !== undefined) data.totalMarks = Number(body.totalMarks);
    if (body.duration !== undefined) data.duration = Number(body.duration);
    if (body.instructions !== undefined) data.instructions = body.instructions ? String(body.instructions) : null;
    if (body.templateId !== undefined) data.templateId = body.templateId ? String(body.templateId) : null;
    if (body.paperMetaJson !== undefined || body.paperMeta !== undefined) {
      data.paperMetaJson = body.paperMetaJson
        ? String(body.paperMetaJson)
        : body.paperMeta
          ? JSON.stringify(body.paperMeta)
          : null;
    }

    if (Array.isArray(body.sections)) {
      data.sectionsJson = JSON.stringify(body.sections);
    }

    const paper = await prisma.academicPaper.update({ where: { id }, data });

    if (Array.isArray(body.sections)) {
      await prisma.academicPaperItem.deleteMany({ where: { paperId: id } });
      const items = buildItemData(body.sections, id);
      if (items.length > 0) {
        await prisma.academicPaperItem.createMany({ data: items });
      }
    }

    return successResponse(res, paper, 'Paper updated successfully');
  } catch (error: any) {
    console.error('Error updating academic paper:', error);
    return errorResponse(res, error.message || 'Internal server error updating paper', 500);
  }
};

export const deletePaper = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const existing = await prisma.academicPaper.findUnique({ where: { id } });
    if (!existing) return errorResponse(res, 'Paper not found', 404);

    await prisma.academicPaper.delete({ where: { id } });
    return successResponse(res, null, 'Paper deleted successfully');
  } catch (error: any) {
    console.error('Error deleting academic paper:', error);
    return errorResponse(res, 'Internal server error deleting paper', 500);
  }
};

export const publishPaper = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const { publish } = req.body;
    const existing = await prisma.academicPaper.findUnique({ where: { id } });
    if (!existing) return errorResponse(res, 'Paper not found', 404);

    const paper = await prisma.academicPaper.update({
      where: { id },
      data: { isPublished: publish !== false },
    });
    return successResponse(res, paper, `Paper ${paper.isPublished ? 'published' : 'unpublished'} successfully`);
  } catch (error: any) {
    console.error('Error publishing academic paper:', error);
    return errorResponse(res, 'Internal server error publishing paper', 500);
  }
};

// Seeded scramble: deterministic shuffle per set code; remap MCQ correct answer
const createSeededRandom = (seedString: string) => {
  let seed = 0;
  for (let i = 0; i < seedString.length; i++) seed += seedString.charCodeAt(i);
  return () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
};

const seededShuffle = <T,>(array: T[], rng: () => number): T[] => {
  const copy = [...array];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

export const getScrambledPaperSet = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const setCode = String(req.query.set || 'A').toUpperCase().slice(0, 1);

    const paper = await prisma.academicPaper.findUnique({
      where: { id },
      include: { items: { orderBy: { orderNo: 'asc' }, include: { question: true } } },
    });
    if (!paper) return errorResponse(res, 'Paper not found', 404);

    let sections: any[] = [];
    try {
      sections = JSON.parse(paper.sectionsJson || '[]');
    } catch {
      sections = [];
    }

    const questionMap = new Map(paper.items.map((it) => [it.questionId, it.question]));
    const rng = createSeededRandom(`paper-${id}-set-${setCode}`);

    const scrambledSections = sections.map((sec: any) => {
      const qIds: string[] = Array.isArray(sec.questionIds) ? sec.questionIds : [];
      const questions = qIds
        .map((qid) => questionMap.get(qid))
        .filter((q): q is NonNullable<typeof q> => !!q);

      const shuffled = seededShuffle(questions, rng).map((q: any) => {
        if (q.type !== 'MCQ' || !q.optionsJson) return q;
        try {
          const opts = JSON.parse(q.optionsJson);
          if (!Array.isArray(opts) || opts.length !== 4) return q;
          const labeled = opts.map((text: string, i: number) => ({ label: String.fromCharCode(65 + i), text }));
          const shuffledOpts = seededShuffle(labeled, rng);
          const correctLabel = (q.correctAnswer || '').trim().toUpperCase();
          const correctIdx = shuffledOpts.findIndex((o) => o.label === correctLabel);
          return {
            ...q,
            optionsJson: JSON.stringify(shuffledOpts.map((o) => o.text)),
            correctAnswer: correctIdx >= 0 ? String.fromCharCode(65 + correctIdx) : q.correctAnswer,
          };
        } catch {
          return q;
        }
      });

      return { ...sec, questions: shuffled };
    });

    return successResponse(
      res,
      { ...paper, paperCode: `SET ${setCode}`, sections: scrambledSections },
      'Scrambled paper generated successfully',
    );
  } catch (error: any) {
    console.error('Error scrambling academic paper:', error);
    return errorResponse(res, 'Internal server error scrambling paper', 500);
  }
};

export const getPaperStats = async (req: AuthRequest, res: Response) => {
  try {
    const { classId, subjectId } = req.query;
    const where: any = {};
    if (classId) where.classId = String(classId);
    if (subjectId) where.subjectId = String(subjectId);

    const all = await prisma.academicPaper.findMany({ where, select: { examType: true, isPublished: true, subject: { select: { name: true } } } });

    const byExamType: Record<string, number> = {};
    const bySubject: Record<string, number> = {};
    let published = 0;

    all.forEach((p) => {
      byExamType[p.examType] = (byExamType[p.examType] || 0) + 1;
      const sub = p.subject?.name || 'Unknown';
      bySubject[sub] = (bySubject[sub] || 0) + 1;
      if (p.isPublished) published += 1;
    });

    return successResponse(res, { total: all.length, published, byExamType, bySubject }, 'Paper stats fetched successfully');
  } catch (error: any) {
    console.error('Error fetching academic paper stats:', error);
    return errorResponse(res, 'Internal server error fetching stats', 500);
  }
};
