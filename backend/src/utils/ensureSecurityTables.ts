import { prisma } from './prisma';

/**
 * Ensures the Security Officer app tables (Visitor, Incident) exist in
 * PostgreSQL. Mirrors the lazy "CREATE TABLE IF NOT EXISTS" bootstrap used by
 * other optional modules so the API works on databases that were provisioned
 * before these features shipped.
 *
 * See Security_Officer_App_Plan.md §4.3 (Visitor Management) and §4.4 (Incidents).
 */
let securityTablesReady = false;

export const ensureSecurityTables = async (): Promise<void> => {
  if (securityTablesReady) return;
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS "Visitor" (
        "id" TEXT PRIMARY KEY,
        "name" TEXT NOT NULL,
        "phone" TEXT,
        "purpose" TEXT,
        "host" TEXT,
        "gate" TEXT NOT NULL DEFAULT 'Main Gate',
        "photoUrl" TEXT,
        "notes" TEXT,
        "status" TEXT NOT NULL DEFAULT 'INSIDE',
        "checkedInAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "checkedOutAt" TIMESTAMP(3),
        "createdById" TEXT,
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS "Visitor_status_idx" ON "Visitor"("status");
      CREATE INDEX IF NOT EXISTS "Visitor_gate_idx" ON "Visitor"("gate");
      CREATE INDEX IF NOT EXISTS "Visitor_checkedInAt_idx" ON "Visitor"("checkedInAt");

      CREATE TABLE IF NOT EXISTS "Incident" (
        "id" TEXT PRIMARY KEY,
        "title" TEXT NOT NULL,
        "category" TEXT NOT NULL DEFAULT 'General',
        "severity" TEXT NOT NULL DEFAULT 'low',
        "description" TEXT,
        "location" TEXT,
        "gate" TEXT,
        "photoUrl" TEXT,
        "status" TEXT NOT NULL DEFAULT 'OPEN',
        "reportedById" TEXT,
        "reportedByName" TEXT,
        "resolvedAt" TIMESTAMP(3),
        "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
        "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS "Incident_severity_idx" ON "Incident"("severity");
      CREATE INDEX IF NOT EXISTS "Incident_status_idx" ON "Incident"("status");
      CREATE INDEX IF NOT EXISTS "Incident_createdAt_idx" ON "Incident"("createdAt");
    `).catch((err: any) => console.log('Security tables verify notice:', err?.message));

    securityTablesReady = true;
  } catch (err: any) {
    console.warn('Notice ensuring Security tables:', err?.message);
  }
};
