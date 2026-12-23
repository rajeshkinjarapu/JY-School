import crypto from 'crypto';
import { Response } from 'express';
import { AuthRequest } from '../middlewares/auth';
import { prisma } from '../utils/prisma';
import { ensureInventoryTables } from '../utils/ensureInventoryTables';

const CATEGORIES = [
  'STATIONERY',
  'BOOKS_UNIFORMS',
  'SPORTS',
  'LAB_EQUIPMENT',
  'FURNITURE',
  'ELECTRONICS',
  'CLEANING',
  'MESS_KITCHEN',
  'OTHER',
] as const;

const num = (v: any, fallback = 0): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

// ── GET /api/inventory/summary ──
export const getInventorySummary = async (_req: AuthRequest, res: Response) => {
  try {
    await ensureInventoryTables();
    const [items, recentTxns, monthIssuedRows, monthPurchaseRows] = await Promise.all([
      prisma.$queryRawUnsafe<any[]>(
        `SELECT "id", "name", "code", "category", "unit", "totalQty", "availableQty", "minStockAlert", "unitPrice", "location"
         FROM "InventoryItem" WHERE "isActive" = true ORDER BY "name" ASC`,
      ),
      prisma.$queryRawUnsafe<any[]>(
        `SELECT t."id", t."itemId", t."type", t."quantity", t."unitPrice", t."totalCost",
                t."personName", t."department", t."supplierName", t."billNumber", t."status", t."remarks", t."createdAt",
                i."name" AS "itemName", i."unit" AS "itemUnit", i."category" AS "itemCategory"
         FROM "InventoryTransaction" t
         LEFT JOIN "InventoryItem" i ON i."id" = t."itemId"
         ORDER BY t."createdAt" DESC LIMIT 12`,
      ),
      prisma.$queryRawUnsafe<any[]>(
        `SELECT COALESCE(SUM("quantity"), 0)::float AS qty
         FROM "InventoryTransaction"
         WHERE "type" = 'ISSUE' AND "createdAt" >= date_trunc('month', CURRENT_TIMESTAMP)`,
      ),
      prisma.$queryRawUnsafe<any[]>(
        `SELECT COALESCE(SUM("totalCost"), 0)::float AS cost
         FROM "InventoryTransaction"
         WHERE "type" = 'STOCK_IN' AND "createdAt" >= date_trunc('month', CURRENT_TIMESTAMP)`,
      ),
    ]);

    const lowStockItems = items.filter((i) => num(i.availableQty) <= num(i.minStockAlert));
    const totalStockValue = items.reduce((s, i) => s + num(i.availableQty) * num(i.unitPrice), 0);

    const categoryStatsMap = new Map<string, { category: string; items: number; value: number; low: number }>();
    for (const item of items) {
      const cat = String(item.category || 'OTHER');
      const cur = categoryStatsMap.get(cat) || { category: cat, items: 0, value: 0, low: 0 };
      cur.items += 1;
      cur.value += num(item.availableQty) * num(item.unitPrice);
      if (num(item.availableQty) <= num(item.minStockAlert)) cur.low += 1;
      categoryStatsMap.set(cat, cur);
    }

    res.json({
      success: true,
      data: {
        totalItems: items.length,
        totalUnits: items.reduce((s, i) => s + num(i.availableQty), 0),
        lowStockCount: lowStockItems.length,
        totalStockValue: Math.round(totalStockValue * 100) / 100,
        issuedThisMonth: num(monthIssuedRows[0]?.qty),
        purchasedThisMonth: num(monthPurchaseRows[0]?.cost),
        lowStockItems: lowStockItems.slice(0, 8),
        categoryBreakdown: Array.from(categoryStatsMap.values()).sort((a, b) => b.value - a.value),
        recentTransactions: recentTxns,
      },
    });
  } catch (err: any) {
    console.error('Error in getInventorySummary:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to load inventory summary' });
  }
};

// ── GET /api/inventory/items ──
export const getInventoryItems = async (req: AuthRequest, res: Response) => {
  try {
    await ensureInventoryTables();
    const category = String(req.query.category || '').trim().toUpperCase();
    const search = String(req.query.search || '').trim().toLowerCase();
    const lowOnly = String(req.query.lowStock || '') === 'true';

    let items = await prisma.$queryRawUnsafe<any[]>(
      `SELECT * FROM "InventoryItem" WHERE "isActive" = true ORDER BY "updatedAt" DESC, "name" ASC`,
    );

    if (category && category !== 'ALL') {
      items = items.filter((i) => String(i.category).toUpperCase() === category);
    }
    if (lowOnly) {
      items = items.filter((i) => num(i.availableQty) <= num(i.minStockAlert));
    }
    if (search) {
      items = items.filter((i) =>
        `${i.name || ''} ${i.code || ''} ${i.location || ''} ${i.category || ''}`.toLowerCase().includes(search),
      );
    }

    res.json({ success: true, data: items });
  } catch (err: any) {
    console.error('Error in getInventoryItems:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to load items' });
  }
};

// ── POST /api/inventory/items ──
export const createInventoryItem = async (req: AuthRequest, res: Response) => {
  try {
    await ensureInventoryTables();
    const name = String(req.body?.name || '').trim();
    if (!name) return res.status(400).json({ success: false, message: 'Item name is required' });

    const rawCat = String(req.body?.category || 'STATIONERY').trim().toUpperCase();
    const category = CATEGORIES.includes(rawCat as any) ? rawCat : 'OTHER';
    const unit = String(req.body?.unit || 'pcs').trim() || 'pcs';
    const openingQty = Math.max(0, num(req.body?.openingQty ?? req.body?.availableQty, 0));
    const minStockAlert = Math.max(0, num(req.body?.minStockAlert, 5));
    const unitPrice = Math.max(0, num(req.body?.unitPrice, 0));
    const code = req.body?.code ? String(req.body.code).trim().toUpperCase() : `INV-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const location = req.body?.location ? String(req.body.location).trim() : null;
    const description = req.body?.description ? String(req.body.description).trim() : null;
    const id = crypto.randomUUID();

    await prisma.$executeRawUnsafe(
      `INSERT INTO "InventoryItem"
       ("id", "name", "code", "category", "unit", "totalQty", "availableQty", "minStockAlert", "unitPrice", "location", "description", "isActive", "createdAt", "updatedAt")
       VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8, $9, $10, true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)`,
      id,
      name,
      code,
      category,
      unit,
      openingQty,
      minStockAlert,
      unitPrice,
      location,
      description,
    );

    if (openingQty > 0) {
      await prisma.$executeRawUnsafe(
        `INSERT INTO "InventoryTransaction"
         ("id", "itemId", "type", "quantity", "unitPrice", "totalCost", "supplierName", "status", "remarks", "createdBy", "createdAt")
         VALUES ($1, $2, 'STOCK_IN', $3, $4, $5, $6, 'COMPLETED', 'Opening Stock', $7, CURRENT_TIMESTAMP)`,
        crypto.randomUUID(),
        id,
        openingQty,
        unitPrice,
        openingQty * unitPrice,
        req.body?.supplierName ? String(req.body.supplierName).trim() : 'Opening Balance',
        req.user?.id || null,
      );
    }

    const created = await prisma.$queryRawUnsafe<any[]>(`SELECT * FROM "InventoryItem" WHERE "id" = $1`, id);
    res.status(201).json({ success: true, data: created[0], message: 'Item added to inventory' });
  } catch (err: any) {
    console.error('Error in createInventoryItem:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to add item' });
  }
};

// ── PUT /api/inventory/items/:id ──
export const updateInventoryItem = async (req: AuthRequest, res: Response) => {
  try {
    await ensureInventoryTables();
    const { id } = req.params;
    const name = String(req.body?.name || '').trim();
    if (!name) return res.status(400).json({ success: false, message: 'Item name is required' });

    const rawCat = String(req.body?.category || 'OTHER').trim().toUpperCase();
    const category = CATEGORIES.includes(rawCat as any) ? rawCat : 'OTHER';
    const unit = String(req.body?.unit || 'pcs').trim() || 'pcs';
    const minStockAlert = Math.max(0, num(req.body?.minStockAlert, 5));
    const unitPrice = Math.max(0, num(req.body?.unitPrice, 0));
    const location = req.body?.location ? String(req.body.location).trim() : null;
    const description = req.body?.description ? String(req.body.description).trim() : null;

    await prisma.$executeRawUnsafe(
      `UPDATE "InventoryItem"
       SET "name" = $1, "category" = $2, "unit" = $3, "minStockAlert" = $4,
           "unitPrice" = $5, "location" = $6, "description" = $7, "updatedAt" = CURRENT_TIMESTAMP
       WHERE "id" = $8`,
      name,
      category,
      unit,
      minStockAlert,
      unitPrice,
      location,
      description,
      id,
    );

    res.json({ success: true, message: 'Item updated successfully' });
  } catch (err: any) {
    console.error('Error in updateInventoryItem:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to update item' });
  }
};

// ── DELETE /api/inventory/items/:id (Soft delete) ──
export const deleteInventoryItem = async (req: AuthRequest, res: Response) => {
  try {
    await ensureInventoryTables();
    await prisma.$executeRawUnsafe(
      `UPDATE "InventoryItem" SET "isActive" = false, "updatedAt" = CURRENT_TIMESTAMP WHERE "id" = $1`,
      req.params.id,
    );
    res.json({ success: true, message: 'Item removed from active inventory' });
  } catch (err: any) {
    console.error('Error in deleteInventoryItem:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to delete item' });
  }
};

// ── GET /api/inventory/transactions ──
export const getInventoryTransactions = async (req: AuthRequest, res: Response) => {
  try {
    await ensureInventoryTables();
    const type = String(req.query.type || '').trim().toUpperCase();
    const status = String(req.query.status || '').trim().toUpperCase();

    const rows = await prisma.$queryRawUnsafe<any[]>(
      `SELECT t.*, i."name" AS "itemName", i."code" AS "itemCode", i."unit" AS "itemUnit", i."category" AS "itemCategory"
       FROM "InventoryTransaction" t
       LEFT JOIN "InventoryItem" i ON i."id" = t."itemId"
       ORDER BY t."createdAt" DESC
       LIMIT 500`,
    );

    const filtered = rows.filter((r) => {
      if (type && type !== 'ALL' && String(r.type).toUpperCase() !== type) return false;
      if (status && status !== 'ALL' && String(r.status).toUpperCase() !== status) return false;
      return true;
    });

    res.json({ success: true, data: filtered });
  } catch (err: any) {
    console.error('Error in getInventoryTransactions:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to load transactions' });
  }
};

// ── POST /api/inventory/stock-in (Purchase / Restock) ──
export const recordStockIn = async (req: AuthRequest, res: Response) => {
  try {
    await ensureInventoryTables();
    const itemId = String(req.body?.itemId || '').trim();
    const quantity = num(req.body?.quantity, 0);
    const unitPrice = Math.max(0, num(req.body?.unitPrice, 0));
    if (!itemId || quantity <= 0) {
      return res.status(400).json({ success: false, message: 'Item and valid quantity (> 0) are required' });
    }

    const totalCost = quantity * unitPrice;
    const supplierName = req.body?.supplierName ? String(req.body.supplierName).trim() : null;
    const billNumber = req.body?.billNumber ? String(req.body.billNumber).trim() : null;
    const billUrl = req.body?.billUrl ? String(req.body.billUrl).trim() : null;
    const remarks = req.body?.remarks ? String(req.body.remarks).trim() : null;
    const syncToExpense = Boolean(req.body?.syncToExpense);
    const rawPayMode = String(req.body?.paymentMode || 'CASH').trim().toUpperCase();
    const paymentMode = ['CASH', 'UPI', 'BANK_TRANSFER', 'CHEQUE', 'CARD', 'PENDING'].includes(rawPayMode) ? rawPayMode : 'CASH';
    const txnId = crypto.randomUUID();

    const ops: any[] = [
      prisma.$executeRawUnsafe(
        `UPDATE "InventoryItem"
         SET "totalQty" = "totalQty" + $1,
             "availableQty" = "availableQty" + $1,
             "unitPrice" = CASE WHEN $2 > 0 THEN $2 ELSE "unitPrice" END,
             "updatedAt" = CURRENT_TIMESTAMP
         WHERE "id" = $3`,
        quantity,
        unitPrice,
        itemId,
      ),
      prisma.$executeRawUnsafe(
        `INSERT INTO "InventoryTransaction"
         ("id", "itemId", "type", "quantity", "unitPrice", "totalCost", "supplierName", "billNumber", "status", "remarks", "createdBy", "createdAt")
         VALUES ($1, $2, 'STOCK_IN', $3, $4, $5, $6, $7, 'COMPLETED', $8, $9, CURRENT_TIMESTAMP)`,
        txnId,
        itemId,
        quantity,
        unitPrice,
        totalCost,
        supplierName,
        billNumber,
        remarks,
        req.user?.id || null,
      ),
    ];

    if (syncToExpense && totalCost > 0) {
      const itemRows = await prisma.$queryRawUnsafe<any[]>(
        `SELECT "name" FROM "InventoryItem" WHERE "id" = $1 LIMIT 1`,
        itemId,
      );
      const itemName = itemRows[0]?.name || 'Inventory Item';
      ops.push(
        prisma.$executeRawUnsafe(
          `INSERT INTO "SchoolExpense"
           ("id", "title", "category", "department", "amount", "vendorName", "billNumber", "billUrl",
            "paymentMode", "sourceType", "sourceId", "expenseDate", "remarks", "createdBy", "createdAt")
           VALUES ($1, $2, 'INVENTORY_PURCHASE', 'General', $3, $4, $5, $6, $7, 'INVENTORY_STOCK_IN', $8, CURRENT_TIMESTAMP, $9, $10, CURRENT_TIMESTAMP)`,
          crypto.randomUUID(),
          `Restock: ${itemName} (${quantity})`,
          totalCost,
          supplierName,
          billNumber,
          billUrl,
          paymentMode,
          txnId,
          remarks || 'Auto-synced from Inventory Restock',
          req.user?.id || null,
        ),
      );
    }

    await prisma.$transaction(ops);

    res.status(201).json({
      success: true,
      message: syncToExpense && totalCost > 0
        ? `Added ${quantity} units & synced to School Expenses!`
        : `Added ${quantity} units to stock!`,
    });
  } catch (err: any) {
    console.error('Error in recordStockIn:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to add stock' });
  }
};

// ── POST /api/inventory/issue (Stock Out to Teacher / Student / Class) ──
export const issueInventoryItem = async (req: AuthRequest, res: Response) => {
  try {
    await ensureInventoryTables();
    const itemId = String(req.body?.itemId || '').trim();
    const quantity = num(req.body?.quantity, 0);
    const personName = String(req.body?.personName || '').trim();
    const department = req.body?.department ? String(req.body.department).trim() : null;
    const remarks = req.body?.remarks ? String(req.body.remarks).trim() : null;

    if (!itemId || quantity <= 0 || !personName) {
      return res.status(400).json({ success: false, message: 'Item, quantity (> 0), and recipient name are required' });
    }

    const itemRows = await prisma.$queryRawUnsafe<any[]>(
      `SELECT * FROM "InventoryItem" WHERE "id" = $1 LIMIT 1`,
      itemId,
    );
    const item = itemRows[0];
    if (!item) return res.status(404).json({ success: false, message: 'Item not found' });
    if (num(item.availableQty) < quantity) {
      return res.status(400).json({
        success: false,
        message: `Insufficient stock. Only ${item.availableQty} ${item.unit} available.`,
      });
    }

    const price = num(item.unitPrice);
    await prisma.$transaction([
      prisma.$executeRawUnsafe(
        `UPDATE "InventoryItem"
         SET "availableQty" = "availableQty" - $1, "updatedAt" = CURRENT_TIMESTAMP
         WHERE "id" = $2`,
        quantity,
        itemId,
      ),
      prisma.$executeRawUnsafe(
        `INSERT INTO "InventoryTransaction"
         ("id", "itemId", "type", "quantity", "unitPrice", "totalCost", "personName", "department", "status", "remarks", "createdBy", "createdAt")
         VALUES ($1, $2, 'ISSUE', $3, $4, $5, $6, $7, 'ISSUED', $8, $9, CURRENT_TIMESTAMP)`,
        crypto.randomUUID(),
        itemId,
        quantity,
        price,
        quantity * price,
        personName,
        department,
        remarks,
        req.user?.id || null,
      ),
    ]);

    res.status(201).json({ success: true, message: `Issued ${quantity} ${item.unit} to ${personName}` });
  } catch (err: any) {
    console.error('Error in issueInventoryItem:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to issue item' });
  }
};

// ── PUT /api/inventory/transactions/:id/return (Return / Mark Damaged / Lost) ──
export const updateIssuedTransactionStatus = async (req: AuthRequest, res: Response) => {
  try {
    await ensureInventoryTables();
    const { id } = req.params;
    const action = String(req.body?.status || 'RETURNED').trim().toUpperCase();
    if (!['RETURNED', 'DAMAGED', 'LOST'].includes(action)) {
      return res.status(400).json({ success: false, message: 'Invalid status. Use RETURNED, DAMAGED, or LOST.' });
    }

    const txRows = await prisma.$queryRawUnsafe<any[]>(
      `SELECT * FROM "InventoryTransaction" WHERE "id" = $1 LIMIT 1`,
      id,
    );
    const txn = txRows[0];
    if (!txn) return res.status(404).json({ success: false, message: 'Transaction not found' });
    if (txn.status !== 'ISSUED') {
      return res.status(400).json({ success: false, message: 'This item is already closed/returned' });
    }

    if (action === 'RETURNED') {
      await prisma.$transaction([
        prisma.$executeRawUnsafe(
          `UPDATE "InventoryItem" SET "availableQty" = "availableQty" + $1, "updatedAt" = CURRENT_TIMESTAMP WHERE "id" = $2`,
          num(txn.quantity),
          txn.itemId,
        ),
        prisma.$executeRawUnsafe(
          `UPDATE "InventoryTransaction" SET "status" = 'RETURNED' WHERE "id" = $1`,
          id,
        ),
      ]);
    } else {
      await prisma.$executeRawUnsafe(
        `UPDATE "InventoryTransaction" SET "status" = $1 WHERE "id" = $2`,
        action,
        id,
      );
    }

    res.json({ success: true, message: `Marked as ${action}` });
  } catch (err: any) {
    console.error('Error in updateIssuedTransactionStatus:', err);
    res.status(500).json({ success: false, message: err?.message || 'Failed to update transaction' });
  }
};
