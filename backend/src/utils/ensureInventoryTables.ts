import { prisma, getCurrentDbKey } from './prisma';

const inventoryReadyDbs = new Set<string>();

// Boot-time, idempotent DDL for the School Inventory Management module.
// NOTE: `prisma db push` / migrate is never used in this project.
const INVENTORY_DDL_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS "InventoryItem" (
    "id" TEXT PRIMARY KEY,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "category" TEXT NOT NULL DEFAULT 'STATIONERY',
    "unit" TEXT NOT NULL DEFAULT 'pcs',
    "totalQty" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "availableQty" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "minStockAlert" DOUBLE PRECISION NOT NULL DEFAULT 5,
    "unitPrice" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "location" TEXT,
    "description" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "InventoryItem_category_idx" ON "InventoryItem"("category")`,
  `CREATE INDEX IF NOT EXISTS "InventoryItem_isActive_idx" ON "InventoryItem"("isActive")`,

  `CREATE TABLE IF NOT EXISTS "InventoryTransaction" (
    "id" TEXT PRIMARY KEY,
    "itemId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "quantity" DOUBLE PRECISION NOT NULL,
    "unitPrice" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalCost" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "personName" TEXT,
    "department" TEXT,
    "supplierName" TEXT,
    "billNumber" TEXT,
    "status" TEXT NOT NULL DEFAULT 'COMPLETED',
    "remarks" TEXT,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "InventoryTransaction_itemId_idx" ON "InventoryTransaction"("itemId")`,
  `CREATE INDEX IF NOT EXISTS "InventoryTransaction_type_idx" ON "InventoryTransaction"("type")`,
  `CREATE INDEX IF NOT EXISTS "InventoryTransaction_status_idx" ON "InventoryTransaction"("status")`,
  `CREATE INDEX IF NOT EXISTS "InventoryTransaction_createdAt_idx" ON "InventoryTransaction"("createdAt")`,

  // ── Phase 2: Vendors / Suppliers ──
  `CREATE TABLE IF NOT EXISTS "InventoryVendor" (
    "id" TEXT PRIMARY KEY,
    "name" TEXT NOT NULL,
    "code" TEXT,
    "contactPerson" TEXT,
    "phone" TEXT,
    "email" TEXT,
    "gstNumber" TEXT,
    "address" TEXT,
    "category" TEXT NOT NULL DEFAULT 'GENERAL',
    "notes" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "InventoryVendor_isActive_idx" ON "InventoryVendor"("isActive")`,
  `CREATE INDEX IF NOT EXISTS "InventoryVendor_category_idx" ON "InventoryVendor"("category")`,

  // ── Phase 2: Purchase Orders & Line Items ──
  `CREATE TABLE IF NOT EXISTS "InventoryPurchaseOrder" (
    "id" TEXT PRIMARY KEY,
    "poNumber" TEXT NOT NULL UNIQUE,
    "vendorId" TEXT,
    "vendorName" TEXT NOT NULL,
    "department" TEXT,
    "orderDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expectedDate" TIMESTAMP(3),
    "receivedDate" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "totalAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "billNumber" TEXT,
    "billUrl" TEXT,
    "paymentMode" TEXT,
    "syncedToExpense" BOOLEAN NOT NULL DEFAULT false,
    "expenseId" TEXT,
    "remarks" TEXT,
    "createdBy" TEXT,
    "approvedBy" TEXT,
    "receivedBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "InventoryPO_status_idx" ON "InventoryPurchaseOrder"("status")`,
  `CREATE INDEX IF NOT EXISTS "InventoryPO_vendorId_idx" ON "InventoryPurchaseOrder"("vendorId")`,
  `CREATE INDEX IF NOT EXISTS "InventoryPO_orderDate_idx" ON "InventoryPurchaseOrder"("orderDate")`,

  `CREATE TABLE IF NOT EXISTS "InventoryPurchaseOrderItem" (
    "id" TEXT PRIMARY KEY,
    "poId" TEXT NOT NULL,
    "itemId" TEXT NOT NULL,
    "itemName" TEXT NOT NULL,
    "unit" TEXT NOT NULL DEFAULT 'pcs',
    "quantity" DOUBLE PRECISION NOT NULL,
    "unitPrice" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalCost" DOUBLE PRECISION NOT NULL DEFAULT 0
  )`,
  `CREATE INDEX IF NOT EXISTS "InventoryPOItem_poId_idx" ON "InventoryPurchaseOrderItem"("poId")`,
  `CREATE INDEX IF NOT EXISTS "InventoryPOItem_itemId_idx" ON "InventoryPurchaseOrderItem"("itemId")`,

  // ── Phase 2: Unified School Expenses Ledger (Finance Sync) ──
  `CREATE TABLE IF NOT EXISTS "SchoolExpense" (
    "id" TEXT PRIMARY KEY,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'INVENTORY_PURCHASE',
    "department" TEXT,
    "amount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "vendorName" TEXT,
    "billNumber" TEXT,
    "billUrl" TEXT,
    "paymentMode" TEXT NOT NULL DEFAULT 'CASH',
    "sourceType" TEXT NOT NULL DEFAULT 'MANUAL',
    "sourceId" TEXT,
    "expenseDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "remarks" TEXT,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "SchoolExpense_category_idx" ON "SchoolExpense"("category")`,
  `CREATE INDEX IF NOT EXISTS "SchoolExpense_sourceType_idx" ON "SchoolExpense"("sourceType")`,
  `CREATE INDEX IF NOT EXISTS "SchoolExpense_expenseDate_idx" ON "SchoolExpense"("expenseDate")`,

  // ── Phase 3: Fixed Assets Register & QR Labels ──
  `CREATE TABLE IF NOT EXISTS "InventoryAsset" (
    "id" TEXT PRIMARY KEY,
    "assetTag" TEXT NOT NULL UNIQUE,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'ELECTRONICS',
    "serialNumber" TEXT,
    "brand" TEXT,
    "location" TEXT,
    "assignedTo" TEXT,
    "purchaseDate" TIMESTAMP(3),
    "purchaseCost" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "vendorName" TEXT,
    "warrantyExpiry" TIMESTAMP(3),
    "amcExpiry" TIMESTAMP(3),
    "condition" TEXT NOT NULL DEFAULT 'GOOD',
    "notes" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "InventoryAsset_category_idx" ON "InventoryAsset"("category")`,
  `CREATE INDEX IF NOT EXISTS "InventoryAsset_condition_idx" ON "InventoryAsset"("condition")`,
  `CREATE INDEX IF NOT EXISTS "InventoryAsset_isActive_idx" ON "InventoryAsset"("isActive")`,

  `CREATE TABLE IF NOT EXISTS "InventoryAssetLog" (
    "id" TEXT PRIMARY KEY,
    "assetId" TEXT NOT NULL,
    "logType" TEXT NOT NULL DEFAULT 'MAINTENANCE',
    "description" TEXT NOT NULL,
    "cost" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "vendorName" TEXT,
    "performedBy" TEXT,
    "logDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "nextServiceDate" TIMESTAMP(3),
    "syncedToExpense" BOOLEAN NOT NULL DEFAULT false,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "InventoryAssetLog_assetId_idx" ON "InventoryAssetLog"("assetId")`,
  `CREATE INDEX IF NOT EXISTS "InventoryAssetLog_logDate_idx" ON "InventoryAssetLog"("logDate")`,

  // ── Phase 3: Student Uniform & Books Distribution ──
  `CREATE TABLE IF NOT EXISTS "InventoryDistribution" (
    "id" TEXT PRIMARY KEY,
    "receiptNo" TEXT NOT NULL UNIQUE,
    "studentId" TEXT,
    "studentName" TEXT NOT NULL,
    "rollNo" TEXT,
    "className" TEXT,
    "itemId" TEXT NOT NULL,
    "itemName" TEXT NOT NULL,
    "unit" TEXT NOT NULL DEFAULT 'pcs',
    "quantity" DOUBLE PRECISION NOT NULL DEFAULT 1,
    "unitPrice" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "totalAmount" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "paymentStatus" TEXT NOT NULL DEFAULT 'PAID',
    "paymentMode" TEXT NOT NULL DEFAULT 'CASH',
    "issuedDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "remarks" TEXT,
    "createdBy" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS "InventoryDist_studentId_idx" ON "InventoryDistribution"("studentId")`,
  `CREATE INDEX IF NOT EXISTS "InventoryDist_itemId_idx" ON "InventoryDistribution"("itemId")`,
  `CREATE INDEX IF NOT EXISTS "InventoryDist_paymentStatus_idx" ON "InventoryDistribution"("paymentStatus")`,
  `CREATE INDEX IF NOT EXISTS "InventoryDist_issuedDate_idx" ON "InventoryDistribution"("issuedDate")`,
];

export const ensureInventoryTables = async (): Promise<void> => {
  const dbKey = getCurrentDbKey();
  if (inventoryReadyDbs.has(dbKey)) return;
  let allOk = true;
  for (const sql of INVENTORY_DDL_STATEMENTS) {
    try {
      await prisma.$executeRawUnsafe(sql);
    } catch (err: any) {
      allOk = false;
      console.warn('Notice ensuring Inventory DDL:', err?.message);
    }
  }
  if (allOk) inventoryReadyDbs.add(dbKey);
};
