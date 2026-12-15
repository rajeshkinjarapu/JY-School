import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { createError } from '../middlewares/errorHandler';
import { prisma } from '../utils/prisma';
import { cache } from '../utils/cache';
import { clearCache } from '../middlewares/cacheMiddleware';
import { successResponse } from '../utils/response';
import { sortClasses } from '../utils/sortClasses';
import { sortSubjects } from '../utils/sortSubjects';
import { getCanonicalSubjectName } from './exams.controller';
import * as XLSX from 'xlsx';

const STANDARD_SUBJECT_SUGGESTIONS = [
  'ENGLISH',
  'TELUGU',
  'HINDI',
  'MATHEMATICS',
  'EVS',
  'GENERAL SCIENCE',
  'SCIENCE',
  'PHYSICS',
  'BIOLOGY',
  'SOCIAL',
  'COMPUTER',
  'GENERAL KNOWLEDGE',
  'DRAWING',
];

const invalidateSubjectCaches = async () => {
  clearCache('/api/classes');
  clearCache('/api/subjects');
  await cache.delPattern('classes:*');
};

const makeUniqueClassSubjectCode = (baseCode: string, classId: string, usedCodes: Set<string>) => {
  const sanitized = baseCode.replace(/[^A-Za-z0-9_-]/g, '_').toUpperCase() || 'SUB';
  let candidate = `${sanitized}_${classId.slice(-4)}`;
  let suffix = 1;
  while (usedCodes.has(candidate)) {
    candidate = `${sanitized}_${classId.slice(-4)}_${suffix++}`;
  }
  usedCodes.add(candidate);
  return candidate;
};

const deleteSubjectInTransaction = async (tx: any, subjectId: string) => {
  await tx.classSubjectTeacher.deleteMany({ where: { subjectId } });
  await tx.timetable.deleteMany({ where: { subjectId } });
  await tx.mark.deleteMany({ where: { subjectId } });
  await tx.examPlan.deleteMany({ where: { subjectId } });
  await tx.subject.delete({ where: { id: subjectId } });
};

export const getAll = async (req: AuthRequest, res: Response): Promise<void> => {
  const classId = (req.query.classId as string) || '';
  const where: any = {};
  if (classId) where.classId = classId;

  const subjects = await prisma.subject.findMany({
    where,
    include: {
      class: { select: { name: true, section: true } },
      classSubjectTeachers: {
        include: { teacher: { include: { user: { select: { name: true, phone: true, photoUrl: true } } } } },
      },
    },
    orderBy: { name: 'asc' },
  });
  successResponse(res, sortSubjects(subjects), 'Subjects fetched');
};

export const getCatalog = async (_req: AuthRequest, res: Response): Promise<void> => {
  const rows = await prisma.subject.findMany({
    select: { name: true },
    distinct: ['name'],
  });

  const merged = new Set<string>(STANDARD_SUBJECT_SUGGESTIONS);
  rows.forEach((r) => {
    const clean = getCanonicalSubjectName((r.name || '').trim().toUpperCase());
    if (clean) merged.add(clean);
  });

  successResponse(res, sortSubjects(Array.from(merged)), 'Subject catalog fetched');
};

export const create = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const { name, code, classId, classIds, teacherId } = req.body;

  if (!name || !name.trim()) {
    return next(createError('Subject name is required', 400));
  }

  const baseName = getCanonicalSubjectName(name.trim().toUpperCase());
  const baseCode = (code || baseName.replace(/\s+/g, '_')).toUpperCase();

  if (classId) {
    const existing = await prisma.subject.findFirst({ where: { name: { equals: baseName, mode: 'insensitive' }, classId } });
    if (existing) {
      return next(createError('Subject already exists in this class', 409));
    }

    const existingClassSubjects = await prisma.subject.findMany({ where: { classId }, select: { code: true } });
    const usedCodes = new Set(existingClassSubjects.map((s) => s.code));
    const finalCode = usedCodes.has(baseCode) ? makeUniqueClassSubjectCode(baseCode, classId, usedCodes) : baseCode;

    const subject = await prisma.subject.create({
      data: { name: baseName, code: finalCode, classId },
    });

    if (teacherId) {
      await prisma.classSubjectTeacher.create({
        data: { classId, subjectId: subject.id, teacherId },
      }).catch(() => {});
    }

    await invalidateSubjectCaches();
    successResponse(res, subject, 'Subject created', 201);
    return;
  }

  // Create for explicitly selected classes OR across all classes when omitted
  const targetClasses =
    Array.isArray(classIds) && classIds.length > 0
      ? await prisma.class.findMany({ where: { id: { in: classIds } } }).then(sortClasses)
      : await prisma.class.findMany().then(sortClasses);

  if (targetClasses.length === 0) {
    return next(createError('No target classes found in the system.', 400));
  }

  const createdSubjects = [];
  let lastFoundSubject = null;

  for (const cls of targetClasses) {
    const existing = await prisma.subject.findFirst({ where: { name: { equals: baseName, mode: 'insensitive' }, classId: cls.id } });
    if (!existing) {
      const existingClassSubjects = await prisma.subject.findMany({ where: { classId: cls.id }, select: { code: true } });
      const usedCodes = new Set(existingClassSubjects.map((s) => s.code));
      const subCode = makeUniqueClassSubjectCode(baseCode, cls.id, usedCodes);

      const sub = await prisma.subject.create({
        data: { name: baseName, code: subCode, classId: cls.id },
      });
      createdSubjects.push(sub);

      if (teacherId) {
        await prisma.classSubjectTeacher.create({
          data: { classId: cls.id, subjectId: sub.id, teacherId },
        }).catch(() => {});
      }
    } else {
      lastFoundSubject = existing;
    }
  }

  await invalidateSubjectCaches();
  successResponse(
    res,
    createdSubjects[0] || lastFoundSubject || { name: baseName },
    createdSubjects.length > 0
      ? `Subject added to ${createdSubjects.length} class${createdSubjects.length === 1 ? '' : 'es'}`
      : 'Subject already exists in selected classes',
    200
  );
  return;
};

export const update = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const id = req.params.id as string;
  const { name, code } = req.body;
  const newName = name ? getCanonicalSubjectName(name.trim().toUpperCase()) : undefined;

  const existing = await prisma.subject.findUnique({ where: { id } });
  if (!existing) return next(createError('Subject not found', 404));

  const subject = await prisma.subject.update({ where: { id }, data: { name: newName, code } });
  await invalidateSubjectCaches();
  successResponse(res, subject, 'Subject updated');
};

export const deleteSubject = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const id = req.params.id as string;
  const forceDelete = req.query.force === 'true';

  const existing = await prisma.subject.findUnique({
    where: { id },
    include: {
      _count: {
        select: {
          marks: true,
          timetableSlots: true,
          examPlans: true,
          homeworks: true,
          onlineExams: true,
          slipTests: true,
        },
      },
    },
  });
  if (!existing) return next(createError('Subject not found', 404));

  const counts = existing._count;
  const linkedTotal =
    counts.marks +
    counts.timetableSlots +
    counts.examPlans +
    counts.homeworks +
    counts.onlineExams +
    counts.slipTests;

  if (linkedTotal > 0 && !forceDelete) {
    res.status(409).json({
      success: false,
      requiresConfirmation: true,
      subjectName: existing.name,
      counts,
      message: `${existing.name} already has linked academic records (${counts.marks} marks, ${counts.timetableSlots} timetable slots, ${counts.examPlans} exam plans). Confirm force removal to proceed.`,
    });
    return;
  }

  try {
    await prisma.$transaction(async (tx) => {
      await deleteSubjectInTransaction(tx, id);
    });
    await invalidateSubjectCaches();
    successResponse(res, null, 'Subject removed from class successfully');
  } catch (error) {
    next(error);
  }
};

export const syncClassSubjects = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const { classId, subjectNames, forceRemoveWithData } = req.body;

  if (!classId || !Array.isArray(subjectNames)) {
    return next(createError('classId and subjectNames array are required', 400));
  }

  const cls = await prisma.class.findUnique({ where: { id: classId } });
  if (!cls) return next(createError('Class not found', 404));

  const desiredNames = Array.from(
    new Set(
      subjectNames
        .map((n: any) => getCanonicalSubjectName(String(n || '').trim().toUpperCase()))
        .filter(Boolean)
    )
  );
  const desiredSet = new Set(desiredNames);

  const existingSubjects = await prisma.subject.findMany({
    where: { classId },
    include: {
      _count: {
        select: {
          marks: true,
          timetableSlots: true,
          examPlans: true,
          homeworks: true,
          onlineExams: true,
          slipTests: true,
        },
      },
    },
  });

  const existingByName = new Map<string, (typeof existingSubjects)[0]>();
  const usedCodes = new Set<string>();
  existingSubjects.forEach((s) => {
    const canon = getCanonicalSubjectName((s.name || '').trim().toUpperCase());
    existingByName.set(canon, s);
    usedCodes.add(s.code);
  });

  const toRemove = existingSubjects.filter(
    (s) => !desiredSet.has(getCanonicalSubjectName((s.name || '').trim().toUpperCase()))
  );
  const toAdd = desiredNames.filter((n) => !existingByName.has(n));

  const blockedSubjects = toRemove
    .filter((s) => {
      const c = s._count;
      return c.marks + c.timetableSlots + c.examPlans + c.homeworks + c.onlineExams + c.slipTests > 0;
    })
    .map((s) => ({
      id: s.id,
      name: s.name,
      marks: s._count.marks,
      timetableSlots: s._count.timetableSlots,
      examPlans: s._count.examPlans,
      homeworks: s._count.homeworks,
    }));

  if (blockedSubjects.length > 0 && !forceRemoveWithData) {
    res.status(409).json({
      success: false,
      requiresConfirmation: true,
      blockedSubjects,
      message: `${blockedSubjects.length} deselected subject(s) contain saved marks, exam plans, or timetable slots.`,
    });
    return;
  }

  try {
    await prisma.$transaction(async (tx) => {
      for (const rem of toRemove) {
        await deleteSubjectInTransaction(tx, rem.id);
      }
      for (const addName of toAdd) {
        const subCode = makeUniqueClassSubjectCode(addName.replace(/\s+/g, '_'), classId, usedCodes);
        await tx.subject.create({
          data: {
            name: addName,
            code: subCode,
            classId,
          },
        });
      }
    });

    await invalidateSubjectCaches();
    successResponse(
      res,
      { added: toAdd.length, removed: toRemove.length },
      `Class subjects updated (+${toAdd.length} added, -${toRemove.length} removed)`
    );
  } catch (error) {
    next(error);
  }
};

export const assignTeacher = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const { classId, subjectId, teacherId } = req.body;

  const cls = await prisma.class.findUnique({ where: { id: classId } });
  if (!cls) return next(createError('Class not found', 404));

  const subject = await prisma.subject.findUnique({ where: { id: subjectId } });
  if (!subject) return next(createError('Subject not found', 404));

  if (!teacherId) {
    await prisma.classSubjectTeacher.deleteMany({ where: { classId, subjectId } });
    await invalidateSubjectCaches();
    successResponse(res, null, 'Teacher unassigned from subject');
    return;
  }

  const teacher = await prisma.teacher.findUnique({ where: { id: teacherId } });
  if (!teacher) return next(createError('Teacher not found', 404));

  const assignment = await prisma.classSubjectTeacher.upsert({
    where: { classId_subjectId: { classId, subjectId } },
    update: { teacherId },
    create: { classId, subjectId, teacherId },
    include: {
      class: { select: { name: true, section: true } },
      subject: { select: { name: true, code: true } },
      teacher: { include: { user: { select: { name: true, phone: true, photoUrl: true } } } },
    },
  });
  await invalidateSubjectCaches();
  successResponse(res, assignment, 'Teacher assigned to subject');
};

export const bulkImport = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  if (!req.file) return next(createError('Excel or CSV file required', 400));

  try {
    const filePath = req.file.path;
    const workbook = XLSX.readFile(filePath);
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const results = XLSX.utils.sheet_to_json<any>(sheet);

    let success = 0;
    const failed: any[] = [];

    for (const row of results) {
      try {
        const name = row.Name || row.name || String(row.Subject || row.subject);
        const code = row.Code || row.code || '';
        const className = row.Class || row.class;
        const section = row.Section || row.section || '';

        if (!name || !code || !className) {
          failed.push({ row, reason: 'Name, Code, and Class are required' });
          continue;
        }

        const cls = await prisma.class.findFirst({ where: { name: String(className), section: String(section) } });
        if (!cls) {
          failed.push({ row, reason: `Class ${className} ${section} not found` });
          continue;
        }

        const existing = await prisma.subject.findFirst({ where: { code: String(code), classId: cls.id } });
        if (existing) {
          failed.push({ row, reason: 'Subject with this code already exists in this class' });
          continue;
        }

        // Also check by name (case-insensitive) to prevent name duplicates
        const existingByName = await prisma.subject.findFirst({
          where: { name: { equals: getCanonicalSubjectName(String(name).trim().toUpperCase()), mode: 'insensitive' }, classId: cls.id }
        });
        if (existingByName) {
          failed.push({ row, reason: 'Subject with this name already exists in this class' });
          continue;
        }

        await prisma.subject.create({
          data: { name: getCanonicalSubjectName(String(name).trim().toUpperCase()), code: String(code), classId: cls.id },
        });
        success++;
      } catch (e: any) {
        failed.push({ row, reason: e.message });
      }
    }

    try {
      require('fs').unlinkSync(filePath);
    } catch (e) {
      console.error('Failed to delete uploaded file', e);
    }

    successResponse(res, { success, failed, total: results.length }, 'Bulk import completed');
  } catch (error) {
    next(createError('Failed to process file', 500));
  }
};
