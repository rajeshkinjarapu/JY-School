import { Response, NextFunction } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { createError } from '../middlewares/errorHandler';
import { prisma, getCurrentDbKey } from '../utils/prisma';
import { successResponse } from '../utils/response';
import { calculateGrade } from '../utils/helpers';
import { sortClasses } from '../utils/sortClasses';
import { exec, execFile } from 'child_process';
import path from 'path';
import fs from 'fs';
import { scanOMRWithGemini } from '../utils/gemini_omr';

const VALID_EXAM_CATEGORIES = ['JEE', 'BOARD_OBJECTIVE', 'NAVODAYA', 'FA', 'SA'] as const;
export type ExamCategoryType = (typeof VALID_EXAM_CATEGORIES)[number];

export const inferExamCategory = (name?: string | null, term?: string | null): ExamCategoryType => {
  const txt = `${name || ''} ${term || ''}`.toUpperCase();
  if (/\b(JEE|IIT|NEET|EAMCET|COMPETITIVE)\b/.test(txt)) return 'JEE';
  if (/BOARD\s*OBJECTIVE|\bOBJECTIVE\b/.test(txt)) return 'BOARD_OBJECTIVE';
  if (/NAVODAYA|\bJNV\b/.test(txt)) return 'NAVODAYA';
  if (/FORMATIVE|\bFA[\s\-_]*[1-4]?\b/.test(txt)) return 'FA';
  return 'SA';
};

const ensuredExamSchemaDbs = new Set<string>();
const autoClassifiedExamDbs = new Set<string>();

export const ensureExamSchemaSetup = async (): Promise<void> => {
  const dbKey = getCurrentDbKey();
  if (!ensuredExamSchemaDbs.has(dbKey)) {
    const stmts = [
      `CREATE TABLE IF NOT EXISTS "ExamTemplate" (
        "id" TEXT PRIMARY KEY,
        "name" TEXT NOT NULL,
        "category" TEXT NOT NULL DEFAULT 'SA',
        "description" TEXT,
        "applicableClassNames" JSONB NOT NULL DEFAULT '[]'::jsonb,
        "defaultSubjects" JSONB NOT NULL DEFAULT '[]'::jsonb,
        "maxMarks" DOUBLE PRECISION NOT NULL DEFAULT 100,
        "passingMarks" DOUBLE PRECISION NOT NULL DEFAULT 35,
        "negativeMarks" DOUBLE PRECISION NOT NULL DEFAULT 0,
        "admitCardPreset" JSONB,
        "resultPreset" JSONB,
        "teacherAccessMode" TEXT NOT NULL DEFAULT 'ALL_TEACHERS',
        "allowedTeacherIds" JSONB NOT NULL DEFAULT '[]'::jsonb,
        "isDefault" BOOLEAN NOT NULL DEFAULT false,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      )`,
      `ALTER TABLE "Exam" ADD COLUMN IF NOT EXISTS "category" TEXT NOT NULL DEFAULT 'SA'`,
      `ALTER TABLE "Exam" ADD COLUMN IF NOT EXISTS "templateId" TEXT`,
      `ALTER TABLE "Exam" ADD COLUMN IF NOT EXISTS "teacherAccessMode" TEXT NOT NULL DEFAULT 'ALL_TEACHERS'`,
      `ALTER TABLE "Exam" ADD COLUMN IF NOT EXISTS "allowedTeacherIds" JSONB NOT NULL DEFAULT '[]'::jsonb`,
      `ALTER TABLE "Mark" ADD COLUMN IF NOT EXISTS "enteredByTeacherId" TEXT`,
      `ALTER TABLE "Mark" ADD COLUMN IF NOT EXISTS "enteredByName" TEXT`,
    ];
    for (const s of stmts) {
      await prisma.$executeRawUnsafe(s).catch(() => {});
    }
    ensuredExamSchemaDbs.add(dbKey);
  }

  if (!autoClassifiedExamDbs.has(dbKey)) {
    autoClassifiedExamDbs.add(dbKey);
    try {
      // Zero-loss one-time auto-classification for legacy exams still marked default 'SA'
      const allExams = await prisma.$queryRawUnsafe<Array<{ id: string; name: string; term: string; category: string }>>(
        `SELECT "id", "name", "term", "category" FROM "Exam"`
      );
      for (const ex of allExams || []) {
        const inferred = inferExamCategory(ex.name, ex.term);
        if ((!ex.category || ex.category === 'SA') && inferred !== 'SA') {
          await prisma.$executeRawUnsafe(
            `UPDATE "Exam" SET "category" = $1 WHERE "id" = $2`,
            inferred,
            ex.id
          ).catch(() => {});
        }
      }

      // Seed default 5 Exam Templates once if empty
      const tplCountRows = await prisma.$queryRawUnsafe<Array<{ cnt: string | number }>>(
        `SELECT COUNT(*)::int AS cnt FROM "ExamTemplate"`
      ).catch(() => [{ cnt: 1 }]);
      const cnt = Number(tplCountRows?.[0]?.cnt || 0);
      if (cnt === 0) {
        const defaults = [
          {
            name: 'JEE / IIT-NEET Competitive Model',
            category: 'JEE',
            description: 'Negative marking (+4/-1), MPC/BiPC subject breakdown & all-campus rank card.',
            applicableClassNames: ['6th', '7th', '8th', '9th', '10th'],
            defaultSubjects: [
              { name: 'MATHEMATICS', maxMarks: 100 },
              { name: 'PHYSICS', maxMarks: 100 },
              { name: 'CHEMISTRY', maxMarks: 100 },
            ],
            maxMarks: 300,
            passingMarks: 105,
            negativeMarks: 1,
            teacherAccessMode: 'CLASS_SUBJECT_TEACHERS',
            admitCardPreset: { layout: 'COMPETITIVE', reportingTime: '08:30 AM', instructions: 'Carry black/blue ballpoint pen and school ID card.' },
            resultPreset: { layout: 'JEE_RANK_CARD', showRank: true, showPercentile: true },
          },
          {
            name: 'Board Objective Assessment',
            category: 'BOARD_OBJECTIVE',
            description: 'OMR / Objective pattern exam for core board subjects.',
            applicableClassNames: ['6th', '7th', '8th', '9th', '10th'],
            defaultSubjects: [
              { name: 'TELUGU', maxMarks: 100 },
              { name: 'HINDI', maxMarks: 100 },
              { name: 'ENGLISH', maxMarks: 100 },
              { name: 'MATHEMATICS', maxMarks: 100 },
              { name: 'SCIENCE', maxMarks: 100 },
              { name: 'SOCIAL', maxMarks: 100 },
            ],
            maxMarks: 100,
            passingMarks: 35,
            negativeMarks: 0,
            teacherAccessMode: 'CLASS_SUBJECT_TEACHERS',
            admitCardPreset: { layout: 'BOARD_OBJECTIVE', reportingTime: '09:00 AM', instructions: 'Shade OMR bubbles cleanly.' },
            resultPreset: { layout: 'OBJECTIVE_SUMMARY', showRank: true, showPercentile: false },
          },
          {
            name: 'Navodaya Model Examination',
            category: 'NAVODAYA',
            description: 'Dedicated 3-section pattern (Mental Ability, Arithmetic, Language) for Class 5.',
            applicableClassNames: ['5th'],
            defaultSubjects: [
              { name: 'MENTAL ABILITY', maxMarks: 50 },
              { name: 'ARITHMETIC', maxMarks: 25 },
              { name: 'LANGUAGE', maxMarks: 25 },
            ],
            maxMarks: 100,
            passingMarks: 40,
            negativeMarks: 0,
            teacherAccessMode: 'SELECTED_TEACHERS',
            admitCardPreset: { layout: 'NAVODAYA_MODEL', reportingTime: '09:00 AM', instructions: 'Section-wise OMR evaluation.' },
            resultPreset: { layout: 'NAVODAYA_3_SECTION', showRank: true, showPercentile: true },
          },
          {
            name: 'Formative Assessment (FA)',
            category: 'FA',
            description: 'CCE Formative Assessment (20/25 Marks) with A1-E2 grading.',
            applicableClassNames: ['Nursery', 'LKG', 'UKG', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th'],
            defaultSubjects: [
              { name: 'TELUGU', maxMarks: 20 },
              { name: 'HINDI', maxMarks: 20 },
              { name: 'ENGLISH', maxMarks: 20 },
              { name: 'MATHEMATICS', maxMarks: 20 },
              { name: 'SCIENCE', maxMarks: 20 },
              { name: 'SOCIAL', maxMarks: 20 },
            ],
            maxMarks: 20,
            passingMarks: 7,
            negativeMarks: 0,
            teacherAccessMode: 'CLASS_SUBJECT_TEACHERS',
            admitCardPreset: { layout: 'STANDARD_SCHOOL', reportingTime: '09:00 AM', instructions: 'Bring neat assessment notebook.' },
            resultPreset: { layout: 'CCE_PROGRESS_CARD', showRank: false, showGrades: true },
          },
          {
            name: 'Summative Assessment (SA)',
            category: 'SA',
            description: 'Term-end Summative Assessment (80/100 Marks) with full official Progress Card.',
            applicableClassNames: ['Nursery', 'LKG', 'UKG', '1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th', '9th', '10th'],
            defaultSubjects: [
              { name: 'TELUGU', maxMarks: 100 },
              { name: 'HINDI', maxMarks: 100 },
              { name: 'ENGLISH', maxMarks: 100 },
              { name: 'MATHEMATICS', maxMarks: 100 },
              { name: 'SCIENCE', maxMarks: 100 },
              { name: 'SOCIAL', maxMarks: 100 },
            ],
            maxMarks: 100,
            passingMarks: 35,
            negativeMarks: 0,
            teacherAccessMode: 'CLASS_SUBJECT_TEACHERS',
            admitCardPreset: { layout: 'STANDARD_SCHOOL', reportingTime: '09:00 AM', instructions: 'Carry Hall Ticket to every exam.' },
            resultPreset: { layout: 'CCE_PROGRESS_CARD', showRank: true, showGrades: true },
          },
        ];

        for (const tpl of defaults) {
          await prisma.examTemplate.create({
            data: {
              ...tpl,
              isDefault: true,
            },
          }).catch(() => {});
        }
      }
    } catch {}
  }
};

export const getAll = async (req: AuthRequest, res: Response): Promise<void> => {
  await ensureExamSchemaSetup();
  const isStudent = req.user?.role === 'STUDENT';
  let studentClassId = '';
  if (isStudent && req.user?.id) {
    const loggedStudent = await prisma.student.findUnique({
      where: { userId: req.user.id },
      select: { id: true, classId: true },
    });
    if (!loggedStudent?.classId) {
      successResponse(res, [], 'Exams fetched');
      return;
    }
    studentClassId = loggedStudent.classId;
  }

  const classId = isStudent ? studentClassId : ((req.query.classId as string) || '');
  const term = (req.query.term as string) || '';
  const category = (req.query.category as string) || '';

  const where: any = {};
  if (classId) {
    where.classes = {
      some: { id: classId }
    };
  }
  if (term) where.term = term;
  if (category && VALID_EXAM_CATEGORIES.includes(category as ExamCategoryType)) {
    where.category = category;
  }

  const exams = await prisma.exam.findMany({
    where,
    select: {
      id: true,
      name: true,
      term: true,
      category: true,
      templateId: true,
      teacherAccessMode: true,
      allowedTeacherIds: true,
      examDate: true,
      maxMarks: true,
      passingMarks: true,
      admitCardPublished: true,
      frozenClasses: true,
      subjects: true,
      createdAt: true,
      classes: { select: { id: true, name: true, section: true } },
      _count: { select: { marks: true } },
      // admitCardSettings is EXCLUDED from list - it contains heavy Base64 images
      // It is included only in getById for individual exam editing
    },
    orderBy: [
      { examDate: 'desc' },
      { createdAt: 'desc' },
      { id: 'desc' }
    ],
  });

  const sortedExams = exams.map(e => {
    const filteredClasses = isStudent
      ? (e.classes || []).filter((c: any) => c.id === studentClassId)
      : (e.classes || []);
    return {
      ...e,
      classes: sortClasses(filteredClasses),
    };
  });

  successResponse(res, sortedExams, 'Exams fetched');
};

export const getById = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const id = req.params.id as string;
  const includeMarks = req.query.includeMarks === 'true';

  const exam = await prisma.exam.findUnique({
    where: { id },
    include: {
      classes: { select: { id: true, name: true, section: true } },
      marks: includeMarks ? {
        include: {
          student: { include: { user: { select: { name: true } } } },
          subject: { select: { name: true } },
        },
      } : undefined,
    },
  });
  if (!exam) return next(createError('Exam not found', 404));

  if (exam.classes) {
    exam.classes = sortClasses(exam.classes);
  }

  // Auto-sanitize polluted admitCardSettings:
  // If exam name is "SUMMATIVE ASSESSMENT - 1" or contains "SA" or "SUMMATIVE" but admitCardSettings.examTitleOverride contains "JEE",
  // automatically remove that invalid override so it doesn't show "JEE MAINS" on SA-1!
  if (exam.admitCardSettings && typeof exam.admitCardSettings === 'object') {
    const s = exam.admitCardSettings as any;
    const examNameUpper = (exam.name || '').toUpperCase();
    const overrideUpper = (s.examTitleOverride || '').toUpperCase();
    if ((examNameUpper.includes('SUMMATIVE') || examNameUpper.includes('SA-') || examNameUpper.includes('SA 1') || examNameUpper.includes('SA1')) && overrideUpper.includes('JEE')) {
      s.examTitleOverride = '';
      prisma.exam.update({
        where: { id: exam.id },
        data: { admitCardSettings: s }
      }).catch(e => console.error('Auto-sanitize admitCardSettings failed:', e));
    }
  }

  successResponse(res, exam, 'Exam fetched');
};

export const getCanonicalSubjectName = (subjectName: string): string => {
  if (!subjectName) return '';
  const trimmed = subjectName.trim().toUpperCase();
  const s = trimmed.replace(/[^A-Z0-9]/g, '');
  
  // 1. TELUGU (tel, telugu, TEL, TELUGU, etc.)
  if (s.includes('TELUGU') || s === 'TEL' || s.includes('FIRSTLANG')) return 'TELUGU';
  
  // 2. HINDI (hin, hindi, HIN, HINDI, etc.)
  if (s.includes('HINDI') || s === 'HIN' || s.includes('SECONDLANG')) return 'HINDI';
  
  // 3. ENGLISH (eng, english, ENG, ENGLISH, etc.)
  if (s.includes('ENGLISH') || s === 'ENG' || s.includes('THIRDLANG')) return 'ENGLISH';
  
  // 4. MATHEMATICS (mat, maths, math, mathematics, MATHEMATICSi, etc.)
  if (s.includes('MATHEMATIC') || s === 'MATH' || s === 'MATHS' || s === 'MAT') return 'MATHEMATICS';
  
  // 5. EVS (evs, environmental science, etc.)
  if (s === 'EVS' || s.includes('ENVIRONMENT')) return 'EVS';
  
  // 6. SCIENCES (Check specific compound state board high school subjects FIRST)
  // 6a. Physical Science (PS)
  if (s === 'PS' || s.includes('PHYSICALSCIENCE') || s.includes('PHYSCI') || s.includes('PHYSICALSCI')) return 'PHYSICAL SCIENCE';
  
  // 6b. Biological Science / Natural Science (BS / NS)
  if (s === 'BS' || s === 'NS' || s.includes('BIOLOGICALSCIENCE') || s.includes('BIOSCIENCE') || s.includes('NATURALSCIENCE') || s.includes('BIOSCI') || s.includes('BIOLOGICALSCI') || s.includes('NATURALSCI')) return 'BIOLOGICAL SCIENCE';
  
  // 6c. General Science
  if (s.includes('GENERALSCIENCE') || s.includes('GENSCIENCE') || s === 'GS') return 'GENERAL SCIENCE';

  // 6d. Specific single sciences
  if (s === 'PHY' || s === 'PHYSICS' || s.startsWith('PHYSIC')) return 'PHYSICS';
  if (s === 'CHE' || s === 'CHEM' || s === 'CHEMISTRY' || s.startsWith('CHEMIS')) return 'CHEMISTRY';
  if (s === 'BIO' || s === 'BIOLOGY' || s.startsWith('BIOLOG')) return 'BIOLOGY';
  if (s === 'SCI' || s === 'SCIENCE') return 'SCIENCE';
  
  // 7. SOCIAL (soc, social, social studies, etc.)
  if (s === 'SOC' || s.includes('SOCIAL') || s.includes('SOCIALSTUDIES')) return 'SOCIAL';
  
  // 8. COMPUTER / IT
  if (s.includes('COMP') || s === 'IT' || s.includes('INFORMATIONTECH')) return 'COMPUTER';
  
  // 9. GENERAL KNOWLEDGE
  if (s === 'GK' || s.includes('GENERALKNOW') || s.includes('AWARENESS')) return 'GENERAL KNOWLEDGE';
  
  // 10. ART & CRAFT
  if (s.includes('DRAW') || s.includes('ART') || s.includes('CRAFT')) return 'ART & CRAFT';
  
  return trimmed;
};

export const areSubjectsMatching = (a: string, b: string): boolean => {
  if (!a || !b) return false;
  const canonA = getCanonicalSubjectName(a);
  const canonB = getCanonicalSubjectName(b);
  if (canonA && canonB && canonA === canonB) return true;
  const normA = a.toUpperCase().trim().replace(/[^A-Z0-9]/g, '');
  const normB = b.toUpperCase().trim().replace(/[^A-Z0-9]/g, '');
  return normA === normB;
};

export const getSubjectSortWeight = (subjectName: string): number => {
  if (!subjectName) return 999;
  const s = subjectName.toUpperCase().trim().replace(/[^A-Z0-9]/g, '');
  
  // 1. TELUGU / First Language
  if (s.includes('TELUGU') || s === 'TEL' || s.includes('FIRSTLANG')) return 10;
  
  // 2. HINDI / Second Language
  if (s.includes('HINDI') || s === 'HIN' || s.includes('SECONDLANG')) return 20;
  
  // 3. ENGLISH / Third Language
  if (s.includes('ENGLISH') || s === 'ENG' || s.includes('THIRDLANG')) return 30;
  
  // 4. MATHEMATICS / MATHS
  if (s.includes('MATHEMATIC') || s === 'MATH' || s === 'MATHS' || s === 'MAT') return 40;
  
  // 5. SCIENCES
  if (s === 'EVS' || s.includes('ENVIRONMENT')) return 50;
  if (s === 'SCIENCE' || s === 'SCI' || s.includes('GENERALSCIENCE') || s === 'GS') return 50;
  if (s === 'PS' || s.includes('PHYSICALSCIENCE') || s.includes('PHYSCI') || s.includes('PHYSICALSCI')) return 51;
  if (s === 'BS' || s === 'NS' || s.includes('BIOLOGICALSCIENCE') || s.includes('NATURALSCIENCE') || s.includes('BIOSCI')) return 52;
  if (s === 'PHY' || s === 'PHYSICS' || s.startsWith('PHYSIC')) return 53;
  if (s === 'CHE' || s === 'CHEM' || s === 'CHEMISTRY' || s.startsWith('CHEMIS')) return 54;
  if (s === 'BIO' || s === 'BIOLOGY' || s.startsWith('BIOLOG')) return 55;
  
  // 6. SOCIAL / SOCIAL STUDIES
  if (s === 'SOC' || s.includes('SOCIAL') || s.includes('SOCIALSTUDIES')) return 60;
  
  // 7. COMPUTER / IT / GK / DRAWING
  if (s.includes('COMP') || s === 'IT' || s.includes('INFORMATIONTECH')) return 70;
  if (s === 'GK' || s.includes('GENERALKNOW') || s.includes('AWARENESS')) return 80;
  if (s.includes('DRAW') || s.includes('ART') || s.includes('CRAFT')) return 90;
  
  return 100;
};

// ──────────────────────────────────────────────────────────────────────────────
// PERMANENT FIX: Normalize exam subjects to use REAL database subject IDs.
// This prevents FK constraint violations and collapses all duplicate aliases.
// ──────────────────────────────────────────────────────────────────────────────
const normalizeSubjectsToRealIds = async (subjects: any): Promise<any> => {
  if (!subjects) return subjects;
  
  const subjectsObj = typeof subjects === 'string' ? JSON.parse(subjects) : subjects;
  
  if (!subjectsObj.classConfigs || !Array.isArray(subjectsObj.classConfigs)) return subjectsObj;
  
  const normalizedConfigs = await Promise.all(
    subjectsObj.classConfigs.map(async (cfg: any) => {
      const classId = cfg.classId;
      if (!classId || !Array.isArray(cfg.subjects)) return cfg;

      // Pre-fetch all real master subjects for this class
      const classSubjects = await prisma.subject.findMany({ where: { classId } });
      
      const seenCanonical = new Set<string>();
      const normalizedSubjects: any[] = [];

      for (const sub of cfg.subjects) {
        if (!sub || !sub.name) continue;
        const canonicalName = getCanonicalSubjectName(sub.name);
        
        // Strictly prevent duplicate subjects for the same canonical name in the same class!
        if (seenCanonical.has(canonicalName)) continue;
        seenCanonical.add(canonicalName);

        // Find real DB subject for this class
        let realSubject = classSubjects.find(s => getCanonicalSubjectName(s.name) === canonicalName);
        
        if (!realSubject) {
          realSubject = await prisma.subject.create({
            data: {
              name: canonicalName,
              code: canonicalName.substring(0, 3).toUpperCase(),
              classId,
            }
          });
          classSubjects.push(realSubject);
        } else if (realSubject.name !== canonicalName) {
          // Normalize name in DB to canonical name
          realSubject = await prisma.subject.update({
            where: { id: realSubject.id },
            data: { name: canonicalName, code: canonicalName.substring(0, 3).toUpperCase() }
          });
        }
        
        normalizedSubjects.push({ ...sub, id: realSubject.id, name: canonicalName });
      }

      // Always sort subjects in curriculum order: TEL, HIN, ENG, MAT, EVS/SCI, SOC
      normalizedSubjects.sort((a: any, b: any) => {
        const wA = getSubjectSortWeight(a.name);
        const wB = getSubjectSortWeight(b.name);
        if (wA !== wB) return wA - wB;
        return (a.name || '').localeCompare(b.name || '');
      });
      
      return { ...cfg, subjects: normalizedSubjects };
    })
  );
  
  // Also normalize globalSubjects if present
  let normalizedGlobal = subjectsObj.globalSubjects;
  
  return { ...subjectsObj, classConfigs: normalizedConfigs, globalSubjects: normalizedGlobal };
};

export const create = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureExamSchemaSetup();
    const {
      name, classIds, term, examDate, maxMarks, passingMarks, subjects, admitCardSettings,
      category, templateId, teacherAccessMode, allowedTeacherIds,
    } = req.body;

    if (!classIds || !Array.isArray(classIds) || classIds.length === 0) {
      return next(createError('Please provide at least one class', 400));
    }

    const uniqueClassIds = [...new Set(classIds)];

    const classes = await prisma.class.findMany({ where: { id: { in: uniqueClassIds } } });
    if (classes.length !== uniqueClassIds.length) {
      return next(createError('One or more classes not found', 404));
    }

    // PERMANENT FIX: Normalize subjects to use real DB IDs before saving
    const normalizedSubjects = subjects ? await normalizeSubjectsToRealIds(subjects) : (subjects || []);
    const resolvedCategory = VALID_EXAM_CATEGORIES.includes(category)
      ? category
      : inferExamCategory(name, term);

    // Create a single exam and link it to all selected classes
    const exam = await prisma.exam.create({
      data: {
        name,
        term: term || '',
        category: resolvedCategory,
        templateId: templateId || null,
        teacherAccessMode: teacherAccessMode || 'ALL_TEACHERS',
        allowedTeacherIds: Array.isArray(allowedTeacherIds) ? allowedTeacherIds : [],
        examDate: new Date(examDate),
        maxMarks: maxMarks || 100,
        passingMarks: passingMarks || 40,
        subjects: normalizedSubjects,
        admitCardSettings: admitCardSettings || {},
        classes: {
          connect: uniqueClassIds.map(id => ({ id }))
        }
      },
      include: {
        classes: true
      }
    });

    successResponse(res, [exam], 'Exam created', 201);
  } catch (error: any) {
    console.error("EXAM CREATE ERROR:", error);
    next(error);
  }
};


export const update = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  await ensureExamSchemaSetup();
  const id = req.params.id as string;
  const {
    name, term, examDate, maxMarks, passingMarks, subjects, classIds, admitCardSettings,
    category, templateId, teacherAccessMode, allowedTeacherIds,
  } = req.body;

  const existing = await prisma.exam.findUnique({ 
    where: { id },
    include: { classes: true }
  });
  if (!existing) return next(createError('Exam not found', 404));

  // 1. Fetch all existing student marks for this exam to guarantee ZERO data loss
  const existingMarks = await prisma.mark.findMany({
    where: { examId: id },
    include: {
      student: { select: { id: true, classId: true } },
      subject: { select: { id: true, name: true, code: true } }
    }
  });

  // 2. Identify all classes and subjects that actually have student marks recorded
  const examinedSubjectsByClass = new Map<string, Map<string, { id: string; name: string; maxMarks: number }>>();
  existingMarks.forEach((m: any) => {
    const cId = m.student?.classId;
    if (!cId || !m.subject?.name) return;
    if (!examinedSubjectsByClass.has(cId)) {
      examinedSubjectsByClass.set(cId, new Map<string, { id: string; name: string; maxMarks: number }>());
    }
    const sName = m.subject.name.trim();
    const sKey = sName.toUpperCase();
    if (!examinedSubjectsByClass.get(cId)!.has(sKey)) {
      examinedSubjectsByClass.get(cId)!.set(sKey, {
        id: m.subject.id || m.subjectId,
        name: sName,
        maxMarks: Number(m.maxMarks) || Number(maxMarks) || Number(existing.maxMarks) || 50
      });
    }
  });

  // 3. Normalize subjects to use real DB IDs before saving
  let finalSubjects = subjects !== undefined ? subjects : existing.subjects;
  if (subjects !== undefined && subjects) {
    try {
      finalSubjects = await normalizeSubjectsToRealIds(subjects);
    } catch (e) {
      finalSubjects = subjects;
    }
  }

  // 4. IRONCLAD GUARDIAN: Ensure examined subjects can NEVER be dropped, deleted, or overwritten
  const updatesToMarks: { classId: string; subjectId: string; newMaxMarks: number }[] = [];
  if (examinedSubjectsByClass.size > 0 && finalSubjects) {
    if (typeof finalSubjects === 'object' && Array.isArray(finalSubjects.classConfigs)) {
      examinedSubjectsByClass.forEach((subMap, cId) => {
        let cfg = finalSubjects.classConfigs.find((c: any) => c.classId === cId);
        if (!cfg) {
          cfg = {
            classId: cId,
            className: '',
            subjects: []
          };
          finalSubjects.classConfigs.push(cfg);
        }
        if (!Array.isArray(cfg.subjects)) cfg.subjects = [];

        subMap.forEach((examSub) => {
          const matchedSubject = cfg.subjects.find((s: any) => areSubjectsMatching(s.name, examSub.name) || s.id === examSub.id);
          const alreadyExists = !!matchedSubject;
          if (!alreadyExists) {
            // Re-inject examined subject so student marks are NEVER orphaned or lost
            cfg.subjects.push({
              id: examSub.id,
              name: examSub.name,
              maxMarks: examSub.maxMarks,
              date: examDate ? new Date(examDate).toISOString().split('T')[0] : (existing.examDate ? new Date(existing.examDate).toISOString().split('T')[0] : '')
            });
          } else {
            // If user updated maxMarks for a subject that already has marks entered, we MUST sync it back to Mark table
            const newMaxMarks = Number(matchedSubject.maxMarks);
            const oldMaxMarks = Number(examSub.maxMarks);
            if (newMaxMarks > 0 && newMaxMarks !== oldMaxMarks) {
              updatesToMarks.push({
                classId: cId,
                subjectId: examSub.id, // Actual real subject ID used by Marks
                newMaxMarks: newMaxMarks
              });
            }
          }
        });

        // Deduplicate subjects in cfg.subjects by canonical name so NO duplicate aliases exist!
        const uniqueClassSubs = new Map<string, any>();
        cfg.subjects.forEach((s: any) => {
          if (!s || !s.name) return;
          const cName = getCanonicalSubjectName(s.name);
          if (!uniqueClassSubs.has(cName)) {
            uniqueClassSubs.set(cName, { ...s, name: cName });
          }
        });
        cfg.subjects = Array.from(uniqueClassSubs.values());

        // Always sort subjects in standard curriculum order: TEL, HIN, ENG, MAT, EVS/SCI, SOC
        cfg.subjects.sort((a: any, b: any) => {
          const wA = getSubjectSortWeight(a.name);
          const wB = getSubjectSortWeight(b.name);
          if (wA !== wB) return wA - wB;
          return (a.name || '').localeCompare(b.name || '');
        });
      });
    }
  }

  // 5. GUARDIAN: Protect classes that have student marks from being disconnected
  let finalClassIds = classIds;
  if (classIds && Array.isArray(classIds)) {
    const examinedClassIds = Array.from(examinedSubjectsByClass.keys());
    const missingClassIds = examinedClassIds.filter(cid => !classIds.includes(cid));
    if (missingClassIds.length > 0) {
      finalClassIds = [...new Set([...classIds, ...missingClassIds])];
    }
  }

  const data: any = {
    name, term,
    examDate: examDate ? new Date(examDate) : undefined,
    maxMarks, passingMarks,
    subjects: finalSubjects,
  };

  if (category !== undefined && VALID_EXAM_CATEGORIES.includes(category)) {
    data.category = category;
  }
  if (templateId !== undefined) {
    data.templateId = templateId || null;
  }
  if (teacherAccessMode !== undefined) {
    data.teacherAccessMode = teacherAccessMode;
  }
  if (allowedTeacherIds !== undefined) {
    data.allowedTeacherIds = Array.isArray(allowedTeacherIds) ? allowedTeacherIds : [];
  }

  if (admitCardSettings !== undefined) {
    data.admitCardSettings = admitCardSettings;
  }

  if (finalClassIds && Array.isArray(finalClassIds)) {
    data.classes = {
      set: finalClassIds.map((cid: string) => ({ id: cid }))
    };
  }

  const exam = await prisma.exam.update({
    where: { id },
    data,
    include: { classes: true }
  });

  // 6. Sync updated maxMarks to existing Mark records so UI displays the latest maxMarks and grades
  if (updatesToMarks.length > 0) {
    for (const update of updatesToMarks) {
      const marksToUpdate = await prisma.mark.findMany({
        where: {
          examId: id,
          subjectId: update.subjectId,
          student: { classId: update.classId }
        }
      });

      for (const mark of marksToUpdate) {
        const grade = mark.remarks === 'AB' ? 'F' : calculateGrade(mark.marksObtained, update.newMaxMarks);
        await prisma.mark.update({
          where: { id: mark.id },
          data: {
            maxMarks: update.newMaxMarks,
            grade
          }
        });
      }
    }
  }

  successResponse(res, exam, 'Exam updated');
};

export const deleteExam = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const id = req.params.id as string;
  const existing = await prisma.exam.findUnique({ where: { id } });
  if (!existing) return next(createError('Exam not found', 404));

  const markCount = await prisma.mark.count({ where: { examId: id } });
  if (markCount > 0 && req.query.force !== 'true') {
    return next(createError(`This exam already has ${markCount} marks entered! Cannot delete exam with recorded marks.`, 400));
  }

  await prisma.mark.deleteMany({ where: { examId: id } });
  await prisma.exam.delete({ where: { id } });
  successResponse(res, null, 'Exam deleted');
};

export const getSubjectsForClassHelper = (subjectsConfig: any, classId?: string): any[] => {
  if (!subjectsConfig) return [];
  let subjectsArray = subjectsConfig;
  if (typeof subjectsConfig === 'object' && !Array.isArray(subjectsConfig)) {
    if (subjectsConfig.classConfigs && Array.isArray(subjectsConfig.classConfigs)) {
      subjectsArray = subjectsConfig.classConfigs;
    } else if (classId && Array.isArray(subjectsConfig[classId])) {
      return subjectsConfig[classId];
    } else {
      subjectsArray = Object.values(subjectsConfig).flat();
    }
  }

  if (Array.isArray(subjectsArray)) {
    if (subjectsArray.length > 0 && (subjectsArray[0]?.classId || subjectsArray[0]?.className) && Array.isArray(subjectsArray[0]?.subjects)) {
      if (classId) {
        const found = subjectsArray.find((c: any) => c.classId === classId);
        if (found) return found.subjects;
      }
      const mergedMap = new Map<string, any>();
      subjectsArray.forEach((c: any) => {
        (c.subjects || []).forEach((s: any) => {
          if (s && s.name) {
            const canon = getCanonicalSubjectName(s.name);
            if (!mergedMap.has(canon)) {
              mergedMap.set(canon, { ...s, name: canon });
            }
          }
        });
      });
      return Array.from(mergedMap.values());
    }
    return subjectsArray;
  }

  return [];
};

export const getResults = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  const id = req.params.id as string;
  let classId = req.query.classId as string;

  // Enforce strict student privacy: Students can ONLY view their OWN result from their own class
  let restrictedStudentId = '';
  if (req.user?.role === 'STUDENT' && req.user?.id) {
    const loggedStudent = await prisma.student.findUnique({
      where: { userId: req.user.id },
      select: { id: true, classId: true },
    });
    if (!loggedStudent?.classId) {
      successResponse(res, [], 'Exam results fetched');
      return;
    }
    classId = loggedStudent.classId;
    restrictedStudentId = loggedStudent.id;
  }

  // includePhoto=true is ONLY for ProgressCard. Results list doesn't need photos (saves 16MB per request)
  const includePhoto = req.query.includePhoto === 'true';

  const photoSelect = includePhoto
    ? { name: true, photoUrl: true, phone: true }
    : { name: true, phone: true };

  const exam = await prisma.exam.findUnique({
    where: { id },
    include: {
      marks: {
        where: classId ? { student: { classId } } : undefined,
        include: {
          student: { include: { user: { select: photoSelect }, class: { select: { name: true, section: true, academicYear: true } } } },
          subject: { select: { name: true, code: true } },
        },
      },
    },
  }) as any;
  if (!exam) return next(createError('Exam not found', 404));

  // Group marks by student
  const studentMap = new Map<string, { studentId: string; classId: string; name: string; photo?: string | null; rollNo: string; className: string; academicYear: string; mobile: string; fatherName?: string; marks: any[]; total: number; percentage: number; grade: string }>();
  
  if (classId) {
    const classStudents = await prisma.student.findMany({
      where: { classId },
      include: { user: { select: photoSelect }, class: { select: { name: true, section: true, academicYear: true } } },
      orderBy: [{ user: { name: 'asc' } }, { rollNo: 'asc' }]
    });
    for (const s of classStudents) {
      studentMap.set(s.id, {
        studentId: s.id,
        classId: s.classId,
        name: s.user.name,
        photo: includePhoto ? (s.user as any).photoUrl : null,
        mobile: (s as any).fatherMobile || (s as any).motherMobile || s.user.phone || '-',
        rollNo: s.rollNo || '-',
        className: s.class ? `${s.class.name} - ${s.class.section}` : '',
        academicYear: (s.class as any)?.academicYear || '',
        marks: [],
        total: 0,
        percentage: 0,
        grade: '',
      });
    }
  }

  const rawSubjects = getSubjectsForClassHelper(exam.subjects, classId as string);
  const subjectOrderMap = new Map<string, number>();
  const subjectMaxMap = new Map<string, number>();
  rawSubjects.forEach((sub: any, index: number) => {
    if (sub && sub.name) {
      const key = getCanonicalSubjectName(sub.name);
      subjectOrderMap.set(key, index);
      subjectMaxMap.set(key, Number(sub.maxMarks) || 100);
    }
  });

  // Sort marks by createdAt DESC so newest marks come first
  const sortedMarks = [...exam.marks].sort((a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  for (const mark of sortedMarks) {
    if (classId && mark.student?.classId && mark.student.classId !== classId) {
      continue;
    }
    const key = mark.studentId;
    if (!studentMap.has(key)) {
      studentMap.set(key, {
        studentId: key,
        classId: mark.student.classId || (classId as string),
        name: mark.student.user.name,
        photo: includePhoto ? mark.student.user.photoUrl : null,
        mobile: mark.student.fatherMobile || mark.student.motherMobile || mark.student.user.phone || '-',
        fatherName: mark.student.fatherName || '-',
        rollNo: mark.student.rollNo,
        className: mark.student.class ? `${mark.student.class.name} - ${mark.student.class.section}` : '',
        academicYear: (mark.student.class as any)?.academicYear || '',
        marks: [],
        total: 0,
        percentage: 0,
        grade: '',
      });
    }
    const entry = studentMap.get(key)!;
    
    // Canonicalize subject name (MAT, MATHS, MATHEMATICS -> MATHEMATICS; TEL, TELUGU -> TELUGU)
    const canonicalName = getCanonicalSubjectName(mark.subject.name);
    
    // Check if a mark for this canonical subject already exists in entry.marks
    const existingMarkIndex = entry.marks.findIndex(m => getCanonicalSubjectName(m.subject) === canonicalName);
    
    const studentClassId = mark.student.classId || (classId as string);
    const studentClassSubjects = getSubjectsForClassHelper(exam.subjects, studentClassId);

    let actualMax = 50;
    const foundSub = studentClassSubjects.find((s: any) => getCanonicalSubjectName(s.name) === canonicalName);
    const matchingGlobalMax = Array.from(subjectMaxMap.entries()).find(([k]) => k === canonicalName);

    if (foundSub && Number(foundSub.maxMarks) > 0) {
      actualMax = Number(foundSub.maxMarks);
    } else if (matchingGlobalMax && matchingGlobalMax[1] > 0) {
      actualMax = matchingGlobalMax[1];
    } else if (mark.maxMarks && Number(mark.maxMarks) > 0 && Number(mark.maxMarks) <= 200) {
      actualMax = Number(mark.maxMarks);
    } else {
      actualMax = 50;
    }
    if (actualMax <= 0) actualMax = 50;

    const obtainedVal = mark.remarks === 'AB' ? 'AB' : mark.marksObtained;

    if (existingMarkIndex !== -1) {
      // Duplicate subject mark found! Use HIGHEST marks priority so we don't lose the real marks the teacher entered.
      const existingObtained = entry.marks[existingMarkIndex].obtained;
      if (obtainedVal !== 'AB' && (existingObtained === 'AB' || Number(obtainedVal) > Number(existingObtained))) {
        // Remove the old lower mark's contribution from total
        entry.total -= (existingObtained === 'AB' ? 0 : Number(existingObtained) || 0);
        
        // Update with the new higher mark
        entry.marks[existingMarkIndex] = {
          subject: canonicalName,
          obtained: obtainedVal,
          max: actualMax,
          grade: mark.grade,
          remarks: mark.remarks
        };
        entry.total += Number(obtainedVal) || 0;
      }
      continue;
    }

    entry.marks.push({
      subject: canonicalName,
      obtained: obtainedVal,
      max: actualMax,
      grade: mark.grade,
      remarks: mark.remarks
    });
    entry.total += (obtainedVal === 'AB' ? 0 : Number(obtainedVal) || 0);
  }

  // Pre-calculate the set of all canonical subjects actually taken by at least one student in each class
  const classTakenSubjectsMap = new Map<string, Set<string>>();
  exam.marks.forEach((m: any) => {
    const cId = m.student?.classId || (classId as string);
    if (!cId || !m.subject?.name) return;
    if (!classTakenSubjectsMap.has(cId)) {
      classTakenSubjectsMap.set(cId, new Set<string>());
    }
    classTakenSubjectsMap.get(cId)!.add(getCanonicalSubjectName(m.subject.name));
  });

  const results = Array.from(studentMap.values()).map((s) => {
    const targetClassId = s.classId || (classId as string);
    const takenInThisClass = classTakenSubjectsMap.get(targetClassId) || new Set<string>();

    // Populate missing subjects with AB only if the subject was ACTUALLY taken by this class!
    const studentClassSubjects = getSubjectsForClassHelper(exam.subjects, targetClassId);
    if (studentClassSubjects && studentClassSubjects.length > 0) {
      const classCanonicalMap = new Map<string, any>();
      studentClassSubjects.forEach((sub: any) => {
        const subName = sub.name?.trim();
        if (!subName) return;
        const cName = getCanonicalSubjectName(subName);
        if (!classCanonicalMap.has(cName)) {
          classCanonicalMap.set(cName, { ...sub, canonicalName: cName });
        }
      });

      classCanonicalMap.forEach((sub, cName) => {
        // If this class has taken any exams, verify this subject was taken by someone in this class
        if (takenInThisClass.size > 0) {
          const isTaken = takenInThisClass.has(cName);
          if (!isTaken) {
            // Phantom subject for this class (e.g. SCIENCE in class taking EVS). Skip!
            return;
          }
        }

        // Check if student already has marks for this canonical subject
        const hasMark = s.marks.some(m => getCanonicalSubjectName(m.subject) === cName);
        if (!hasMark) {
          s.marks.push({
            subject: cName,
            obtained: 'AB',
            max: Number(sub.maxMarks) || 50,
            grade: 'F',
            remarks: 'AB'
          });
        }
      });
    }



    s.marks.sort((a, b) => {
      const weightA = getSubjectSortWeight(a.subject);
      const weightB = getSubjectSortWeight(b.subject);
      if (weightA !== weightB) return weightA - weightB;
      return a.subject.localeCompare(b.subject);
    });
    
    // Recalculate true total and total max marks for only the deduplicated subjects
    s.total = s.marks.reduce((sum, m) => sum + (m.obtained === 'AB' ? 0 : Number(m.obtained) || 0), 0);
    const totalMax = s.marks.reduce((sum, m) => sum + (m.max > 0 ? m.max : 50), 0);
    const rawPercentage = totalMax > 0 ? (s.total / totalMax) * 100 : 0;
    const percentage = Math.min(100, parseFloat(rawPercentage.toFixed(2)));
    return { ...s, percentage, grade: calculateGrade(s.total, totalMax) };
  });

  // Sort by total desc and add true class rank before scoping to single student
  results.sort((a, b) => b.total - a.total);
  const ranked = results.map((r, i) => ({ ...r, rank: i + 1 }));
  const scopedResults = restrictedStudentId
    ? ranked.filter((r) => r.studentId === restrictedStudentId)
    : ranked;

  successResponse(res, scopedResults, 'Exam results fetched');
};

export const syncSubjectsFromMarks = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const exam = await prisma.exam.findUnique({
      where: { id },
      include: {
        classes: { select: { id: true, name: true, section: true } },
        marks: {
          include: {
            student: { select: { id: true, classId: true } },
            subject: { select: { id: true, name: true, code: true } }
          }
        }
      }
    });
    if (!exam) return next(createError('Exam not found', 404));

    // Group marks by class
    const classConfigsMap: { [classId: string]: any } = {};
    for (const cls of exam.classes) {
      classConfigsMap[cls.id] = {
        classId: cls.id,
        className: `${cls.name} - ${cls.section}`,
        subjects: []
      };
    }

    const subjectsPerClass: { [classId: string]: Map<string, any> } = {};
    for (const m of exam.marks) {
      const cId = m.student.classId;
      if (!cId || !m.subject?.name) continue;
      if (!subjectsPerClass[cId]) subjectsPerClass[cId] = new Map();
      const sName = m.subject.name.trim();
      const sKey = sName.toUpperCase();
      if (!subjectsPerClass[cId].has(sKey)) {
        subjectsPerClass[cId].set(sKey, {
          id: m.subject.id,
          name: sName,
          maxMarks: (m as any).maxMarks || (exam.maxMarks > 0 ? exam.maxMarks : 50),
          date: exam.examDate ? new Date(exam.examDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]
        });
      }
    }

    for (const cId of Object.keys(classConfigsMap)) {
      if (subjectsPerClass[cId] && subjectsPerClass[cId].size > 0) {
        classConfigsMap[cId].subjects = Array.from(subjectsPerClass[cId].values());
      } else {
        const dbSubs = await prisma.subject.findMany({ where: { classId: cId }, orderBy: { name: 'asc' } });
        if (dbSubs.length > 0) {
          classConfigsMap[cId].subjects = dbSubs.map(s => ({
            id: s.id,
            name: s.name,
            maxMarks: exam.maxMarks > 0 ? exam.maxMarks : 50,
            date: exam.examDate ? new Date(exam.examDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0]
          }));
        }
      }
    }

    const classConfigsList = Object.values(classConfigsMap);
    const globalSubjectsMap = new Map<string, any>();
    classConfigsList.forEach(cfg => {
      cfg.subjects.forEach((s: any) => {
        const k = s.name.toUpperCase().trim();
        if (!globalSubjectsMap.has(k)) globalSubjectsMap.set(k, s);
      });
    });

    const newSubjectsPayload = {
      classConfigs: classConfigsList,
      globalSubjects: Array.from(globalSubjectsMap.values())
    };

    const updated = await prisma.exam.update({
      where: { id },
      data: { subjects: newSubjectsPayload },
      include: { classes: true }
    });

    successResponse(res, updated, 'Exam subjects synchronized from real marks');
  } catch (err) {
    next(err);
  }
};

export const updateAdmitCardSettings = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const { admitCardPublished, admitCardSettings } = req.body;

    const exam = await prisma.exam.findUnique({ where: { id } });
    if (!exam) {
      return next(createError('Exam not found', 404));
    }

    let cleanedSettings = admitCardSettings !== undefined ? admitCardSettings : exam.admitCardSettings;
    if (cleanedSettings && typeof cleanedSettings === 'object') {
      const examNameUpper = (exam.name || '').toUpperCase();
      const overrideUpper = (cleanedSettings.examTitleOverride || '').toUpperCase();
      if ((examNameUpper.includes('SUMMATIVE') || examNameUpper.includes('SA-') || examNameUpper.includes('SA 1') || examNameUpper.includes('SA1')) && overrideUpper.includes('JEE')) {
        cleanedSettings.examTitleOverride = '';
      }
    }

    const updatedExam = await prisma.exam.update({
      where: { id },
      data: {
        admitCardPublished: admitCardPublished !== undefined ? admitCardPublished : exam.admitCardPublished,
        admitCardSettings: cleanedSettings,
      },
    });

    successResponse(res, updatedExam, 'Admit card settings updated successfully');
  } catch (error) {
    next(error);
  }
};

export const publishResults = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const { published } = req.body;

    const exam = await prisma.exam.findUnique({ where: { id } });
    if (!exam) {
      return next(createError('Exam not found', 404));
    }

    const currentSettings = (exam.admitCardSettings as any) || {};
    currentSettings.progressCardPublished = !!published;

    const updatedExam = await prisma.exam.update({
      where: { id },
      data: {
        admitCardSettings: currentSettings,
      },
    });

    successResponse(res, updatedExam, 'Results published status updated successfully');
  } catch (error) {
    next(error);
  }
};

export const toggleFreezeClass = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const { classId, isFrozen } = req.body;

    const exam = await prisma.exam.findUnique({ where: { id } });
    if (!exam) {
      return next(createError('Exam not found', 404));
    }

    let frozenClasses: string[] = [];
    if (exam.frozenClasses) {
      try {
        if (typeof exam.frozenClasses === 'string') {
          frozenClasses = JSON.parse(exam.frozenClasses as string);
        } else if (Array.isArray(exam.frozenClasses)) {
          frozenClasses = exam.frozenClasses as string[];
        }
      } catch (e) {
        frozenClasses = [];
      }
    }

    if (isFrozen) {
      if (!frozenClasses.includes(classId)) {
        frozenClasses.push(classId);
      }
    } else {
      frozenClasses = frozenClasses.filter(c => c !== classId);
    }

    const updatedExam = await prisma.exam.update({
      where: { id },
      data: {
        frozenClasses,
      },
    });

    successResponse(res, { frozen: isFrozen }, `Results ${isFrozen ? 'frozen' : 'unfrozen'} successfully`);
  } catch (error) {
    next(error);
  }
};

export const sendMarksSMS = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id, classId } = req.params;

    // Fetch exam
    const exam = await prisma.exam.findUnique({
      where: { id },
      include: { classes: true }
    });

    if (!exam) return next(createError('Exam not found', 404));

    const { studentId } = req.body;

    // Fetch class to get class name
    const classData = await prisma.class.findUnique({ where: { id: classId } });
    if (!classData) return next(createError('Class not found', 404));

    const fullClassName = `${classData.name}-${classData.section}`;

    // Fetch students of this class
    const whereClause: any = { classId };
    if (studentId) {
      whereClause.id = studentId;
    }
    const students = await prisma.student.findMany({
      where: whereClause,
      include: { user: true }
    });

    if (students.length === 0) return next(createError('No students found', 400));

    // Fetch all marks for this class & exam (or individual student)
    const marks = await prisma.mark.findMany({
      where: {
        examId: id,
        studentId: { in: students.map(s => s.id) }
      },
      include: { subject: true }
    });

    const dltTemplateId = '1707175316314375479';
    let sentCount = 0;
    let failedCount = 0;
    let skippedCount = 0;

    // We will dynamically import the sendSMS function
    const { sendSMS } = await import('../utils/sms');

    for (const student of students) {
      const parentMobile = (student as any).fatherMobile || (student as any).motherMobile || student.user?.phone;
      if (!parentMobile) {
        failedCount++;
        continue;
      }

      const studentMarks = marks.filter(m => m.studentId === student.id);
      if (studentMarks.length === 0) {
        skippedCount++;
        continue;
      }

      let mathScore = 'A';
      let phyScore = 'A';
      let chemScore = 'A';
      let totalScore = 0;
      let hasMatchedJeeSubject = false;

      studentMarks.forEach(m => {
        const canonSub = getCanonicalSubjectName(m.subject?.name || '');
        const rem = (m.remarks || '').trim().toUpperCase();
        const isAbsent = rem === 'AB' || rem.includes('ABSENT');
        const score = isAbsent ? 'A' : m.marksObtained.toString();

        if (canonSub === 'MATHEMATICS') {
          mathScore = score;
          hasMatchedJeeSubject = true;
        } else if (canonSub === 'PHYSICS' || canonSub === 'PHYSICAL SCIENCE') {
          phyScore = score;
          hasMatchedJeeSubject = true;
        } else if (canonSub === 'CHEMISTRY') {
          chemScore = score;
          hasMatchedJeeSubject = true;
        }

        if (!isAbsent) totalScore += m.marksObtained;
      });

      // Prevent sending dummy "A / A / A / TOTAL: 0" SMS when exam has no matching JEE subjects
      if (!hasMatchedJeeSubject) {
        skippedCount++;
        continue;
      }

      const smsSchoolLabel = getCurrentDbKey() === 'MASTER'
        ? 'SVJY SCHOOL'
        : ((await prisma.schoolSettings.findFirst().catch(() => null))?.schoolName || 'SCHOOL');
      // DLT Template: Dear parent Your child {#var#} Class {#var#} JEE MAINS SCORE MATHS: {#var#} PHYSICS : {#var#} CHEMISTRY: {#var#} TOTAL: {#var#} Thanking you SVJY SCHOOL
      const message = `Dear parent Your child ${student.user.name} Class ${fullClassName} JEE MAINS SCORE MATHS: ${mathScore} PHYSICS : ${phyScore} CHEMISTRY: ${chemScore} TOTAL: ${totalScore} Thanking you ${smsSchoolLabel}`;

      const success = await sendSMS(parentMobile, message, dltTemplateId);
      if (success) {
        sentCount++;
      } else {
        failedCount++;
      }
    }

    successResponse(
      res,
      { sent: sentCount, failed: failedCount, skipped: skippedCount },
      `SMS sending complete. Sent: ${sentCount}, Failed: ${failedCount}, Skipped (No Marks): ${skippedCount}`
    );
  } catch (error: any) {
    console.error("SEND MARKS SMS ERROR:", error);
    next(error);
  }
};

export const getAllStatus = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    // Run all 4 heavy DB queries IN PARALLEL for maximum speed
    const [exams, allSubjects, marksGrouped, students] = await Promise.all([
      prisma.exam.findMany({
        select: {
          id: true,
          name: true,
          term: true,
          examDate: true,
          subjects: true,
          frozenClasses: true,
          // admitCardSettings intentionally excluded — heavy Base64 images not needed for status
          classes: { select: { id: true, name: true, section: true } },
        },
        orderBy: { examDate: 'desc' },
      }),
      prisma.subject.findMany({ select: { id: true, name: true, classId: true } }),
      prisma.mark.groupBy({ by: ['examId', 'studentId', 'subjectId'] }),
      prisma.student.findMany({ select: { id: true, classId: true } }),
    ]);

    const classSubjectsMap: Record<string, { id: string, name: string }[]> = {};
    for (const sub of allSubjects) {
      if (!classSubjectsMap[sub.classId]) classSubjectsMap[sub.classId] = [];
      classSubjectsMap[sub.classId].push({ id: sub.id, name: sub.name });
    }

    const studentClassMap = new Map(students.map(s => [s.id, s.classId]));

    const examClassEnteredSubjects: Record<string, Record<string, Set<string>>> = {};
    for (const m of marksGrouped) {
       const classId = studentClassMap.get(m.studentId);
       if (classId) {
         if (!examClassEnteredSubjects[m.examId]) examClassEnteredSubjects[m.examId] = {};
         if (!examClassEnteredSubjects[m.examId][classId]) examClassEnteredSubjects[m.examId][classId] = new Set();
         examClassEnteredSubjects[m.examId][classId].add(m.subjectId);
       }
    }

    const result = exams.map(exam => {
       let examAllowedSubjects: any[] | null = null;
       if (exam.subjects) {
         try {
           examAllowedSubjects = typeof exam.subjects === 'string' ? JSON.parse(exam.subjects) : exam.subjects;
         } catch (e) {}
       }

       const enhancedClasses = (exam.classes || []).map((cls) => {
         let classSubjects = classSubjectsMap[cls.id] || [];

         // Deduplicate by subject name (keep first occurrence) to avoid duplicate rows
         const seenNames = new Set<string>();
         classSubjects = classSubjects.filter(s => {
           const key = s.name?.trim().toUpperCase() ?? '';
           if (!key || seenNames.has(key)) return false;
           seenNames.add(key);
           return true;
         });
         
          let targetSubjectsArray: any[] = [];
          const examSubjectsAny: any = examAllowedSubjects;
          
          if (examSubjectsAny) {
            if (Array.isArray(examSubjectsAny)) {
              targetSubjectsArray = examSubjectsAny;
            } else if (typeof examSubjectsAny === 'object') {
              if (examSubjectsAny.classConfigs && Array.isArray(examSubjectsAny.classConfigs)) {
                const match = examSubjectsAny.classConfigs.find((c: any) => c.classId === cls.id);
                if (match && Array.isArray(match.subjects)) {
                  targetSubjectsArray = match.subjects;
                }
              } else if (Array.isArray(examSubjectsAny.globalSubjects)) {
                targetSubjectsArray = examSubjectsAny.globalSubjects;
              }
            }
          }

          if (targetSubjectsArray.length > 0) {
            const allowedNames = targetSubjectsArray.map((s: any) => s.name?.trim().toUpperCase()).filter(Boolean);
            classSubjects = classSubjects.filter(s => allowedNames.includes(s.name?.trim().toUpperCase()));
          } else if (examSubjectsAny && typeof examSubjectsAny === 'object' && examSubjectsAny.classConfigs) {
            // If classConfigs is used but this class has no subjects configured, it should have 0 subjects.
            classSubjects = [];
          }

         const rawEnteredIds = examClassEnteredSubjects[exam.id]?.[cls.id] || new Set<string>();
         
         // Build a set of normalized names for the entered subjects
         const enteredSubjectNames = new Set<string>();
         for (const sId of rawEnteredIds) {
           const sub = classSubjectsMap[cls.id]?.find(s => s.id === sId);
           if (sub && sub.name) {
             enteredSubjectNames.add(sub.name.trim().toUpperCase());
           }
         }
         
         const enteredSubjects = classSubjects.filter(s => enteredSubjectNames.has(s.name?.trim().toUpperCase()));
         const pendingSubjects = classSubjects.filter(s => !enteredSubjectNames.has(s.name?.trim().toUpperCase()));
         
         const totalSubjects = classSubjects.length;
         const enteredCount = enteredSubjects.length;
         const progress = totalSubjects > 0 ? (enteredCount / totalSubjects) * 100 : (enteredCount > 0 ? 100 : 0);

         return {
           ...cls,
           subjectStats: {
             totalSubjects: classSubjects,
             enteredSubjects,
             pendingSubjects,
             progress,
           }
         };
       });

       return {
         ...exam,
         classes: enhancedClasses,
         classesWithMarks: enhancedClasses.filter((c) => c.subjectStats.enteredSubjects.length > 0).map((c) => c.id)
       };
    });

    successResponse(res, result, 'Exam status fetched');
  } catch (error) {
    next(error);
  }
};

export const scanOmr = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (!req.file) {
      return next(createError('No image uploaded', 400));
    }

    const { examId, answerKey: reqAnswerKey, templateType: reqTemplateType, marksPerQuestion: reqMarksPerQ, negativeMarks: reqNegativeMarks } = req.body;
    if (!examId) {
      return next(createError('Exam ID is required', 400));
    }

    const safeTemplateType = reqTemplateType === 'BOARD_OBJECTIVE_125' ? 'BOARD_OBJECTIVE_125' : 'JEE_75';
    const defaultPosMarks = safeTemplateType === 'BOARD_OBJECTIVE_125' ? 2 : 4;
    const parsedPosMarks = Number(reqMarksPerQ);
    const safePosMarks = Number.isFinite(parsedPosMarks) && parsedPosMarks > 0 && parsedPosMarks <= 20 ? parsedPosMarks : defaultPosMarks;
    const parsedNegMarks = Number(reqNegativeMarks);
    const safeNegMarks = Number.isFinite(parsedNegMarks) && parsedNegMarks >= 0 && parsedNegMarks <= 10 ? parsedNegMarks : 0;

    // Parse the answer key safely
    let answerKeyObj: Record<string, string> = {};
    if (reqAnswerKey) {
      try {
        answerKeyObj = typeof reqAnswerKey === 'string' ? JSON.parse(reqAnswerKey) : reqAnswerKey;
      } catch {
        answerKeyObj = {};
      }
    }

    const imagePath = req.file.path;

    // Helper to resolve student from database (exact match on JY26-9023 / JY269023 / 269023 first!)
    const resolveStudent = async (detectedId: string, fallbackName?: string) => {
      if (!detectedId || detectedId === "AUTO_DETECT" || detectedId === "UNKNOWN") {
        return { student_name: fallbackName || "Not Detected", real_student_id: undefined, student_id: detectedId };
      }
      const rawId = String(detectedId).trim();
      const cleanDigits = rawId.replace(/[^0-9]/g, '');
      const formattedJy = cleanDigits.length === 6 ? `JY${cleanDigits.slice(0, 2)}-${cleanDigits.slice(2)}` : '';
      const plainJy = cleanDigits.length === 6 ? `JY${cleanDigits}` : '';
      const last4Digits = cleanDigits.length >= 4 ? cleanDigits.slice(-4) : cleanDigits;

      // 1. Try exact match first (prevents wrong student hits)
      const exactCandidates = [rawId, formattedJy, plainJy, cleanDigits].filter(Boolean);
      let student: any = await (prisma.student as any).findFirst({
        where: {
          OR: exactCandidates.map((val) => ({ rollNo: { equals: val, mode: 'insensitive' as const } })),
        },
        include: { user: true },
      });

      // 2. Fallback: substring / last-4-digit match
      if (!student && last4Digits.length >= 3) {
        const searchConditions: any[] = [
          { rollNo: { contains: rawId, mode: 'insensitive' as const } },
        ];
        if (cleanDigits.length >= 4) {
          searchConditions.push({ rollNo: { contains: cleanDigits, mode: 'insensitive' as const } });
        }
        if (last4Digits.length === 4) {
          searchConditions.push({ rollNo: { endsWith: last4Digits, mode: 'insensitive' as const } });
        }
        student = await (prisma.student as any).findFirst({
          where: { OR: searchConditions },
          include: { user: true },
        });
      }

      if (student && student.user) {
        return {
          student_name: student.user.name,
          real_student_id: student.id,
          student_id: student.rollNo || formattedJy || rawId,
        };
      }
      return {
        student_name: fallbackName || "Unknown Student",
        real_student_id: undefined,
        student_id: formattedJy || rawId,
      };
    };

    const runGeminiFallback = async (reason: string) => {
      if (!process.env.GEMINI_API_KEY) {
        fs.unlink(imagePath, () => {});
        return next(createError(`OMR processing failed: ${reason}`, 500));
      }
      try {
        console.warn("Local OpenCV OMR failed, falling back to Gemini Vision AI:", reason);
        const aiResult = await scanOMRWithGemini(imagePath, answerKeyObj);
        const resolved = await resolveStudent(aiResult.student_id, aiResult.student_name);
        fs.unlink(imagePath, () => {});
        successResponse(res, {
          ...aiResult,
          student_name: resolved.student_name,
          real_student_id: resolved.real_student_id,
          student_id: resolved.student_id || aiResult.student_id
        }, 'OMR Scan completed via Gemini Vision AI fallback');
      } catch (aiErr: any) {
        fs.unlink(imagePath, () => {});
        next(createError(`OMR processing failed: ${reason} | AI fallback: ${aiErr?.message || aiErr}`, 500));
      }
    };

    // 1. First Priority: Deterministic Self-Calibrating OpenCV Engine (99.8% accuracy, 0 API cost)
    const scriptPath = path.resolve(__dirname, '../../scripts/omr_scanner.py');
    const answerKeyPath = imagePath + '_answerkey.json';
    fs.writeFileSync(answerKeyPath, JSON.stringify(answerKeyObj));

    const pythonCmd = process.platform === 'win32' ? 'python' : 'python3';
    const scriptArgs = [
      scriptPath,
      imagePath,
      answerKeyPath,
      safeTemplateType,
      String(safePosMarks),
      String(safeNegMarks),
    ];

    execFile(pythonCmd, scriptArgs, { maxBuffer: 1024 * 1024 * 50 }, async (error, stdout, stderr) => {
      fs.unlink(answerKeyPath, () => {});

      if (error) {
        console.error("OMR Python Error:", stderr || error.message);
        await runGeminiFallback(stderr || error.message);
        return;
      }

      try {
        const trimmed = stdout.trim();
        const jsonStart = trimmed.indexOf('{');
        const jsonEnd = trimmed.lastIndexOf('}');
        const jsonStr = (jsonStart !== -1 && jsonEnd !== -1) ? trimmed.substring(jsonStart, jsonEnd + 1) : trimmed;
        const result = JSON.parse(jsonStr);
        if (result.error) {
          await runGeminiFallback(result.error);
          return;
        }

        fs.unlink(imagePath, () => {});
        const resolved = await resolveStudent(result.student_id, result.student_name);
        result.student_name = resolved.student_name;
        result.real_student_id = resolved.real_student_id;
        result.student_id = resolved.student_id || result.student_id;

        successResponse(res, result, 'OMR Scan completed via OpenCV Engine');
      } catch (e: any) {
        console.error("OMR Parse Error. stdout:", stdout, "stderr:", stderr);
        await runGeminiFallback('Invalid OpenCV output: ' + String(stdout).substring(0, 160));
      }
    });

  } catch (error) {
    next(error);
  }
};

// ──────────────────────────────────────────────────────────────────────────────
// EXAM TEMPLATES & CATEGORY / TEACHER ACCESS MANAGEMENT
// ──────────────────────────────────────────────────────────────────────────────

export const getExamTemplates = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureExamSchemaSetup();
    const category = (req.query.category as string) || '';
    const where: any = {};
    if (category && VALID_EXAM_CATEGORIES.includes(category as ExamCategoryType)) {
      where.category = category;
    }
    const templates = await prisma.examTemplate.findMany({
      where,
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }],
    });
    successResponse(res, templates, 'Exam templates fetched');
  } catch (error) {
    next(error);
  }
};

export const createExamTemplate = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureExamSchemaSetup();
    const {
      name, category, description, applicableClassNames, defaultSubjects,
      maxMarks, passingMarks, negativeMarks, admitCardPreset, resultPreset,
      teacherAccessMode, allowedTeacherIds,
    } = req.body;

    if (!name || !String(name).trim()) {
      return next(createError('Template name is required', 400));
    }

    const template = await prisma.examTemplate.create({
      data: {
        name: String(name).trim(),
        category: VALID_EXAM_CATEGORIES.includes(category) ? category : 'SA',
        description: description || null,
        applicableClassNames: Array.isArray(applicableClassNames) ? applicableClassNames : [],
        defaultSubjects: Array.isArray(defaultSubjects) ? defaultSubjects : [],
        maxMarks: Number(maxMarks) || 100,
        passingMarks: Number(passingMarks) || 35,
        negativeMarks: Number(negativeMarks) || 0,
        admitCardPreset: admitCardPreset || null,
        resultPreset: resultPreset || null,
        teacherAccessMode: teacherAccessMode || 'ALL_TEACHERS',
        allowedTeacherIds: Array.isArray(allowedTeacherIds) ? allowedTeacherIds : [],
        isDefault: false,
      },
    });
    successResponse(res, template, 'Exam template created', 201);
  } catch (error) {
    next(error);
  }
};

export const updateExamTemplate = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureExamSchemaSetup();
    const templateId = req.params.templateId as string;
    const {
      name, category, description, applicableClassNames, defaultSubjects,
      maxMarks, passingMarks, negativeMarks, admitCardPreset, resultPreset,
      teacherAccessMode, allowedTeacherIds,
    } = req.body;

    const data: any = {};
    if (name !== undefined) data.name = String(name).trim();
    if (category !== undefined && VALID_EXAM_CATEGORIES.includes(category)) data.category = category;
    if (description !== undefined) data.description = description;
    if (applicableClassNames !== undefined) data.applicableClassNames = applicableClassNames;
    if (defaultSubjects !== undefined) data.defaultSubjects = defaultSubjects;
    if (maxMarks !== undefined) data.maxMarks = Number(maxMarks) || 100;
    if (passingMarks !== undefined) data.passingMarks = Number(passingMarks) || 35;
    if (negativeMarks !== undefined) data.negativeMarks = Number(negativeMarks) || 0;
    if (admitCardPreset !== undefined) data.admitCardPreset = admitCardPreset;
    if (resultPreset !== undefined) data.resultPreset = resultPreset;
    if (teacherAccessMode !== undefined) data.teacherAccessMode = teacherAccessMode;
    if (allowedTeacherIds !== undefined) data.allowedTeacherIds = Array.isArray(allowedTeacherIds) ? allowedTeacherIds : [];

    const updated = await prisma.examTemplate.update({
      where: { id: templateId },
      data,
    });
    successResponse(res, updated, 'Exam template updated');
  } catch (error) {
    next(error);
  }
};

export const deleteExamTemplate = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureExamSchemaSetup();
    const templateId = req.params.templateId as string;
    await prisma.examTemplate.delete({ where: { id: templateId } });
    successResponse(res, null, 'Exam template deleted');
  } catch (error) {
    next(error);
  }
};

export const updateExamCategory = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    await ensureExamSchemaSetup();
    const id = req.params.id as string;
    const { category, templateId, teacherAccessMode, allowedTeacherIds } = req.body;

    const data: any = {};
    if (category !== undefined && VALID_EXAM_CATEGORIES.includes(category)) {
      data.category = category;
    }
    if (templateId !== undefined) {
      data.templateId = templateId || null;
    }
    if (teacherAccessMode !== undefined) {
      data.teacherAccessMode = teacherAccessMode;
    }
    if (allowedTeacherIds !== undefined) {
      data.allowedTeacherIds = Array.isArray(allowedTeacherIds) ? allowedTeacherIds : [];
    }

    const updated = await prisma.exam.update({
      where: { id },
      data,
      select: {
        id: true,
        name: true,
        category: true,
        templateId: true,
        teacherAccessMode: true,
        allowedTeacherIds: true,
      },
    });
    successResponse(res, updated, 'Exam category & access updated safely (existing marks untouched)');
  } catch (error) {
    next(error);
  }
};

export const getMarksTeacherOptions = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const classId = (req.query.classId as string) || '';

    const allTeachersRaw = await prisma.teacher.findMany({
      select: {
        id: true,
        employeeId: true,
        specialization: true,
        user: { select: { id: true, name: true, photoUrl: true } },
        classSubjectTeachers: classId
          ? {
              where: { classId },
              select: { subject: { select: { id: true, name: true } } },
            }
          : false,
      },
      orderBy: { user: { name: 'asc' } },
    });

    const classObj = classId
      ? await prisma.class.findUnique({ where: { id: classId }, select: { classTeacherId: true } })
      : null;

    const allTeachers = (allTeachersRaw || []).map((t: any) => {
      const assignedSubs = Array.isArray(t.classSubjectTeachers)
        ? t.classSubjectTeachers.map((cst: any) => cst.subject?.name).filter(Boolean)
        : [];
      const isClassIncharge = Boolean(classObj?.classTeacherId && classObj.classTeacherId === t.id);
      return {
        id: t.id,
        employeeId: t.employeeId || '',
        name: t.user?.name || 'Teacher',
        photoUrl: t.user?.photoUrl || null,
        specialization: t.specialization || '',
        assignedSubjects: assignedSubs,
        isClassTeacher: isClassIncharge || assignedSubs.length > 0,
      };
    });

    const classTeachers = allTeachers.filter((t) => t.isClassTeacher);

    successResponse(res, { classTeachers, allTeachers }, 'Teacher options fetched');
  } catch (error) {
    next(error);
  }
};
