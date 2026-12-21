import { masterPrisma } from './prisma';
import { SCHOOL_NAME } from '../config/branding';

let saasTablesEnsured = false;

export async function ensureSaasTables(): Promise<void> {
  if (saasTablesEnsured) return;

  const statements = [
    `CREATE TABLE IF NOT EXISTS "SaasPlan" (
      "id" TEXT PRIMARY KEY,
      "code" TEXT NOT NULL UNIQUE,
      "name" TEXT NOT NULL,
      "tagline" TEXT NOT NULL DEFAULT '',
      "monthlyPrice" INTEGER NOT NULL DEFAULT 0,
      "annualPrice" INTEGER NOT NULL DEFAULT 0,
      "maxStudents" INTEGER NOT NULL DEFAULT 500,
      "maxStaff" INTEGER NOT NULL DEFAULT 50,
      "featuresJson" TEXT NOT NULL DEFAULT '[]',
      "accentColor" TEXT NOT NULL DEFAULT 'indigo',
      "isPopular" BOOLEAN NOT NULL DEFAULT false,
      "isActive" BOOLEAN NOT NULL DEFAULT true,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS "SaasSchool" (
      "id" TEXT PRIMARY KEY,
      "schoolCode" TEXT NOT NULL UNIQUE,
      "schoolName" TEXT NOT NULL,
      "tagline" TEXT DEFAULT '',
      "boardType" TEXT NOT NULL DEFAULT 'CBSE / State',
      "city" TEXT DEFAULT '',
      "state" TEXT DEFAULT '',
      "contactName" TEXT DEFAULT '',
      "contactPhone" TEXT DEFAULT '',
      "contactEmail" TEXT DEFAULT '',
      "customDomain" TEXT DEFAULT '',
      "logoUrl" TEXT DEFAULT '',
      "planCode" TEXT NOT NULL DEFAULT 'PRO',
      "status" TEXT NOT NULL DEFAULT 'ACTIVE',
      "maxStudents" INTEGER NOT NULL DEFAULT 1000,
      "currentStudents" INTEGER NOT NULL DEFAULT 0,
      "monthlyFee" INTEGER NOT NULL DEFAULT 3500,
      "billingCycle" TEXT NOT NULL DEFAULT 'MONTHLY',
      "trialEndsAt" TIMESTAMP(3),
      "subscriptionEndsAt" TIMESTAMP(3),
      "adminUserId" TEXT,
      "adminEmail" TEXT DEFAULT '',
      "isPrimary" BOOLEAN NOT NULL DEFAULT false,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS "SaasInvoice" (
      "id" TEXT PRIMARY KEY,
      "invoiceNo" TEXT NOT NULL UNIQUE,
      "schoolId" TEXT NOT NULL,
      "schoolName" TEXT NOT NULL,
      "planCode" TEXT NOT NULL,
      "amount" INTEGER NOT NULL DEFAULT 0,
      "billingCycle" TEXT NOT NULL DEFAULT 'MONTHLY',
      "paymentMethod" TEXT NOT NULL DEFAULT 'UPI',
      "transactionRef" TEXT DEFAULT '',
      "status" TEXT NOT NULL DEFAULT 'PAID',
      "periodStart" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "periodEnd" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "notes" TEXT DEFAULT '',
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS "SaasActivityLog" (
      "id" TEXT PRIMARY KEY,
      "schoolId" TEXT,
      "schoolName" TEXT NOT NULL DEFAULT '',
      "action" TEXT NOT NULL,
      "details" TEXT NOT NULL DEFAULT '',
      "actorName" TEXT NOT NULL DEFAULT 'System',
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`,
    `ALTER TABLE "User" ADD COLUMN IF NOT EXISTS "schoolId" TEXT`,
    `ALTER TABLE "SaasSchool" ADD COLUMN IF NOT EXISTS "dbName" TEXT`,
    `ALTER TABLE "SaasSchool" ADD COLUMN IF NOT EXISTS "entitlementsJson" TEXT`,
    `ALTER TABLE "SaasSchool" ADD COLUMN IF NOT EXISTS "hiddenSidebarJson" TEXT`,
    `ALTER TABLE "SaasSchool" ADD COLUMN IF NOT EXISTS "appLayoutJson" TEXT`,
    `CREATE INDEX IF NOT EXISTS "SaasSchool_code_idx" ON "SaasSchool"("schoolCode")`,
    `CREATE INDEX IF NOT EXISTS "SaasSchool_status_idx" ON "SaasSchool"("status")`,
    `CREATE INDEX IF NOT EXISTS "SaasInvoice_school_idx" ON "SaasInvoice"("schoolId")`,
    `CREATE INDEX IF NOT EXISTS "User_schoolId_idx" ON "User"("schoolId")`,
  ];

  for (const sql of statements) {
    await masterPrisma.$executeRawUnsafe(sql).catch((err) => {
      console.warn('SaaS DDL notice:', err?.message);
    });
  }

  // Seed default plans if empty
  try {
    const existingPlans = (await masterPrisma.$queryRawUnsafe(`SELECT COUNT(*)::int AS cnt FROM "SaasPlan"`)) as any[];
    if (Number(existingPlans?.[0]?.cnt || 0) === 0) {
      const defaultPlans = [
        {
          id: 'plan-basic',
          code: 'BASIC',
          name: 'Starter School',
          tagline: 'Essential daily ERP for growing schools',
          monthlyPrice: 1999,
          annualPrice: 19990,
          maxStudents: 500,
          maxStaff: 40,
          features: [
            'Student & Staff Directory',
            'Daily Attendance & SMS Alerts',
            'Fee Collection & Receipts',
            'ID Card & Certificate Studio',
            'Notices & Parent Messaging',
          ],
          accentColor: 'blue',
          isPopular: false,
        },
        {
          id: 'plan-pro',
          code: 'PRO',
          name: 'Growth Pro ERP',
          tagline: 'Complete school automation + HR + Transport',
          monthlyPrice: 3999,
          annualPrice: 39990,
          maxStudents: 1500,
          maxStaff: 120,
          features: [
            'Everything in Starter Plan',
            'Exams, Marks Entry & CBSE Progress Cards',
            'HR, Biometric, Leave & Payroll',
            'Transport & Hostel Management',
            'QR Gate Pass & Security App',
          ],
          accentColor: 'indigo',
          isPopular: true,
        },
        {
          id: 'plan-ai',
          code: 'AI',
          name: 'Enterprise + AI Suite',
          tagline: 'Full AI Question Bank, CBT Exams & Custom Domain',
          monthlyPrice: 6999,
          annualPrice: 69990,
          maxStudents: 5000,
          maxStaff: 350,
          features: [
            'Everything in Growth Pro',
            'AI Question Paper & MCQ Generator',
            'Online CBT Exams with Strict Lock',
            'Talent Test & Merit Studio',
            'Custom Website CMS + Priority Support',
          ],
          accentColor: 'violet',
          isPopular: false,
        },
      ];

      for (const p of defaultPlans) {
        await masterPrisma.$executeRawUnsafe(
          `INSERT INTO "SaasPlan" ("id", "code", "name", "tagline", "monthlyPrice", "annualPrice", "maxStudents", "maxStaff", "featuresJson", "accentColor", "isPopular")
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
           ON CONFLICT ("code") DO NOTHING`,
          p.id,
          p.code,
          p.name,
          p.tagline,
          p.monthlyPrice,
          p.annualPrice,
          p.maxStudents,
          p.maxStaff,
          JSON.stringify(p.features),
          p.accentColor,
          p.isPopular
        );
      }
    }

    // Ensure primary flagship tenant exists
    const existingSchools = (await masterPrisma.$queryRawUnsafe(`SELECT COUNT(*)::int AS cnt FROM "SaasSchool"`)) as any[];
    if (Number(existingSchools?.[0]?.cnt || 0) === 0) {
      const studentCount = await masterPrisma.student.count().catch(() => 0);
      const endsAt = new Date();
      endsAt.setFullYear(endsAt.getFullYear() + 5);

      await masterPrisma.$executeRawUnsafe(
        `INSERT INTO "SaasSchool" (
          "id", "schoolCode", "schoolName", "tagline", "boardType", "city", "state",
          "contactName", "contactPhone", "contactEmail", "planCode", "status",
          "maxStudents", "currentStudents", "monthlyFee", "billingCycle",
          "subscriptionEndsAt", "isPrimary"
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, true)
        ON CONFLICT ("schoolCode") DO NOTHING`,
        'school-primary-svjy',
        'SVJY',
        SCHOOL_NAME || 'SRI VENKATESWARA JY SCHOOL',
        'IIT-JEE / NEET Foundation & Olympiad Academy',
        'CBSE / State',
        'Narasannapeta',
        'Andhra Pradesh',
        'Rajesh Kinjarapu',
        '+91 9502924437',
        'admin@jyschool.com',
        'AI',
        'ACTIVE',
        5000,
        studentCount,
        6999,
        'ANNUAL',
        endsAt
      );

      await masterPrisma.$executeRawUnsafe(
        `INSERT INTO "SaasActivityLog" ("id", "schoolId", "schoolName", "action", "details", "actorName")
         VALUES ($1, $2, $3, $4, $5, $6)`,
        'log-init-svjy',
        'school-primary-svjy',
        SCHOOL_NAME || 'SRI VENKATESWARA JY SCHOOL',
        'TENANT_INITIALIZED',
        'Primary flagship school registered on Enterprise + AI Suite',
        'System'
      );
    }
  } catch (err: any) {
    console.warn('SaaS seed notice:', err?.message);
  }

  saasTablesEnsured = true;
}

export interface TenantLifecycleInfo {
  daysRemaining: number | null;
  isExpired: boolean;
  isExpiringSoon: boolean;
  expiryDate: string | null;
}

export function computeTenantLifecycle(school: any): TenantLifecycleInfo {
  if (!school || school.isPrimary) {
    return {
      daysRemaining: null,
      isExpired: false,
      isExpiringSoon: false,
      expiryDate: school?.subscriptionEndsAt ? new Date(school.subscriptionEndsAt).toISOString() : null,
    };
  }

  const status = String(school.status || 'ACTIVE').toUpperCase();
  const rawDate = status === 'TRIAL' ? school.trialEndsAt : school.subscriptionEndsAt;

  if (!rawDate) {
    return {
      daysRemaining: null,
      isExpired: false,
      isExpiringSoon: false,
      expiryDate: null,
    };
  }

  const endMs = new Date(rawDate).getTime();
  if (Number.isNaN(endMs)) {
    return {
      daysRemaining: null,
      isExpired: false,
      isExpiringSoon: false,
      expiryDate: null,
    };
  }

  const diffMs = endMs - Date.now();
  const daysRemaining = Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  const isExpired = diffMs <= 0;
  const isExpiringSoon = !isExpired && daysRemaining <= 3;

  return {
    daysRemaining,
    isExpired,
    isExpiringSoon,
    expiryDate: new Date(endMs).toISOString(),
  };
}
