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
