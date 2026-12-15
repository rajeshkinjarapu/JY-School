import { prisma, getCurrentDbKey } from './prisma';

const readyDbs = new Set<string>();

const TIMETABLE_TEMPLATE_DDL = [
  `CREATE TABLE IF NOT EXISTS "TimetableTemplate" (
    "id" TEXT PRIMARY KEY,
    "name" TEXT NOT NULL,
    "tag" TEXT NOT NULL DEFAULT 'Regular',
    "scope" TEXT NOT NULL DEFAULT 'SCHOOL',
    "sourceClassId" TEXT,
    "sourceClassLabel" TEXT,
    "description" TEXT,
    "periodsSnapshot" JSONB NOT NULL DEFAULT '[]'::jsonb,
    "slotsSnapshot" JSONB NOT NULL DEFAULT '[]'::jsonb,
    "totalSlots" INTEGER NOT NULL DEFAULT 0,
    "classesCount" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT false,
    "createdByName" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "TimetableTemplate_createdAt_idx" ON "TimetableTemplate"("createdAt" DESC)`,
  `CREATE INDEX IF NOT EXISTS "TimetableTemplate_isActive_idx" ON "TimetableTemplate"("isActive")`,
];

export const ensureTimetableTemplateTables = async (): Promise<void> => {
  const dbKey = getCurrentDbKey();
  if (readyDbs.has(dbKey)) return;

  let allOk = true;
  for (const sql of TIMETABLE_TEMPLATE_DDL) {
    try {
      await prisma.$executeRawUnsafe(sql);
    } catch (err: any) {
      allOk = false;
      console.warn('Notice ensuring TimetableTemplate DDL:', err?.message);
    }
  }
  if (allOk) readyDbs.add(dbKey);
};
