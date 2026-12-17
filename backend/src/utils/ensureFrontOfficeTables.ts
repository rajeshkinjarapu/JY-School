import { prisma, getCurrentDbKey } from './prisma';

/**
 * Ensures the Front Office & Reception module tables exist in PostgreSQL.
 *
 * Uses the lazy "CREATE TABLE IF NOT EXISTS" bootstrap pattern shared by other
 * optional modules (Security, Hostel, HR) so the API works on databases that
 * were provisioned before this module shipped.
 *
 * NOTE: PostgreSQL cannot run multiple commands inside a single prepared
 * statement ("cannot insert multiple commands into a prepared statement"), so
 * every DDL statement MUST be executed on its own.
 *
 * Tables:
 *  - FrontOfficeEnquiry        (Admission Enquiry)
 *  - FrontOfficeCallLog        (Phone Call Log)
 *  - FrontOfficePostal         (Postal Receive / Dispatch)
 *  - FrontOfficeComplaint      (Complaint Register)
 *  - FrontOfficeEnquiryType    (Setup: Enquiry Types)
 *  - FrontOfficeVisitorPurpose (Setup: Visitor Purposes)
 */
const ensuredFrontOfficeDbs = new Set<string>();

const FRONT_OFFICE_DDL: string[] = [
  `CREATE TABLE IF NOT EXISTS "FrontOfficeEnquiry" (
    "id" TEXT PRIMARY KEY,
    "studentName" TEXT NOT NULL,
    "parentName" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "classId" TEXT,
    "className" TEXT,
    "enquiryTypeId" TEXT,
    "enquiryType" TEXT,
    "source" TEXT NOT NULL DEFAULT 'Walk-in',
    "description" TEXT,
    "nextFollowUpDate" TIMESTAMP(3),
    "assignedTo" TEXT,
    "status" TEXT NOT NULL DEFAULT 'NEW',
    "note" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "FrontOfficeEnquiry_status_idx" ON "FrontOfficeEnquiry"("status")`,
  `CREATE INDEX IF NOT EXISTS "FrontOfficeEnquiry_phone_idx" ON "FrontOfficeEnquiry"("phone")`,
  `CREATE INDEX IF NOT EXISTS "FrontOfficeEnquiry_nextFollowUpDate_idx" ON "FrontOfficeEnquiry"("nextFollowUpDate")`,
  `CREATE INDEX IF NOT EXISTS "FrontOfficeEnquiry_createdAt_idx" ON "FrontOfficeEnquiry"("createdAt")`,

  `CREATE TABLE IF NOT EXISTS "FrontOfficeCallLog" (
    "id" TEXT PRIMARY KEY,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "callType" TEXT NOT NULL DEFAULT 'INCOMING',
    "purpose" TEXT,
    "callDuration" TEXT,
    "callDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "followUpDate" TIMESTAMP(3),
    "note" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "FrontOfficeCallLog_callType_idx" ON "FrontOfficeCallLog"("callType")`,
  `CREATE INDEX IF NOT EXISTS "FrontOfficeCallLog_callDate_idx" ON "FrontOfficeCallLog"("callDate")`,

  `CREATE TABLE IF NOT EXISTS "FrontOfficePostal" (
    "id" TEXT PRIMARY KEY,
    "type" TEXT NOT NULL DEFAULT 'RECEIVE',
    "referenceNo" TEXT,
    "fromTitle" TEXT,
    "toTitle" TEXT,
    "address" TEXT,
    "documentType" TEXT,
    "postalDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "note" TEXT,
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "FrontOfficePostal_type_idx" ON "FrontOfficePostal"("type")`,
  `CREATE INDEX IF NOT EXISTS "FrontOfficePostal_postalDate_idx" ON "FrontOfficePostal"("postalDate")`,

  `CREATE TABLE IF NOT EXISTS "FrontOfficeComplaint" (
    "id" TEXT PRIMARY KEY,
    "complaintBy" TEXT NOT NULL,
    "phone" TEXT,
    "against" TEXT,
    "complaintType" TEXT,
    "complaintDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "description" TEXT,
    "actionTaken" TEXT,
    "assignedTo" TEXT,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "createdById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "FrontOfficeComplaint_status_idx" ON "FrontOfficeComplaint"("status")`,
  `CREATE INDEX IF NOT EXISTS "FrontOfficeComplaint_complaintDate_idx" ON "FrontOfficeComplaint"("complaintDate")`,

  `CREATE TABLE IF NOT EXISTS "FrontOfficeEnquiryType" (
    "id" TEXT PRIMARY KEY,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "FrontOfficeEnquiryType_name_key" ON "FrontOfficeEnquiryType"("name")`,

  `CREATE TABLE IF NOT EXISTS "FrontOfficeVisitorPurpose" (
    "id" TEXT PRIMARY KEY,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS "FrontOfficeVisitorPurpose_name_key" ON "FrontOfficeVisitorPurpose"("name")`,
];

export const ensureFrontOfficeTables = async (): Promise<void> => {
  const dbKey = getCurrentDbKey();
  if (ensuredFrontOfficeDbs.has(dbKey)) return;

  for (const statement of FRONT_OFFICE_DDL) {
    try {
      await prisma.$executeRawUnsafe(statement);
    } catch (err: any) {
      console.log('Front Office tables verify notice:', err?.message);
    }
  }

  ensuredFrontOfficeDbs.add(dbKey);
};
