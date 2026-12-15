import { Response, NextFunction } from 'express';
import crypto from 'crypto';
import { AuthRequest } from '../middlewares/auth';
import { createError } from '../middlewares/errorHandler';
import { prisma } from '../utils/prisma';
import { successResponse } from '../utils/response';
import { ensureTimetableTemplateTables } from '../utils/ensureTimetableTemplateTables';

export interface SnapshotSlot {
  classId: string;
  className: string;
  classSection: string;
  subjectId: string;
  subjectName: string;
  teacherId: string;
  teacherName: string;
  day: string;
  periodNumber: number;
  startTime: string;
  endTime: string;
  room: string | null;
}

export interface SnapshotPeriodConfig {
  category: string;
  periodNumber: number;
  startTime: string;
  endTime: string;
  label: string;
  isBreak: boolean;
}

const normalizeKey = (val?: string | null): string =>
  String(val || '')
    .trim()
    .replace(/\s+/g, ' ')
    .toUpperCase();

async function buildLiveSnapshot(scope: 'SCHOOL' | 'CLASS', classId?: string) {
  const slotWhere: any = scope === 'CLASS' && classId ? { classId } : {};

  const [slots, configs] = await Promise.all([
    prisma.timetable.findMany({
      where: slotWhere,
      include: {
        class: { select: { id: true, name: true, section: true } },
        subject: { select: { id: true, name: true } },
        teacher: { include: { user: { select: { name: true } } } },
      },
      orderBy: [{ day: 'asc' }, { periodNumber: 'asc' }],
    }),
    prisma.timetableConfig.findMany({
      orderBy: [{ category: 'asc' }, { periodNumber: 'asc' }],
    }),
  ]);

  const slotsSnapshot: SnapshotSlot[] = slots.map((s) => ({
    classId: s.classId,
    className: s.class?.name || '',
    classSection: s.class?.section || '',
    subjectId: s.subjectId,
    subjectName: s.subject?.name || '',
    teacherId: s.teacherId,
    teacherName: s.teacher?.user?.name || '',
    day: s.day,
    periodNumber: s.periodNumber,
    startTime: s.startTime || '',
    endTime: s.endTime || '',
    room: s.room || null,
  }));

  const periodsSnapshot: SnapshotPeriodConfig[] = configs.map((c) => ({
    category: c.category,
    periodNumber: c.periodNumber,
    startTime: c.startTime,
    endTime: c.endTime,
    label: c.label,
    isBreak: Boolean(c.isBreak),
  }));

  const distinctClasses = new Set(slotsSnapshot.map((s) => s.classId));

  return {
    slotsSnapshot,
    periodsSnapshot,
    totalSlots: slotsSnapshot.length,
    classesCount: distinctClasses.size,
  };
}

export const listTemplates = async (_req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureTimetableTemplateTables();
    const rows = await prisma.$queryRawUnsafe<any[]>(
      `SELECT "id", "name", "tag", "scope", "sourceClassId", "sourceClassLabel", "description",
              "periodsSnapshot", "slotsSnapshot", "totalSlots", "classesCount", "isActive",
              "createdByName", "createdAt", "updatedAt"
       FROM "TimetableTemplate"
       ORDER BY "createdAt" DESC`
    );
    successResponse(res, rows || [], 'Timetable templates fetched');
  } catch (err) {
    next(err);
  }
};

export const saveTemplate = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureTimetableTemplateTables();

    const {
      name,
      tag = 'Regular',
      scope = 'SCHOOL',
      classId,
      description,
    } = req.body as {
      name?: string;
      tag?: string;
      scope?: 'SCHOOL' | 'CLASS';
      classId?: string;
      description?: string;
    };

    const cleanName = String(name || '').trim();
    if (!cleanName) {
      return next(createError('Template name is required', 400));
    }

    const normalizedScope: 'SCHOOL' | 'CLASS' = scope === 'CLASS' ? 'CLASS' : 'SCHOOL';
    let sourceClassLabel: string | null = null;

    if (normalizedScope === 'CLASS') {
      if (!classId) {
        return next(createError('classId is required when saving a Class template', 400));
      }
      const cls = await prisma.class.findUnique({ where: { id: classId } });
      if (!cls) {
        return next(createError('Selected class not found', 404));
      }
      sourceClassLabel = `${cls.name}${cls.section ? `-${cls.section}` : ''}`;
    }

    const snapshot = await buildLiveSnapshot(normalizedScope, classId);
    if (snapshot.totalSlots === 0) {
      return next(
        createError(
          normalizedScope === 'CLASS'
            ? 'This class has no timetable periods yet. Assign slots first before saving a template.'
            : 'No timetable periods found in the school yet. Assign or auto-generate slots first.',
          400
        )
      );
    }

    const id = crypto.randomUUID();
    const createdByName = req.user?.name || req.user?.email || 'Admin';
    const cleanTag = String(tag || 'Regular').trim().slice(0, 40) || 'Regular';
    const cleanDesc = description ? String(description).trim().slice(0, 300) : null;

    await prisma.$executeRawUnsafe(
      `INSERT INTO "TimetableTemplate"
        ("id", "name", "tag", "scope", "sourceClassId", "sourceClassLabel", "description",
         "periodsSnapshot", "slotsSnapshot", "totalSlots", "classesCount", "isActive", "createdByName", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9::jsonb, $10, $11, false, $12, NOW(), NOW())`,
      id,
      cleanName,
      cleanTag,
      normalizedScope,
      normalizedScope === 'CLASS' ? classId || null : null,
      sourceClassLabel,
      cleanDesc,
      JSON.stringify(snapshot.periodsSnapshot),
      JSON.stringify(snapshot.slotsSnapshot),
      snapshot.totalSlots,
      snapshot.classesCount,
      createdByName
    );

    const createdRows = await prisma.$queryRawUnsafe<any[]>(
      `SELECT * FROM "TimetableTemplate" WHERE "id" = $1`,
      id
    );
    successResponse(res, createdRows?.[0] || { id, name: cleanName }, 'Timetable template saved', 201);
  } catch (err) {
    next(err);
  }
};

export const applyTemplate = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureTimetableTemplateTables();

    const id = req.params.id as string;
    const {
      targetClassId,
      applyPeriodConfig = true,
      autoBackup = true,
    } = req.body as {
      targetClassId?: string;
      applyPeriodConfig?: boolean;
      autoBackup?: boolean;
    };

    const rows = await prisma.$queryRawUnsafe<any[]>(
      `SELECT * FROM "TimetableTemplate" WHERE "id" = $1`,
      id
    );
    const tpl = rows?.[0];
    if (!tpl) {
      return next(createError('Timetable template not found', 404));
    }

    const slotsSnapshot: SnapshotSlot[] = Array.isArray(tpl.slotsSnapshot) ? tpl.slotsSnapshot : [];
    const periodsSnapshot: SnapshotPeriodConfig[] = Array.isArray(tpl.periodsSnapshot) ? tpl.periodsSnapshot : [];
    const isSchoolScope = tpl.scope === 'SCHOOL' && !targetClassId;
    const destClassId = !isSchoolScope ? (targetClassId || tpl.sourceClassId) : null;

    if (!isSchoolScope && !destClassId) {
      return next(createError('Target class not specified for class template', 400));
    }

    let destClassLabel = tpl.sourceClassLabel || '';
    if (destClassId) {
      const destCls = await prisma.class.findUnique({ where: { id: destClassId } });
      if (!destCls) {
        return next(createError('Target class not found', 404));
      }
      destClassLabel = `${destCls.name}${destCls.section ? `-${destCls.section}` : ''}`;
    }

    // Auto-backup existing live timetable safely before overwriting
    let backupCreated = false;
    if (autoBackup) {
      const liveSnapshot = await buildLiveSnapshot(isSchoolScope ? 'SCHOOL' : 'CLASS', destClassId || undefined);
      if (liveSnapshot.totalSlots > 0) {
        const stamp = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
        const backupId = crypto.randomUUID();
        const backupName = isSchoolScope
          ? `Backup before "${tpl.name}" (${stamp})`
          : `Backup ${destClassLabel} (${stamp})`;
        await prisma.$executeRawUnsafe(
          `INSERT INTO "TimetableTemplate"
            ("id", "name", "tag", "scope", "sourceClassId", "sourceClassLabel", "description",
             "periodsSnapshot", "slotsSnapshot", "totalSlots", "classesCount", "isActive", "createdByName", "createdAt", "updatedAt")
           VALUES ($1, $2, 'Backup', $3, $4, $5, $6, $7::jsonb, $8::jsonb, $9, $10, false, $11, NOW(), NOW())`,
          backupId,
          backupName,
          isSchoolScope ? 'SCHOOL' : 'CLASS',
          destClassId || null,
          isSchoolScope ? null : destClassLabel,
          `Automatic safety backup created before applying "${tpl.name}"`,
          JSON.stringify(liveSnapshot.periodsSnapshot),
          JSON.stringify(liveSnapshot.slotsSnapshot),
          liveSnapshot.totalSlots,
          liveSnapshot.classesCount,
          req.user?.name || 'System Backup'
        );
        backupCreated = true;
      }
    }

    // Load live lookup tables so we only insert valid classes, subjects, and teachers
    const [allClasses, allTeachers, destSubjects, existingOtherSlots] = await Promise.all([
      prisma.class.findMany({ select: { id: true } }),
      prisma.teacher.findMany({ select: { id: true } }),
      prisma.subject.findMany({
        where: isSchoolScope ? undefined : { classId: destClassId! },
        select: { id: true, classId: true, name: true },
      }),
      !isSchoolScope && destClassId
        ? prisma.timetable.findMany({
            where: { classId: { not: destClassId } },
            select: { teacherId: true, day: true, periodNumber: true },
          })
        : Promise.resolve([]),
    ]);

    const validClassIds = new Set(allClasses.map((c) => c.id));
    const validTeacherIds = new Set(allTeachers.map((t) => t.id));
    const validSubjectIds = new Set(destSubjects.map((s) => s.id));
    const subjectByClassAndName = new Map<string, string>();
    destSubjects.forEach((s) => {
      subjectByClassAndName.set(`${s.classId}::${normalizeKey(s.name)}`, s.id);
    });

    const occupiedTeacherSlots = new Set<string>(
      existingOtherSlots.map((s) => `${s.teacherId}::${s.day}::${s.periodNumber}`)
    );
    const occupiedClassSlots = new Set<string>();

    const toCreate: Array<{
      classId: string;
      subjectId: string;
      teacherId: string;
      day: string;
      periodNumber: number;
      startTime: string;
      endTime: string;
      room: string | null;
    }> = [];

    let skippedCount = 0;

    for (const s of slotsSnapshot) {
      const targetCId = isSchoolScope ? s.classId : destClassId!;
      if (!validClassIds.has(targetCId) || !validTeacherIds.has(s.teacherId)) {
        skippedCount++;
        continue;
      }

      // Resolve subject: exact ID if same class, or match by subject name when applying to another section/class
      let resolvedSubjectId = '';
      if (isSchoolScope || targetCId === s.classId) {
        if (validSubjectIds.has(s.subjectId)) {
          resolvedSubjectId = s.subjectId;
        }
      }
      if (!resolvedSubjectId && s.subjectName) {
        resolvedSubjectId = subjectByClassAndName.get(`${targetCId}::${normalizeKey(s.subjectName)}`) || '';
      }

      if (!resolvedSubjectId) {
        skippedCount++;
        continue;
      }

      const classKey = `${targetCId}::${s.day}::${s.periodNumber}`;
      const teacherKey = `${s.teacherId}::${s.day}::${s.periodNumber}`;

      if (occupiedClassSlots.has(classKey) || occupiedTeacherSlots.has(teacherKey)) {
        skippedCount++;
        continue;
      }

      occupiedClassSlots.add(classKey);
      occupiedTeacherSlots.add(teacherKey);
      toCreate.push({
        classId: targetCId,
        subjectId: resolvedSubjectId,
        teacherId: s.teacherId,
        day: s.day,
        periodNumber: s.periodNumber,
        startTime: s.startTime || '',
        endTime: s.endTime || '',
        room: s.room || null,
      });
    }

    await prisma.$transaction(async (tx) => {
      if (isSchoolScope) {
        if (applyPeriodConfig && periodsSnapshot.length > 0) {
          const categoriesPresent = Array.from(new Set(periodsSnapshot.map((p) => p.category)));
          for (const cat of categoriesPresent) {
            await tx.timetableConfig.deleteMany({ where: { category: cat } });
          }
          await tx.timetableConfig.createMany({
            data: periodsSnapshot.map((p) => ({
              category: p.category,
              periodNumber: p.periodNumber,
              startTime: p.startTime,
              endTime: p.endTime,
              label: p.label,
              isBreak: Boolean(p.isBreak),
            })),
          });
        }
        await tx.timetable.deleteMany({});
      } else if (destClassId) {
        await tx.timetable.deleteMany({ where: { classId: destClassId } });
      }

      if (toCreate.length > 0) {
        await tx.timetable.createMany({ data: toCreate });
      }
    });

    if (isSchoolScope) {
      await prisma.$executeRawUnsafe(`UPDATE "TimetableTemplate" SET "isActive" = false WHERE "scope" = 'SCHOOL'`);
      await prisma.$executeRawUnsafe(`UPDATE "TimetableTemplate" SET "isActive" = true, "updatedAt" = NOW() WHERE "id" = $1`, id);
    }

    successResponse(
      res,
      {
        appliedCount: toCreate.length,
        skippedCount,
        backupCreated,
        scope: isSchoolScope ? 'SCHOOL' : 'CLASS',
        destClassLabel: isSchoolScope ? 'All Classes' : destClassLabel,
      },
      `Applied template "${tpl.name}" (${toCreate.length} periods loaded)`
    );
  } catch (err) {
    next(err);
  }
};

export const deleteTemplate = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureTimetableTemplateTables();
    const id = req.params.id as string;

    const existing = await prisma.$queryRawUnsafe<any[]>(
      `SELECT "id" FROM "TimetableTemplate" WHERE "id" = $1`,
      id
    );
    if (!existing?.length) {
      return next(createError('Timetable template not found', 404));
    }

    await prisma.$executeRawUnsafe(`DELETE FROM "TimetableTemplate" WHERE "id" = $1`, id);
    successResponse(res, null, 'Timetable template deleted');
  } catch (err) {
    next(err);
  }
};
