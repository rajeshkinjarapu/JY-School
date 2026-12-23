import { prisma, getCurrentDbKey } from './prisma';

const hostelReadyDbs = new Set<string>();

// Boot-time, idempotent DDL for the Hostel Management module.
// NOTE: `prisma db push` / migrate is never used in this project — every table
// is created here with `CREATE TABLE IF NOT EXISTS` so existing data stays safe.
const HOSTEL_DDL_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS "Hostel" (
    "id" TEXT PRIMARY KEY,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL,
    "totalRooms" INTEGER NOT NULL DEFAULT 0,
    "totalFloors" INTEGER NOT NULL DEFAULT 1,
    "wardenId" TEXT,
    "address" TEXT,
    "contactNumber" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "Hostel_type_idx" ON "Hostel"("type")`,
  `CREATE INDEX IF NOT EXISTS "Hostel_wardenId_idx" ON "Hostel"("wardenId")`,
  `CREATE INDEX IF NOT EXISTS "Hostel_isActive_idx" ON "Hostel"("isActive")`,

  `CREATE TABLE IF NOT EXISTS "HostelRoom" (
    "id" TEXT PRIMARY KEY,
    "hostelId" TEXT NOT NULL,
    "roomNumber" TEXT NOT NULL,
    "floor" INTEGER NOT NULL,
    "roomType" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL,
    "currentOccupancy" INTEGER NOT NULL DEFAULT 0,
    "hasAttachedBathroom" BOOLEAN NOT NULL DEFAULT false,
    "hasBalcony" BOOLEAN NOT NULL DEFAULT false,
    "area" DOUBLE PRECISION,
    "rentPerBed" DOUBLE PRECISION NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'AVAILABLE',
    "amenities" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE("hostelId", "roomNumber")
  )`,
  `CREATE INDEX IF NOT EXISTS "HostelRoom_hostelId_idx" ON "HostelRoom"("hostelId")`,
  `CREATE INDEX IF NOT EXISTS "HostelRoom_status_idx" ON "HostelRoom"("status")`,

  `CREATE TABLE IF NOT EXISTS "HostelBed" (
    "id" TEXT PRIMARY KEY,
    "roomId" TEXT NOT NULL,
    "bedNumber" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'VACANT',
    "studentId" TEXT UNIQUE,
    "allocationDate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE("roomId", "bedNumber")
  )`,
  `CREATE INDEX IF NOT EXISTS "HostelBed_roomId_idx" ON "HostelBed"("roomId")`,
  `CREATE INDEX IF NOT EXISTS "HostelBed_status_idx" ON "HostelBed"("status")`,
  `CREATE INDEX IF NOT EXISTS "HostelBed_studentId_idx" ON "HostelBed"("studentId")`,

  `CREATE TABLE IF NOT EXISTS "HostelAllocation" (
    "id" TEXT PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "hostelId" TEXT NOT NULL,
    "roomId" TEXT NOT NULL,
    "bedId" TEXT NOT NULL,
    "checkInDate" TIMESTAMP(3) NOT NULL,
    "checkOutDate" TIMESTAMP(3),
    "academicYear" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'ACTIVE',
    "monthlyRent" DOUBLE PRECISION NOT NULL,
    "depositAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "depositPaid" BOOLEAN NOT NULL DEFAULT false,
    "depositRefunded" BOOLEAN NOT NULL DEFAULT false,
    "remarks" TEXT,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "HostelAllocation_studentId_idx" ON "HostelAllocation"("studentId")`,
  `CREATE INDEX IF NOT EXISTS "HostelAllocation_hostelId_idx" ON "HostelAllocation"("hostelId")`,
  `CREATE INDEX IF NOT EXISTS "HostelAllocation_status_idx" ON "HostelAllocation"("status")`,
  `CREATE INDEX IF NOT EXISTS "HostelAllocation_academicYear_idx" ON "HostelAllocation"("academicYear")`,

  `CREATE TABLE IF NOT EXISTS "HostelAttendance" (
    "id" TEXT PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "hostelId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "morningStatus" TEXT NOT NULL DEFAULT 'PRESENT',
    "eveningStatus" TEXT NOT NULL DEFAULT 'PRESENT',
    "morningTime" TIMESTAMP(3),
    "eveningTime" TIMESTAMP(3),
    "remarks" TEXT,
    "markedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE("studentId", "hostelId", "date")
  )`,
  `CREATE INDEX IF NOT EXISTS "HostelAttendance_studentId_idx" ON "HostelAttendance"("studentId")`,
  `CREATE INDEX IF NOT EXISTS "HostelAttendance_hostelId_idx" ON "HostelAttendance"("hostelId")`,
  `CREATE INDEX IF NOT EXISTS "HostelAttendance_date_idx" ON "HostelAttendance"("date")`,

  `CREATE TABLE IF NOT EXISTS "HostelGatePass" (
    "id" TEXT PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "hostelId" TEXT NOT NULL,
    "passType" TEXT NOT NULL,
    "fromDate" TIMESTAMP(3) NOT NULL,
    "toDate" TIMESTAMP(3) NOT NULL,
    "fromTime" TEXT NOT NULL,
    "toTime" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "destination" TEXT NOT NULL,
    "parentApproval" TEXT NOT NULL DEFAULT 'PENDING',
    "wardenApproval" TEXT NOT NULL DEFAULT 'PENDING',
    "parentApprovedAt" TIMESTAMP(3),
    "wardenApprovedAt" TIMESTAMP(3),
    "actualOutTime" TIMESTAMP(3),
    "actualInTime" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "rejectionReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "HostelGatePass_studentId_idx" ON "HostelGatePass"("studentId")`,
  `CREATE INDEX IF NOT EXISTS "HostelGatePass_hostelId_idx" ON "HostelGatePass"("hostelId")`,
  `CREATE INDEX IF NOT EXISTS "HostelGatePass_status_idx" ON "HostelGatePass"("status")`,
  `CREATE INDEX IF NOT EXISTS "HostelGatePass_fromDate_idx" ON "HostelGatePass"("fromDate")`,

  `CREATE TABLE IF NOT EXISTS "HostelFee" (
    "id" TEXT PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "hostelId" TEXT NOT NULL,
    "academicYear" TEXT NOT NULL,
    "month" TEXT NOT NULL,
    "feeType" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "dueDate" TIMESTAMP(3) NOT NULL,
    "paidDate" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "paymentMode" TEXT,
    "transactionId" TEXT,
    "collectedBy" TEXT,
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "HostelFee_studentId_idx" ON "HostelFee"("studentId")`,
  `CREATE INDEX IF NOT EXISTS "HostelFee_hostelId_idx" ON "HostelFee"("hostelId")`,
  `CREATE INDEX IF NOT EXISTS "HostelFee_status_idx" ON "HostelFee"("status")`,
  `CREATE INDEX IF NOT EXISTS "HostelFee_academicYear_idx" ON "HostelFee"("academicYear")`,
  `CREATE INDEX IF NOT EXISTS "HostelFee_month_idx" ON "HostelFee"("month")`,

  `CREATE TABLE IF NOT EXISTS "MessMenu" (
    "id" TEXT PRIMARY KEY,
    "hostelId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "mealType" TEXT NOT NULL,
    "items" TEXT NOT NULL,
    "specialDiet" TEXT,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE("hostelId", "date", "mealType")
  )`,
  `CREATE INDEX IF NOT EXISTS "MessMenu_hostelId_idx" ON "MessMenu"("hostelId")`,
  `CREATE INDEX IF NOT EXISTS "MessMenu_date_idx" ON "MessMenu"("date")`,

  `CREATE TABLE IF NOT EXISTS "MessAttendance" (
    "id" TEXT PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "hostelId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "mealType" TEXT NOT NULL,
    "attended" BOOLEAN NOT NULL DEFAULT true,
    "time" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE("studentId", "hostelId", "date", "mealType")
  )`,
  `CREATE INDEX IF NOT EXISTS "MessAttendance_studentId_idx" ON "MessAttendance"("studentId")`,
  `CREATE INDEX IF NOT EXISTS "MessAttendance_hostelId_idx" ON "MessAttendance"("hostelId")`,
  `CREATE INDEX IF NOT EXISTS "MessAttendance_date_idx" ON "MessAttendance"("date")`,

  `CREATE TABLE IF NOT EXISTS "MessExpense" (
    "id" TEXT PRIMARY KEY,
    "hostelId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "category" TEXT NOT NULL,
    "item" TEXT NOT NULL,
    "quantity" DOUBLE PRECISION,
    "unit" TEXT,
    "amount" DOUBLE PRECISION NOT NULL,
    "vendorName" TEXT,
    "vendorPhone" TEXT,
    "billNumber" TEXT,
    "billPhoto" TEXT,
    "createdBy" TEXT,
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "MessExpense_hostelId_idx" ON "MessExpense"("hostelId")`,
  `CREATE INDEX IF NOT EXISTS "MessExpense_date_idx" ON "MessExpense"("date")`,
  `CREATE INDEX IF NOT EXISTS "MessExpense_category_idx" ON "MessExpense"("category")`,

  `CREATE TABLE IF NOT EXISTS "HostelComplaint" (
    "id" TEXT PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "hostelId" TEXT NOT NULL,
    "roomId" TEXT,
    "category" TEXT NOT NULL,
    "priority" TEXT NOT NULL DEFAULT 'MEDIUM',
    "subject" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "attachments" TEXT,
    "status" TEXT NOT NULL DEFAULT 'OPEN',
    "assignedTo" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "resolution" TEXT,
    "rejectionReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "HostelComplaint_studentId_idx" ON "HostelComplaint"("studentId")`,
  `CREATE INDEX IF NOT EXISTS "HostelComplaint_hostelId_idx" ON "HostelComplaint"("hostelId")`,
  `CREATE INDEX IF NOT EXISTS "HostelComplaint_status_idx" ON "HostelComplaint"("status")`,
  `CREATE INDEX IF NOT EXISTS "HostelComplaint_category_idx" ON "HostelComplaint"("category")`,
  `CREATE INDEX IF NOT EXISTS "HostelComplaint_priority_idx" ON "HostelComplaint"("priority")`,

  `CREATE TABLE IF NOT EXISTS "VisitorLog" (
    "id" TEXT PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "hostelId" TEXT NOT NULL,
    "visitorName" TEXT NOT NULL,
    "visitorRelation" TEXT NOT NULL,
    "visitorPhone" TEXT NOT NULL,
    "visitorIdProof" TEXT NOT NULL,
    "visitorIdNumber" TEXT NOT NULL,
    "checkInTime" TIMESTAMP(3) NOT NULL,
    "checkOutTime" TIMESTAMP(3),
    "purpose" TEXT NOT NULL,
    "approvedBy" TEXT,
    "securityGuardId" TEXT,
    "photo" TEXT,
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "VisitorLog_studentId_idx" ON "VisitorLog"("studentId")`,
  `CREATE INDEX IF NOT EXISTS "VisitorLog_hostelId_idx" ON "VisitorLog"("hostelId")`,
  `CREATE INDEX IF NOT EXISTS "VisitorLog_checkInTime_idx" ON "VisitorLog"("checkInTime")`,

  `CREATE TABLE IF NOT EXISTS "HostelInventory" (
    "id" TEXT PRIMARY KEY,
    "hostelId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "itemName" TEXT NOT NULL,
    "totalQuantity" INTEGER NOT NULL,
    "available" INTEGER NOT NULL,
    "damaged" INTEGER NOT NULL DEFAULT 0,
    "lost" INTEGER NOT NULL DEFAULT 0,
    "unit" TEXT NOT NULL,
    "purchaseDate" TIMESTAMP(3),
    "vendorName" TEXT,
    "vendorPhone" TEXT,
    "unitPrice" DOUBLE PRECISION,
    "totalValue" DOUBLE PRECISION,
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "HostelInventory_hostelId_idx" ON "HostelInventory"("hostelId")`,
  `CREATE INDEX IF NOT EXISTS "HostelInventory_category_idx" ON "HostelInventory"("category")`,

  `CREATE TABLE IF NOT EXISTS "InventoryIssue" (
    "id" TEXT PRIMARY KEY,
    "inventoryId" TEXT NOT NULL,
    "roomId" TEXT,
    "studentId" TEXT,
    "quantity" INTEGER NOT NULL,
    "issueDate" TIMESTAMP(3) NOT NULL,
    "returnDate" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'ISSUED',
    "issuedBy" TEXT,
    "returnedTo" TEXT,
    "remarks" TEXT,
    "damageDetails" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "InventoryIssue_inventoryId_idx" ON "InventoryIssue"("inventoryId")`,
  `CREATE INDEX IF NOT EXISTS "InventoryIssue_roomId_idx" ON "InventoryIssue"("roomId")`,
  `CREATE INDEX IF NOT EXISTS "InventoryIssue_studentId_idx" ON "InventoryIssue"("studentId")`,
  `CREATE INDEX IF NOT EXISTS "InventoryIssue_status_idx" ON "InventoryIssue"("status")`,

  // ── Smart QR Mess Management (Phase 1) ──
  `CREATE TABLE IF NOT EXISTS "MessPlan" (
    "id" TEXT PRIMARY KEY,
    "studentId" TEXT NOT NULL UNIQUE,
    "planType" TEXT NOT NULL DEFAULT 'FULL_BOARD',
    "qrToken" TEXT NOT NULL UNIQUE,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "MessPlan_planType_idx" ON "MessPlan"("planType")`,
  `CREATE INDEX IF NOT EXISTS "MessPlan_isActive_idx" ON "MessPlan"("isActive")`,
  `CREATE INDEX IF NOT EXISTS "MessPlan_qrToken_idx" ON "MessPlan"("qrToken")`,

  `CREATE TABLE IF NOT EXISTS "MessSession" (
    "id" TEXT PRIMARY KEY,
    "mealType" TEXT NOT NULL UNIQUE,
    "label" TEXT NOT NULL,
    "startTime" TEXT NOT NULL,
    "endTime" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS "MessEntry" (
    "id" TEXT PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "date" TEXT NOT NULL,
    "mealType" TEXT NOT NULL,
    "planType" TEXT NOT NULL DEFAULT 'FULL_BOARD',
    "source" TEXT NOT NULL DEFAULT 'QR',
    "scannedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "scannedBy" TEXT,
    "remarks" TEXT,
    UNIQUE("studentId", "date", "mealType")
  )`,
  `CREATE INDEX IF NOT EXISTS "MessEntry_date_idx" ON "MessEntry"("date")`,
  `CREATE INDEX IF NOT EXISTS "MessEntry_mealType_idx" ON "MessEntry"("mealType")`,
  `CREATE INDEX IF NOT EXISTS "MessEntry_studentId_idx" ON "MessEntry"("studentId")`,

  // ── Weekly Mess Menu & Student Support (Phase 3) ──
  `CREATE TABLE IF NOT EXISTS "MessWeeklyMenu" (
    "id" TEXT PRIMARY KEY,
    "dayOfWeek" TEXT NOT NULL,
    "mealType" TEXT NOT NULL,
    "items" TEXT NOT NULL DEFAULT '',
    "specialNotes" TEXT,
    "updatedBy" TEXT,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE("dayOfWeek", "mealType")
  )`,
  `CREATE INDEX IF NOT EXISTS "MessWeeklyMenu_day_idx" ON "MessWeeklyMenu"("dayOfWeek")`,
];

export const ensureHostelTables = async (): Promise<void> => {
  const dbKey = getCurrentDbKey();
  if (hostelReadyDbs.has(dbKey)) return;
  let allOk = true;
  for (const sql of HOSTEL_DDL_STATEMENTS) {
    try {
      await prisma.$executeRawUnsafe(sql);
    } catch (err: any) {
      allOk = false;
      console.warn('Notice ensuring Hostel DDL:', err?.message);
    }
  }
  if (allOk) hostelReadyDbs.add(dbKey);
};
