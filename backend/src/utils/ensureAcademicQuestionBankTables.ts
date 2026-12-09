import { prisma } from './prisma';

/**
 * Ensures Academic Question Bank tables (AcademicQuestion, AcademicPaper,
 * AcademicPaperItem) exist in PostgreSQL. Mirrors the lazy
 * "CREATE TABLE IF NOT EXISTS" bootstrap used by other optional modules so
 * the API works on databases that were provisioned before this feature
 * shipped — even without running `prisma db push`.
 *
 * NOTE: PostgreSQL cannot run multiple commands inside a single prepared
 * statement ("cannot insert multiple commands into a prepared statement"),
 * so every DDL statement MUST be executed on its own.
 */
let academicTablesReady = false;

const ACADEMIC_DDL: string[] = [
  `CREATE TABLE IF NOT EXISTS "AcademicQuestion" (
    "id" TEXT PRIMARY KEY,
    "classId" TEXT NOT NULL,
    "subjectId" TEXT NOT NULL,
    "examType" TEXT NOT NULL DEFAULT 'CUSTOM',
    "chapter" TEXT,
    "topic" TEXT,
    "difficulty" TEXT NOT NULL DEFAULT 'MEDIUM',
    "type" TEXT NOT NULL,
    "marks" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "questionText" TEXT NOT NULL,
    "imageUrl" TEXT,
    "optionsJson" TEXT,
    "correctAnswer" TEXT,
    "assertion" TEXT,
    "reason" TEXT,
    "matchRowsJson" TEXT,
    "passageText" TEXT,
    "solution" TEXT,
    "tags" TEXT NOT NULL DEFAULT '',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "AcademicQuestion_classId_subjectId_idx" ON "AcademicQuestion"("classId", "subjectId")`,
  `CREATE INDEX IF NOT EXISTS "AcademicQuestion_type_idx" ON "AcademicQuestion"("type")`,
  `CREATE INDEX IF NOT EXISTS "AcademicQuestion_examType_idx" ON "AcademicQuestion"("examType")`,
  `CREATE INDEX IF NOT EXISTS "AcademicQuestion_chapter_idx" ON "AcademicQuestion"("chapter")`,
  `CREATE INDEX IF NOT EXISTS "AcademicQuestion_difficulty_idx" ON "AcademicQuestion"("difficulty")`,

  `CREATE TABLE IF NOT EXISTS "AcademicPaper" (
    "id" TEXT PRIMARY KEY,
    "title" TEXT NOT NULL,
    "classId" TEXT NOT NULL,
    "subjectId" TEXT,
    "examType" TEXT NOT NULL DEFAULT 'CUSTOM',
    "totalMarks" DOUBLE PRECISION NOT NULL DEFAULT 80,
    "duration" INTEGER NOT NULL DEFAULT 180,
    "instructions" TEXT,
    "sectionsJson" TEXT NOT NULL DEFAULT '[]',
    "isPublished" BOOLEAN NOT NULL DEFAULT false,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "AcademicPaper_classId_idx" ON "AcademicPaper"("classId")`,
  `CREATE INDEX IF NOT EXISTS "AcademicPaper_examType_idx" ON "AcademicPaper"("examType")`,
  `CREATE INDEX IF NOT EXISTS "AcademicPaper_isPublished_idx" ON "AcademicPaper"("isPublished")`,

  `CREATE TABLE IF NOT EXISTS "AcademicPaperItem" (
    "id" TEXT PRIMARY KEY,
    "paperId" TEXT NOT NULL,
    "questionId" TEXT,
    "sectionId" TEXT NOT NULL,
    "orderNo" INTEGER NOT NULL DEFAULT 0,
    "marksOverride" DOUBLE PRECISION,
    "customText" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "AcademicPaperItem_paperId_sectionId_idx" ON "AcademicPaperItem"("paperId", "sectionId")`,
  `CREATE INDEX IF NOT EXISTS "AcademicPaperItem_paperId_idx" ON "AcademicPaperItem"("paperId")`,
];

export const ensureAcademicQuestionBankTables = async (): Promise<void> => {
  if (academicTablesReady) return;

  for (const statement of ACADEMIC_DDL) {
    try {
      await prisma.$executeRawUnsafe(statement);
    } catch (err: any) {
      console.log('Academic Question Bank tables verify notice:', err?.message);
    }
  }

  academicTablesReady = true;
};
