import { prisma, getCurrentDbKey } from './prisma';

const checkedDbs = new Set<string>();

export async function ensureCertificateTables(): Promise<void> {
  const dbKey = getCurrentDbKey();
  if (checkedDbs.has(dbKey)) return;

  const statements = [
    `CREATE TABLE IF NOT EXISTS "CertificateSequence" (
      "key" TEXT PRIMARY KEY,
      "prefix" TEXT NOT NULL,
      "academicYear" TEXT NOT NULL,
      "lastNumber" INTEGER NOT NULL DEFAULT 0,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`,
    `CREATE TABLE IF NOT EXISTS "IssuedCertificate" (
      "id" TEXT PRIMARY KEY,
      "verifyToken" TEXT NOT NULL UNIQUE,
      "serialNo" TEXT NOT NULL UNIQUE,
      "certType" TEXT NOT NULL,
      "studentId" TEXT,
      "studentName" TEXT NOT NULL,
      "rollNo" TEXT,
      "className" TEXT,
      "academicYear" TEXT NOT NULL,
      "status" TEXT NOT NULL DEFAULT 'ACTIVE',
      "snapshotJson" JSONB NOT NULL DEFAULT '{}'::jsonb,
      "remarks" TEXT,
      "issuedBy" TEXT,
      "issuedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "revokedAt" TIMESTAMP(3),
      "revokedReason" TEXT
    )`,
    `CREATE INDEX IF NOT EXISTS "IssuedCertificate_certType_idx" ON "IssuedCertificate"("certType")`,
    `CREATE INDEX IF NOT EXISTS "IssuedCertificate_studentId_idx" ON "IssuedCertificate"("studentId")`,
    `CREATE INDEX IF NOT EXISTS "IssuedCertificate_issuedAt_idx" ON "IssuedCertificate"("issuedAt" DESC)`,
    `CREATE TABLE IF NOT EXISTS "CertificateTemplate" (
      "id" TEXT PRIMARY KEY,
      "name" TEXT NOT NULL,
      "certType" TEXT NOT NULL DEFAULT 'CUSTOM',
      "orientation" TEXT NOT NULL DEFAULT 'LANDSCAPE',
      "pageSize" TEXT NOT NULL DEFAULT 'A4',
      "theme" TEXT NOT NULL DEFAULT 'navy',
      "headerTitle" TEXT NOT NULL,
      "subtitle" TEXT,
      "bodyText" TEXT NOT NULL,
      "footerNote" TEXT,
      "showPhoto" BOOLEAN NOT NULL DEFAULT false,
      "showLogo" BOOLEAN NOT NULL DEFAULT true,
      "showQr" BOOLEAN NOT NULL DEFAULT true,
      "showSeal" BOOLEAN NOT NULL DEFAULT true,
      "showPrincipalSign" BOOLEAN NOT NULL DEFAULT true,
      "showTeacherSign" BOOLEAN NOT NULL DEFAULT true,
      "createdBy" TEXT,
      "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
      "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`,
  ];

  for (const sql of statements) {
    await prisma.$executeRawUnsafe(sql);
  }
  checkedDbs.add(dbKey);
}
