-- ============================================================
-- HOSTEL MANAGEMENT MODULE - MANUAL MIGRATION
-- Safe to run - Creates only NEW tables
-- Does NOT modify existing tables or data
-- ============================================================

-- 1. HOSTEL TABLE
CREATE TABLE IF NOT EXISTS "Hostel" (
    "id" TEXT PRIMARY KEY,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL,
    "totalRooms" INTEGER DEFAULT 0,
    "totalFloors" INTEGER DEFAULT 1,
    "wardenId" TEXT,
    "address" TEXT,
    "contactNumber" TEXT,
    "isActive" BOOLEAN DEFAULT true,
    "createdAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY ("wardenId") REFERENCES "Teacher"("id") ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS "Hostel_type_idx" ON "Hostel"("type");
CREATE INDEX IF NOT EXISTS "Hostel_wardenId_idx" ON "Hostel"("wardenId");
CREATE INDEX IF NOT EXISTS "Hostel_isActive_idx" ON "Hostel"("isActive");

-- 2. HOSTEL ROOM TABLE
CREATE TABLE IF NOT EXISTS "HostelRoom" (
    "id" TEXT PRIMARY KEY,
    "hostelId" TEXT NOT NULL,
    "roomNumber" TEXT NOT NULL,
    "floor" INTEGER NOT NULL,
    "roomType" TEXT NOT NULL,
    "capacity" INTEGER NOT NULL,
    "currentOccupancy" INTEGER DEFAULT 0,
    "hasAttachedBathroom" BOOLEAN DEFAULT false,
    "hasBalcony" BOOLEAN DEFAULT false,
    "area" DOUBLE PRECISION,
    "rentPerBed" DOUBLE PRECISION NOT NULL,
    "status" TEXT DEFAULT 'AVAILABLE',
    "amenities" TEXT,
    "createdAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY ("hostelId") REFERENCES "Hostel"("id") ON DELETE CASCADE,
    UNIQUE("hostelId", "roomNumber")
);

CREATE INDEX IF NOT EXISTS "HostelRoom_hostelId_idx" ON "HostelRoom"("hostelId");
CREATE INDEX IF NOT EXISTS "HostelRoom_status_idx" ON "HostelRoom"("status");

-- 3. HOSTEL BED TABLE
CREATE TABLE IF NOT EXISTS "HostelBed" (
    "id" TEXT PRIMARY KEY,
    "roomId" TEXT NOT NULL,
    "bedNumber" TEXT NOT NULL,
    "status" TEXT DEFAULT 'VACANT',
    "studentId" TEXT UNIQUE,
    "allocationDate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY ("roomId") REFERENCES "HostelRoom"("id") ON DELETE CASCADE,
    FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE SET NULL,
    UNIQUE("roomId", "bedNumber")
);

CREATE INDEX IF NOT EXISTS "HostelBed_roomId_idx" ON "HostelBed"("roomId");
CREATE INDEX IF NOT EXISTS "HostelBed_status_idx" ON "HostelBed"("status");
CREATE INDEX IF NOT EXISTS "HostelBed_studentId_idx" ON "HostelBed"("studentId");

-- 4. HOSTEL ALLOCATION TABLE
CREATE TABLE IF NOT EXISTS "HostelAllocation" (
    "id" TEXT PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "hostelId" TEXT NOT NULL,
    "roomId" TEXT NOT NULL,
    "bedId" TEXT NOT NULL,
    "checkInDate" TIMESTAMP(3) NOT NULL,
    "checkOutDate" TIMESTAMP(3),
    "academicYear" TEXT NOT NULL,
    "status" TEXT DEFAULT 'ACTIVE',
    "monthlyRent" DOUBLE PRECISION NOT NULL,
    "depositAmount" DOUBLE PRECISION NOT NULL,
    "depositPaid" BOOLEAN DEFAULT false,
    "depositRefunded" BOOLEAN DEFAULT false,
    "remarks" TEXT,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE,
    FOREIGN KEY ("hostelId") REFERENCES "Hostel"("id") ON DELETE CASCADE,
    FOREIGN KEY ("roomId") REFERENCES "HostelRoom"("id") ON DELETE CASCADE,
    FOREIGN KEY ("bedId") REFERENCES "HostelBed"("id") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "HostelAllocation_studentId_idx" ON "HostelAllocation"("studentId");
CREATE INDEX IF NOT EXISTS "HostelAllocation_hostelId_idx" ON "HostelAllocation"("hostelId");
CREATE INDEX IF NOT EXISTS "HostelAllocation_status_idx" ON "HostelAllocation"("status");
CREATE INDEX IF NOT EXISTS "HostelAllocation_academicYear_idx" ON "HostelAllocation"("academicYear");

-- 5. HOSTEL ATTENDANCE TABLE
CREATE TABLE IF NOT EXISTS "HostelAttendance" (
    "id" TEXT PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "hostelId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "morningStatus" TEXT NOT NULL,
    "eveningStatus" TEXT NOT NULL,
    "morningTime" TIMESTAMP(3),
    "eveningTime" TIMESTAMP(3),
    "remarks" TEXT,
    "markedBy" TEXT,
    "createdAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE,
    FOREIGN KEY ("hostelId") REFERENCES "Hostel"("id") ON DELETE CASCADE,
    UNIQUE("studentId", "hostelId", "date")
);

CREATE INDEX IF NOT EXISTS "HostelAttendance_studentId_idx" ON "HostelAttendance"("studentId");
CREATE INDEX IF NOT EXISTS "HostelAttendance_hostelId_idx" ON "HostelAttendance"("hostelId");
CREATE INDEX IF NOT EXISTS "HostelAttendance_date_idx" ON "HostelAttendance"("date");

-- 6. HOSTEL GATE PASS TABLE
CREATE TABLE IF NOT EXISTS "HostelGatePass" (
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
    "parentApproval" TEXT DEFAULT 'PENDING',
    "wardenApproval" TEXT DEFAULT 'PENDING',
    "parentApprovedAt" TIMESTAMP(3),
    "wardenApprovedAt" TIMESTAMP(3),
    "actualOutTime" TIMESTAMP(3),
    "actualInTime" TIMESTAMP(3),
    "status" TEXT DEFAULT 'PENDING',
    "rejectionReason" TEXT,
    "createdAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE,
    FOREIGN KEY ("hostelId") REFERENCES "Hostel"("id") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "HostelGatePass_studentId_idx" ON "HostelGatePass"("studentId");
CREATE INDEX IF NOT EXISTS "HostelGatePass_hostelId_idx" ON "HostelGatePass"("hostelId");
CREATE INDEX IF NOT EXISTS "HostelGatePass_status_idx" ON "HostelGatePass"("status");
CREATE INDEX IF NOT EXISTS "HostelGatePass_fromDate_idx" ON "HostelGatePass"("fromDate");

-- 7. HOSTEL FEE TABLE
CREATE TABLE IF NOT EXISTS "HostelFee" (
    "id" TEXT PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "hostelId" TEXT NOT NULL,
    "academicYear" TEXT NOT NULL,
    "month" TEXT NOT NULL,
    "feeType" TEXT NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "dueDate" TIMESTAMP(3) NOT NULL,
    "paidDate" TIMESTAMP(3),
    "status" TEXT DEFAULT 'PENDING',
    "paymentMode" TEXT,
    "transactionId" TEXT,
    "collectedBy" TEXT,
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE,
    FOREIGN KEY ("hostelId") REFERENCES "Hostel"("id") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "HostelFee_studentId_idx" ON "HostelFee"("studentId");
CREATE INDEX IF NOT EXISTS "HostelFee_hostelId_idx" ON "HostelFee"("hostelId");
CREATE INDEX IF NOT EXISTS "HostelFee_status_idx" ON "HostelFee"("status");
CREATE INDEX IF NOT EXISTS "HostelFee_academicYear_idx" ON "HostelFee"("academicYear");
CREATE INDEX IF NOT EXISTS "HostelFee_month_idx" ON "HostelFee"("month");

-- 8. MESS MENU TABLE
CREATE TABLE IF NOT EXISTS "MessMenu" (
    "id" TEXT PRIMARY KEY,
    "hostelId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "mealType" TEXT NOT NULL,
    "items" TEXT NOT NULL,
    "specialDiet" TEXT,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY ("hostelId") REFERENCES "Hostel"("id") ON DELETE CASCADE,
    UNIQUE("hostelId", "date", "mealType")
);

CREATE INDEX IF NOT EXISTS "MessMenu_hostelId_idx" ON "MessMenu"("hostelId");
CREATE INDEX IF NOT EXISTS "MessMenu_date_idx" ON "MessMenu"("date");

-- 9. MESS ATTENDANCE TABLE
CREATE TABLE IF NOT EXISTS "MessAttendance" (
    "id" TEXT PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "hostelId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "mealType" TEXT NOT NULL,
    "attended" BOOLEAN DEFAULT true,
    "time" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE,
    FOREIGN KEY ("hostelId") REFERENCES "Hostel"("id") ON DELETE CASCADE,
    UNIQUE("studentId", "hostelId", "date", "mealType")
);

CREATE INDEX IF NOT EXISTS "MessAttendance_studentId_idx" ON "MessAttendance"("studentId");
CREATE INDEX IF NOT EXISTS "MessAttendance_hostelId_idx" ON "MessAttendance"("hostelId");
CREATE INDEX IF NOT EXISTS "MessAttendance_date_idx" ON "MessAttendance"("date");

-- 10. MESS EXPENSE TABLE
CREATE TABLE IF NOT EXISTS "MessExpense" (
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
    "createdAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY ("hostelId") REFERENCES "Hostel"("id") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "MessExpense_hostelId_idx" ON "MessExpense"("hostelId");
CREATE INDEX IF NOT EXISTS "MessExpense_date_idx" ON "MessExpense"("date");
CREATE INDEX IF NOT EXISTS "MessExpense_category_idx" ON "MessExpense"("category");

-- 11. HOSTEL COMPLAINT TABLE
CREATE TABLE IF NOT EXISTS "HostelComplaint" (
    "id" TEXT PRIMARY KEY,
    "studentId" TEXT NOT NULL,
    "hostelId" TEXT NOT NULL,
    "roomId" TEXT,
    "category" TEXT NOT NULL,
    "priority" TEXT DEFAULT 'MEDIUM',
    "subject" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "attachments" TEXT,
    "status" TEXT DEFAULT 'OPEN',
    "assignedTo" TEXT,
    "resolvedAt" TIMESTAMP(3),
    "resolution" TEXT,
    "rejectionReason" TEXT,
    "createdAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE,
    FOREIGN KEY ("hostelId") REFERENCES "Hostel"("id") ON DELETE CASCADE,
    FOREIGN KEY ("roomId") REFERENCES "HostelRoom"("id") ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS "HostelComplaint_studentId_idx" ON "HostelComplaint"("studentId");
CREATE INDEX IF NOT EXISTS "HostelComplaint_hostelId_idx" ON "HostelComplaint"("hostelId");
CREATE INDEX IF NOT EXISTS "HostelComplaint_status_idx" ON "HostelComplaint"("status");
CREATE INDEX IF NOT EXISTS "HostelComplaint_category_idx" ON "HostelComplaint"("category");
CREATE INDEX IF NOT EXISTS "HostelComplaint_priority_idx" ON "HostelComplaint"("priority");

-- 12. VISITOR LOG TABLE
CREATE TABLE IF NOT EXISTS "VisitorLog" (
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
    "createdAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE,
    FOREIGN KEY ("hostelId") REFERENCES "Hostel"("id") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "VisitorLog_studentId_idx" ON "VisitorLog"("studentId");
CREATE INDEX IF NOT EXISTS "VisitorLog_hostelId_idx" ON "VisitorLog"("hostelId");
CREATE INDEX IF NOT EXISTS "VisitorLog_checkInTime_idx" ON "VisitorLog"("checkInTime");

-- 13. HOSTEL INVENTORY TABLE
CREATE TABLE IF NOT EXISTS "HostelInventory" (
    "id" TEXT PRIMARY KEY,
    "hostelId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "itemName" TEXT NOT NULL,
    "totalQuantity" INTEGER NOT NULL,
    "available" INTEGER NOT NULL,
    "damaged" INTEGER DEFAULT 0,
    "lost" INTEGER DEFAULT 0,
    "unit" TEXT NOT NULL,
    "purchaseDate" TIMESTAMP(3),
    "vendorName" TEXT,
    "vendorPhone" TEXT,
    "unitPrice" DOUBLE PRECISION,
    "totalValue" DOUBLE PRECISION,
    "remarks" TEXT,
    "createdAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY ("hostelId") REFERENCES "Hostel"("id") ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS "HostelInventory_hostelId_idx" ON "HostelInventory"("hostelId");
CREATE INDEX IF NOT EXISTS "HostelInventory_category_idx" ON "HostelInventory"("category");

-- 14. INVENTORY ISSUE TABLE
CREATE TABLE IF NOT EXISTS "InventoryIssue" (
    "id" TEXT PRIMARY KEY,
    "inventoryId" TEXT NOT NULL,
    "roomId" TEXT,
    "studentId" TEXT,
    "quantity" INTEGER NOT NULL,
    "issueDate" TIMESTAMP(3) NOT NULL,
    "returnDate" TIMESTAMP(3),
    "status" TEXT DEFAULT 'ISSUED',
    "issuedBy" TEXT,
    "returnedTo" TEXT,
    "remarks" TEXT,
    "damageDetails" TEXT,
    "createdAt" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY ("inventoryId") REFERENCES "HostelInventory"("id") ON DELETE CASCADE,
    FOREIGN KEY ("roomId") REFERENCES "HostelRoom"("id") ON DELETE SET NULL,
    FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS "InventoryIssue_inventoryId_idx" ON "InventoryIssue"("inventoryId");
CREATE INDEX IF NOT EXISTS "InventoryIssue_roomId_idx" ON "InventoryIssue"("roomId");
CREATE INDEX IF NOT EXISTS "InventoryIssue_studentId_idx" ON "InventoryIssue"("studentId");
CREATE INDEX IF NOT EXISTS "InventoryIssue_status_idx" ON "InventoryIssue"("status");

-- ============================================================
-- MIGRATION COMPLETE
-- All 14 hostel tables created successfully
-- Existing data is completely safe
-- ============================================================
