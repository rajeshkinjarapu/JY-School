import { randomUUID } from 'crypto';
import { prisma, getCurrentDbKey } from './prisma';

const hrReadyDbs = new Set<string>();

export async function ensureHRTables(): Promise<void> {
  const dbKey = getCurrentDbKey();
  if (hrReadyDbs.has(dbKey)) return;
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "HrDepartment" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "name" TEXT NOT NULL UNIQUE,
        "code" TEXT NOT NULL DEFAULT '',
        "headName" TEXT DEFAULT '',
        "description" TEXT DEFAULT '',
        "isActive" BOOLEAN NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "HrDesignation" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "name" TEXT NOT NULL UNIQUE,
        "category" TEXT NOT NULL DEFAULT 'TEACHING',
        "levelOrder" INTEGER NOT NULL DEFAULT 1,
        "isActive" BOOLEAN NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "HrStaffMember" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "employeeCode" TEXT NOT NULL UNIQUE,
        "fullName" TEXT NOT NULL,
        "phone" TEXT DEFAULT '',
        "email" TEXT DEFAULT '',
        "category" TEXT NOT NULL DEFAULT 'NON_TEACHING',
        "departmentId" TEXT,
        "departmentName" TEXT DEFAULT '',
        "designationId" TEXT,
        "designationName" TEXT DEFAULT '',
        "gender" TEXT DEFAULT 'MALE',
        "joiningDate" TEXT DEFAULT '',
        "basicSalary" DOUBLE PRECISION NOT NULL DEFAULT 0,
        "status" TEXT NOT NULL DEFAULT 'ACTIVE',
        "address" TEXT DEFAULT '',
        "photoUrl" TEXT,
        "notes" TEXT DEFAULT '',
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);
    await prisma.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS "HrStaffMember_category_idx" ON "HrStaffMember"("category");`
    );
    await prisma.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS "HrStaffMember_status_idx" ON "HrStaffMember"("status");`
    );

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "HrStaffDocument" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "staffType" TEXT NOT NULL DEFAULT 'TEACHER',
        "staffId" TEXT NOT NULL,
        "staffName" TEXT NOT NULL,
        "docType" TEXT NOT NULL DEFAULT 'OTHER',
        "docTitle" TEXT NOT NULL DEFAULT '',
        "docNumber" TEXT DEFAULT '',
        "fileUrl" TEXT NOT NULL,
        "isVerified" BOOLEAN NOT NULL DEFAULT false,
        "verifiedBy" TEXT DEFAULT '',
        "remarks" TEXT DEFAULT '',
        "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);
    await prisma.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS "HrStaffDocument_staff_idx" ON "HrStaffDocument"("staffType", "staffId");`
    );

    // Seed default Departments once if empty
    const deptCnt: any[] = await prisma.$queryRawUnsafe(
      `SELECT COUNT(*)::int AS cnt FROM "HrDepartment";`
    );
    if (Number(deptCnt?.[0]?.cnt ?? 0) === 0) {
      const defaults = [
        ['Mathematics & Foundation', 'MATH', 'Academic Wing'],
        ['Science & Laboratories', 'SCI', 'Physics, Chemistry & Biology'],
        ['Languages & Humanities', 'LANG', 'English, Telugu, Hindi & Social'],
        ['Primary & Pre-Primary Wing', 'PRIM', 'Nursery to Class 5'],
        ['Administration & Accounts', 'ADMIN', 'Office, Admissions & Finance'],
        ['Transport & Campus Security', 'OPS', 'Bus Fleet, Drivers & Gate Security'],
      ];
      for (const [name, code, desc] of defaults) {
        await prisma.$executeRawUnsafe(
          `INSERT INTO "HrDepartment" ("id", "name", "code", "description")
           VALUES ($1, $2, $3, $4) ON CONFLICT ("name") DO NOTHING;`,
          randomUUID(),
          name,
          code,
          desc
        );
      }
    }

    // Seed default Designations once if empty
    const desigCnt: any[] = await prisma.$queryRawUnsafe(
      `SELECT COUNT(*)::int AS cnt FROM "HrDesignation";`
    );
    if (Number(desigCnt?.[0]?.cnt ?? 0) === 0) {
      const defaults: Array<[string, string, number]> = [
        ['Principal', 'ADMIN', 1],
        ['Vice Principal', 'ADMIN', 2],
        ['Senior Lecturer (PGT)', 'TEACHING', 3],
        ['High School Teacher (TGT)', 'TEACHING', 4],
        ['Primary Teacher (PRT)', 'TEACHING', 5],
        ['Accountant', 'NON_TEACHING', 6],
        ['Office Clerk / Coordinator', 'NON_TEACHING', 7],
        ['Lab Assistant', 'SUPPORT', 8],
        ['Bus Driver', 'TRANSPORT', 9],
        ['Security Officer', 'SUPPORT', 10],
      ];
      for (const [name, category, levelOrder] of defaults) {
        await prisma.$executeRawUnsafe(
          `INSERT INTO "HrDesignation" ("id", "name", "category", "levelOrder")
           VALUES ($1, $2, $3, $4) ON CONFLICT ("name") DO NOTHING;`,
          randomUUID(),
          name,
          category,
          levelOrder
        );
      }
    }

    // Phase 2 Tables: Biometric/Late Logs, Statutory PF/ESI Config, Resignations & Experience Certs
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "HrAttendanceLog" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "staffType" TEXT NOT NULL DEFAULT 'TEACHER',
        "staffId" TEXT NOT NULL,
        "employeeCode" TEXT NOT NULL DEFAULT '',
        "staffName" TEXT NOT NULL,
        "logDate" TEXT NOT NULL,
        "checkInTime" TEXT DEFAULT '',
        "checkOutTime" TEXT DEFAULT '',
        "source" TEXT NOT NULL DEFAULT 'MANUAL',
        "isLate" BOOLEAN NOT NULL DEFAULT false,
        "lateMinutes" INTEGER NOT NULL DEFAULT 0,
        "isEarlyExit" BOOLEAN NOT NULL DEFAULT false,
        "earlyMinutes" INTEGER NOT NULL DEFAULT 0,
        "remarks" TEXT DEFAULT '',
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);
    await prisma.$executeRawUnsafe(
      `CREATE UNIQUE INDEX IF NOT EXISTS "HrAttendanceLog_staff_date_key" ON "HrAttendanceLog"("staffId", "logDate");`
    );
    await prisma.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS "HrAttendanceLog_date_idx" ON "HrAttendanceLog"("logDate");`
    );

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "HrStatutoryConfig" (
        "id" TEXT NOT NULL PRIMARY KEY DEFAULT '1',
        "pfEnabled" BOOLEAN NOT NULL DEFAULT true,
        "pfEmployeePercent" DOUBLE PRECISION NOT NULL DEFAULT 12,
        "pfEmployerPercent" DOUBLE PRECISION NOT NULL DEFAULT 12,
        "esiEnabled" BOOLEAN NOT NULL DEFAULT true,
        "esiEmployeePercent" DOUBLE PRECISION NOT NULL DEFAULT 0.75,
        "esiEmployerPercent" DOUBLE PRECISION NOT NULL DEFAULT 3.25,
        "esiWageCeiling" DOUBLE PRECISION NOT NULL DEFAULT 21000,
        "shiftStartTime" TEXT NOT NULL DEFAULT '09:00',
        "graceMinutes" INTEGER NOT NULL DEFAULT 15,
        "shiftEndTime" TEXT NOT NULL DEFAULT '16:00',
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);
    await prisma.$executeRawUnsafe(
      `INSERT INTO "HrStatutoryConfig" ("id") VALUES ('1') ON CONFLICT ("id") DO NOTHING;`
    );

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "HrResignation" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "staffType" TEXT NOT NULL DEFAULT 'TEACHER',
        "staffId" TEXT NOT NULL,
        "employeeCode" TEXT NOT NULL DEFAULT '',
        "staffName" TEXT NOT NULL,
        "designation" TEXT DEFAULT '',
        "department" TEXT DEFAULT '',
        "joiningDate" TEXT DEFAULT '',
        "resignationDate" TEXT NOT NULL,
        "lastWorkingDay" TEXT NOT NULL,
        "reason" TEXT NOT NULL DEFAULT '',
        "noticePeriodDays" INTEGER NOT NULL DEFAULT 30,
        "status" TEXT NOT NULL DEFAULT 'PENDING',
        "exitClearanceNote" TEXT DEFAULT '',
        "certificateNo" TEXT DEFAULT '',
        "issuedAt" TEXT DEFAULT '',
        "approvedBy" TEXT DEFAULT '',
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await prisma.$executeRawUnsafe(
      `ALTER TABLE "StaffSalaryProfile" ADD COLUMN IF NOT EXISTS "esiDeduction" DOUBLE PRECISION DEFAULT 0;`
    ).catch(() => {});
    await prisma.$executeRawUnsafe(
      `ALTER TABLE "Salary" ADD COLUMN IF NOT EXISTS "esiDeduction" DOUBLE PRECISION DEFAULT 0;`
    ).catch(() => {});
    await prisma.$executeRawUnsafe(
      `ALTER TABLE "TeacherAttendance" ADD COLUMN IF NOT EXISTS "checkInTime" TEXT;`
    ).catch(() => {});
    await prisma.$executeRawUnsafe(
      `ALTER TABLE "TeacherAttendance" ADD COLUMN IF NOT EXISTS "checkOutTime" TEXT;`
    ).catch(() => {});
    await prisma.$executeRawUnsafe(
      `ALTER TABLE "TeacherAttendance" ADD COLUMN IF NOT EXISTS "isLate" BOOLEAN DEFAULT false;`
    ).catch(() => {});
    await prisma.$executeRawUnsafe(
      `ALTER TABLE "TeacherAttendance" ADD COLUMN IF NOT EXISTS "lateMinutes" INTEGER DEFAULT 0;`
    ).catch(() => {});

    // Phase 3 Tables: Performance Reviews/Appraisals, Work Reports, Training, Staff Notices & Complaints
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "HrPerformanceReview" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "staffType" TEXT NOT NULL DEFAULT 'TEACHER',
        "staffId" TEXT NOT NULL,
        "employeeCode" TEXT NOT NULL DEFAULT '',
        "staffName" TEXT NOT NULL,
        "reviewPeriod" TEXT NOT NULL,
        "punctualityScore" INTEGER NOT NULL DEFAULT 80,
        "qualityScore" INTEGER NOT NULL DEFAULT 80,
        "teamworkScore" INTEGER NOT NULL DEFAULT 80,
        "overallScore" DOUBLE PRECISION NOT NULL DEFAULT 80,
        "rating" TEXT NOT NULL DEFAULT 'GOOD',
        "appraisalPercent" DOUBLE PRECISION NOT NULL DEFAULT 0,
        "remarks" TEXT DEFAULT '',
        "reviewedBy" TEXT DEFAULT '',
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "HrWorkReport" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "staffType" TEXT NOT NULL DEFAULT 'TEACHER',
        "staffId" TEXT NOT NULL,
        "employeeCode" TEXT NOT NULL DEFAULT '',
        "staffName" TEXT NOT NULL,
        "reportDate" TEXT NOT NULL,
        "taskTitle" TEXT NOT NULL,
        "summary" TEXT DEFAULT '',
        "hoursSpent" DOUBLE PRECISION NOT NULL DEFAULT 1,
        "status" TEXT NOT NULL DEFAULT 'SUBMITTED',
        "reviewerNote" TEXT DEFAULT '',
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "HrTrainingRecord" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "staffType" TEXT NOT NULL DEFAULT 'TEACHER',
        "staffId" TEXT NOT NULL,
        "employeeCode" TEXT NOT NULL DEFAULT '',
        "staffName" TEXT NOT NULL,
        "programTitle" TEXT NOT NULL,
        "organizer" TEXT DEFAULT '',
        "trainingDate" TEXT NOT NULL,
        "hours" DOUBLE PRECISION NOT NULL DEFAULT 4,
        "certificateStatus" TEXT NOT NULL DEFAULT 'COMPLETED',
        "remarks" TEXT DEFAULT '',
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "HrStaffNotice" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "title" TEXT NOT NULL,
        "content" TEXT NOT NULL DEFAULT '',
        "category" TEXT NOT NULL DEFAULT 'CIRCULAR',
        "priority" TEXT NOT NULL DEFAULT 'NORMAL',
        "targetCategory" TEXT NOT NULL DEFAULT 'ALL',
        "postedBy" TEXT DEFAULT '',
        "isActive" BOOLEAN NOT NULL DEFAULT true,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "HrStaffComplaint" (
        "id" TEXT NOT NULL PRIMARY KEY,
        "staffType" TEXT NOT NULL DEFAULT 'TEACHER',
        "staffId" TEXT DEFAULT '',
        "staffName" TEXT NOT NULL,
        "category" TEXT NOT NULL DEFAULT 'WORKPLACE',
        "subject" TEXT NOT NULL,
        "description" TEXT NOT NULL DEFAULT '',
        "priority" TEXT NOT NULL DEFAULT 'MEDIUM',
        "status" TEXT NOT NULL DEFAULT 'OPEN',
        "resolutionNote" TEXT DEFAULT '',
        "resolvedBy" TEXT DEFAULT '',
        "resolvedAt" TEXT DEFAULT '',
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `);

    hrReadyDbs.add(dbKey);
  } catch (err: any) {
    console.warn('ensureHRTables notice:', err?.message || err);
  }
}
