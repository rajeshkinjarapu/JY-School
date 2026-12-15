import { Response } from 'express';
import { prisma, getCurrentDbKey } from '../../utils/prisma';
import { AuthRequest } from '../../middlewares/auth';
import { errorResponse, successResponse } from '../../utils/response';
import { ensureAcademicQuestionBankTables } from '../../utils/ensureAcademicQuestionBankTables';
import { BUILT_IN_PAPER_BLUEPRINTS } from '../../utils/builtInPaperBlueprints';

const ADMIN_ROLES = ['SUPER_ADMIN', 'ADMIN'];
const seededTemplateDbs = new Set<string>();

const canModifyCustom = (req: AuthRequest, createdById: string | null): boolean => {
  if (!req.user) return false;
  if (ADMIN_ROLES.includes(req.user.role)) return true;
  return !!createdById && createdById === req.user.id;
};

const safeJsonParse = <T,>(raw: string | null | undefined, fallback: T): T => {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
};

export const ensureBuiltInTemplatesSeeded = async (): Promise<void> => {
  await ensureAcademicQuestionBankTables();
  const dbKey = getCurrentDbKey();
  if (seededTemplateDbs.has(dbKey)) return;

  try {
    const existing = await prisma.academicPaperTemplate.findMany({
      where: { id: { in: BUILT_IN_PAPER_BLUEPRINTS.map((b) => b.id) } },
      select: { id: true },
    });
    const existingIds = new Set(existing.map((e) => e.id));
    const missing = BUILT_IN_PAPER_BLUEPRINTS.filter((b) => !existingIds.has(b.id));

    if (missing.length > 0) {
      await prisma.academicPaperTemplate.createMany({
        data: missing.map((b) => ({
          id: b.id,
          name: b.name,
          description: b.description,
          className: b.className,
          subjectName: b.subjectName,
          boardType: b.boardType,
          examType: b.examType,
          totalMarks: b.totalMarks,
          durationMinutes: b.durationMinutes,
          durationLabel: b.durationLabel,
          instructions: b.instructions,
          headerConfigJson: JSON.stringify(b.headerConfig),
          blueprintJson: JSON.stringify(b.sections),
          isBuiltIn: true,
          isDefault: b.isDefault,
          createdByName: 'System Blueprint',
        })),
        skipDuplicates: true,
      });
    }
    seededTemplateDbs.add(dbKey);
  } catch (err: any) {
    console.warn('Notice seeding built-in paper templates:', err?.message);
  }
};

const serializeTemplate = (row: any) => ({
  ...row,
  headerConfig: safeJsonParse(row.headerConfigJson, {}),
  sections: safeJsonParse(row.blueprintJson, []),
});

export const getTemplates = async (req: AuthRequest, res: Response) => {
  try {
    await ensureBuiltInTemplatesSeeded();

    const {
      className,
      subjectName,
      boardType,
      examType,
      search,
      matchForPaper,
    } = req.query;

    const where: any = {};
    const andClauses: any[] = [];

    if (className && String(className).trim()) {
      const cls = String(className).trim();
      if (String(matchForPaper) === 'true') {
        andClauses.push({
          OR: [
            { className: { equals: cls, mode: 'insensitive' } },
            { className: { equals: 'ALL', mode: 'insensitive' } },
          ],
        });
      } else {
        andClauses.push({ className: { equals: cls, mode: 'insensitive' } });
      }
    }

    if (subjectName && String(subjectName).trim()) {
      const sub = String(subjectName).trim();
      if (String(matchForPaper) === 'true') {
        andClauses.push({
          OR: [
            { subjectName: { equals: sub, mode: 'insensitive' } },
            { subjectName: { equals: 'ALL', mode: 'insensitive' } },
          ],
        });
      } else {
        andClauses.push({ subjectName: { equals: sub, mode: 'insensitive' } });
      }
    }

    if (boardType && String(boardType).trim()) {
      where.boardType = String(boardType).trim();
    }
    if (examType && String(examType).trim()) {
      where.examType = String(examType).trim();
    }
    if (search && String(search).trim()) {
      const q = String(search).trim();
      andClauses.push({
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { description: { contains: q, mode: 'insensitive' } },
          { subjectName: { contains: q, mode: 'insensitive' } },
          { className: { contains: q, mode: 'insensitive' } },
        ],
      });
    }

    if (andClauses.length > 0) {
      where.AND = andClauses;
    }

    const templates = await prisma.academicPaperTemplate.findMany({
      where,
      orderBy: [{ isDefault: 'desc' }, { isBuiltIn: 'desc' }, { updatedAt: 'desc' }],
    });

    return successResponse(res, templates.map(serializeTemplate), 'Paper templates fetched successfully');
  } catch (error: any) {
    console.error('Error fetching paper templates:', error);
    return errorResponse(res, error?.message || 'Internal server error fetching templates', 500);
  }
};

export const getTemplateById = async (req: AuthRequest, res: Response) => {
  try {
    await ensureBuiltInTemplatesSeeded();
    const { id } = req.params;
    const tpl = await prisma.academicPaperTemplate.findUnique({ where: { id } });
    if (!tpl) return errorResponse(res, 'Template not found', 404);
    return successResponse(res, serializeTemplate(tpl), 'Paper template fetched successfully');
  } catch (error: any) {
    console.error('Error fetching template by id:', error);
    return errorResponse(res, 'Internal server error fetching template', 500);
  }
};

const computeTotalFromSections = (sections: any[]): number => {
  if (!Array.isArray(sections)) return 0;
  return sections.reduce((sum, sec) => {
    const slots: any[] = Array.isArray(sec?.slots) ? sec.slots : [];
    const secSum = slots.reduce((s, sl) => s + (Number(sl?.totalMarks) || 0), 0);
    return sum + (secSum > 0 ? secSum : Number(sec?.totalMarks) || 0);
  }, 0);
};

export const createTemplate = async (req: AuthRequest, res: Response) => {
  try {
    await ensureBuiltInTemplatesSeeded();
    const body = req.body || {};

    const name = String(body.name || '').trim();
    const className = String(body.className || '').trim();
    const subjectName = String(body.subjectName || '').trim().toUpperCase();

    if (!name || !className || !subjectName) {
      return errorResponse(res, 'Template name, className, and subjectName are required', 400);
    }

    const sections = Array.isArray(body.sections) ? body.sections : [];
    if (sections.length === 0) {
      return errorResponse(res, 'At least one section with blueprint slots is required', 400);
    }

    const computedMarks = computeTotalFromSections(sections);
    const totalMarks = body.totalMarks !== undefined ? Number(body.totalMarks) : computedMarks;

    const created = await prisma.academicPaperTemplate.create({
      data: {
        name,
        description: body.description ? String(body.description).trim() : null,
        className,
        subjectName,
        boardType: String(body.boardType || 'SCHOOL_CUSTOM'),
        examType: String(body.examType || 'CUSTOM'),
        totalMarks: totalMarks > 0 ? totalMarks : computedMarks,
        durationMinutes: Number(body.durationMinutes) || 180,
        durationLabel: String(body.durationLabel || '3 Hours'),
        instructions: body.instructions ? String(body.instructions) : null,
        headerConfigJson: JSON.stringify(body.headerConfig || {}),
        blueprintJson: JSON.stringify(sections),
        isBuiltIn: false,
        isDefault: Boolean(body.isDefault),
        createdById: req.user?.id || null,
        createdByName: req.user?.name || req.user?.email || 'Staff',
      },
    });

    return successResponse(res, serializeTemplate(created), 'Paper template created successfully', 201);
  } catch (error: any) {
    console.error('Error creating paper template:', error);
    return errorResponse(res, error?.message || 'Internal server error creating template', 500);
  }
};

export const updateTemplate = async (req: AuthRequest, res: Response) => {
  try {
    await ensureBuiltInTemplatesSeeded();
    const { id } = req.params;
    const existing = await prisma.academicPaperTemplate.findUnique({ where: { id } });
    if (!existing) return errorResponse(res, 'Template not found', 404);

    if (existing.isBuiltIn) {
      return errorResponse(
        res,
        'Built-in board templates cannot be edited directly. Use "Clone & Customize" to create your editable copy.',
        400,
      );
    }

    if (!canModifyCustom(req, existing.createdById)) {
      return errorResponse(res, 'You can only edit templates created by you', 403);
    }

    const body = req.body || {};
    const data: any = {};

    if (body.name !== undefined) data.name = String(body.name).trim();
    if (body.description !== undefined) data.description = body.description ? String(body.description).trim() : null;
    if (body.className !== undefined) data.className = String(body.className).trim();
    if (body.subjectName !== undefined) data.subjectName = String(body.subjectName).trim().toUpperCase();
    if (body.boardType !== undefined) data.boardType = String(body.boardType);
    if (body.examType !== undefined) data.examType = String(body.examType);
    if (body.durationMinutes !== undefined) data.durationMinutes = Number(body.durationMinutes) || 180;
    if (body.durationLabel !== undefined) data.durationLabel = String(body.durationLabel);
    if (body.instructions !== undefined) data.instructions = body.instructions ? String(body.instructions) : null;
    if (body.isDefault !== undefined) data.isDefault = Boolean(body.isDefault);
    if (body.headerConfig !== undefined) data.headerConfigJson = JSON.stringify(body.headerConfig || {});

    if (Array.isArray(body.sections)) {
      data.blueprintJson = JSON.stringify(body.sections);
      const computedMarks = computeTotalFromSections(body.sections);
      data.totalMarks = body.totalMarks !== undefined ? Number(body.totalMarks) : computedMarks;
    } else if (body.totalMarks !== undefined) {
      data.totalMarks = Number(body.totalMarks);
    }

    const updated = await prisma.academicPaperTemplate.update({ where: { id }, data });
    return successResponse(res, serializeTemplate(updated), 'Paper template updated successfully');
  } catch (error: any) {
    console.error('Error updating paper template:', error);
    return errorResponse(res, error?.message || 'Internal server error updating template', 500);
  }
};

export const cloneTemplate = async (req: AuthRequest, res: Response) => {
  try {
    await ensureBuiltInTemplatesSeeded();
    const { id } = req.params;
    const source = await prisma.academicPaperTemplate.findUnique({ where: { id } });
    if (!source) return errorResponse(res, 'Source template not found', 404);

    const body = req.body || {};
    const nextName = String(body.name || `${source.name} (Custom Copy)`).trim();
    const nextClass = String(body.className || source.className).trim();
    const nextSubject = String(body.subjectName || source.subjectName).trim().toUpperCase();

    const headerConfig = safeJsonParse<any>(source.headerConfigJson, {});
    if (nextClass && nextClass !== 'ALL') {
      headerConfig.classDisplay = `CLASS : ${nextClass.toUpperCase()}`;
    }
    if (nextSubject && nextSubject !== 'ALL') {
      headerConfig.paperTitle = nextSubject;
    }

    const cloned = await prisma.academicPaperTemplate.create({
      data: {
        name: nextName,
        description: source.description,
        className: nextClass,
        subjectName: nextSubject,
        boardType: body.boardType ? String(body.boardType) : source.boardType,
        examType: body.examType ? String(body.examType) : source.examType,
        totalMarks: source.totalMarks,
        durationMinutes: source.durationMinutes,
        durationLabel: source.durationLabel,
        instructions: source.instructions,
        headerConfigJson: JSON.stringify(headerConfig),
        blueprintJson: source.blueprintJson,
        isBuiltIn: false,
        isDefault: false,
        createdById: req.user?.id || null,
        createdByName: req.user?.name || req.user?.email || 'Staff',
      },
    });

    return successResponse(res, serializeTemplate(cloned), 'Template cloned successfully', 201);
  } catch (error: any) {
    console.error('Error cloning paper template:', error);
    return errorResponse(res, error?.message || 'Internal server error cloning template', 500);
  }
};

export const deleteTemplate = async (req: AuthRequest, res: Response) => {
  try {
    await ensureBuiltInTemplatesSeeded();
    const { id } = req.params;
    const existing = await prisma.academicPaperTemplate.findUnique({ where: { id } });
    if (!existing) return errorResponse(res, 'Template not found', 404);

    if (existing.isBuiltIn) {
      return errorResponse(res, 'Built-in board templates cannot be deleted', 400);
    }
    if (!canModifyCustom(req, existing.createdById)) {
      return errorResponse(res, 'You can only delete templates created by you', 403);
    }

    await prisma.academicPaperTemplate.delete({ where: { id } });
    return successResponse(res, null, 'Paper template deleted successfully');
  } catch (error: any) {
    console.error('Error deleting paper template:', error);
    return errorResponse(res, error?.message || 'Internal server error deleting template', 500);
  }
};
