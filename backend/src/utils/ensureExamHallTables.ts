import { prisma, getCurrentDbKey } from './prisma';

/**
 * Ensures the Exam Hall Allocation tables exist in PostgreSQL.
 * Runs idempotently on server boot and lazily per tenant DB so new or
 * upgraded databases work cleanly even before manual `prisma db push`.
 */
const ensuredExamHallDbs = new Set<string>();

const EXAM_HALL_DDL: string[] = [
  `CREATE TABLE IF NOT EXISTS "ExamHall" (
    "id" TEXT PRIMARY KEY,
    "name" TEXT NOT NULL UNIQUE,
    "code" TEXT,
    "building" TEXT,
    "floor" TEXT,
    "rows" INTEGER NOT NULL DEFAULT 5,
    "benchesPerRow" INTEGER NOT NULL DEFAULT 3,
    "studentsPerBench" INTEGER NOT NULL DEFAULT 2,
    "capacity" INTEGER NOT NULL DEFAULT 30,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "ExamHall_isActive_idx" ON "ExamHall"("isActive")`,

  `CREATE TABLE IF NOT EXISTS "ExamSeatingAllocation" (
    "id" TEXT PRIMARY KEY,
    "examId" TEXT NOT NULL REFERENCES "Exam"("id") ON DELETE CASCADE,
    "hallId" TEXT NOT NULL REFERENCES "ExamHall"("id") ON DELETE CASCADE,
    "studentId" TEXT NOT NULL REFERENCES "Student"("id") ON DELETE CASCADE,
    "rowNumber" INTEGER NOT NULL,
    "columnNumber" INTEGER NOT NULL,
    "benchNumber" INTEGER NOT NULL,
    "seatPosition" TEXT NOT NULL DEFAULT 'LEFT',
    "seatLabel" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "ExamSeatingAllocation_examId_studentId_key" ON "ExamSeatingAllocation"("examId", "studentId")`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "ExamSeatingAllocation_exam_hall_seat_key" ON "ExamSeatingAllocation"("examId", "hallId", "rowNumber", "columnNumber", "seatPosition")`,
  `CREATE INDEX IF NOT EXISTS "ExamSeatingAllocation_examId_idx" ON "ExamSeatingAllocation"("examId")`,
  `CREATE INDEX IF NOT EXISTS "ExamSeatingAllocation_examId_hallId_idx" ON "ExamSeatingAllocation"("examId", "hallId")`,
  `CREATE INDEX IF NOT EXISTS "ExamSeatingAllocation_studentId_idx" ON "ExamSeatingAllocation"("studentId")`,

  `CREATE TABLE IF NOT EXISTS "ExamInvigilatorDuty" (
    "id" TEXT PRIMARY KEY,
    "examId" TEXT NOT NULL REFERENCES "Exam"("id") ON DELETE CASCADE,
    "hallId" TEXT NOT NULL REFERENCES "ExamHall"("id") ON DELETE CASCADE,
    "teacherId" TEXT NOT NULL REFERENCES "Teacher"("id") ON DELETE CASCADE,
    "examDate" TIMESTAMP(3) NOT NULL,
    "session" TEXT NOT NULL DEFAULT 'FN',
    "startTime" TEXT,
    "endTime" TEXT,
    "role" TEXT NOT NULL DEFAULT 'INVIGILATOR',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "ExamInvigilatorDuty_examId_idx" ON "ExamInvigilatorDuty"("examId")`,
  `CREATE INDEX IF NOT EXISTS "ExamInvigilatorDuty_exam_date_session_idx" ON "ExamInvigilatorDuty"("examId", "examDate", "session")`,
  `CREATE INDEX IF NOT EXISTS "ExamInvigilatorDuty_teacher_date_session_idx" ON "ExamInvigilatorDuty"("teacherId", "examDate", "session")`,
  `CREATE INDEX IF NOT EXISTS "ExamInvigilatorDuty_hallId_idx" ON "ExamInvigilatorDuty"("hallId")`,
];

export const ensureExamHallTables = async (): Promise<void> => {
  const dbKey = getCurrentDbKey();
  if (ensuredExamHallDbs.has(dbKey)) return;

  let allOk = true;
  for (const sql of EXAM_HALL_DDL) {
    try {
      await prisma.$executeRawUnsafe(sql);
    } catch (err: any) {
      allOk = false;
      console.warn('[ensureExamHallTables] DDL notice:', err?.message || err);
    }
  }
  if (allOk) {
    ensuredExamHallDbs.add(dbKey);
  }
};
