import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { createError } from '../middlewares/errorHandler';
import { prisma } from '../utils/prisma';
import { cache } from '../utils/cache';
import { successResponse, paginatedResponse } from '../utils/response';
import * as XLSX from 'xlsx';
import { sortClasses } from '../utils/sortClasses';
import { sortSubjects } from '../utils/sortSubjects';
import { clearCache } from '../middlewares/cacheMiddleware';

const invalidateClassesCache = async () => {
  clearCache('/api/classes');
  await cache.delPattern('classes:*');
  await cache.delPattern('class:students:*');
};

export const getAll = async (req: AuthRequest, res: Response): Promise<void> => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 500;
  const search = (req.query.search as string) || '';
  const academicYear = (req.query.academicYear as string) || '';
  const skip = (page - 1) * limit;

  const cacheKey = `classes:list:${search}:${academicYear}:${page}:${limit}`;
  const bypassCache = req.query.refresh === 'true';
  if (!bypassCache) {
    const cached = await cache.get<any>(cacheKey);
    if (cached) return res.json(cached) as any;
  }

  const where: any = {};
  if (search) where.name = { contains: search };
  if (academicYear) where.academicYear = academicYear;

  const allMatchedClasses = await prisma.class.findMany({
    where,
    include: {
      _count: { select: { students: true } },
      classTeacher: { include: { user: { select: { name: true, phone: true, photoUrl: true } } } },
    },
  });

  const sortedClasses = sortClasses(allMatchedClasses);
  const total = sortedClasses.length;
  const classes = sortedClasses.slice(skip, skip + limit);

  const responseBody = { success: true, data: classes, pagination: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  await cache.set(cacheKey, responseBody, 600); // 10 min — classes rarely change
  return res.json(responseBody) as any;
};

export const getById = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const id = req.params.id as string;
  const cls = await prisma.class.findUnique({
    where: { id },
    include: {
      students: {
        include: { user: { select: { name: true, email: true } } },
        orderBy: [{ user: { name: 'asc' } }, { rollNo: 'asc' }],
      },
      subjects: true,
      classSubjectTeachers: {
        include: {
          subject: true,
          teacher: { include: { user: { select: { name: true } } } },
        },
      },
      classTeacher: { include: { user: { select: { name: true, phone: true, photoUrl: true } } } },
    },
  });
  if (!cls) return next(createError('Class not found', 404));
  cls.subjects = sortSubjects(cls.subjects || []);
  successResponse(res, cls, 'Class fetched');
};

export const create = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const { name, section, academicYear, capacity, classTeacherId, subjectNames } = req.body;

  const existing = await prisma.class.findFirst({ where: { name, section: section || '', academicYear } });
  if (existing) return next(createError('Class already exists', 409));

  const cls = await prisma.class.create({
    data: { name, section: section || '', academicYear, capacity: capacity || 40, classTeacherId: classTeacherId || null },
  });

  // If explicit subjectNames array is provided, assign ONLY those selected subjects.
  if (Array.isArray(subjectNames)) {
    const cleanNames = Array.from(
      new Set(subjectNames.map((n: any) => String(n || '').trim().toUpperCase()).filter(Boolean))
    );
    if (cleanNames.length > 0) {
      await prisma.subject.createMany({
        data: cleanNames.map((subName) => ({
          name: subName,
          code: `${subName.replace(/[^A-Z0-9]+/g, '_')}_${cls.id.slice(-4)}`,
          classId: cls.id,
        })),
      });
    }
  } else {
    // Legacy fallback: auto-assign existing distinct subjects
    const existingSubjects = await prisma.subject.findMany({ distinct: ['name'], select: { name: true, code: true } });
    if (existingSubjects.length > 0) {
      const subjectsToCreate = existingSubjects.map(sub => ({
        name: sub.name,
        code: `${sub.code.split('_')[0]}_${cls.id.slice(-4)}`,
        classId: cls.id
      }));
      await prisma.subject.createMany({ data: subjectsToCreate });
    }
  }

  await invalidateClassesCache();
  successResponse(res, cls, 'Class created', 201);
};

export const update = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const id = req.params.id as string;
  const { name, section, academicYear, capacity, classTeacherId } = req.body;

  const existing = await prisma.class.findUnique({ where: { id } });
  if (!existing) return next(createError('Class not found', 404));

  const cls = await prisma.class.update({
    where: { id },
    data: { name, section: section !== undefined ? section || '' : undefined, academicYear, capacity, classTeacherId: classTeacherId !== undefined ? classTeacherId || null : undefined },
  });
  await invalidateClassesCache();
  successResponse(res, cls, 'Class updated');
};

export const deleteClass = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const id = req.params.id as string;
  const cls = await prisma.class.findUnique({ where: { id } });
  if (!cls) return next(createError('Class not found', 404));

  try {
    await prisma.$transaction(async (tx) => {
      // 1. Unassign all students from this class
      await tx.student.updateMany({
        where: { classId: id },
        data: { classId: null },
      });

      // 2. Delete all ClassSubjectTeacher mapping for this class
      await tx.classSubjectTeacher.deleteMany({
        where: { classId: id },
      });

      // 3. Delete all Timetable slots for this class
      await tx.timetable.deleteMany({
        where: { classId: id },
      });

      // 4. Delete all Attendance records for this class
      await tx.attendance.deleteMany({
        where: { classId: id },
      });

      // 5. Unlink this class from its exams.
      //    - Exams linked ONLY to this class are deleted entirely.
      //    - Exams shared with OTHER classes are kept: only this class is unlinked,
      //      so other classes never lose their exams or marks.
      const linkedExams = await tx.exam.findMany({
        where: { classes: { some: { id: id } } },
        select: { id: true, classes: { select: { id: true } } },
      });
      const orphanExamIds = linkedExams
        .filter(e => e.classes.every(c => c.id === id))
        .map(e => e.id);
      const sharedExamIds = linkedExams
        .filter(e => e.classes.some(c => c.id !== id))
        .map(e => e.id);

      for (const sharedExamId of sharedExamIds) {
        await tx.exam.update({
          where: { id: sharedExamId },
          data: { classes: { disconnect: { id: id } } },
        });
      }

      if (orphanExamIds.length > 0) {
        await tx.mark.deleteMany({
          where: { examId: { in: orphanExamIds } },
        });
        await tx.examPlan.deleteMany({
          where: { examId: { in: orphanExamIds } },
        });
        await tx.exam.deleteMany({
          where: { id: { in: orphanExamIds } },
        });
      }

      // 6. Delete all FeePayments and FeeStructures for this class
      const feeStructures = await tx.feeStructure.findMany({
        where: { classId: id },
        select: { id: true },
      });
      const feeStructureIds = feeStructures.map(f => f.id);
      if (feeStructureIds.length > 0) {
        await tx.feePayment.deleteMany({
          where: { feeStructureId: { in: feeStructureIds } },
        });
      }
      await tx.feeStructure.deleteMany({
        where: { classId: id },
      });

      // 7. Delete OnlineExams
      const onlineExams = await tx.onlineExam.findMany({
        where: { classId: id },
        select: { id: true }
      });
      const onlineExamIds = onlineExams.map(o => o.id);
      if (onlineExamIds.length > 0) {
        await tx.onlineExamQuestion.deleteMany({
          where: { onlineExamId: { in: onlineExamIds } }
        });
        await tx.onlineExamSubmission.deleteMany({
          where: { onlineExamId: { in: onlineExamIds } }
        });
        await tx.onlineExam.deleteMany({
          where: { classId: id }
        });
      }

      // 8. Delete all Subjects for this class.
      //    Step 5 now keeps exams shared with OTHER classes (and their marks),
      //    so clear any Mark / ExamPlan that still points at THIS class's
      //    subjects first — otherwise the Subject FK (Restrict) fails the delete.
      //    This only touches subjects belonging to the class being deleted.
      const classSubjects = await tx.subject.findMany({
        where: { classId: id },
        select: { id: true },
      });
      const classSubjectIds = classSubjects.map(s => s.id);
      if (classSubjectIds.length > 0) {
        await tx.mark.deleteMany({
          where: { subjectId: { in: classSubjectIds } },
        });
        await tx.examPlan.deleteMany({
          where: { subjectId: { in: classSubjectIds } },
        });
        await tx.subject.deleteMany({
          where: { classId: id },
        });
      }

      // 9. Finally delete the Class itself
      await tx.class.delete({
        where: { id },
      });
    }, {
      maxWait: 5000,
      timeout: 10000,
    });

    await invalidateClassesCache();
    successResponse(res, null, 'Class deleted successfully');
  } catch (error) {
    next(error);
  }
};

export const getStudents = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const id = req.params.id as string;
  const includePhoto = req.query.includePhoto === 'true';

  const cacheKey = `class:students:${id}:${includePhoto}`;
  const cached = await cache.get<any>(cacheKey);
  if (cached) { res.json(cached); return; }

  const cls = await prisma.class.findUnique({ where: { id } });
  if (!cls) return next(createError('Class not found', 404));

  const students = await prisma.student.findMany({
    where: { classId: id },
    include: {
      user: {
        select: {
          name: true,
          email: true,
          phone: true,
          ...(includePhoto ? { photoUrl: true } : {}),
        }
      }
    },
    orderBy: { rollNo: 'asc' },
  });

  const responseBody = { success: true, data: students };
  await cache.set(cacheKey, responseBody, 180); // 3 min cache
  res.json(responseBody);
};


export const getSubjects = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const id = req.params.id as string;
  const cls = await prisma.class.findUnique({ where: { id } });
  if (!cls) return next(createError('Class not found', 404));

  const subjects = await prisma.subject.findMany({
    where: { classId: id },
    include: {
      classSubjectTeachers: {
        where: { classId: id },
        include: { teacher: { include: { user: { select: { name: true, phone: true, photoUrl: true } } } } },
      },
      _count: {
        select: {
          marks: true,
          timetableSlots: true,
          examPlans: true,
        },
      },
    },
    orderBy: { name: 'asc' },
  });
  successResponse(res, sortSubjects(subjects), 'Class subjects fetched');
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
        const name = row.Name || row.name || String(row.Class || row.class);
        const section = row.Section || row.section || '';
        const academicYear = row['Academic Year'] || row.academicYear || '2026-2027';
        const capacity = parseInt(row.Capacity || row.capacity) || 40;

        if (!name) {
          failed.push({ row, reason: 'Class Name is required' });
          continue;
        }

        const existing = await prisma.class.findFirst({ where: { name, section, academicYear } });
        if (existing) {
          failed.push({ row, reason: 'Class already exists' });
          continue;
        }

        const createdCls = await prisma.class.create({
          data: { name, section, academicYear, capacity },
        });

        // Auto-assign existing subjects
        const existingSubjects = await prisma.subject.findMany({ distinct: ['name'], select: { name: true, code: true } });
        if (existingSubjects.length > 0) {
          const subjectsToCreate = existingSubjects.map(sub => ({
            name: sub.name,
            code: `${sub.code.split('_')[0]}_${createdCls.id.slice(-4)}`,
            classId: createdCls.id
          }));
          await prisma.subject.createMany({ data: subjectsToCreate });
        }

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

    await invalidateClassesCache();
    successResponse(res, { success, failed, total: results.length }, 'Bulk import completed');
  } catch (error) {
    next(createError('Failed to process file', 500));
  }
};
